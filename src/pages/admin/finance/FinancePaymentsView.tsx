import React, { useMemo, useState } from "react";
import { Printer, Search, CheckCircle2 } from "lucide-react";
import {
  LedgerEntry,
  ManualPaymentSubmission,
  StudentAccount,
  SuspenseTransaction,
  UserRole,
} from "../../../types/finance";
import { computeStudentLedgerSummary, formatKes } from "../../../data/mockTvetData";
import { SuspenseReconciliationView } from "../../../components/admin/SuspenseReconciliationView";

interface FinancePaymentsViewProps {
  role: UserRole;
  students: StudentAccount[];
  ledgerEntries: LedgerEntry[];
  suspenseItems: SuspenseTransaction[];
  manualSubmissions: ManualPaymentSubmission[];
  clearanceThreshold: number;
  onMatchSuspense: (suspenseId: string, studentId: string) => { ok: boolean; error?: string };
  onReviewManualSubmission: (
    submissionId: string,
    decision: "POSTED" | "REJECTED"
  ) => { ok: boolean; error?: string };
  onViewReceipt: (entry: LedgerEntry, student: StudentAccount, balanceAfter: number) => void;
}

export const FinancePaymentsView: React.FC<FinancePaymentsViewProps> = ({
  role,
  students,
  ledgerEntries,
  suspenseItems,
  manualSubmissions,
  clearanceThreshold,
  onMatchSuspense,
  onReviewManualSubmission,
  onViewReceipt,
}) => {
  const [subTab, setSubTab] = useState<"feed" | "reconcile">("feed");
  const [searchQuery, setSearchQuery] = useState("");
  const [channelFilter, setChannelFilter] = useState<string>("ALL");

  const unallocatedCount = suspenseItems.filter((s) => s.status === "UNALLOCATED").length;
  const pendingManualCount = manualSubmissions.filter(
    (m) => m.status === "PENDING_VERIFICATION"
  ).length;

  const confirmedPayments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ledgerEntries
      .filter((e) => e.type === "PAYMENT" || e.type === "BURSARY")
      .filter((e) => (channelFilter === "ALL" ? true : e.channel === channelFilter))
      .filter((e) => {
        if (!q) return true;
        const stu = students.find((s) => s.id === e.studentId);
        return (
          e.admissionNumber.toLowerCase().includes(q) ||
          e.serialNo.toLowerCase().includes(q) ||
          (e.mpesaReceiptNumber || "").toLowerCase().includes(q) ||
          (e.externalReference || "").toLowerCase().includes(q) ||
          (stu?.fullName || "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [ledgerEntries, students, searchQuery, channelFilter]);

  const totalConfirmedKes = confirmedPayments.reduce((s, e) => s + e.amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0F294A]">
            Fee Payments &amp; Reconciliation Feed
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Monitor live M-Pesa STK Push callbacks, verify Bank/eCitizen slips, match suspense receipts, and reprint official KES receipts.
          </p>
        </div>

        <div className="flex items-center gap-1 bg-white border border-[#E2E8F0] rounded-lg p-1">
          <button
            type="button"
            onClick={() => setSubTab("feed")}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer ${
              subTab === "feed"
                ? "bg-[#0F294A] text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Confirmed Receipts ({confirmedPayments.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("reconcile")}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer ${
              subTab === "reconcile"
                ? "bg-[#0F294A] text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Suspense &amp; Pending ({unallocatedCount + pendingManualCount})
          </button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-500">Confirmed Credits (Filtered)</p>
          <p className="text-xl font-bold tabular-kes text-[#15803D] mt-1">
            KES {formatKes(totalConfirmedKes)}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            {confirmedPayments.length} verified payment receipt(s)
          </p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-500">Pending Bank / eCitizen Claims</p>
          <p className="text-xl font-bold tabular-kes text-[#D97706] mt-1">
            {pendingManualCount}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Awaiting Cashier or Senior Bursar verification
          </p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-500">Unallocated M-Pesa Suspense</p>
          <p className="text-xl font-bold tabular-kes text-[#DC2626] mt-1">
            {unallocatedCount}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Mistyped or unmatched Paybill references
          </p>
        </div>
      </div>

      {subTab === "feed" ? (
        <section className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
          <div className="p-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[240px] max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by M-Pesa code, serial no, admission no, or student..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
              />
            </div>

            <select
              aria-label="Filter by payment channel"
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
              className="px-3 py-2 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg font-medium"
            >
              <option value="ALL">All Payment Channels</option>
              <option value="M-Pesa STK">M-Pesa STK</option>
              <option value="M-Pesa Paybill">M-Pesa Paybill</option>
              <option value="Bank Deposit">Bank Deposit</option>
              <option value="eCitizen Paybill">eCitizen Paybill</option>
              <option value="HELB">HELB</option>
              <option value="NG-CDF">NG-CDF</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-3">Receipt / Ref</th>
                  <th className="py-3 px-3">Trainee</th>
                  <th className="py-3 px-3">Channel</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Amount (KES)</th>
                  <th className="py-3 px-4 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody>
                {confirmedPayments.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-500">
                      No confirmed payments match your filter.
                    </td>
                  </tr>
                ) : (
                  confirmedPayments.map((entry) => {
                    const stu = students.find((s) => s.id === entry.studentId);
                    return (
                      <tr
                        key={entry.id}
                        className="border-b border-[#E2E8F0] last:border-b-0 hover:bg-slate-50/70"
                      >
                        <td className="py-3 px-4 whitespace-nowrap tabular-kes text-slate-600">
                          {new Date(entry.createdAt).toLocaleDateString("en-KE", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-mono-code font-bold text-[#0F294A]">
                            {entry.mpesaReceiptNumber || entry.externalReference || entry.serialNo}
                          </p>
                          <p className="font-mono-code text-[11px] text-slate-500">
                            {entry.serialNo}
                          </p>
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-semibold text-[#0F172A]">
                            {stu?.fullName || "KVTC Trainee"}
                          </p>
                          <p className="font-mono-code text-[11px] text-slate-500">
                            {entry.admissionNumber}
                          </p>
                        </td>
                        <td className="py-3 px-3 text-slate-700">{entry.channel}</td>
                        <td className="py-3 px-3">
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D]">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Confirmed</span>
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-bold tabular-kes text-[#15803D] whitespace-nowrap">
                          KES {formatKes(entry.amount)}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {stu && (
                            <button
                              type="button"
                              onClick={() => {
                                const summary = computeStudentLedgerSummary(
                                  stu,
                                  ledgerEntries,
                                  clearanceThreshold
                                );
                                onViewReceipt(entry, stu, summary.netBalance);
                              }}
                              className="px-3 py-1.5 text-xs font-semibold text-[#0F294A] border border-[#E2E8F0] hover:bg-slate-100 rounded-md inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>Print</span>
                            </button>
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
      ) : (
        <SuspenseReconciliationView
          role={role}
          students={students}
          suspenseItems={suspenseItems}
          manualSubmissions={manualSubmissions}
          onMatchSuspense={onMatchSuspense}
          onReviewManualSubmission={onReviewManualSubmission}
        />
      )}
    </div>
  );
};
