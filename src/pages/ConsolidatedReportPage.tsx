import React, { useState, useEffect } from "react";
import { collection, query, orderBy, getDocs } from "firebase/firestore";
import { Printer } from "lucide-react";
import { db } from "../firebase";
import { StudentProfile, formatKes } from "../data/catalog";

interface ConsolidatedReportPageProps {
  uid: string;
  student: StudentProfile;
}

interface PeriodEntry {
  acadYear: string;
  term: string;
  billed: number;
  paid: number;
}

function getAcademicYear(dateIso: string): string {
  const d = new Date(dateIso || Date.now());
  const year = d.getFullYear();
  return d.getMonth() >= 8 ? `${year}/${year + 1}` : `${year - 1}/${year}`;
}

function extractTermLabel(desc: string, fallbackStage: string): string {
  const lower = desc.toLowerCase();
  if (lower.includes("term 1")) return "Term 1";
  if (lower.includes("term 2")) return "Term 2";
  if (lower.includes("term 3")) return "Term 3";
  return fallbackStage || "Term 1";
}

export const ConsolidatedReportPage: React.FC<ConsolidatedReportPageProps> = ({
  uid,
  student,
}) => {
  const [entries, setEntries] = useState<PeriodEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const currentStage = student.currentStage || "Term 1";

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const q = query(
          collection(db, "students", uid, "transactions"),
          orderBy("date", "asc")
        );
        const snap = await getDocs(q);
        const periodMap = new Map<string, PeriodEntry>();

        snap.forEach((docItem) => {
          const tx = docItem.data();
          if (tx.status === "Failed" || tx.status === "Pending Confirmation") return;
          const acadYear = tx.academicYear || getAcademicYear(tx.date);
          const term = tx.term || extractTermLabel(tx.description || "", currentStage);
          const key = `${acadYear}__${term}`;

          if (!periodMap.has(key)) {
            periodMap.set(key, { acadYear, term, billed: 0, paid: 0 });
          }
          const entry = periodMap.get(key)!;
          const amt = Number(tx.amount) || 0;
          if (tx.type === "DEBIT") entry.billed += amt;
          else if (tx.type === "CREDIT") entry.paid += amt;
        });

        if (periodMap.size === 0) {
          setEntries([
            {
              acadYear: getAcademicYear(student.createdAt || new Date().toISOString()),
              term: currentStage,
              billed: Number(student.totalBilled) || 0,
              paid: Number(student.totalPaid) || 0,
            },
          ]);
        } else {
          setEntries(Array.from(periodMap.values()));
        }
      } catch {
        setEntries([
          {
            acadYear: getAcademicYear(student.createdAt || new Date().toISOString()),
            term: currentStage,
            billed: Number(student.totalBilled) || 0,
            paid: Number(student.totalPaid) || 0,
          },
        ]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [uid, student, currentStage]);

  let cumulativeBilled = 0;
  let cumulativePaid = 0;
  let runningBalance = 0;

  const rowsWithRunning = entries.map((item) => {
    cumulativeBilled += item.billed;
    cumulativePaid += item.paid;
    runningBalance += item.billed - item.paid;
    return { ...item, closingBalance: runningBalance };
  });

  const todayStr = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#2d3553]">
            Consolidated Fee Report
          </h1>
          <p className="text-sm text-[#565d7b] mt-1">
            Historical summary of billed fees, M-Pesa payments, and balances across all academic terms.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="neu-btn px-5 py-2.5 text-sm font-bold text-[#007a3d] inline-flex items-center gap-2 cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>Print Report</span>
        </button>
      </div>

      <section className="neu-card printable-area p-7 sm:p-10">
        <div className="flex flex-col sm:flex-row justify-between gap-4 pb-6 mb-6 border-b-2 border-[#bec3cf]">
          <div>
            <h2 className="text-xl font-extrabold text-[#2d3553]">
              Kangaru Vocational Training Centre
            </h2>
            <p className="text-sm text-[#565d7b]">Office of Finance · Embu, Kenya</p>
            <p className="text-sm text-[#565d7b]">
              <strong>TVETA Reg No:</strong> TVETA/PUBLIC/VTC/0085/2021
            </p>
          </div>
          <div className="sm:text-right">
            <h3 className="text-xl font-extrabold text-[#1e3a8a] tracking-wide">
              CONSOLIDATED REPORT
            </h3>
            <p className="text-sm mt-1 font-tabular">
              <strong>Generated On:</strong> {todayStr}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8 text-sm">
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
          <div>
            <span className="block text-xs font-semibold uppercase text-[#565d7b]">
              Programme
            </span>
            <span className="font-semibold text-[#2d3553]">{student.programme || "--"}</span>
          </div>
          <div>
            <span className="block text-xs font-semibold uppercase text-[#565d7b]">
              Current Stage
            </span>
            <span className="font-semibold text-[#2d3553]">{currentStage}</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b-2 border-[#bec3cf] bg-[#bec3cf]/20 text-xs uppercase tracking-wider text-[#2d3553]">
                <th className="py-3 px-3">Academic Year</th>
                <th className="py-3 px-3">Academic Term</th>
                <th className="py-3 px-3 text-right">Total Billed (Ksh)</th>
                <th className="py-3 px-3 text-right">Total Paid (Ksh)</th>
                <th className="py-3 px-3 text-right">Closing Balance (Ksh)</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-[#565d7b]">
                    Compiling consolidated financial summary...
                  </td>
                </tr>
              ) : (
                <>
                  {rowsWithRunning.map((item, idx) => {
                    const isLast = idx === rowsWithRunning.length - 1;
                    return (
                      <tr
                        key={`${item.acadYear}-${item.term}`}
                        className={`border-b border-[#bec3cf]/60 ${
                          isLast ? "bg-[#bec3cf]/15" : ""
                        }`}
                      >
                        <td className="py-4 px-3 font-bold font-tabular">{item.acadYear}</td>
                        <td className="py-4 px-3">{item.term}</td>
                        <td className="py-4 px-3 text-right font-tabular">
                          {formatKes(item.billed)}
                        </td>
                        <td className="py-4 px-3 text-right font-tabular text-[#007a3d] font-semibold">
                          {formatKes(item.paid)}
                        </td>
                        <td
                          className={`py-4 px-3 text-right font-tabular font-semibold ${
                            item.closingBalance <= 0 ? "text-[#007a3d]" : ""
                          }`}
                        >
                          {formatKes(item.closingBalance)}
                          {item.closingBalance < 0 ? " (CR)" : ""}
                        </td>
                      </tr>
                    );
                  })}
                  <tr className="border-t-2 border-[#2d3553] font-bold text-base">
                    <td colSpan={2} className="py-4 px-3 text-right">
                      CUMULATIVE TOTALS:
                    </td>
                    <td className="py-4 px-3 text-right font-tabular">
                      {formatKes(cumulativeBilled)}
                    </td>
                    <td className="py-4 px-3 text-right font-tabular text-[#007a3d]">
                      {formatKes(cumulativePaid)}
                    </td>
                    <td className="py-4 px-3 text-right font-tabular text-[#1e3a8a]">
                      {formatKes(runningBalance)}
                    </td>
                  </tr>
                </>
              )}
            </tbody>
          </table>
        </div>

        <p className="mt-8 text-xs text-[#565d7b] italic">
          * A negative balance (CR) indicates an overpayment that has been carried forward to the next term.
        </p>
      </section>
    </div>
  );
};
