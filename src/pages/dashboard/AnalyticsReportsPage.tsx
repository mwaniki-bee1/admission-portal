import React, { useMemo } from "react";
import { Download } from "lucide-react";
import { usePortalData } from "../../context/PortalDataContext";
import { formatKsh } from "../../data/seedData";

export const AnalyticsReportsPage: React.FC = () => {
  const { centers, students, transactions, canAccessCenter, getStudentBalance } =
    usePortalData();

  const branchSummary = useMemo(() => {
    return centers
      .filter((c) => canAccessCenter(c.id))
      .map((center) => {
        const branchStudents = students.filter((s) => s.centerId === center.id);
        const branchTxs = transactions.filter((t) => t.centerId === center.id);
        const billed = branchTxs
          .filter((t) => t.type === "DEBIT")
          .reduce((sum, t) => sum + t.amount, 0);
        const collected = branchTxs
          .filter((t) => t.type === "CREDIT")
          .reduce((sum, t) => sum + t.amount, 0);
        const cleared = branchStudents.filter(
          (s) => getStudentBalance(s.admissionNo).clearedForExams
        ).length;

        return {
          center,
          trainees: branchStudents.length,
          billed,
          collected,
          balance: Math.max(0, billed - collected),
          collectionRate: billed > 0 ? Math.round((collected / billed) * 100) : 100,
          cleared,
        };
      });
  }, [centers, students, transactions, canAccessCenter, getStudentBalance]);

  const exportCsv = () => {
    const header = [
      "Center ID",
      "Center Name",
      "Type",
      "Trainees",
      "Total Billed (Ksh)",
      "Total Collected (Ksh)",
      "Outstanding (Ksh)",
      "Collection Rate (%)",
      "Exam Cleared",
    ];
    const rows = branchSummary.map((b) => [
      b.center.id,
      `"${b.center.name}"`,
      b.center.type,
      b.trainees,
      b.billed,
      b.collected,
      b.balance,
      b.collectionRate,
      b.cleared,
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kvtc-branch-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Home &gt; Analytics &amp; Reports
          </p>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
            TVET &amp; Financial Reporting
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Branch-separated performance across Main TVET KNEC/CDACC and MCA Empowerment NITA programs.
          </p>
        </div>

        <button
          type="button"
          onClick={exportCsv}
          className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg inline-flex items-center gap-2 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Export Branch Report (CSV)</span>
        </button>
      </div>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Center Collection &amp; Exam Clearance Summary
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <th className="py-3 px-4">Center Name</th>
                <th className="py-3 px-3">Type</th>
                <th className="py-3 px-3 text-right">Trainees</th>
                <th className="py-3 px-3 text-right">Total Billed</th>
                <th className="py-3 px-3 text-right">Collected</th>
                <th className="py-3 px-3 text-right">Outstanding</th>
                <th className="py-3 px-3 text-right">Collection %</th>
                <th className="py-3 px-4 text-right">Exam Cleared</th>
              </tr>
            </thead>
            <tbody>
              {branchSummary.map((b) => (
                <tr
                  key={b.center.id}
                  className="border-b border-slate-100 dark:border-slate-800 last:border-b-0 hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                >
                  <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                    {b.center.name}
                    <p className="text-[11px] font-normal text-slate-500">
                      {b.center.wardOrSubCounty}
                    </p>
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-300">
                    {b.center.type === "main" ? "Main TVET" : "MCA Empowerment"}
                  </td>
                  <td className="py-3 px-3 text-right font-semibold tabular-kes">
                    {b.trainees}
                  </td>
                  <td className="py-3 px-3 text-right tabular-kes">
                    {formatKsh(b.billed)}
                  </td>
                  <td className="py-3 px-3 text-right font-semibold text-emerald-700 dark:text-emerald-400 tabular-kes">
                    {formatKsh(b.collected)}
                  </td>
                  <td className="py-3 px-3 text-right font-semibold text-rose-600 dark:text-rose-400 tabular-kes">
                    {formatKsh(b.balance)}
                  </td>
                  <td className="py-3 px-3 text-right font-bold tabular-kes">
                    {b.collectionRate}%
                  </td>
                  <td className="py-3 px-4 text-right font-mono-code tabular-kes">
                    {b.cleared} / {b.trainees}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
