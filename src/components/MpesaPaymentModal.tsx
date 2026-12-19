import React, { useEffect, useState } from "react";
import { Smartphone, Building2, CheckCircle2, AlertCircle, Loader2, X } from "lucide-react";
import {
  LedgerEntry,
  MpesaStkStatus,
  StudentAccount,
  StudentLedgerSummary,
  VoteheadName,
} from "../types/finance";
import { ALL_VOTEHEADS, formatKes } from "../data/mockTvetData";
import {
  generateRealisticMpesaReceipt,
  initiateMpesaStkPush,
  MPESA_API_URL,
  normalizeSafaricomPhone,
} from "../services/mpesaService";

interface MpesaPaymentModalProps {
  student: StudentAccount;
  summary: StudentLedgerSummary;
  isLiveSession: boolean;
  ledgerEntries: LedgerEntry[];
  initialAmount?: number;
  onConfirmStkPayment: (params: {
    amount: number;
    mpesaReceiptNumber: string;
    checkoutRequestID: string;
    phoneNumber: string;
    targetVotehead?: VoteheadName | "AUTO";
  }) => { ok: boolean; error?: string };
  onSubmitManualSlip: (params: {
    channel: "Bank Deposit Slip" | "eCitizen Paybill";
    reference: string;
    bankOrAgency: string;
    amount: number;
    targetVotehead?: VoteheadName | "AUTO";
  }) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
  onClose: () => void;
}

