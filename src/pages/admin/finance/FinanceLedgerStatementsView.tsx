import React, { useMemo, useState } from "react";
import { Search, ShieldAlert } from "lucide-react";
import { LedgerEntry, StudentAccount, UserRole } from "../../../types/finance";
import { computeStudentLedgerSummary, formatKes } from "../../../data/mockTvetData";
import {
  BursaryBatchPostingView,
  BursarySource,
} from "../../../components/admin/BursaryBatchPostingView";

interface FinanceLedgerStatementsViewProps {
  role: UserRole;
  students: StudentAccount[];
  ledgerEntries: LedgerEntry[];
  clearanceThreshold: number;
  onPostBursaryBatch: (params: {
    source: BursarySource;
    eftReference: string;
    descriptionNote: string;
    allocations: Array<{ studentId: string; amount: number }>;
  }) => { ok: boolean; count?: number; total?: number; error?: string };
  onIssueCreditNoteOrReversal: (params: {
    entryId: string;
    mode: "CREDIT_NOTE" | "REVERSAL";
    reasonCode: string;
    supervisorName: string;
  }) => { ok: boolean; error?: string };
}

export const FinanceLedgerStatementsView: React.FC<
  FinanceLedgerStatementsViewProps
> = ({
  role,
  students,
  ledgerEntries,
  clearanceThreshold,
  onPostBursaryBatch,
  onIssueCreditNoteOrReversal,
}) => {
  const [subTab, setSubTab] = useState<"student-ledger" | "bursary-batch">(
    "student-ledger"
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState(students[0]?.id || "");
  const [adjustEntryId, setAdjustEntryId] = useState<string | null>(null);
  const [adjustMode, setAdjustMode] = useState<"CREDIT_NOTE" | "REVERSAL">("CREDIT_NOTE");
  const [reasonCode, setReasonCode] = useState("");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const canReverse = role === "senior_bursar";

  const matchedStudents = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.admissionNumber.toLowerCase().includes(q) ||
        s.fullName.toLowerCase().includes(q) ||
        s.courseTitle.toLowerCase().includes(q)
    );
  }, [students, searchTerm]);

  const activeStudent =
    students.find((s) => s.id === selectedStudentId) || matchedStudents[0] || students[0];

  const summary = useMemo(
    () =>
      activeStudent
        ? computeStudentLedgerSummary(activeStudent, ledgerEntries, clearanceThreshold)
        : null,
    [activeStudent, ledgerEntries, clearanceThreshold]
  );

  const handleConfirmAdjustment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustEntryId) return;
    setFeedback(null);
    const res = onIssueCreditNoteOrReversal({
      entryId: adjustEntryId,
      mode: adjustMode,
      reasonCode: reasonCode.trim() || "Bursar Ledger Correction",
      supervisorName: "Senior Bursar",
    });
    if (!res.ok) {
      setFeedback({ type: "error", text: res.error || "Adjustment failed." });
      return;
    }
    setFeedback({
      type: "success",
      text: `Posted formal ${adjustMode.replace("_", " ")} to double-entry ledger and audit log.`,
    });
    setAdjustEntryId(null);
    setReasonCode("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0F294A]">
            Fee Statements, Double-Entry Ledger &amp; Bursaries
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Look up any trainee ledger, inspect Kenyan TVET votehead balances, issue Credit Notes / Reversals, or post HELB/NG-CDF batches.
          </p>
        </div>

        <div className="flex items-center gap-1 bg-white border border-[#E2E8F0] rounded-lg p-1">
          <button
            type="button"
            onClick={() => setSubTab("student-ledger")}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md cursor-pointer ${
              subTab === "student-ledger"
                ? "bg-[#0F294A] text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Trainee Ledger Lookup
          </button>
          <button
            type="button"
            onClick={() => setSubTab("bursary-batch")}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md cursor-pointer ${
              subTab === "bursary-batch"
                ? "bg-[#0F294A] text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            HELB &amp; NG-CDF Batch Posting
          </button>
        </div>
      </div>

      {subTab === "bursary-batch" ? (
        <BursaryBatchPostingView
          role={role}
          students={students}
          onPostBursaryBatch={onPostBursaryBatch}
        />
      ) : (
        <div className="space-y-6">
          {/* Student Selector Bar */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by Admission No or Name..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
              />
            </div>

            <select
              aria-label="Select trainee ledger"
              value={activeStudent?.id || ""}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg font-medium"
            >
              {matchedStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.admissionNumber} — {s.fullName} ({s.department})
                </option>
              ))}
            </select>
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

          {activeStudent && summary && (
            <>
              {/* Votehead Breakdown & Balance Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                  <p className="text-xs font-semibold text-slate-500">Total Billed</p>
                  <p className="text-lg font-bold tabular-kes text-[#0F294A] mt-1">
                    KES {formatKes(summary.totalDebits)}
                  </p>
                </div>
                <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                  <p className="text-xs font-semibold text-slate-500">Total Credited</p>
                  <p className="text-lg font-bold tabular-kes text-[#15803D] mt-1">
                    KES {formatKes(summary.totalCredits)}
                  </p>
                </div>
                <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                  <p className="text-xs font-semibold text-slate-500">Net Balance</p>
                  <p
                    className={`text-lg font-bold tabular-kes mt-1 ${
                      summary.netBalance > 0 ? "text-[#DC2626]" : "text-[#15803D]"
                    }`}
                  >
                    KES {formatKes(summary.netBalance)}
                  </p>
                </div>
                <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                  <p className="text-xs font-semibold text-slate-500">Fee Threshold Status</p>
                  <p
                    className={`text-lg font-bold tabular-kes mt-1 ${
                      summary.isExamCardUnlocked ? "text-[#15803D]" : "text-[#D97706]"
                    }`}
                  >
                    {summary.paidPercentage.toFixed(1)}% Paid
                  </p>
                </div>
              </div>

              {/* Votehead Summary Table */}
              <section className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#E2E8F0]">
                  <h2 className="text-sm font-bold text-[#0F294A]">
                    Votehead Allocation — {activeStudent.fullName} ({activeStudent.admissionNumber})
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-semibold text-slate-600">
                        <th className="py-2.5 px-4">Votehead</th>
                        <th className="py-2.5 px-3 text-right">Billed (KES)</th>
                        <th className="py-2.5 px-3 text-right">Paid (KES)</th>
                        <th className="py-2.5 px-4 text-right">Balance (KES)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.voteheadBreakdown.map((v) => (
                        <tr key={v.votehead} className="border-b border-[#E2E8F0] last:border-b-0">
                          <td className="py-2.5 px-4 font-medium text-[#0F172A]">{v.votehead}</td>
                          <td className="py-2.5 px-3 text-right tabular-kes">
                            {formatKes(v.invoiced)}
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-kes text-[#15803D] font-semibold">
                            {formatKes(v.credited)}
                          </td>
                          <td
                            className={`py-2.5 px-4 text-right tabular-kes font-bold ${
                              v.balance > 0 ? "text-[#DC2626]" : "text-[#15803D]"
                            }`}
                          >
                            {formatKes(v.balance)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Adjustment Form */}
              {adjustEntryId && canReverse && (
                <form
                  onSubmit={handleConfirmAdjustment}
                  className="bg-amber-50 border border-amber-300 rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-[#0F294A] inline-flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4 text-[#D97706]" />
                      <span>Issue Compensating Double-Entry Adjustment (Senior Bursar)</span>
                    </p>
                    <button
                      type="button"
                      onClick={() => setAdjustEntryId(null)}
                      className="text-xs font-semibold text-slate-600 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <select
                      value={adjustMode}
                      onChange={(e) =>
                        setAdjustMode(e.target.value as "CREDIT_NOTE" | "REVERSAL")
                      }
                      className="px-3 py-2 bg-white border border-[#E2E8F0] rounded-lg font-medium"
                    >
                      <option value="CREDIT_NOTE">Credit Note (Reduce Billed Fee)</option>
                      <option value="REVERSAL">Reversal (Cancel Posted Receipt)</option>
                    </select>
                    <input
                      type="text"
                      value={reasonCode}
                      onChange={(e) => setReasonCode(e.target.value)}
                      placeholder="Official audit reason (min 5 chars)..."
                      className="sm:col-span-2 px-3 py-2 bg-white border border-[#E2E8F0] rounded-lg"
                      required
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-bold text-white bg-[#0F294A] rounded-lg cursor-pointer"
                    >
                      Post Adjustment to Ledger
                    </button>
                  </div>
                </form>
              )}

              {/* Itemized Double-Entry Ledger */}
              <section className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#E2E8F0]">
                  <h2 className="text-sm font-bold text-[#0F294A]">
                    Itemized Double-Entry Ledger (Append-Only)
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-semibold text-slate-600">
                        <th className="py-2.5 px-4">Date</th>
                        <th className="py-2.5 px-3">Serial / Ref</th>
                        <th className="py-2.5 px-3">Description</th>
                        <th className="py-2.5 px-3 text-right">Debit (KES)</th>
                        <th className="py-2.5 px-3 text-right">Credit (KES)</th>
                        <th className="py-2.5 px-3 text-right">Balance (KES)</th>
                        {canReverse && <th className="py-2.5 px-4 text-right">Adjust</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {summary.entriesWithRunningBalance.map((row) => (
                        <tr
                          key={row.id}
                          className="border-b border-[#E2E8F0] last:border-b-0"
                        >
                          <td className="py-2.5 px-4 whitespace-nowrap tabular-kes text-slate-600">
                            {new Date(row.createdAt).toLocaleDateString("en-KE", {
                              day: "2-digit",
                              month: "short",
                            })}
                          </td>
                          <td className="py-2.5 px-3 font-mono-code font-semibold text-[#0F294A]">
                            {row.mpesaReceiptNumber || row.serialNo}
                          </td>
                          <td className="py-2.5 px-3 text-slate-700">{row.description}</td>
                          <td className="py-2.5 px-3 text-right tabular-kes">
                            {row.debitAmount > 0 ? formatKes(row.debitAmount) : "—"}
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-kes text-[#15803D] font-semibold">
                            {row.creditAmount > 0 ? formatKes(row.creditAmount) : "—"}
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-kes font-bold text-[#0F294A]">
                            {formatKes(row.runningBalance)}
                          </td>
                          {canReverse && (
                            <td className="py-2.5 px-4 text-right whitespace-nowrap">
                              {!row.reversalOfEntryId && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAdjustEntryId(row.id);
                                    setAdjustMode(
                                      row.debitAmount > 0 ? "CREDIT_NOTE" : "REVERSAL"
                                    );
                                  }}
                                  className="px-2.5 py-1 text-[11px] font-semibold text-[#0F294A] border border-[#E2E8F0] hover:bg-slate-100 rounded cursor-pointer"
                                >
                                  Adjust
                                </button>
                              )}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </div>
      )}
    </div>
  );
};
