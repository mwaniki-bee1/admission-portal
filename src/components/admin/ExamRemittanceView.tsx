import React, { useState } from "react";
import { ShieldAlert, RotateCcw, CheckCircle2, AlertTriangle } from "lucide-react";
import {
  ExamSeries,
  LedgerEntry,
  StudentAccount,
  UserRole,
} from "../../types/finance";
import { computeStudentLedgerSummary, formatKes } from "../../data/mockTvetData";

interface ExamRemittanceViewProps {
  role: UserRole;
  students: StudentAccount[];
  ledgerEntries: LedgerEntry[];
  clearanceThreshold: number;
  onManualExamOverride: (studentId: string, reason: string) => { ok: boolean; error?: string };
  onIssueCreditNoteOrReversal: (params: {
    entryId: string;
    mode: "CREDIT_NOTE" | "REVERSAL";
    reasonCode: string;
    supervisorName: string;
  }) => { ok: boolean; error?: string };
}

const SERIES_OPTIONS: Array<"ALL" | ExamSeries> = [
  "ALL",
  "March/April",
  "July/August",
  "November/December",
];

export const ExamRemittanceView: React.FC<ExamRemittanceViewProps> = ({
  role,
  students,
  ledgerEntries,
  clearanceThreshold,
  onManualExamOverride,
  onIssueCreditNoteOrReversal,
}) => {
  const isSeniorBursar = role === "senior_bursar";

  const [seriesFilter, setSeriesFilter] = useState<"ALL" | ExamSeries>("ALL");
  const [overrideStudent, setOverrideStudent] = useState<StudentAccount | null>(null);
  const [overrideReason, setOverrideReason] = useState("");

  const [reversalStudentId, setReversalStudentId] = useState<string>(students[0]?.id || "");
  const [selectedEntryId, setSelectedEntryId] = useState<string>("");
  const [reversalMode, setReversalMode] = useState<"CREDIT_NOTE" | "REVERSAL">("CREDIT_NOTE");
  const [reasonCode, setReasonCode] = useState("OVERPAYMENT_ADJUSTMENT");
  const [supervisorName, setSupervisorName] = useState("CPA Samuel Kiprotich (Senior Bursar)");

  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const filteredStudents = students.filter(
    (s) => seriesFilter === "ALL" || s.examSeries === seriesFilter
  );

  const rows = filteredStudents.map((s) => ({
    student: s,
    summary: computeStudentLedgerSummary(s, ledgerEntries, clearanceThreshold),
  }));

  const totalExamBilled = rows.reduce((sum, r) => sum + r.summary.examFeeBilled, 0);
  const totalExamCollected = rows.reduce((sum, r) => sum + r.summary.examFeePaid, 0);
  const clearedCount = rows.filter((r) => r.summary.isExamCardUnlocked).length;

  const studentEntries = ledgerEntries.filter(
    (e) => e.studentId === reversalStudentId && !e.reversalOfEntryId
  );

  const handleOverrideSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideStudent) return;
    setFeedback(null);
    const res = onManualExamOverride(overrideStudent.id, overrideReason.trim());
    if (!res.ok) {
      setFeedback({ type: "error", text: res.error || "Override failed." });
      return;
    }
    setFeedback({
      type: "success",
      text: `Manual Exam Card Override granted for ${overrideStudent.admissionNumber} and logged to audit trail.`,
    });
    setOverrideStudent(null);
    setOverrideReason("");
  };

  const handleReversalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const targetId = selectedEntryId || studentEntries[0]?.id;
    if (!targetId) {
      setFeedback({ type: "error", text: "Select a posted ledger entry to adjust." });
      return;
    }
    const res = onIssueCreditNoteOrReversal({
      entryId: targetId,
      mode: reversalMode,
      reasonCode,
      supervisorName: supervisorName.trim(),
    });
    if (!res.ok) {
      setFeedback({ type: "error", text: res.error || "Could not post adjustment." });
      return;
    }
    setFeedback({
      type: "success",
      text: `Posted formal ${reversalMode.replace("_", " ")} entry without mutating original ledger record.`,
    });
    setSelectedEntryId("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0F294A]">
            TVET CDACC &amp; KNEC Exam Remittance &amp; Clearance
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Monitor exam fee collections per assessment series, grant bursar exam overrides, or post formal reversals.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-white border border-[#E2E8F0] rounded-lg">
          {SERIES_OPTIONS.map((series) => (
            <button
              key={series}
              type="button"
              onClick={() => setSeriesFilter(series)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                seriesFilter === series
                  ? "bg-[#0F294A] text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {series === "ALL" ? "All Series" : series}
            </button>
          ))}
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

      {/* Remittance Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <p className="text-xs font-semibold text-slate-500">Exam Fees Billed (Series)</p>
          <p className="text-2xl font-bold tabular-kes text-[#0F294A] mt-1">
            KES {formatKes(totalExamBilled)}
          </p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <p className="text-xs font-semibold text-slate-500">Exam Fees Collected for Remittance</p>
          <p className="text-2xl font-bold tabular-kes text-[#15803D] mt-1">
            KES {formatKes(totalExamCollected)}
          </p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <p className="text-xs font-semibold text-slate-500">Cleared Candidates</p>
          <p className="text-2xl font-bold tabular-kes text-[#0F294A] mt-1">
            {clearedCount} / {rows.length}
          </p>
        </div>
      </div>

      {/* Override Inline Dialog */}
      {overrideStudent && isSeniorBursar && (
        <form
          onSubmit={handleOverrideSubmit}
          className="bg-amber-50 border border-amber-300 rounded-xl p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0F294A] inline-flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-[#D97706]" />
              <span>
                Manual Exam Card Override — {overrideStudent.admissionNumber} ({overrideStudent.fullName})
              </span>
            </h2>
            <button
              type="button"
              onClick={() => setOverrideStudent(null)}
              className="text-xs font-semibold text-slate-600 cursor-pointer"
            >
              Cancel
            </button>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={overrideReason}
              onChange={(e) => setOverrideReason(e.target.value)}
              placeholder="Document official reason (e.g., Pending NG-CDF confirmation letter #441)"
              className="flex-1 px-3.5 py-2 text-xs bg-white border border-amber-300 rounded-lg"
              required
              minLength={8}
              maxLength={200}
            />
            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold text-white bg-[#D97706] hover:bg-[#B45309] rounded-lg cursor-pointer"
            >
              Grant Override &amp; Log Audit
            </button>
          </div>
        </form>
      )}

      {/* Candidate Clearance Table */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Candidate</th>
                <th className="py-3 px-3">Exam Body &amp; Series</th>
                <th className="py-3 px-3 text-right">Exam Votehead Paid</th>
                <th className="py-3 px-3 text-right">Overall % Paid</th>
                <th className="py-3 px-3">Clearance Status</th>
                <th className="py-3 px-4 text-right">Bursar Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ student, summary }) => (
                <tr key={student.id} className="border-b border-[#E2E8F0] last:border-b-0">
                  <td className="py-3 px-4">
                    <p className="font-semibold text-[#0F172A]">{student.fullName}</p>
                    <p className="font-mono-code text-[11px] text-[#0F294A]">
                      {student.admissionNumber} · {student.department}
                    </p>
                  </td>
                  <td className="py-3 px-3 text-slate-700">
                    <p className="font-medium">{student.examBody}</p>
                    <p className="text-[11px] text-slate-500">{student.examSeries}</p>
                  </td>
                  <td className="py-3 px-3 text-right tabular-kes text-slate-700 whitespace-nowrap">
                    KES {formatKes(summary.examFeePaid)} / {formatKes(summary.examFeeBilled)}
                  </td>
                  <td className="py-3 px-3 text-right font-bold tabular-kes whitespace-nowrap">
                    {summary.paidPercentage.toFixed(1)}%
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    {summary.isExamCardUnlocked ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#15803D]">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{summary.isOverrideCleared ? "Override Cleared" : "Cleared"}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#DC2626]">
                        <AlertTriangle className="w-4 h-4" />
                        <span>Hold (KES {formatKes(summary.shortfallToUnlock)})</span>
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    {!summary.isExamCardUnlocked && isSeniorBursar ? (
                      <button
                        type="button"
                        onClick={() => setOverrideStudent(student)}
                        className="px-3 py-1.5 text-xs font-semibold text-[#D97706] border border-amber-300 hover:bg-amber-50 rounded-md cursor-pointer"
                      >
                        Grant Override
                      </button>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Formal Credit Note / Reversal Workflow (Append-Only Ledger Integrity) */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#0F294A] inline-flex items-center gap-1.5">
              <RotateCcw className="w-4 h-4" />
              <span>Issue Credit Note or Entry Reversal (Immutable Append-Only)</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Posted receipts and invoices can never be edited or deleted. Corrections require a formal compensating entry and Senior Bursar approval.
            </p>
          </div>
          {!isSeniorBursar && (
            <span className="text-xs font-semibold text-[#D97706]">
              Senior Bursar Role Required to Authorize
            </span>
          )}
        </div>

        <form onSubmit={handleReversalSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Student</label>
            <select
              value={reversalStudentId}
              onChange={(e) => {
                setReversalStudentId(e.target.value);
                setSelectedEntryId("");
              }}
              className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.admissionNumber} — {s.fullName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-600 mb-1">Original Posted Entry</label>
            <select
              value={selectedEntryId || studentEntries[0]?.id || ""}
              onChange={(e) => setSelectedEntryId(e.target.value)}
              className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
            >
              {studentEntries.map((ent) => (
                <option key={ent.id} value={ent.id}>
                  {ent.serialNo} ({ent.type}) — KES {formatKes(ent.amount)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-600 mb-1">Adjustment Type &amp; Reason</label>
            <div className="flex gap-2">
              <select
                value={reversalMode}
                onChange={(e) => setReversalMode(e.target.value as "CREDIT_NOTE" | "REVERSAL")}
                className="w-1/2 px-2 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
              >
                <option value="CREDIT_NOTE">Credit Note</option>
                <option value="REVERSAL">Reversal</option>
              </select>
              <select
                value={reasonCode}
                onChange={(e) => setReasonCode(e.target.value)}
                className="w-1/2 px-2 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
              >
                <option value="DUPLICATE_POSTING">Duplicate Posting</option>
                <option value="WRONG_STUDENT_ALLOCATION">Wrong Student</option>
                <option value="OVERPAYMENT_ADJUSTMENT">Fee Waiver / Adjustment</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-600 mb-1">Supervisor Approval</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={supervisorName}
                onChange={(e) => setSupervisorName(e.target.value)}
                disabled={!isSeniorBursar}
                className="flex-1 px-2.5 py-2 border border-[#E2E8F0] rounded-lg disabled:bg-slate-100"
                required
              />
              <button
                type="submit"
                disabled={!isSeniorBursar}
                className="px-3.5 py-2 font-bold text-white bg-[#0F294A] hover:bg-[#173B6B] rounded-lg cursor-pointer disabled:opacity-50"
              >
                Post
              </button>
            </div>
          </div>
        </form>
      </section>
    </div>
  );
};
