import React, { useMemo, useState } from "react";
import { Award, CheckCircle2, Lock, ShieldAlert } from "lucide-react";
import { StaffAccount, TermRegistrationRecord } from "../../../types/admin";
import { LedgerEntry, StudentAccount } from "../../../types/finance";
import { computeStudentLedgerSummary, formatKes } from "../../../data/mockTvetData";

interface AcademicsExamClearanceViewProps {
  staff: StaffAccount;
  students: StudentAccount[];
  ledgerEntries: LedgerEntry[];
  registrations: TermRegistrationRecord[];
  clearanceThreshold: number;
  onManualExamOverride: (studentId: string, reason: string) => { ok: boolean; error?: string };
}

export const AcademicsExamClearanceView: React.FC<
  AcademicsExamClearanceViewProps
> = ({
  staff,
  students,
  ledgerEntries,
  registrations,
  clearanceThreshold,
  onManualExamOverride,
}) => {
  const canOverride = staff.permissions.includes("OVERRIDE_EXAM_CLEARANCE");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [overrideTargetId, setOverrideTargetId] = useState<string | null>(null);
  const [overrideReason, setOverrideReason] = useState("");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const matrixRows = useMemo(() => {
    return students.map((stu) => {
      const fin = computeStudentLedgerSummary(stu, ledgerEntries, clearanceThreshold);
      const reg = registrations.find((r) => r.studentId === stu.id);
      const academicCleared = reg ? reg.status === "APPROVED" : stu.registeredUnits.length > 0;
      const financeCleared = fin.isExamCardUnlocked;

      const combinedStatus: "CLEARED" | "FINANCIAL_HOLD" | "ACADEMIC_HOLD" =
        academicCleared && financeCleared
          ? "CLEARED"
          : !financeCleared
          ? "FINANCIAL_HOLD"
          : "ACADEMIC_HOLD";

      return {
        student: stu,
        fin,
        reg,
        academicCleared,
        financeCleared,
        combinedStatus,
      };
    });
  }, [students, ledgerEntries, registrations, clearanceThreshold]);

  const filtered = matrixRows.filter((row) =>
    statusFilter === "ALL" ? true : row.combinedStatus === statusFilter
  );

  const clearedCount = matrixRows.filter((r) => r.combinedStatus === "CLEARED").length;
  const finHoldCount = matrixRows.filter((r) => r.combinedStatus === "FINANCIAL_HOLD").length;
  const acadHoldCount = matrixRows.filter((r) => r.combinedStatus === "ACADEMIC_HOLD").length;

  const handleSubmitOverride = (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideTargetId) return;
    setFeedback(null);
    const res = onManualExamOverride(overrideTargetId, overrideReason);
    if (!res.ok) {
      setFeedback({ type: "error", text: res.error || "Override denied." });
      return;
    }
    setFeedback({
      type: "success",
      text: "Special Exam Card Clearance Override authorized and permanently logged.",
    });
    setOverrideTargetId(null);
    setOverrideReason("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0F294A]">
            Examination Card Clearance Matrix
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Real-time cross-verification combining Academic Unit Registration with Finance Fee Threshold ({clearanceThreshold}% minimum).
          </p>
        </div>

        <select
          aria-label="Filter clearance status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-xs bg-white border border-[#E2E8F0] rounded-lg font-medium"
        >
          <option value="ALL">All Candidates ({matrixRows.length})</option>
          <option value="CLEARED">Cleared for Exam Card ({clearedCount})</option>
          <option value="FINANCIAL_HOLD">Financial Hold ({finHoldCount})</option>
          <option value="ACADEMIC_HOLD">Academic Hold ({acadHoldCount})</option>
        </select>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-500">Cleared for Exam Card</p>
          <p className="text-2xl font-bold tabular-kes text-[#15803D] mt-1">{clearedCount}</p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-500">Financial Hold (&lt;{clearanceThreshold}%)</p>
          <p className="text-2xl font-bold tabular-kes text-[#DC2626] mt-1">{finHoldCount}</p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-500">Academic Hold (Units Pending)</p>
          <p className="text-2xl font-bold tabular-kes text-[#D97706] mt-1">{acadHoldCount}</p>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-lg px-4 py-3 text-xs font-medium border ${
            feedback.type === "error"
              ? "bg-red-50 border-red-200 text-red-900"
              : "bg-emerald-50 border-emerald-200 text-emerald-900"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {overrideTargetId && canOverride && (
        <form
          onSubmit={handleSubmitOverride}
          className="bg-amber-50 border border-amber-300 rounded-xl p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-[#0F294A] inline-flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-[#D97706]" />
              <span>Authorize Logged Special Exam Clearance Override</span>
            </p>
            <button
              type="button"
              onClick={() => setOverrideTargetId(null)}
              className="text-xs font-semibold text-slate-600 cursor-pointer"
            >
              Cancel
            </button>
          </div>
          <div className="flex flex-wrap gap-3">
            <input
              type="text"
              value={overrideReason}
              onChange={(e) => setOverrideReason(e.target.value)}
              placeholder="Document official reason (e.g., Pending NG-CDF cheque ref #8821 approved by Registrar)..."
              className="flex-1 min-w-[260px] px-3 py-2 text-xs bg-white border border-[#E2E8F0] rounded-lg"
              required
            />
            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold text-white bg-[#0F294A] rounded-lg cursor-pointer"
            >
              Confirm Override &amp; Unlock Card
            </button>
          </div>
        </form>
      )}

      <section className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Candidate</th>
                <th className="py-3 px-3">Academic Units</th>
                <th className="py-3 px-3 text-right">Fee Paid (%)</th>
                <th className="py-3 px-3 text-right">Net Balance</th>
                <th className="py-3 px-3">Combined Status</th>
                <th className="py-3 px-4 text-right">Override</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={row.student.id} className="border-b border-[#E2E8F0] last:border-b-0">
                  <td className="py-3 px-4">
                    <p className="font-semibold text-[#0F172A]">{row.student.fullName}</p>
                    <p className="font-mono-code text-[11px] text-[#0F294A]">
                      {row.student.admissionNumber} · {row.student.examBody}
                    </p>
                  </td>
                  <td className="py-3 px-3 text-xs">
                    <span
                      className={`font-semibold ${
                        row.academicCleared ? "text-[#15803D]" : "text-[#D97706]"
                      }`}
                    >
                      {row.academicCleared
                        ? `Approved (${row.student.registeredUnits.length} units)`
                        : row.reg
                        ? row.reg.status.replace("_", " ")
                        : "Units Pending"}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right tabular-kes font-semibold">
                    {row.fin.paidPercentage.toFixed(1)}%
                  </td>
                  <td
                    className={`py-3 px-3 text-right tabular-kes font-bold ${
                      row.fin.netBalance > 0 ? "text-[#DC2626]" : "text-[#15803D]"
                    }`}
                  >
                    KES {formatKes(row.fin.netBalance)}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    {row.combinedStatus === "CLEARED" ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#15803D]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>
                          {row.student.clearanceOverride?.enabled
                            ? "Override Cleared"
                            : "Cleared for Exam Card"}
                        </span>
                      </span>
                    ) : row.combinedStatus === "FINANCIAL_HOLD" ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#DC2626]">
                        <Lock className="w-3.5 h-3.5" />
                        <span>Financial Hold</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#D97706]">
                        <Award className="w-3.5 h-3.5" />
                        <span>Academic Hold</span>
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    {canOverride &&
                    row.combinedStatus === "FINANCIAL_HOLD" &&
                    !row.student.clearanceOverride?.enabled ? (
                      <button
                        type="button"
                        onClick={() => setOverrideTargetId(row.student.id)}
                        className="px-3 py-1.5 text-xs font-semibold text-[#0F294A] border border-[#E2E8F0] hover:bg-slate-100 rounded-md cursor-pointer"
                      >
                        Special Override
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
