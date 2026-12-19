import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  Download,
  FileSearch,
  KeyRound,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import {
  appCheckSiteKeyConfigured,
  appCheckStatus,
} from "../../config/firebase";
import { useAuth } from "../../context/AuthContext";
import { usePortalData } from "../../context/PortalDataContext";
import { exportAuditLogsCsv } from "../../services/auditService";
import { AuditLogActionType, DepartmentRole } from "../../types/portal";

const ACTION_LABELS: Record<AuditLogActionType, string> = {
  STUDENT_CREATE: "Student Pre-Registration",
  STUDENT_CSV_IMPORT: "CSV Roster Import",
  STUDENT_CLAIM_ATTEMPT: "Blocked Claim Attempt",
  STUDENT_CLAIM_PENDING: "Pending Claim Verification",
  STUDENT_CLAIM_VERIFIED: "Verified Gmail Auto-Claim",
  STUDENT_CLAIM_APPROVED: "Registrar Claim Approval",
  STUDENT_CLAIM_REJECTED: "Registrar Claim Rejection",
  OPENING_BALANCE_POST: "Opening Balance Post",
  RECEIPT_DISPUTE_RESOLVE: "Receipt Dispute Resolution",
  MANUAL_PAYMENT_POST: "Manual Receipt / Bursary Post",
  GRADE_SAVE: "Grade / Result Slip Save",
  EXAM_CARD_TOGGLE: "Exam Card Issuance",
  ACCOUNT_ACTIVATION_REVIEW: "Account Activation Review",
  CLAIMS_UPDATE: "Staff Claims Update",
};

