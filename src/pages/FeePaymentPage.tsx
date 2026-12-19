import React, { useState, useEffect } from "react";
import {
  collection,
  addDoc,
  query,
  orderBy,
  onSnapshot,
  doc,
  updateDoc,
  increment,
} from "firebase/firestore";
import { Smartphone, CheckCircle2, AlertCircle, Receipt } from "lucide-react";
import { auth, db } from "../firebase";
import {
  StudentProfile,
  TransactionRecord,
  EXTRA_CHARGES,
  RENDER_MPESA_BASE_URL,
  formatKes,
  isValidMpesaCode,
  normalizeKenyanPhone,
} from "../data/catalog";

interface FeePaymentPageProps {
  uid: string;
  student: StudentProfile;
}

export const FeePaymentPage: React.FC<FeePaymentPageProps> = ({ uid, student }) => {
  const [category, setCategory] = useState("Tuition");
  const [amount, setAmount] = useState("");
  const [phone, setPhone] = useState(
    student.phone && student.phone !== "--" ? student.phone : ""
  );
  const [sendingStk, setSendingStk] = useState(false);
  const [stkBanner, setStkBanner] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const [showManualForm, setShowManualForm] = useState(false);
  const [manualCode, setManualCode] = useState("");
  const [manualAmount, setManualAmount] = useState("");
  const [submittingManual, setSubmittingManual] = useState(false);

  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [loadingTx, setLoadingTx] = useState(true);

  // Wake up Render backend gently when opening Fee Payment
  useEffect(() => {
    fetch(RENDER_MPESA_BASE_URL).catch(() => {});
  }, []);

  useEffect(() => {
    const q = query(
      collection(db, "students", uid, "transactions"),
      orderBy("date", "desc")
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: TransactionRecord[] = [];
        snap.forEach((docItem) => {
          const d = docItem.data();
          list.push({
            id: docItem.id,
            date: d.date || "",
            reference: d.reference || "--",
            description: d.description || "--",
            category: d.category,
            type: d.type === "CREDIT" ? "CREDIT" : "DEBIT",
            amount: Number(d.amount) || 0,
            status: d.status || "Successful",
          });
        });
        setTransactions(list);
        setLoadingTx(false);
      },
      (err) => {
        console.warn("Transactions listener error:", err.code);
        setLoadingTx(false);
        setStkBanner({
          type: "error",
          text: "Could not load transactions due to Firestore permissions.",
        });
      }
    );
    return () => unsub();
  }, [uid]);

  const handleCategoryChange = (val: string) => {
    setCategory(val);
    if (val === "Hostel") {
      setAmount(String(EXTRA_CHARGES["Hostel Accommodation (Per Term)"]));
    } else if (val === "Exam_Retake") {
      setAmount(String(EXTRA_CHARGES["Supplementary / Retake Exam Fee"]));
    } else {
      setAmount("");
    }
  };

  const handleStkPush = async (e: React.FormEvent) => {
    e.preventDefault();
    setStkBanner(null);

    const numAmount = Math.round(Number(amount) * 100) / 100;
    if (!Number.isFinite(numAmount) || numAmount < 1 || numAmount > 250000) {
      setStkBanner({
        type: "error",
        text: "Enter a valid payment amount between Ksh. 1 and Ksh. 250,000.",
      });
      return;
    }

    const allowedCategories = ["Tuition", "Hostel", "Exam_Retake", "Other"];
    if (!allowedCategories.includes(category)) {
      setStkBanner({ type: "error", text: "Please select a valid payment category." });
      return;
    }

    const normalizedPhone = normalizeKenyanPhone(phone);
    if (!normalizedPhone) {
      setStkBanner({
        type: "error",
        text: "Please enter a valid Safaricom M-Pesa number (e.g., 0712345678).",
      });
      return;
    }

    const currentUser = auth.currentUser;
    if (!currentUser) {
      setStkBanner({ type: "error", text: "Your session has expired. Please sign in again." });
      return;
    }

    setSendingStk(true);
    try {
      const idToken = await currentUser.getIdToken();
      const res = await fetch(`${RENDER_MPESA_BASE_URL}/api/mpesa/stkpush`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          uid,
          phoneNumber: normalizedPhone,
          amount: numAmount,
          category,
          admissionNumber: student.admissionNumber,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.errorMessage || "STK Push request failed.");

      if (category === "Hostel" || category === "Exam_Retake") {
        const chargeAmount =
          category === "Hostel"
            ? EXTRA_CHARGES["Hostel Accommodation (Per Term)"]
            : EXTRA_CHARGES["Supplementary / Retake Exam Fee"];
        const desc =
          category === "Hostel"
            ? "Hostel Accommodation Charge (Per Term)"
            : "Supplementary / Retake Exam Charge";

        await addDoc(collection(db, "students", uid, "transactions"), {
          date: new Date().toISOString(),
          reference: `CHG-${Date.now().toString().slice(-6)}`,
          description: desc,
          category,
          type: "DEBIT",
          amount: chargeAmount,
          status: "Billed",
        });

        await updateDoc(doc(db, "students", uid), {
          totalBilled: increment(chargeAmount),
        });
      }

      setStkBanner({
        type: "success",
        text: `M-Pesa prompt sent to ${normalizedPhone}. Enter your PIN on your phone — your receipt will appear in the table below automatically.`,
      });
      setAmount("");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Could not initiate M-Pesa prompt.";
      setStkBanner({ type: "error", text: msg });
    } finally {
      setSendingStk(false);
    }
  };

  const handleManualVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setStkBanner(null);
    const code = manualCode.trim().toUpperCase();
    const amt = Math.round(Number(manualAmount) * 100) / 100;

    if (!isValidMpesaCode(code)) {
      setStkBanner({
        type: "error",
        text: "Enter a valid 8–12 character alphanumeric M-Pesa confirmation code (e.g., UKCL621ZF8).",
      });
      return;
    }

    if (!Number.isFinite(amt) || amt < 1 || amt > 250000) {
      setStkBanner({
        type: "error",
        text: "Manual receipt amount must be between Ksh. 1 and Ksh. 250,000.",
      });
      return;
    }

    setSubmittingManual(true);
    try {
      await addDoc(collection(db, "students", uid, "transactions"), {
        date: new Date().toISOString(),
        reference: code,
        description: `Manual Paybill Submission (${category})`,
        category,
        type: "CREDIT",
        amount: amt,
        status: "Pending Confirmation",
      });
      setManualCode("");
      setManualAmount("");
      setShowManualForm(false);
      setStkBanner({
        type: "success",
        text: `Receipt ${code} submitted for Finance Office confirmation.`,
      });
    } catch {
      setStkBanner({ type: "error", text: "Failed to submit manual receipt." });
    } finally {
      setSubmittingManual(false);
    }
  };

  return (
    <div className="space-y-7">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#2d3553]">Fee Payment</h1>
        <p className="text-sm text-[#565d7b] mt-1">
          Make tuition, hostel, and examination payments securely via M-Pesa Express or Paybill.
        </p>
      </div>

      {stkBanner && (
        <div
          role={stkBanner.type === "error" ? "alert" : "status"}
          className={`flex items-start gap-2.5 rounded-xl px-4 py-3 text-sm border ${
            stkBanner.type === "error"
              ? "bg-red-50 border-red-200 text-red-800"
              : "bg-emerald-50 border-emerald-200 text-emerald-800"
          }`}
        >
          {stkBanner.type === "error" ? (
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          )}
          <span>{stkBanner.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-7 items-stretch">
        {/* 1. M-Pesa Express STK Push */}
        <section className="neu-card p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4 mb-5">
              <h2 className="text-lg font-bold text-[#2d3553]">M-Pesa Express (STK Push)</h2>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#007a3d]">
                <Smartphone className="w-4 h-4" />
                <span>Lipa na M-Pesa</span>
              </span>
            </div>

            <form onSubmit={handleStkPush} className="space-y-4">
              <div>
                <label htmlFor="payCategory" className="block text-xs font-semibold text-[#565d7b] mb-1.5">
                  Payment Votehead / Purpose
                </label>
                <select
                  id="payCategory"
                  value={category}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  className="neu-input w-full px-4 py-3 text-sm font-medium"
                >
                  <option value="Tuition">Tuition &amp; Statutory Fees</option>
                  <option value="Hostel">Hostel Accommodation (Ksh. 6,500)</option>
                  <option value="Exam_Retake">Supplementary / Retake Fee (Ksh. 1,500)</option>
                  <option value="Other">Other Institutional Levy</option>
                </select>
              </div>

              <div>
                <label htmlFor="payAmount" className="block text-xs font-semibold text-[#565d7b] mb-1.5">
                  Amount to Pay (Ksh)
                </label>
                <input
                  id="payAmount"
                  type="number"
                  min={1}
                  max={250000}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="e.g., 15000"
                  className="neu-input w-full px-4 py-3 text-sm font-semibold font-tabular"
                  required
                />
              </div>

              <div>
                <label htmlFor="payPhone" className="block text-xs font-semibold text-[#565d7b] mb-1.5">
                  M-Pesa Phone Number
                </label>
                <input
                  id="payPhone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="07XX XXX XXX"
                  className="neu-input w-full px-4 py-3 text-sm font-semibold font-tabular"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={sendingStk}
                className="w-full py-3.5 px-6 rounded-xl font-bold text-sm text-white bg-[#007a3d] hover:bg-[#006633] transition-colors shadow-md cursor-pointer disabled:opacity-60"
              >
                {sendingStk ? "Sending STK Push..." : "Send Prompt to Phone"}
              </button>
            </form>
          </div>
        </section>

        {/* 2. Manual Paybill Instructions */}
        <section className="neu-card p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#2d3553] mb-2">Manual Paybill Option</h2>
            <p className="text-sm text-[#565d7b] mb-4">
              If the STK prompt does not appear on your handset, pay manually using these steps:
            </p>

            <ol className="list-decimal list-inside space-y-2.5 text-sm text-[#3d4468] mb-6">
              <li>
                Open your M-Pesa menu and select <strong>Lipa na M-Pesa</strong>.
              </li>
              <li>
                Select <strong>Paybill</strong>.
              </li>
              <li>
                Enter Business Number:{" "}
                <strong className="font-tabular text-[#1e3a8a]">123456</strong>
              </li>
              <li>
                Enter Account Number:{" "}
                <strong className="font-tabular text-[#1e3a8a]">
                  {student.admissionNumber || "Your Admission No."}
                </strong>
              </li>
              <li>Enter the exact amount and confirm with your M-Pesa PIN.</li>
            </ol>
          </div>

          <div>
            {!showManualForm ? (
              <button
                type="button"
                onClick={() => setShowManualForm(true)}
                className="neu-btn w-full py-3 px-4 text-sm font-bold text-[#1e3a8a] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Receipt className="w-4 h-4" />
                <span>Verify Manual Payment</span>
              </button>
            ) : (
              <form onSubmit={handleManualVerify} className="neu-inset p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={manualCode}
                    maxLength={12}
                    onChange={(e) => setManualCode(e.target.value)}
                    placeholder="M-Pesa Code (e.g., UKCL621ZF8)"
                    className="neu-input px-3 py-2.5 text-sm uppercase font-tabular"
                    required
                  />
                  <input
                    type="number"
                    min={1}
                    max={250000}
                    value={manualAmount}
                    onChange={(e) => setManualAmount(e.target.value)}
                    placeholder="Amount Paid (Ksh)"
                    className="neu-input px-3 py-2.5 text-sm font-tabular"
                    required
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={submittingManual}
                    className="neu-btn flex-1 py-2.5 text-xs font-bold text-[#007a3d] cursor-pointer"
                  >
                    {submittingManual ? "Submitting..." : "Submit Receipt"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowManualForm(false)}
                    className="neu-btn px-4 py-2.5 text-xs font-semibold text-[#565d7b] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </section>
      </div>

      {/* 3. Recent Transactions Table */}
      <section className="neu-card p-6 sm:p-8">
        <h2 className="text-xl font-bold text-[#2d3553] mb-4">Recent Transactions</h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#bec3cf] text-xs uppercase tracking-wider text-[#565d7b]">
                <th className="py-3 pr-4">Date</th>
                <th className="py-3 pr-4">Reference</th>
                <th className="py-3 pr-4">Description</th>
                <th className="py-3 pr-4 text-right">Amount (Ksh)</th>
                <th className="py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {loadingTx ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-[#565d7b]">
                    Loading transactions...
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-[#565d7b]">
                    No transactions recorded yet.
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => {
                  const isCredit = tx.type === "CREDIT";
                  const dateFormatted = tx.date
                    ? new Date(tx.date).toLocaleDateString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })
                    : "--";
                  return (
                    <tr
                      key={tx.id}
                      className="border-b border-[#bec3cf]/50 hover:bg-white/25 transition-colors"
                    >
                      <td className="py-3 pr-4 whitespace-nowrap font-tabular">{dateFormatted}</td>
                      <td className="py-3 pr-4 font-bold font-tabular text-[#2d3553]">
                        {tx.reference}
                      </td>
                      <td className="py-3 pr-4">{tx.description}</td>
                      <td
                        className={`py-3 pr-4 text-right font-semibold font-tabular whitespace-nowrap ${
                          isCredit ? "text-[#007a3d]" : "text-[#2d3553]"
                        }`}
                      >
                        {isCredit ? "+" : "-"} {formatKes(tx.amount)}
                      </td>
                      <td className="py-3 whitespace-nowrap font-semibold">
                        <span
                          className={
                            tx.status === "Successful"
                              ? "text-[#007a3d]"
                              : tx.status === "Pending Confirmation"
                              ? "text-[#d97706]"
                              : "text-[#1e3a8a]"
                          }
                        >
                          {tx.status}
                        </span>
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
  );
};
