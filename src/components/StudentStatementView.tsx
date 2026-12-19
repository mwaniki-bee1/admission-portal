import React, { useState } from "react";
import { Printer, Receipt, AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import {
  LedgerEntry,
  ManualPaymentSubmission,
  StudentAccount,
  StudentLedgerSummary,
} from "../types/finance";
import { formatKes } from "../data/mockTvetData";

interface StudentStatementViewProps {
  student: StudentAccount;
  summary: StudentLedgerSummary;
  manualSubmissions: ManualPaymentSubmission[];
  onOpenPayMpesa: (suggestedAmount?: number) => void;
  onViewReceipt: (entry: LedgerEntry, balanceAfter: number) => void;
}

export const StudentStatementView: React.FC<StudentStatementViewProps> = ({
  student,
  summary,
  manualSubmissions,
  onOpenPayMpesa,
  onViewReceipt,
}) => {
  const [filterType, setFilterType] = useState<"ALL" | "DEBITS" | "CREDITS">("ALL");

  const filteredRows = summary.entriesWithRunningBalance.filter((row) => {
    if (filterType === "DEBITS") return row.debitAmount > 0;
    if (filterType === "CREDITS") return row.creditAmount > 0;
    return true;
  });

  const pendingManuals = manualSubmissions.filter(
    (m) => m.studentId === student.id && m.status === "PENDING_VERIFICATION"
  );

  return (
    <div className="space-y-6">
      {/* Student Identity & Primary Action Header */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-slate-500">
            <span className="font-mono-code text-[#0F294A] font-bold">
              {student.admissionNumber}
            </span>{" "}
            · {student.knqfLevel} · {student.department} · {student.studentType}
          </p>
          <h1 className="text-2xl font-bold text-[#0F172A]">{student.fullName}</h1>
          <p className="text-sm text-slate-600">
            {student.courseTitle} · {student.termLabel} ({student.examBody})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#0F294A] bg-white border border-[#E2E8F0] hover:bg-slate-50 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print Statement</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenPayMpesa(summary.netBalance > 0 ? summary.netBalance : undefined)}
            className="px-4 py-2.5 text-xs sm:text-sm font-bold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg cursor-pointer"
          >
            Pay via M-Pesa
          </button>
        </div>
      </div>

      {/* 4-Column Financial Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <p className="text-xs font-semibold text-slate-500">Total Billed (Debits)</p>
          <p className="text-2xl font-bold text-[#0F294A] tabular-kes mt-1">
            KES {formatKes(summary.totalDebits)}
          </p>
          <p className="text-xs text-slate-500 mt-1">{student.termLabel} Invoices</p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <p className="text-xs font-semibold text-slate-500">Total Paid &amp; Bursaries</p>
          <p className="text-2xl font-bold text-[#15803D] tabular-kes mt-1">
            KES {formatKes(summary.totalCredits)}
          </p>
          <p className="text-xs text-slate-500 mt-1">Verified Ledger Credits</p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <p className="text-xs font-semibold text-slate-500">Remaining Balance</p>
          <p
            className={`text-2xl font-bold tabular-kes mt-1 ${
              summary.netBalance > 0 ? "text-[#DC2626]" : "text-[#15803D]"
            }`}
          >
            KES {formatKes(summary.netBalance)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {summary.netBalance <= 0 ? "Account Cleared" : "Payable before exams"}
          </p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <p className="text-xs font-semibold text-slate-500">Exam Clearance Status</p>
          <div className="flex items-center gap-2 mt-1">
            {summary.isExamCardUnlocked ? (
              <CheckCircle2 className="w-5 h-5 text-[#15803D] shrink-0" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-[#D97706] shrink-0" />
            )}
            <p
              className={`text-xl font-bold tabular-kes ${
                summary.isExamCardUnlocked ? "text-[#15803D]" : "text-[#D97706]"
              }`}
            >
              {summary.paidPercentage.toFixed(1)}% Paid
            </p>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {summary.isOverrideCleared
              ? "Bursar Manual Override Active"
              : summary.isFinanciallyCleared
              ? `Meets ${summary.clearanceThreshold}% threshold`
              : `Requires ${summary.clearanceThreshold}% (KES ${formatKes(summary.shortfallToUnlock)} short)`}
          </p>
        </div>
      </div>

      {/* Pending Manual Deposit Verification Notice */}
      {pendingManuals.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#D97706]">
            <Clock className="w-4 h-4" />
            <span>Pending Cashier Verification ({pendingManuals.length})</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-slate-700">
            {pendingManuals.map((m) => (
              <div
                key={m.id}
                className="bg-white border border-amber-200 rounded-lg px-3 py-2 flex items-center justify-between"
              >
                <div>
                  <span className="font-mono-code font-bold text-[#0F294A]">{m.reference}</span>
                  <span className="text-slate-500"> · {m.channel}</span>
                </div>
                <span className="font-bold tabular-kes text-[#D97706]">
                  KES {formatKes(m.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Votehead Breakdown & Double-Entry Statement */}
      <div className="grid grid-cols-1 xl:grid-cols-[380px_1fr] gap-6 items-start">
        {/* Votehead Fee Breakdown */}
        <section className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2E8F0]">
            <h2 className="text-sm font-bold text-[#0F294A]">Term Votehead Breakdown</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Kenyan TVET votehead allocation for {student.termLabel}
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Votehead</th>
                  <th className="py-2.5 px-3 text-right">Billed</th>
                  <th className="py-2.5 px-4 text-right">Balance</th>
                </tr>
              </thead>
              <tbody>
                {summary.voteheadBreakdown.map((vh) => (
                  <tr key={vh.votehead} className="border-b border-[#E2E8F0] last:border-b-0">
                    <td className="py-2.5 px-4 text-[#0F172A] font-medium">{vh.votehead}</td>
                    <td className="py-2.5 px-3 text-right tabular-kes text-slate-600">
                      {formatKes(vh.invoiced)}
                    </td>
                    <td
                      className={`py-2.5 px-4 text-right font-semibold tabular-kes ${
                        vh.balance > 0 ? "text-[#DC2626]" : "text-[#15803D]"
                      }`}
                    >
                      {formatKes(vh.balance)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Append-Only Double-Entry Ledger Table */}
        <section className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#0F294A]">
                Double-Entry Fee Statement (Immutable Ledger)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Balances are calculated live from verified debits, payments, bursaries, and credit notes.
              </p>
            </div>

            <div className="no-print flex items-center gap-1 p-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
              {(["ALL", "DEBITS", "CREDITS"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setFilterType(t)}
                  className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                    filterType === t
                      ? "bg-[#0F294A] text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {t === "ALL" ? "All Entries" : t === "DEBITS" ? "Invoices" : "Credits"}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-3">Serial / M-Pesa Ref</th>
                  <th className="py-3 px-3">Description</th>
                  <th className="py-3 px-3 text-right">Debit (KES)</th>
                  <th className="py-3 px-3 text-right">Credit (KES)</th>
                  <th className="py-3 px-3 text-right">Balance</th>
                  <th className="py-3 px-4 text-right no-print">Receipt</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-500">
                      No ledger entries match the selected filter.
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((row) => {
                    const refCode =
                      row.mpesaReceiptNumber || row.externalReference || row.serialNo;
                    const isCredit = row.creditAmount > 0;
                    return (
                      <tr
                        key={row.id}
                        className="border-b border-[#E2E8F0] last:border-b-0 hover:bg-slate-50/70"
                      >
                        <td className="py-3 px-4 whitespace-nowrap tabular-kes text-slate-600">
                          {new Date(row.createdAt).toLocaleDateString("en-KE", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap font-mono-code font-semibold text-[#0F294A]">
                          {refCode}
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-medium text-[#0F172A]">{row.description}</p>
                          <p className="text-[11px] text-slate-500">
                            {row.type.replace("_", " ")} · {row.channel}
                          </p>
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap tabular-kes text-[#0F172A]">
                          {row.debitAmount > 0 ? formatKes(row.debitAmount) : "—"}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap tabular-kes font-semibold text-[#15803D]">
                          {row.creditAmount > 0 ? formatKes(row.creditAmount) : "—"}
                        </td>
                        <td
                          className={`py-3 px-3 text-right whitespace-nowrap tabular-kes font-bold ${
                            row.runningBalance > 0 ? "text-[#0F294A]" : "text-[#15803D]"
                          }`}
                        >
                          {formatKes(row.runningBalance)}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap no-print">
                          {isCredit ? (
                            <button
                              type="button"
                              onClick={() => onViewReceipt(row, row.runningBalance)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#0F294A] border border-[#E2E8F0] hover:bg-slate-100 rounded-md cursor-pointer"
                            >
                              <Receipt className="w-3.5 h-3.5" />
                              <span>Receipt</span>
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