export const SecurityAuditLogsPage: React.FC = () => {
  const {
    staff,
    isLiveAuth,
    claimsVerified,
    tokenClaimsRaw,
    lastTokenRefreshAt,
    refreshStaffClaims,
  } = useAuth();
  const { auditLogs, centers } = usePortalData();

  const [deptFilter, setDeptFilter] = useState<"all" | DepartmentRole>("all");
  const [centerFilter, setCenterFilter] = useState<string>("all");
  const [actionFilter, setActionFilter] = useState<"all" | AuditLogActionType>(
    "all"
  );
  const [admFilter, setAdmFilter] = useState<string>("");
  const [refreshing, setRefreshing] = useState(false);
  const [refreshBanner, setRefreshBanner] = useState<string | null>(null);

  // Strict UI guardrail: only Principal / Super Admin may view this workspace
  if (staff.department !== "super_admin") {
    return (
      <div className="bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900 rounded-xl p-8 text-center space-y-2">
        <ShieldAlert className="w-8 h-8 text-rose-600 mx-auto" />
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Principal / Super Admin Clearance Required
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Immutable security and staff audit trails are restricted strictly to
          Super Admin oversight.
        </p>
      </div>
    );
  }

  const filteredLogs = useMemo(() => {
    const q = admFilter.trim().toLowerCase();
    return auditLogs.filter((log) => {
      if (deptFilter !== "all" && log.department !== deptFilter) return false;
      if (centerFilter !== "all" && log.centerId !== centerFilter) return false;
      if (actionFilter !== "all" && log.actionType !== actionFilter) return false;
      if (
        q &&
        !(log.admissionNo || "").toLowerCase().includes(q) &&
        !log.summary.toLowerCase().includes(q) &&
        !log.performedByName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [auditLogs, deptFilter, centerFilter, actionFilter, admFilter]);

  const handleForceRefresh = async () => {
    setRefreshing(true);
    setRefreshBanner(null);
    const ok = await refreshStaffClaims();
    setRefreshing(false);
    setRefreshBanner(
      ok
        ? "Firebase Auth ID token claims force-refreshed successfully."
        : isLiveAuth
        ? "ID token refreshed, but verified staff claims were missing or revoked."
        : "Running in local development sandbox mode (no live Firebase user)."
    );
  };

  const handleDownloadCsv = () => {
    const csv = exportAuditLogsCsv(filteredLogs);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kvtc-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Security &amp; Audit Logs
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Immutable administrative trail, Firebase Auth token claims
            verification, and App Check enforcement status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void handleForceRefresh()}
            disabled={refreshing}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`}
            />
            <span>Force Refresh Token Claims</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadCsv}
            className="px-3.5 py-2 rounded-lg text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV ({filteredLogs.length})</span>
          </button>
        </div>
      </div>

      {refreshBanner && (
        <div className="px-4 py-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-xs text-indigo-800 dark:text-indigo-200">
          {refreshBanner}
        </div>
      )}

      {/* Security Diagnostics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Token Claims Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Token Claims Source
            </span>
            <KeyRound className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="flex items-center gap-2">
            {isLiveAuth && claimsVerified ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />
            )}
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              {isLiveAuth && claimsVerified
                ? "Verified Firebase ID Token"
                : "DEV Sandbox (Token Claims Inactive)"}
            </p>
          </div>
          <p className="text-xs font-mono-code text-slate-600 dark:text-slate-300 break-all">
            dept={String(tokenClaimsRaw?.department ?? staff.department)} ·
            center={String(tokenClaimsRaw?.centerId ?? staff.centerId)}
          </p>
          {lastTokenRefreshAt && (
            <p className="text-[11px] text-slate-400">
              Refreshed: {new Date(lastTokenRefreshAt).toLocaleTimeString()}
            </p>
          )}
        </div>

        {/* App Check Status Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Firebase App Check
            </span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-sm font-bold text-slate-900 dark:text-white">
            {appCheckStatus === "active"
              ? "reCAPTCHA Enterprise Active"
              : appCheckStatus === "debug"
              ? "reCAPTCHA Enterprise (DEV Debug)"
              : "Awaiting VITE_RECAPTCHA_SITE_KEY"}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {appCheckSiteKeyConfigured
              ? "Auto token refresh enabled for Firestore & Storage calls."
              : "Set VITE_RECAPTCHA_SITE_KEY in production environment variables."}
          </p>
        </div>

        {/* Idle & Append-Only Policy Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Session &amp; Ledger Guardrails
            </span>
            <FileSearch className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <p className="text-sm font-bold text-slate-900 dark:text-white">
            12m Warn / 15m Auto-Signout
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Audit logs are append-only in Firestore ({" "}
            <code className="font-mono-code">update/delete: false</code> ) for{" "}
            {auditLogs.length} recorded actions.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label className="block text-[11px] font-bold text-slate-500 mb-1">
            Department
          </label>
          <select
            value={deptFilter}
            onChange={(e) =>
              setDeptFilter(e.target.value as "all" | DepartmentRole)
            }
            className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
          >
            <option value="all">All Departments</option>
            <option value="academics">Academics</option>
            <option value="finance">Finance</option>
            <option value="welfare">Student Welfare</option>
            <option value="super_admin">Super Admin</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-500 mb-1">
            Center / Branch
          </label>
          <select
            value={centerFilter}
            onChange={(e) => setCenterFilter(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
          >
            <option value="all">All Centers</option>
            {centers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.shortName}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-500 mb-1">
            Action Type
          </label>
          <select
            value={actionFilter}
            onChange={(e) =>
              setActionFilter(e.target.value as "all" | AuditLogActionType)
            }
            className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
          >
            <option value="all">All Action Types</option>
            {(Object.keys(ACTION_LABELS) as AuditLogActionType[]).map((key) => (
              <option key={key} value={key}>
                {ACTION_LABELS[key]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-500 mb-1">
            Admission No / Actor / Summary
          </label>
          <input
            type="text"
            value={admFilter}
            onChange={(e) => setAdmFilter(e.target.value)}
            placeholder="e.g. B144/36000/2025"
            className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
          />
        </div>
      </div>

      {/* Immutable Audit Trail Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Department · Center</th>
                <th className="py-3 px-4">Admission / Doc</th>
                <th className="py-3 px-4">Summary</th>
                <th className="py-3 px-4">Performed By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 text-center text-slate-500 dark:text-slate-400"
                  >
                    No audit records match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="py-3 px-4 whitespace-nowrap font-mono-code text-[11px] text-slate-500">
                      {new Date(log.performedAt).toLocaleString("en-KE", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
                        {ACTION_LABELS[log.actionType] || log.actionType}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {log.department}
                      </span>
                      <span className="text-slate-400"> · </span>
                      <span className="font-mono-code text-[11px] text-slate-500">
                        {log.centerId}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap font-mono-code text-[11px] text-slate-700 dark:text-slate-300">
                      {log.admissionNo || `${log.targetCollection}/${log.targetDocId}`}
                    </td>
                    <td className="py-3 px-4 max-w-md">
                      <p className="text-slate-800 dark:text-slate-200 font-medium">
                        {log.summary}
                      </p>
                      {log.afterSnapshot && (
                        <p className="text-[10px] font-mono-code text-slate-400 truncate mt-0.5">
                          {log.afterSnapshot}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {log.performedByName}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {log.performedByEmail || log.performedByUid}
                      </p>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
