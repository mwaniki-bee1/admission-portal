import React, { useState, useEffect } from "react";
import { collection, query, orderBy, getDocs } from "firebase/firestore";
import { Printer } from "lucide-react";
import { db } from "../firebase";
import {
  INSTITUTION_INFO,
  StudentProfile,
  TransactionRecord,
  formatKes,
} from "../data/catalog";
import { INITIAL_COURSES } from "../data/seedData";
import { getEffectiveStudentBilling } from "../utils/feeCalculator";

interface FeeStatementPageProps {
  uid: string;
  student: StudentProfile;
}

export const FeeStatementPage: React.FC<FeeStatementPageProps> = ({ uid, student }) => {
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [appliedStart, setAppliedStart] = useState("");
  const [appliedEnd, setAppliedEnd] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const q = query(
          collection(db, "students", uid, "transactions"),
          orderBy("date", "asc")
        );
        const snap = await getDocs(q);
        const list: TransactionRecord[] = [];
        snap.forEach((docItem) => {
          const d = docItem.data();
          list.push({
            id: docItem.id,
            date: d.date || "",
            reference: d.reference || "--",
            description: d.description || "--",
            type: d.type === "CREDIT" ? "CREDIT" : "DEBIT",
            amount: Number(d.amount) || 0,
            status: d.status || "Successful",
          });
        });
        setTransactions(list);
      } catch {
        setTransactions([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [uid]);

  const startMs = appliedStart ? new Date(`${appliedStart}T00:00:00`).getTime() : null;
  const endMs = appliedEnd ? new Date(`${appliedEnd}T23:59:59`).getTime() : null;

  let runningBalance = 0;
  let totalDebits = 0;
  let totalCredits = 0;

  const validTransactions = transactions.filter(
    (tx) => tx.status !== "Failed" && tx.status !== "Pending Confirmation"
  );
  const hasDebitRow = validTransactions.some((tx) => tx.type === "DEBIT");
  const effectiveBilling = getEffectiveStudentBilling(student, INITIAL_COURSES);

  const ledgerRows: TransactionRecord[] =
    !hasDebitRow && effectiveBilling.billed > 0
      ? [
          {
            id: "course-fee-assessment",
            date: student.createdAt || "",
            reference: "COURSE-FEE",
            description: `${student.currentStage || "Term 1"} Fee Assessment — ${student.programme}`,
            type: "DEBIT",
            amount: effectiveBilling.billed,
            status: "Successful",
          },
          ...validTransactions,
        ]
      : validTransactions;

  const computedRows = ledgerRows
    .map((tx) => {
      const amt = Number(tx.amount) || 0;
      const isDebit = tx.type === "DEBIT";
      if (isDebit) {
        runningBalance += amt;
        totalDebits += amt;
      } else {
        runningBalance -= amt;
        totalCredits += amt;
      }
      const txMs = new Date(tx.date).getTime();
      const visible =
        (!startMs || txMs >= startMs) && (!endMs || txMs <= endMs);

      return {
        ...tx,
        amt,
        isDebit,
        balanceAfter: runningBalance,
        visible,
      };
    })
    .filter((r) => r.visible);

  const todayStr = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const handleFilter = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedStart(startDate);
    setAppliedEnd(endDate);
  };

  const handleReset = () => {
    setStartDate("");
    setEndDate("");
    setAppliedStart("");
    setAppliedEnd("");
  };

  return (
    <div className="space-y-6">
      <div className="no-print">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#2d3553]">Fee Statement</h1>
        <p className="text-sm text-[#565d7b] mt-1">
          View your detailed financial ledger, including all billed charges and M-Pesa payments.
        </p>
      </div>

      {/* Filters & Print */}
      <div className="no-print flex flex-wrap items-end justify-between gap-4">
        <form onSubmit={handleFilter} className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="stmtFrom" className="block text-xs font-semibold uppercase text-[#565d7b] mb-1">
              From
            </label>
            <input
              id="stmtFrom"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="neu-input px-3 py-2 text-sm font-tabular"
            />
          </div>
          <div>
            <label htmlFor="stmtTo" className="block text-xs font-semibold uppercase text-[#565d7b] mb-1">
              To
            </label>
            <input
              id="stmtTo"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="neu-input px-3 py-2 text-sm font-tabular"
            />
          </div>
          <button
            type="submit"
            className="neu-btn px-4 py-2.5 text-sm font-semibold text-[#1e3a8a] cursor-pointer"
          >
            Filter
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="neu-btn px-4 py-2.5 text-sm font-semibold text-[#565d7b] cursor-pointer"
          >
            Reset
          </button>
        </form>

        <button
          type="button"
          onClick={() => window.print()}
          className="neu-btn px-5 py-2.5 text-sm font-bold text-[#007a3d] inline-flex items-center gap-2 cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>Print Statement</span>
        </button>
      </div>

      {/* Printable Statement */}
      <section className="neu-card printable-area p-7 sm:p-10">
        <div className="flex flex-col sm:flex-row justify-between gap-4 pb-6 mb-6 border-b-2 border-[#bec3cf]">
          <div>
            <h2 className="text-xl font-extrabold text-[#2d3553]">
              {INSTITUTION_INFO.name}
            </h2>
            <p className="text-xs font-semibold italic text-[#d97706]">
              {INSTITUTION_INFO.tagline}
            </p>
            <p className="text-sm text-[#565d7b]">{INSTITUTION_INFO.location}</p>
            <p className="text-sm text-[#565d7b]">
              Mobile: {INSTITUTION_INFO.phone} · Email: {INSTITUTION_INFO.email}
            </p>
            <p className="text-sm text-[#565d7b]">
              <strong>Reg No:</strong> {INSTITUTION_INFO.regNo}
            </p>
          </div>
          <div className="sm:text-right">
            <h3 className="text-xl font-extrabold text-[#1e3a8a] tracking-wide">
              OFFICIAL FEE STATEMENT
            </h3>
            <p className="text-sm mt-1 font-tabular">
              <strong>Date Printed:</strong> {todayStr}
            </p>
          </div>
        </div>

        <div className="flex flex-col md:flex-row justify-between gap-6 mb-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1 text-sm">
            <div>
              <span className="block text-xs font-semibold uppercase text-[#565d7b]">
                Student Name
              </span>
              <span className="font-semibold text-[#2d3553]">{student.fullName || "--"}</span>
            </div>
            <div>
              <span className="block text-xs font-semibold uppercase text-[#565d7b]">
                Admission No
              </span>
              <span className="font-semibold font-tabular text-[#2d3553]">
                {student.admissionNumber || "--"}
              </span>
            </div>
            <div className="sm:col-span-2">
              <span className="block text-xs font-semibold uppercase text-[#565d7b]">
                Programme
              </span>
              <span className="font-semibold text-[#2d3553]">{student.programme || "--"}</span>
            </div>
          </div>

          <div className="print-border rounded-xl bg-[#bec3cf]/20 border border-[#bec3cf] p-4 min-w-[260px] space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-[#565d7b]">Total Billed:</span>
              <span className="font-semibold font-tabular">Ksh. {formatKes(totalDebits)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#565d7b]">Total Paid:</span>
              <span className="font-semibold font-tabular text-[#007a3d]">
                Ksh. {formatKes(totalCredits)}
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-[#bec3cf] text-base font-bold">
              <span>Current Balance:</span>
              <span
                className={`font-tabular ${
                  runningBalance <= 0 ? "text-[#1e3a8a]" : "text-[#2d3553]"
                }`}
              >
                Ksh. {formatKes(runningBalance)}
              </span>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b-2 border-[#bec3cf] bg-[#bec3cf]/20 text-xs uppercase tracking-wider text-[#2d3553]">
                <th className="py-3 px-2.5">Date</th>
                <th className="py-3 px-2.5">Reference</th>
                <th className="py-3 px-2.5">Description</th>
                <th className="py-3 px-2.5 text-right">Debit (Charge)</th>
                <th className="py-3 px-2.5 text-right">Credit (Paid)</th>
                <th className="py-3 px-2.5 text-right">Running Balance</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-[#bec3cf]/60 bg-[#bec3cf]/15">
                <td className="py-3 px-2.5 font-tabular">--</td>
                <td className="py-3 px-2.5 font-tabular font-semibold">B/F</td>
                <td className="py-3 px-2.5 font-semibold">Balance Brought Forward</td>
                <td className="py-3 px-2.5 text-right">-</td>
                <td className="py-3 px-2.5 text-right">-</td>
                <td className="py-3 px-2.5 text-right font-tabular font-bold">0.00</td>
              </tr>

              {loading ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-[#565d7b]">
                    Loading ledger transactions...
                  </td>
                </tr>
              ) : (
                computedRows.map((row) => {
                  const dateFormatted = row.date
                    ? new Date(row.date).toLocaleDateString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })
                    : "--";
                  return (
                    <tr key={row.id} className="border-b border-[#bec3cf]/60">
                      <td className="py-3 px-2.5 whitespace-nowrap font-tabular">
                        {dateFormatted}
                      </td>
                      <td className="py-3 px-2.5 font-bold font-tabular">{row.reference}</td>
                      <td className="py-3 px-2.5">{row.description}</td>
                      <td className="py-3 px-2.5 text-right font-tabular">
                        {row.isDebit ? formatKes(row.amt) : "-"}
                      </td>
                      <td className="py-3 px-2.5 text-right font-tabular font-semibold text-[#007a3d]">
                        {!row.isDebit ? formatKes(row.amt) : "-"}
                      </td>
                      <td
                        className={`py-3 px-2.5 text-right font-tabular font-bold ${
                          row.balanceAfter <= 0 ? "text-[#1e3a8a]" : ""
                        }`}
                      >
                        {formatKes(row.balanceAfter)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-8 text-xs text-[#565d7b] space-y-1 italic">
          <p>* A negative balance (e.g., -500.00) indicates an overpayment (credit) in your account.</p>
          <p>* Statement generated from the Kangaru VTC Student Portal on {todayStr}.</p>
        </div>
      </section>
    </div>
  );
};
