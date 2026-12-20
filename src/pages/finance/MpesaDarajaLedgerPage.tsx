import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  CreditCard,
  Filter,
  Plus,
  ReceiptText,
  Search,
  XCircle,
} from "lucide-react";
import { usePortalData } from "../../context/PortalDataContext";
import { formatKsh } from "../../data/seedData";
import { LedgerTransactionRecord } from "../../types/portal";

export const MpesaDarajaLedgerPage: React.FC = () => {
  const {
    students,
    centers,
    transactions,
    canAccessCenter,
    postTransaction,
    billStudentTermFee,
    confirmStudentTransaction,
    getStudentBalance,
  } = usePortalData();

  const accessibleStudents = useMemo(
    () => students.filter((s) => canAccessCenter(s.centerId)),
    [students, canAccessCenter]
  );

  const [channelFilter, setChannelFilter] = useState<string>("all");
  const [prefixFilter, setPrefixFilter] = useState<"all" | "TVET" | "CEC">("all");
  const [query, setQuery] = useState("");

  // Post Bank Slip / CDF / MCA Bursary Form State (Guardrail 1: existing students only)
  const [selectedAdm, setSelectedAdm] = useState<string>(
    accessibleStudents[0]?.admissionNo || ""
  );
  const [channel, setChannel] =
    useState<LedgerTransactionRecord["channel"]>("Bank Slip");
  const [receiptRef, setReceiptRef] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (
      accessibleStudents.length > 0 &&
      !accessibleStudents.some((s) => s.admissionNo === selectedAdm)
    ) {
      setSelectedAdm(accessibleStudents[0].admissionNo);
    } else if (accessibleStudents.length === 0 && selectedAdm !== "") {
      setSelectedAdm("");
    }
  }, [accessibleStudents, selectedAdm]);

  const selectedStudent = accessibleStudents.find(
    (s) => s.admissionNo === selectedAdm
  );
  const selectedStudentBal = selectedStudent
    ? getStudentBalance(selectedStudent.admissionNo)
    : null;

  const visibleTransactions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions.filter((t) => {
      if (!canAccessCenter(t.centerId)) return false;
      if (channelFilter !== "all" && t.channel !== channelFilter) return false;
      if (prefixFilter === "TVET" && !t.accountReference.startsWith("TVET-"))
        return false;
      if (prefixFilter === "CEC" && !t.accountReference.startsWith("CEC-"))
        return false;
      if (q) {
        const hay = `${t.receiptRef} ${t.accountReference} ${t.admissionNo} ${t.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [transactions, canAccessCenter, channelFilter, prefixFilter, query]);

  const totals = useMemo(() => {
    let mpesaCredits = 0;
    let bankBursaryCredits = 0;
    let totalDebits = 0;
    let pendingCount = 0;
    for (const tx of visibleTransactions) {
      if (tx.status === "Pending Confirmation") {
        pendingCount += 1;
        continue;
      }
      if (tx.status === "Failed" || tx.status === "Rejected") {
        continue;
      }
      if (tx.type === "DEBIT") {
        totalDebits += tx.amount;
      } else if (tx.channel === "M-Pesa STK") {
        mpesaCredits += tx.amount;
      } else {
        bankBursaryCredits += tx.amount;
      }
    }
    return {
      mpesaCredits,
      bankBursaryCredits,
      totalCredits: mpesaCredits + bankBursaryCredits,
      totalDebits,
      pendingCount,
    };
  }, [visibleTransactions]);

  const handleBillSelectedStudent = async () => {
    if (!selectedStudent) return;
    setFeedback(null);
    setActionBusyId(`bill-${selectedStudent.admissionNo}`);
    const res = await billStudentTermFee(selectedStudent.admissionNo);
    setActionBusyId(null);
    if (res.ok) {
      setFeedback({
        ok: true,
        message: `Allocated and billed ${formatKsh(res.amount || 0)} term fee to ${selectedStudent.admissionNo}.`,
      });
    } else {
      setFeedback({
        ok: false,
        message: res.error || "Could not bill term fee.",
      });
    }
  };

  const handleConfirmTx = async (
    tx: LedgerTransactionRecord,
    decision: "Successful" | "Rejected"
  ) => {
    setFeedback(null);
    setActionBusyId(tx.id);
    const res = await confirmStudentTransaction(tx, decision);
    setActionBusyId(null);
    if (res.ok) {
      setFeedback({
        ok: true,
        message:
          decision === "Successful"
            ? `Confirmed ${tx.receiptRef} (${formatKsh(tx.amount)}) for ${tx.admissionNo}.`
            : `Rejected manual receipt ${tx.receiptRef}.`,
      });
    } else {
      setFeedback({
        ok: false,
        message: res.error || "Could not update transaction status.",
      });
    }
  };

  const handlePostReceipt = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const stu = accessibleStudents.find((s) => s.admissionNo === selectedAdm);
    if (!stu) {
      setFeedback({
        ok: false,
        message: "Select an existing trainee from the Academics roster first.",
      });
      return;
    }

    const numericAmt = Number(amount);
    if (!Number.isFinite(numericAmt) || numericAmt <= 0) {
      setFeedback({
        ok: false,
        message: "Enter a valid positive amount in Ksh.",
      });
      return;
    }

    const cleanRef = receiptRef.trim().toUpperCase();
    if (!cleanRef) {
      setFeedback({
        ok: false,
        message: "Enter the Bank Slip, Bursary Cheque, or M-Pesa receipt code.",
      });
      return;
    }

    const prefix = stu.programType === "empowerment_center" ? "CEC" : "TVET";
    const res = postTransaction({
      receiptRef: cleanRef,
      accountReference: `${prefix}-${stu.admissionNo}`,
      admissionNo: stu.admissionNo,
      centerId: stu.centerId,
      programType: stu.programType,
      type: "CREDIT",
      channel,
      description:
        description.trim() || `${channel} receipt posted for ${stu.fullName}`,
      amount: numericAmt,
      term: stu.term,
    });

    if (!res.ok) {
      setFeedback({ ok: false, message: res.error || "Could not post receipt." });
      return;
    }

    setFeedback({
      ok: true,
      message: `Posted ${formatKsh(numericAmt)} (${cleanRef}) to ${stu.admissionNo}.`,
    });
    setReceiptRef("");
    setAmount("");
    setDescription("");
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Finance &gt; M-Pesa Daraja Ledger
        </p>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
          M-Pesa Daraja Paybill &amp; Receipt Ledger
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Real-time STK Push settlements tagged with <span className="font-mono-code">TVET-</span> (Main Campus) and{" "}
          <span className="font-mono-code">CEC-</span> (MCA Empowerment Centers), plus verified Bank &amp; Bursary postings.
        </p>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            M-Pesa Daraja STK Credits
          </p>
          <p className="text-xl font-extrabold text-emerald-700 dark:text-emerald-400 tabular-kes mt-1">
            {formatKsh(totals.mpesaCredits)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Bank Slips &amp; Bursary Credits
          </p>
          <p className="text-xl font-extrabold text-indigo-700 dark:text-indigo-400 tabular-kes mt-1">
            {formatKsh(totals.bankBursaryCredits)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Total Billed (Debits)
          </p>
          <p className="text-xl font-extrabold text-slate-900 dark:text-white tabular-kes mt-1">
            {formatKsh(totals.totalDebits)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Filtered Ledger Entries
          </p>
          <p className="text-xl font-extrabold text-slate-900 dark:text-white tabular-kes mt-1">
            {visibleTransactions.length}
          </p>
        </div>
      </div>

      {/* Post Verified Bank Slip / CDF / MCA Bursary Receipt */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-emerald-600" />
              <span>Post Bank Deposit Slip / NG-CDF / MCA Bursary Receipt</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Searches existing trainees from the Academics roster (Finance cannot create new student profiles).
            </p>
          </div>
        </div>

        {feedback && (
          <div
            className={`mb-4 p-3 rounded-lg border text-xs font-medium flex items-center gap-2 ${
              feedback.ok
                ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300"
                : "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300"
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback.message}</span>
          </div>
        )}

        <form onSubmit={handlePostReceipt} className="grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
          <div className="md:col-span-2">
            <div className="flex items-center justify-between gap-2 mb-1">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Trainee (Existing Admission No)
              </label>
              {selectedStudent && selectedStudentBal?.totalBilled === 0 && (
                <button
                  type="button"
                  disabled={actionBusyId === `bill-${selectedStudent.admissionNo}`}
                  onClick={() => void handleBillSelectedStudent()}
                  className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <ReceiptText className="w-3 h-3" />
                  <span>
                    {actionBusyId === `bill-${selectedStudent.admissionNo}`
                      ? "Billing..."
                      : "Bill Term Fee"}
                  </span>
                </button>
              )}
            </div>
            <select
              disabled={accessibleStudents.length === 0}
              value={selectedAdm}
              onChange={(e) => setSelectedAdm(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg disabled:opacity-60"
            >
              {accessibleStudents.length === 0 && (
                <option value="">No trainees in active branch</option>
              )}
              {accessibleStudents.map((s) => (
                <option key={s.docId} value={s.admissionNo}>
                  {s.admissionNo} — {s.fullName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Channel
            </label>
            <select
              value={channel}
              onChange={(e) =>
                setChannel(e.target.value as LedgerTransactionRecord["channel"])
              }
              className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
            >
              <option value="Bank Slip">Bank Slip</option>
              <option value="CDF / MCA Bursary">CDF / MCA Bursary</option>
              <option value="M-Pesa STK">M-Pesa STK (Manual Match)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Receipt / Cheque Ref
            </label>
            <input
              type="text"
              value={receiptRef}
              onChange={(e) => setReceiptRef(e.target.value)}
              placeholder="KCB-884102"
              className="w-full px-3 py-2 text-xs sm:text-sm font-mono-code bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Amount (Ksh.)
            </label>
            <input
              type="number"
              min="1"
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="5000"
              className="w-full px-3 py-2 text-xs sm:text-sm tabular-kes bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
          </div>

          <div>
            <button
              type="submit"
              disabled={accessibleStudents.length === 0}
              className="w-full py-2 px-4 text-xs sm:text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg cursor-pointer inline-flex items-center justify-center gap-1.5"
            >
              <CreditCard className="w-4 h-4" />
              <span>Post Credit</span>
            </button>
          </div>

          <div className="md:col-span-6">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Narration / Sponsor / Bank Branch Note
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Manyatta NG-CDF Bursary Cheque #04412 or Equity Embu Bank Deposit"
              className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
          </div>
        </form>
      </section>

      {/* Filters & Ledger Table */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search receipt ref, admission no, TVET-/CEC-..."
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-500 inline-flex items-center gap-1">
              <Filter className="w-3.5 h-3.5" />
              <span>Account Ref:</span>
            </span>
            {(["all", "TVET", "CEC"] as const).map((pref) => (
              <button
                key={pref}
                type="button"
                onClick={() => setPrefixFilter(pref)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  prefixFilter === pref
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                }`}
              >
                {pref === "all" ? "All Refs" : `${pref}-*`}
              </button>
            ))}

            <select
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs font-semibold bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
            >
              <option value="all">All Channels</option>
              <option value="M-Pesa STK">M-Pesa STK</option>
              <option value="Bank Slip">Bank Slip</option>
              <option value="CDF / MCA Bursary">CDF / MCA Bursary</option>
              <option value="Opening Balance">Opening Balance</option>
              <option value="Dispute Adjustment">Dispute Adjustment</option>
              <option value="Term Billing">Term Billing</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-3">Receipt Ref</th>
                <th className="py-3 px-3">Paybill Account Ref</th>
                <th className="py-3 px-3">Trainee &amp; Center</th>
                <th className="py-3 px-3">Channel &amp; Description</th>
                <th className="py-3 px-3">Type / Status</th>
                <th className="py-3 px-4 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {visibleTransactions.map((tx) => {
                const center = centers.find((c) => c.id === tx.centerId);
                const stu = students.find((s) => s.admissionNo === tx.admissionNo);
                const isCredit = tx.type === "CREDIT";
                const isPendingConfirm = tx.status === "Pending Confirmation";
                const isRejected =
                  tx.status === "Rejected" || tx.status === "Failed";
                return (
                  <tr
                    key={tx.id}
                    className="border-b border-slate-100 dark:border-slate-800 last:border-b-0 hover:bg-slate-50/60 dark:hover:bg-slate-800/40"
                  >
                    <td className="py-3 px-4 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {tx.date.slice(0, 10)}
                    </td>
                    <td className="py-3 px-3 font-mono-code font-bold text-slate-900 dark:text-white whitespace-nowrap">
                      {tx.receiptRef}
                    </td>
                    <td className="py-3 px-3 font-mono-code text-xs text-indigo-700 dark:text-indigo-300 whitespace-nowrap">
                      {tx.accountReference}
                    </td>
                    <td className="py-3 px-3">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {stu?.fullName || tx.admissionNo}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {center?.shortName || tx.centerId}
                      </p>
                    </td>
                    <td className="py-3 px-3">
                      <p className="font-semibold text-slate-800 dark:text-slate-200">
                        {tx.channel}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-xs truncate">
                        {tx.description}
                      </p>
                    </td>
                    <td className="py-3 px-3 text-xs font-bold">
                      <div className="space-y-1">
                        <span
                          className={
                            isPendingConfirm
                              ? "text-amber-700 dark:text-amber-400 block"
                              : isRejected
                              ? "text-rose-600 dark:text-rose-400 block"
                              : isCredit
                              ? "text-emerald-700 dark:text-emerald-400 block"
                              : "text-indigo-700 dark:text-indigo-400 block"
                          }
                        >
                          {tx.type}
                          {tx.status ? ` · ${tx.status}` : ""}
                        </span>
                        {isPendingConfirm && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={actionBusyId === tx.id}
                              onClick={() =>
                                void handleConfirmTx(tx, "Successful")
                              }
                              className="px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Confirm</span>
                            </button>
                            <button
                              type="button"
                              disabled={actionBusyId === tx.id}
                              onClick={() =>
                                void handleConfirmTx(tx, "Rejected")
                              }
                              className="px-2 py-0.5 rounded bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              <XCircle className="w-3 h-3" />
                              <span>Reject</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-extrabold tabular-kes whitespace-nowrap ${
                        isRejected
                          ? "text-slate-400 line-through"
                          : isCredit
                          ? "text-emerald-700 dark:text-emerald-400"
                          : "text-slate-900 dark:text-white"
                      }`}
                    >
                      {isCredit ? "+" : ""}
                      {formatKsh(tx.amount)}
                    </td>
                  </tr>
                );
              })}
              {visibleTransactions.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="py-10 text-center text-xs text-slate-500 dark:text-slate-400"
                  >
                    No ledger entries match the current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
