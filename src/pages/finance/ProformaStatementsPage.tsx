import React, { useEffect, useMemo, useState } from "react";
import { Download, FileText, Printer } from "lucide-react";
import { usePortalData } from "../../context/PortalDataContext";
import { formatKsh } from "../../data/seedData";

export const ProformaStatementsPage: React.FC = () => {
  const {
    students,
    centers,
    transactions,
    proformas,
    canAccessCenter,
    getStudentBalance,
    createProformaInvoice,
  } = usePortalData();

  const accessibleStudents = useMemo(
    () => students.filter((s) => canAccessCenter(s.centerId)),
    [students, canAccessCenter]
  );

  const [selectedAdm, setSelectedAdm] = useState(
    accessibleStudents[0]?.admissionNo || ""
  );
  const [sponsorName, setSponsorName] = useState("Manyatta NG-CDF Bursary Committee");
  const [proformaAmt, setProformaAmt] = useState("15750");
  const [issuedToast, setIssuedToast] = useState<string | null>(null);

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

  const activeStu =
    accessibleStudents.find((s) => s.admissionNo === selectedAdm) ||
    accessibleStudents[0];

  const activeCenter = activeStu
    ? centers.find((c) => c.id === activeStu.centerId)
    : null;

  const balanceSummary = activeStu
    ? getStudentBalance(activeStu.admissionNo)
    : null;

  const studentTxs = useMemo(() => {
    if (!activeStu) return [];
    return transactions.filter((t) => t.admissionNo === activeStu.admissionNo);
  }, [transactions, activeStu]);

  const visibleProformas = useMemo(
    () => proformas.filter((p) => canAccessCenter(p.centerId)),
    [proformas, canAccessCenter]
  );

  const handleIssueProforma = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStu) return;
    const amt = Number(proformaAmt);
    if (!Number.isFinite(amt) || amt <= 0) return;
    createProformaInvoice(
      activeStu.admissionNo,
      sponsorName.trim() || "County / NG-CDF Bursary Sponsor",
      amt
    );
    setIssuedToast(
      `Proforma invoice for ${formatKsh(amt)} issued for ${activeStu.fullName}.`
    );
  };

  const handleExportConsolidatedCsv = () => {
    const header =
      "admissionNo,fullName,center,course,totalBilled,totalPaid,currentBalance,paidPct";
    const rows = accessibleStudents.map((s) => {
      const bal = getStudentBalance(s.admissionNo);
      const cName = centers.find((c) => c.id === s.centerId)?.shortName || s.centerId;
      return `"${s.admissionNo}","${s.fullName}","${cName}","${s.course}",${bal.totalBilled},${bal.totalPaid},${bal.currentBalance},${bal.paidPct}%`;
    });
    const csv = [header, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "kvtc_consolidated_fee_report.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 no-print">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Finance &gt; Proforma &amp; Statements
          </p>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
            Trainee Fee Statements &amp; Bursary Proforma Invoices
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Inspect live running balances, issue NG-CDF / County Bursary proformas, and export consolidated fee reports.
          </p>
        </div>

        <button
          type="button"
          disabled={accessibleStudents.length === 0}
          onClick={handleExportConsolidatedCsv}
          className="px-3.5 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 disabled:opacity-50 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Download className="w-4 h-4 text-emerald-600" />
          <span>Export Branch Fee CSV</span>
        </button>
      </div>

      {/* Trainee Selector + Generate Proforma */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 no-print">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            1. Select Trainee Account
          </h2>
          <select
            disabled={accessibleStudents.length === 0}
            value={activeStu?.admissionNo || ""}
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
          {activeStu && balanceSummary && (
            <div className="pt-2 space-y-1 text-xs text-slate-600 dark:text-slate-300">
              <p>
                Campus: <strong>{activeCenter?.shortName}</strong>
              </p>
              <p>
                Course: <strong>{activeStu.course}</strong>
              </p>
              <p>
                Cleared %:{" "}
                <strong className="tabular-kes">{balanceSummary.paidPct}%</strong>
              </p>
            </div>
          )}
        </section>

        <section className="xl:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FileText className="w-4 h-4 text-indigo-600" />
            <span>2. Issue Official Bursary / Sponsor Proforma Invoice</span>
          </h2>
          {issuedToast && (
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              {issuedToast}
            </p>
          )}
          <form
            onSubmit={handleIssueProforma}
            className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Sponsor / NG-CDF / County Ward
              </label>
              <input
                type="text"
                value={sponsorName}
                onChange={(e) => setSponsorName(e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Proforma Amount (Ksh.)
              </label>
              <input
                type="number"
                min="1"
                value={proformaAmt}
                onChange={(e) => setProformaAmt(e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm tabular-kes bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>
            <button
              type="submit"
              disabled={!activeStu}
              className="py-2 px-4 text-xs sm:text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg cursor-pointer"
            >
              Generate Proforma
            </button>
          </form>
        </section>
      </div>

      {/* Printable Official Fee Statement */}
      {activeStu && balanceSummary && (
        <section className="print-only-sheet bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                KANGARU VOCATIONAL TRAINING CENTRE · OFFICIAL FEE STATEMENT
              </p>
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">
                {activeStu.fullName}
              </h2>
              <p className="text-xs font-mono-code text-slate-600 dark:text-slate-300 mt-0.5">
                Admission No: {activeStu.admissionNo} · {activeCenter?.name}
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print px-3.5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print Statement</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <p className="text-xs text-slate-500">Total Billed</p>
              <p className="text-lg font-extrabold tabular-kes mt-0.5">
                {formatKsh(balanceSummary.totalBilled)}
              </p>
            </div>
            <div className="p-3.5 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
              <p className="text-xs text-emerald-700 dark:text-emerald-300">
                Total Paid / Credited
              </p>
              <p className="text-lg font-extrabold tabular-kes text-emerald-700 dark:text-emerald-400 mt-0.5">
                {formatKsh(balanceSummary.totalPaid)}
              </p>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <p className="text-xs text-slate-500">Current Balance Due</p>
              <p
                className={`text-lg font-extrabold tabular-kes mt-0.5 ${
                  balanceSummary.currentBalance > 0
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-emerald-700 dark:text-emerald-400"
                }`}
              >
                {formatKsh(balanceSummary.currentBalance)}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-500">
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 px-3">Ref</th>
                  <th className="py-2 px-3">Channel &amp; Description</th>
                  <th className="py-2 px-3 text-right">Debit</th>
                  <th className="py-2 pl-3 text-right">Credit</th>
                </tr>
              </thead>
              <tbody>
                {studentTxs.map((tx) => (
                  <tr
                    key={tx.id}
                    className="border-b border-slate-100 dark:border-slate-800 last:border-b-0"
                  >
                    <td className="py-2 pr-3 text-xs text-slate-500">
                      {tx.date.slice(0, 10)}
                    </td>
                    <td className="py-2 px-3 font-mono-code font-semibold">
                      {tx.receiptRef}
                    </td>
                    <td className="py-2 px-3">
                      <span className="font-semibold">{tx.channel}:</span>{" "}
                      {tx.description}
                    </td>
                    <td className="py-2 px-3 text-right tabular-kes">
                      {tx.type === "DEBIT" ? formatKsh(tx.amount) : "--"}
                    </td>
                    <td className="py-2 pl-3 text-right tabular-kes text-emerald-700 dark:text-emerald-400 font-semibold">
                      {tx.type === "CREDIT" ? formatKsh(tx.amount) : "--"}
                    </td>
                  </tr>
                ))}
                {studentTxs.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-6 text-center text-xs text-slate-500 dark:text-slate-400"
                    >
                      No ledger entries recorded for this trainee yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Issued Proforma Invoices */}
      <section className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Issued Proforma Invoices
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <th className="py-3 px-4">Proforma Ref</th>
                <th className="py-3 px-3">Trainee</th>
                <th className="py-3 px-3">Sponsor / Bursary Body</th>
                <th className="py-3 px-3 text-right">Amount</th>
                <th className="py-3 px-4 text-right">Issued</th>
              </tr>
            </thead>
            <tbody>
              {visibleProformas.map((p) => (
                <tr
                  key={p.id}
                  className="border-b border-slate-100 dark:border-slate-800 last:border-b-0"
                >
                  <td className="py-3 px-4 font-mono-code font-bold text-indigo-600 dark:text-indigo-400">
                    {p.proformaRef}
                  </td>
                  <td className="py-3 px-3">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {p.studentName}
                    </p>
                    <p className="text-[11px] font-mono-code text-slate-500">
                      {p.admissionNo}
                    </p>
                  </td>
                  <td className="py-3 px-3">{p.sponsorName}</td>
                  <td className="py-3 px-3 text-right font-bold tabular-kes">
                    {formatKsh(p.totalAmount)}
                  </td>
                  <td className="py-3 px-4 text-right text-xs text-slate-500">
                    {p.createdAt.slice(0, 10)}
                  </td>
                </tr>
              ))}
              {visibleProformas.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="py-8 text-center text-xs text-slate-500 dark:text-slate-400"
                  >
                    No proforma invoices issued for this branch filter yet.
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