export const MpesaPaymentModal: React.FC<MpesaPaymentModalProps> = ({
  student,
  summary,
  isLiveSession,
  ledgerEntries,
  initialAmount,
  onConfirmStkPayment,
  onSubmitManualSlip,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<"stk" | "manual">("stk");

  // STK Push State
  const suggestedAmount =
    initialAmount && initialAmount > 0
      ? initialAmount
      : summary.netBalance > 0
      ? summary.netBalance
      : 1000;
  const [amount, setAmount] = useState(String(suggestedAmount));
  const [phone, setPhone] = useState(student.phone || "");
  const [targetVotehead, setTargetVotehead] = useState<VoteheadName | "AUTO">("AUTO");
  const [stkStatus, setStkStatus] = useState<MpesaStkStatus>("IDLE");
  const [stkMessage, setStkMessage] = useState<string | null>(null);
  const [checkoutId, setCheckoutId] = useState<string | null>(null);
  const [confirmedReceipt, setConfirmedReceipt] = useState<string | null>(null);
  const [stkInitiatedAtMs, setStkInitiatedAtMs] = useState<number | null>(null);

  // Manual Bank Deposit / eCitizen Tab State
  const [manualChannel, setManualChannel] = useState<"Bank Deposit Slip" | "eCitizen Paybill">(
    "Bank Deposit Slip"
  );
  const [manualRef, setManualRef] = useState("");
  const [manualBank, setManualBank] = useState("KCB Bank Embu Branch");
  const [manualAmount, setManualAmount] = useState(String(suggestedAmount));
  const [submittingManual, setSubmittingManual] = useState(false);
  const [manualFeedback, setManualFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  // Live Firestore callback watcher: when Render M-Pesa callback writes to `students/{uid}/transactions`,
  // `ledgerEntries` updates via `onSnapshot` and automatically transitions `AWAITING_PIN` -> `CONFIRMED`.
  useEffect(() => {
    if (!isLiveSession || stkStatus !== "AWAITING_PIN" || !stkInitiatedAtMs) return;

    const matchingNewCredit = ledgerEntries.find((e) => {
      if (e.studentId !== student.id) return false;
      if (e.type !== "PAYMENT") return false;
      const entryTime = new Date(e.createdAt).getTime();
      return entryTime >= stkInitiatedAtMs - 10_000;
    });

    if (matchingNewCredit) {
      const receipt =
        matchingNewCredit.mpesaReceiptNumber ||
        matchingNewCredit.externalReference ||
        matchingNewCredit.serialNo;
      setConfirmedReceipt(receipt);
      setStkStatus("CONFIRMED");
      setStkMessage(
        `M-Pesa payment of KES ${formatKes(matchingNewCredit.amount)} received (Receipt ${receipt}) and allocated to your voteheads.`
      );
    }
  }, [isLiveSession, stkStatus, stkInitiatedAtMs, ledgerEntries, student.id]);

  const handleStartStk = async (e: React.FormEvent) => {
    e.preventDefault();
    setStkMessage(null);
    const numAmount = Math.round(Number(amount));
    if (!Number.isFinite(numAmount) || numAmount < 1 || numAmount > 250000) {
      setStkStatus("FAILED");
      setStkMessage("Enter a valid payment amount between KES 1 and KES 250,000.");
      return;
    }
    const validPhone = normalizeSafaricomPhone(phone);
    if (!validPhone) {
      setStkStatus("FAILED");
      setStkMessage("Enter a valid Safaricom M-Pesa phone number (e.g., 0712345678).");
      return;
    }

    setStkStatus("INITIATED");
    setStkInitiatedAtMs(Date.now());
    setStkMessage(`Connecting to M-Pesa gateway (${MPESA_API_URL})...`);

    const backendCategory = targetVotehead === "AUTO" ? "Tuition" : targetVotehead;

    try {
      // In a live authenticated session, require the real M-Pesa Render backend (no client simulation fallback)
      const res = await initiateMpesaStkPush(
        {
          studentId: student.id,
          admissionNumber: student.admissionNumber,
          phoneNumber: validPhone,
          amount: numAmount,
          termLabel: student.termLabel,
          category: backendCategory,
        },
        !isLiveSession
      );

      setCheckoutId(res.checkoutRequestID);
      setStkStatus("AWAITING_PIN");
      setStkMessage(
        isLiveSession
          ? `M-Pesa STK prompt sent to ${validPhone}. Enter your PIN on your handset — your votehead ledger will update automatically once Safaricom confirms.`
          : res.customerMessage
      );
    } catch (err: unknown) {
      setStkStatus("FAILED");
      setStkMessage(err instanceof Error ? err.message : "STK Push failed to initiate.");
    }
  };

  const handleSimulateCallbackResult = (outcome: "confirmed" | "failed") => {
    if (isLiveSession) return;
    if (outcome === "failed") {
      setStkStatus("FAILED");
      setStkMessage(
        "M-Pesa callback reported request cancelled by user or insufficient funds (ResultCode: 1032)."
      );
      return;
    }

    const numAmount = Math.round(Number(amount));
    const receipt = generateRealisticMpesaReceipt();
    const res = onConfirmStkPayment({
      amount: numAmount,
      mpesaReceiptNumber: receipt,
      checkoutRequestID: checkoutId || `ws_CO_${Date.now()}`,
      phoneNumber: normalizeSafaricomPhone(phone) || phone,
      targetVotehead,
    });

    if (!res.ok) {
      setStkStatus("FAILED");
      setStkMessage(res.error || "Idempotency check rejected duplicate transaction.");
      return;
    }

    setConfirmedReceipt(receipt);
    setStkStatus("CONFIRMED");
    setStkMessage(
      `Sandbox payment of KES ${formatKes(numAmount)} confirmed (Receipt ${receipt}) and posted to local ledger.`
    );
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setManualFeedback(null);
    const cleanRef = manualRef.trim().toUpperCase();
    const numAmt = Math.round(Number(manualAmount));
    if (cleanRef.length < 5 || cleanRef.length > 32) {
      setManualFeedback({
        type: "error",
        text: "Enter a valid deposit slip or eCitizen Paybill reference (5–32 characters).",
      });
      return;
    }
    if (!Number.isFinite(numAmt) || numAmt < 1 || numAmt > 250000) {
      setManualFeedback({
        type: "error",
        text: "Amount must be between KES 1 and KES 250,000.",
      });
      return;
    }

    setSubmittingManual(true);
    try {
      const res = await onSubmitManualSlip({
        channel: manualChannel,
        reference: cleanRef,
        bankOrAgency:
          manualChannel === "eCitizen Paybill"
            ? "eCitizen Paybill 222222"
            : manualBank.trim() || "Bank Deposit",
        amount: numAmt,
        targetVotehead,
      });

      if (!res.ok) {
        setManualFeedback({
          type: "error",
          text: res.error || "Could not submit payment reference.",
        });
        return;
      }

      setManualRef("");
      setManualFeedback({
        type: "success",
        text: `Reference ${cleanRef} (KES ${formatKes(numAmt)}) submitted for Cashier / Bursar verification.`,
      });
    } finally {
      setSubmittingManual(false);
    }
  };

  const stepIndex =
    stkStatus === "INITIATED"
      ? 1
      : stkStatus === "AWAITING_PIN"
      ? 2
      : stkStatus === "CONFIRMED" || stkStatus === "FAILED"
      ? 3
      : 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mpesa-modal-title"
    >
      <div className="bg-white border border-[#E2E8F0] rounded-xl w-full max-w-lg overflow-hidden shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-[#0F294A] text-white">
          <div>
            <h2 id="mpesa-modal-title" className="text-base font-bold">
              Fee Payment &amp; Verification
            </h2>
            <p className="text-xs text-slate-300 font-mono-code mt-0.5">
              Account Ref: {student.admissionNumber}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close payment modal"
            className="p-1.5 text-slate-300 hover:text-white rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-6 pt-4 border-b border-[#E2E8F0] flex gap-2 bg-[#F8FAFC]">
          <button
            type="button"
            onClick={() => setActiveTab("stk")}
            className={`px-4 py-2.5 text-xs font-semibold rounded-t-lg border border-b-0 inline-flex items-center gap-1.5 cursor-pointer ${
              activeTab === "stk"
                ? "bg-white text-[#15803D] border-[#E2E8F0]"
                : "bg-transparent text-slate-600 border-transparent hover:text-slate-900"
            }`}
          >
            <Smartphone className="w-4 h-4" />
            <span>M-Pesa STK Push</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("manual")}
            className={`px-4 py-2.5 text-xs font-semibold rounded-t-lg border border-b-0 inline-flex items-center gap-1.5 cursor-pointer ${
              activeTab === "manual"
                ? "bg-white text-[#0F294A] border-[#E2E8F0]"
                : "bg-transparent text-slate-600 border-transparent hover:text-slate-900"
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>Bank Slip / eCitizen Paybill</span>
          </button>
        </div>

        <div className="p-6">
          {activeTab === "stk" ? (
            <div className="space-y-5">
              {/* STK Progress Indicator */}
              {stkStatus !== "IDLE" && (
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 space-y-3">
                  <div className="grid grid-cols-3 gap-2 text-[11px] font-semibold text-center">
                    <div className={stepIndex >= 1 ? "text-[#0F294A]" : "text-slate-400"}>
                      1. Initiated
                    </div>
                    <div
                      className={
                        stepIndex === 2
                          ? "text-[#D97706]"
                          : stepIndex > 2
                          ? "text-[#0F294A]"
                          : "text-slate-400"
                      }
                    >
                      2. Awaiting PIN
                    </div>
                    <div
                      className={
                        stkStatus === "CONFIRMED"
                          ? "text-[#15803D]"
                          : stkStatus === "FAILED"
                          ? "text-[#DC2626]"
                          : "text-slate-400"
                      }
                    >
                      3. {stkStatus === "FAILED" ? "Failed" : "Confirmed"}
                    </div>
                  </div>

                  <div
                    className={`flex items-start gap-2.5 rounded-lg p-3 text-xs border ${
                      stkStatus === "CONFIRMED"
                        ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                        : stkStatus === "FAILED"
                        ? "bg-red-50 border-red-200 text-red-900"
                        : "bg-amber-50 border-amber-200 text-amber-900"
                    }`}
                  >
                    {stkStatus === "CONFIRMED" ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#15803D]" />
                    ) : stkStatus === "FAILED" ? (
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
                    ) : (
                      <Loader2 className="w-4 h-4 shrink-0 mt-0.5 text-[#D97706] animate-spin" />
                    )}
                    <div className="space-y-1">
                      <p className="font-medium">{stkMessage}</p>
                      {confirmedReceipt && (
                        <p className="font-mono-code font-bold text-[#15803D]">
                          M-Pesa Receipt: {confirmedReceipt}
                        </p>
                      )}
                    </div>
                  </div>

                  {!isLiveSession && stkStatus === "AWAITING_PIN" && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleSimulateCallbackResult("confirmed")}
                        className="flex-1 py-2 px-3 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg cursor-pointer"
                      >
                        Sandbox: Simulate PIN Entered
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSimulateCallbackResult("failed")}
                        className="py-2 px-3 text-xs font-semibold text-[#DC2626] bg-white border border-red-200 hover:bg-red-50 rounded-lg cursor-pointer"
                      >
                        Simulate Cancelled
                      </button>
                    </div>
                  )}
                </div>
              )}

              <form onSubmit={handleStartStk} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Account Reference
                    </label>
                    <input
                      type="text"
                      value={student.admissionNumber}
                      readOnly
                      disabled
                      className="w-full px-3.5 py-2.5 text-xs font-mono-code font-semibold bg-slate-100 border border-[#E2E8F0] rounded-lg text-[#0F294A] cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label htmlFor="stkVotehead" className="block text-xs font-semibold text-slate-600 mb-1">
                      Target Votehead
                    </label>
                    <select
                      id="stkVotehead"
                      value={targetVotehead}
                      onChange={(e) => setTargetVotehead(e.target.value as VoteheadName | "AUTO")}
                      className="w-full px-3 py-2.5 text-xs bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#0F294A]"
                    >
                      <option value="AUTO">Auto-Allocate Unpaid Voteheads</option>
                      {ALL_VOTEHEADS.map((vh) => (
                        <option key={vh} value={vh}>
                          {vh}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="stkPhone" className="block text-xs font-semibold text-slate-600 mb-1">
                      M-Pesa Phone Number
                    </label>
                    <input
                      id="stkPhone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0712345678"
                      className="w-full px-3.5 py-2.5 text-sm font-mono-code bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#0F294A]"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="stkAmount" className="block text-xs font-semibold text-slate-600 mb-1">
                      Amount (KES)
                    </label>
                    <input
                      id="stkAmount"
                      type="number"
                      min={1}
                      max={250000}
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm font-bold tabular-kes bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#0F294A]"
                      required
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Outstanding Balance:</span>
                  <span className="font-semibold tabular-kes text-[#0F294A]">
                    KES {formatKes(summary.netBalance)}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={stkStatus === "INITIATED" || stkStatus === "AWAITING_PIN"}
                  className="w-full py-3 px-4 rounded-lg font-bold text-sm text-white bg-[#15803D] hover:bg-[#166534] transition-colors cursor-pointer disabled:opacity-50"
                >
                  {stkStatus === "AWAITING_PIN"
                    ? "Waiting for Handset PIN..."
                    : "Send M-Pesa STK Prompt"}
                </button>
              </form>
            </div>
          ) : (
            <form onSubmit={handleManualSubmit} className="space-y-4">
              {manualFeedback && (
                <div
                  className={`flex items-start gap-2 rounded-lg p-3 text-xs border ${
                    manualFeedback.type === "error"
                      ? "bg-red-50 border-red-200 text-red-900"
                      : "bg-emerald-50 border-emerald-200 text-emerald-900"
                  }`}
                >
                  {manualFeedback.type === "error" ? (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{manualFeedback.text}</span>
                </div>
              )}

              <div>
                <label htmlFor="manChannel" className="block text-xs font-semibold text-slate-600 mb-1">
                  Payment Channel
                </label>
                <select
                  id="manChannel"
                  value={manualChannel}
                  onChange={(e) =>
                    setManualChannel(e.target.value as "Bank Deposit Slip" | "eCitizen Paybill")
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#0F294A]"
                >
                  <option value="Bank Deposit Slip">Bank Deposit Slip (KCB / Equity / Co-op)</option>
                  <option value="eCitizen Paybill">eCitizen Paybill (222222)</option>
                </select>
              </div>

              {manualChannel === "Bank Deposit Slip" && (
                <div>
                  <label htmlFor="manBank" className="block text-xs font-semibold text-slate-600 mb-1">
                    Bank &amp; Branch
                  </label>
                  <input
                    id="manBank"
                    type="text"
                    maxLength={80}
                    value={manualBank}
                    onChange={(e) => setManualBank(e.target.value)}
                    placeholder="e.g., KCB Embu Branch"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#0F294A]"
                    required
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="manRef" className="block text-xs font-semibold text-slate-600 mb-1">
                    Slip / eCitizen Reference
                  </label>
                  <input
                    id="manRef"
                    type="text"
                    maxLength={32}
                    value={manualRef}
                    onChange={(e) => setManualRef(e.target.value.toUpperCase())}
                    placeholder="e.g., ECIT-90481123"
                    className="w-full px-3.5 py-2.5 text-sm font-mono-code uppercase bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#0F294A]"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="manAmt" className="block text-xs font-semibold text-slate-600 mb-1">
                    Amount Deposited (KES)
                  </label>
                  <input
                    id="manAmt"
                    type="number"
                    min={1}
                    max={250000}
                    value={manualAmount}
                    onChange={(e) => setManualAmount(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm font-bold tabular-kes bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#0F294A]"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submittingManual}
                className="w-full py-3 px-4 rounded-lg font-bold text-sm text-white bg-[#0F294A] hover:bg-[#173B6B] transition-colors cursor-pointer disabled:opacity-50"
              >
                {submittingManual ? "Submitting..." : "Submit for Bursar Verification"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
