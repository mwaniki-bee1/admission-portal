import React, { useState } from "react";
import { Search, CheckCircle2, XCircle, Lock } from "lucide-react";
import {
  ManualPaymentSubmission,
  StudentAccount,
  SuspenseTransaction,
  UserRole,
} from "../../types/finance";
import { formatKes } from "../../data/mockTvetData";

interface SuspenseReconciliationViewProps {
  role: UserRole;
  students: StudentAccount[];
  suspenseItems: SuspenseTransaction[];
  manualSubmissions: ManualPaymentSubmission[];
  onMatchSuspense: (suspenseId: string, studentId: string) => { ok: boolean; error?: string };
  onReviewManualSubmission: (
    submissionId: string,
    decision: "POSTED" | "REJECTED"
  ) => { ok: boolean; error?: string };
}

export const SuspenseReconciliationView: React.FC<SuspenseReconciliationViewProps> = ({
  role,
  students,
  suspenseItems,
  manualSubmissions,
  onMatchSuspense,
  onReviewManualSubmission,
}) => {
  const canReconcile = role === "cashier" || role === "senior_bursar";

  const [selectedStudentMap, setSelectedStudentMap] = useState<Record<string, string>>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const unallocated = suspenseItems.filter((s) => s.status === "UNALLOCATED");
  const matched = suspenseItems.filter((s) => s.status === "MATCHED");
  const pendingManual = manualSubmissions.filter((m) => m.status === "PENDING_VERIFICATION");

  const filteredStudents = students.filter((s) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      s.admissionNumber.toLowerCase().includes(q) ||
      s.fullName.toLowerCase().includes(q) ||
      s.phone.includes(q)
    );
  });

  const handleMatch = (suspenseId: string) => {
    setFeedback(null);
    const targetStudentId = selectedStudentMap[suspenseId] || filteredStudents[0]?.id;
    if (!targetStudentId) {
      setFeedback({ type: "error", text: "Select a matching student account first." });
      return;
    }
    const res = onMatchSuspense(suspenseId, targetStudentId);
    if (!res.ok) {
      setFeedback({ type: "error", text: res.error || "Could not match suspense item." });
      return;
    }
    const stu = students.find((s) => s.id === targetStudentId);
    setFeedback({
      type: "success",
      text: `Posted suspense payment to ${stu?.admissionNumber || targetStudentId} and recorded audit log.`,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0F294A]">
            Suspense Account &amp; Payment Reconciliation
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Match unallocated M-Pesa / bank transactions (mistyped admission numbers or phone refs) to verified student ledgers.
          </p>
        </div>

        {!canReconcile && (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 bg-slate-100 border border-[#E2E8F0] rounded-lg px-3 py-2">
            <Lock className="w-3.5 h-3.5" />
            <span>Read-Only ({role.replace("_", " ")})</span>
          </span>
        )}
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

      {/* Search Students Helper */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter candidate list by Admission No, Name, or Phone..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#0F294A]"
          />
        </div>
        <p className="text-xs text-slate-500 tabular-kes">
          {unallocated.length} unallocated M-Pesa item(s) · {pendingManual.length} pending deposit slip(s)
        </p>
      </div>

      {/* 1. Unallocated M-Pesa Suspense Queue */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0]">
          <h2 className="text-sm font-bold text-[#0F294A]">
            Unallocated M-Pesa &amp; Bank Suspense Queue
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">M-Pesa Ref</th>
                <th className="py-3 px-3">Payer &amp; Phone</th>
                <th className="py-3 px-3">Entered Ref</th>
                <th className="py-3 px-3 text-right">Amount (KES)</th>
                <th className="py-3 px-3">Match Student Account</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {unallocated.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    All suspense payments have been matched to student ledgers.
                  </td>
                </tr>
              ) : (
                unallocated.map((item) => {
                  const defaultMatch =
                    students.find((s) => s.phone === item.payerPhone)?.id ||
                    filteredStudents[0]?.id ||
                    "";
                  const selectedId = selectedStudentMap[item.id] ?? defaultMatch;

                  return (
                    <tr key={item.id} className="border-b border-[#E2E8F0] last:border-b-0">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <p className="font-mono-code font-bold text-[#0F294A]">
                          {item.mpesaReceiptNumber}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {new Date(item.receivedAt).toLocaleDateString("en-KE", {
                            day: "2-digit",
                            month: "short",
                          })}
                        </p>
                      </td>
                      <td className="py-3 px-3">
                        <p className="font-medium text-[#0F172A]">{item.payerName}</p>
                        <p className="font-mono-code text-[11px] text-slate-500">
                          {item.payerPhone}
                        </p>
                      </td>
                      <td className="py-3 px-3 font-mono-code text-[#D97706] font-semibold">
                        {item.enteredAccountRef}
                      </td>
                      <td className="py-3 px-3 text-right font-bold tabular-kes text-[#15803D] whitespace-nowrap">
                        KES {formatKes(item.amount)}
                      </td>
                      <td className="py-3 px-3 min-w-[230px]">
                        <select
                          aria-label={`Select student for ${item.mpesaReceiptNumber}`}
                          disabled={!canReconcile}
                          value={selectedId}
                          onChange={(e) =>
                            setSelectedStudentMap((prev) => ({
                              ...prev,
                              [item.id]: e.target.value,
                            }))
                          }
                          className="w-full px-2.5 py-1.5 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
                        >
                          {filteredStudents.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.admissionNumber} — {s.fullName}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={!canReconcile || !selectedId}
                          onClick={() => handleMatch(item.id)}
                          className="px-3.5 py-2 text-xs font-bold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg cursor-pointer disabled:opacity-50"
                        >
                          Match &amp; Post
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 2. Pending Manual Bank Deposit & eCitizen Verifications */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0]">
          <h2 className="text-sm font-bold text-[#0F294A]">
            Bank Deposit Slips &amp; eCitizen Paybill Verifications
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Reference</th>
                <th className="py-3 px-3">Student</th>
                <th className="py-3 px-3">Bank / Channel</th>
                <th className="py-3 px-3 text-right">Amount (KES)</th>
                <th className="py-3 px-4 text-right">Verification</th>
              </tr>
            </thead>
            <tbody>
              {pendingManual.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-500">
                    No pending bank deposit slips or eCitizen references.
                  </td>
                </tr>
              ) : (
                pendingManual.map((sub) => (
                  <tr key={sub.id} className="border-b border-[#E2E8F0] last:border-b-0">
                    <td className="py-3 px-4 font-mono-code font-bold text-[#0F294A]">
                      {sub.reference}
                    </td>
                    <td className="py-3 px-3">
                      <p className="font-medium text-[#0F172A]">{sub.studentName}</p>
                      <p className="font-mono-code text-[11px] text-slate-500">
                        {sub.admissionNumber}
                      </p>
                    </td>
                    <td className="py-3 px-3 text-slate-700">
                      <p>{sub.channel}</p>
                      <p className="text-[11px] text-slate-500">{sub.bankOrAgency}</p>
                    </td>
                    <td className="py-3 px-3 text-right font-bold tabular-kes text-[#0F294A]">
                      KES {formatKes(sub.amount)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          disabled={!canReconcile}
                          onClick={() => onReviewManualSubmission(sub.id, "POSTED")}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-md inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Verify &amp; Post</span>
                        </button>
                        <button
                          type="button"
                          disabled={!canReconcile}
                          onClick={() => onReviewManualSubmission(sub.id, "REJECTED")}
                          className="px-3 py-1.5 text-xs font-semibold text-[#DC2626] border border-red-200 hover:bg-red-50 rounded-md inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Recently Matched Log */}
      {matched.length > 0 && (
        <section className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <h3 className="text-xs font-bold text-slate-600 mb-3">
            Recently Reconciled Suspense Items ({matched.length})
          </h3>
          <div className="space-y-2 text-xs">
            {matched.map((m) => (
              <div
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2 border-b border-[#E2E8F0] last:border-b-0"
              >
                <div>
                  <span className="font-mono-code font-bold text-[#15803D]">
                    {m.mpesaReceiptNumber}
                  </span>{" "}
                  matched to{" "}
                  <span className="font-mono-code font-semibold text-[#0F294A]">
                    {m.matchedAdmissionNumber}
                  </span>
                </div>
                <span className="font-bold tabular-kes">KES {formatKes(m.amount)}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
