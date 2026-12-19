import React, { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Lock, Search, XCircle } from "lucide-react";
import { StaffAccount, TermRegistrationRecord } from "../../../types/admin";

interface AcademicsRegistrationsViewProps {
  staff: StaffAccount;
  registrations: TermRegistrationRecord[];
  onReviewRegistration: (
    regId: string,
    decision: "APPROVED" | "FLAGGED_HOLD" | "REJECTED",
    note?: string
  ) => void;
}

export const AcademicsRegistrationsView: React.FC<
  AcademicsRegistrationsViewProps
> = ({ staff, registrations, onReviewRegistration }) => {
  const canApprove = staff.permissions.includes("APPROVE_REGISTRATIONS");
  const scopedDept = staff.designation === "HOD" ? staff.assignedAcademicDept : undefined;

  const [deptFilter, setDeptFilter] = useState<string>(scopedDept || "ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [noteMap, setNoteMap] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const departments = useMemo(
    () => Array.from(new Set(registrations.map((r) => r.department))),
    [registrations]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return registrations.filter((r) => {
      if (deptFilter !== "ALL" && r.department !== deptFilter) return false;
      if (statusFilter !== "ALL" && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.admissionNumber.toLowerCase().includes(q) ||
        r.studentName.toLowerCase().includes(q) ||
        r.programme.toLowerCase().includes(q)
      );
    });
  }, [registrations, deptFilter, statusFilter, searchQuery]);

  const handleAction = (
    reg: TermRegistrationRecord,
    decision: "APPROVED" | "FLAGGED_HOLD" | "REJECTED"
  ) => {
    if (!canApprove) return;
    const note = noteMap[reg.id]?.trim();
    onReviewRegistration(reg.id, decision, note);
    setFeedback(
      `Updated registration for ${reg.admissionNumber} (${reg.studentName}) to ${decision.replace("_", " ")}.`
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0F294A]">
            Term &amp; Unit Registration Approvals
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Verify physical campus reporting, prerequisite compliance, and trade module selections across KNQF cohorts.
          </p>
        </div>

        {!canApprove && (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 bg-slate-100 border border-[#E2E8F0] rounded-lg px-3 py-2">
            <Lock className="w-3.5 h-3.5" />
            <span>Read-Only ({staff.designation})</span>
          </span>
        )}
      </div>

      {feedback && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2.5 text-xs font-medium text-emerald-900">
          {feedback}
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Admission No or Name..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
          />
        </div>

        <select
          aria-label="Filter by academic department"
          disabled={Boolean(scopedDept)}
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="px-3 py-2 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg font-medium disabled:opacity-70"
        >
          <option value="ALL">All Academic Departments</option>
          {departments.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by registration status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg font-medium"
        >
          <option value="ALL">All Registration Statuses</option>
          <option value="AWAITING_APPROVAL">Awaiting Approval</option>
          <option value="APPROVED">Approved</option>
          <option value="FLAGGED_HOLD">Flagged / Hold</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>

      {/* Registrations List */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-8 text-center text-xs text-slate-500">
            No registration submissions match the active filters.
          </div>
        ) : (
          filtered.map((reg) => (
            <section
              key={reg.id}
              className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E8F0] pb-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono-code font-bold text-[#0F294A]">
                      {reg.admissionNumber}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-bold text-[#0F172A] text-sm">{reg.studentName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-500">{reg.department}</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    {reg.programme} · {reg.termLabel} ({reg.studyMode})
                  </p>
                </div>

                <div className="text-right text-xs">
                  <p
                    className={`font-bold ${
                      reg.status === "APPROVED"
                        ? "text-[#15803D]"
                        : reg.status === "AWAITING_APPROVAL"
                        ? "text-[#D97706]"
                        : "text-[#DC2626]"
                    }`}
                  >
                    {reg.status.replace("_", " ")}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Prerequisites: {reg.prerequisitesMet ? "Verified" : "Missing"} · Campus Reported:{" "}
                    {reg.reportedOnCampus ? "Yes" : "No"}
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-slate-600 font-semibold">
                      <th className="py-2 px-3">Unit Code</th>
                      <th className="py-2 px-3">Module Title</th>
                      <th className="py-2 px-3">Type</th>
                      <th className="py-2 px-3">Category</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reg.units.map((u) => (
                      <tr key={u.code} className="border-b border-[#E2E8F0] last:border-b-0">
                        <td className="py-2 px-3 font-mono-code font-bold text-[#0F294A]">
                          {u.code}
                        </td>
                        <td className="py-2 px-3 text-slate-800">{u.title}</td>
                        <td className="py-2 px-3 text-slate-600">{u.type}</td>
                        <td className="py-2 px-3 font-semibold text-slate-700">
                          {u.core ? "Core" : "Elective"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {reg.reviewerNote && (
                <p className="text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  <strong>Reviewer Hold Note:</strong> {reg.reviewerNote}
                </p>
              )}

              {canApprove && (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2E8F0]">
                  <input
                    type="text"
                    value={noteMap[reg.id] || ""}
                    onChange={(e) =>
                      setNoteMap((prev) => ({ ...prev, [reg.id]: e.target.value }))
                    }
                    placeholder="Optional HoD / Registrar verification or hold remark..."
                    className="flex-1 min-w-[220px] px-3 py-1.5 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
                  />

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleAction(reg, "APPROVED")}
                      className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-md inline-flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAction(reg, "FLAGGED_HOLD")}
                      className="px-3.5 py-1.5 text-xs font-semibold text-[#D97706] border border-amber-300 hover:bg-amber-50 rounded-md inline-flex items-center gap-1 cursor-pointer"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Flag Hold</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAction(reg, "REJECTED")}
                      className="px-3.5 py-1.5 text-xs font-semibold text-[#DC2626] border border-red-200 hover:bg-red-50 rounded-md inline-flex items-center gap-1 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                  </div>
                </div>
              )}
            </section>
          ))
        )}
      </div>
    </div>
  );
};
