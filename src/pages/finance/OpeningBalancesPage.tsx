import React, { useEffect, useMemo, useState } from "react";
import { AlertCircle, BookOpenCheck, CheckCircle2, Download, Upload } from "lucide-react";
import { usePortalData } from "../../context/PortalDataContext";
import { formatKsh } from "../../data/seedData";
import { OpeningBalanceRecord } from "../../types/portal";

const SAMPLE_OB_CSV = `admissionNo,balanceType,amount,cutoffDate,referenceBookNo,notes
ICT/109/2025,Arrears (Debit),1500,2026-01-05,FOLIO-BK-2025-114,2025 Term 3 workshop materials balance`;

export const OpeningBalancesPage: React.FC = () => {
  const {
    students,
    openingBalances,
    canAccessCenter,
    postOpeningBalance,
  } = usePortalData();

  const accessibleStudents = useMemo(
    () => students.filter((s) => canAccessCenter(s.centerId)),
    [students, canAccessCenter]
  );

  // Single-entry state
  const [selectedAdm, setSelectedAdm] = useState(
    accessibleStudents[0]?.admissionNo || ""
  );
  const [balanceType, setBalanceType] =
    useState<OpeningBalanceRecord["balanceType"]>("Arrears (Debit)");
  const [amount, setAmount] = useState("");
  const [cutoffDate, setCutoffDate] = useState("2026-01-05");
  const [referenceBookNo, setReferenceBookNo] = useState("");
  const [notes, setNotes] = useState("");
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  // Bulk CSV state
  const [csvText, setCsvText] = useState("");
  const [bulkReport, setBulkReport] = useState<string | null>(null);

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

  const visibleBalances = useMemo(
    () => openingBalances.filter((b) => canAccessCenter(b.centerId)),
    [openingBalances, canAccessCenter]
  );

  const parsedCsv = useMemo(() => {
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) return [];
    const headers = lines[0].split(",").map((h) => h.trim());

    return lines.slice(1).map((line, idx) => {
      const cols = line.split(",").map((c) => c.trim());
      const row: Record<string, string> = {};
      headers.forEach((h, i) => {
        row[h] = cols[i] || "";
      });
      const adm = (row.admissionNo || "").toUpperCase();
      const stu = accessibleStudents.find((s) => s.admissionNo === adm);
      const amt = Number(row.amount);
      const bType: OpeningBalanceRecord["balanceType"] =
        row.balanceType === "Overpayment (Credit)"
          ? "Overpayment (Credit)"
          : "Arrears (Debit)";
      const valid = Boolean(stu) && Number.isFinite(amt) && amt > 0 && Boolean(row.referenceBookNo);
      const reason = !stu
        ? "Admission No not found in accessible Academics roster"
        : !Number.isFinite(amt) || amt <= 0
        ? "Invalid amount"
        : !row.referenceBookNo
        ? "Missing Folio Book Ref"
        : "";

      return {
        idx: idx + 1,
        adm,
        stu,
        balanceType: bType,
        amount: amt,
        cutoffDate: row.cutoffDate || "2026-01-05",
        referenceBookNo: row.referenceBookNo || "",
        notes: row.notes || "Migrated Opening Balance",
        valid,
        reason,
      };
    });
  }, [csvText, accessibleStudents]);

  const handleSingleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const stu = accessibleStudents.find((s) => s.admissionNo === selectedAdm);
    if (!stu) {
      setFeedback({ ok: false, message: "Select a valid trainee." });
      return;
    }
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setFeedback({ ok: false, message: "Enter a positive Ksh. balance amount." });
      return;
    }
    if (!referenceBookNo.trim()) {
      setFeedback({
        ok: false,
        message: "Physical ledger folio / cashbook reference is required.",
      });
      return;
    }

    const res = postOpeningBalance({
      admissionNo: stu.admissionNo,
      centerId: stu.centerId,
      cutoffDate,
      balanceType,
      amount: amt,
      referenceBookNo: referenceBookNo.trim().toUpperCase(),
      notes: notes.trim() || "Verified opening balance brought forward",
    });

    if (!res.ok) {
      setFeedback({ ok: false, message: res.error || "Failed to post opening balance." });
      return;
    }

    setFeedback({
      ok: true,
      message: `Opening balance (${balanceType}: ${formatKsh(amt)}) posted for ${stu.admissionNo}.`,
    });
    setAmount("");
    setReferenceBookNo("");
    setNotes("");
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([SAMPLE_OB_CSV], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "kvtc_opening_balances_template.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setCsvText(reader.result);
    };
    reader.readAsText(file);
  };

  const handleBulkPost = () => {
    const validRows = parsedCsv.filter((r) => r.valid && r.stu);
    if (validRows.length === 0) {
      setBulkReport("No valid rows available to import.");
      return;
    }
    let posted = 0;
    for (const r of validRows) {
      if (!r.stu) continue;
      const res = postOpeningBalance({
        admissionNo: r.stu.admissionNo,
        centerId: r.stu.centerId,
        cutoffDate: r.cutoffDate,
        balanceType: r.balanceType,
        amount: r.amount,
        referenceBookNo: r.referenceBookNo.toUpperCase(),
        notes: r.notes,
      });
      if (res.ok) posted += 1;
    }
    setBulkReport(`Successfully posted ${posted} verified opening balance(s) to the ledger.`);
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Finance &gt; Opening Balances
        </p>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
          Verified Opening Balances (Pre-Portal Migration)
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Bring forward verified arrears or overpayments from physical cashbooks for continuing trainees in the Academics roster.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Single Entry Opening Balance */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BookOpenCheck className="w-4 h-4 text-indigo-600" />
            <span>Single-Trainee Opening Balance Entry</span>
          </h2>

          {feedback && (
            <div
              className={`p-3 rounded-lg border text-xs font-medium flex items-center gap-2 ${
                feedback.ok
                  ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300"
                  : "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300"
              }`}
            >
              {feedback.ok ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          <form onSubmit={handleSingleSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Trainee (Existing Admission No)
              </label>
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Balance Direction
                </label>
                <select
                  value={balanceType}
                  onChange={(e) =>
                    setBalanceType(e.target.value as OpeningBalanceRecord["balanceType"])
                  }
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                >
                  <option value="Arrears (Debit)">Arrears (Debit)</option>
                  <option value="Overpayment (Credit)">Overpayment (Credit)</option>
                </select>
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
                  placeholder="2500"
                  className="w-full px-3 py-2 text-xs sm:text-sm tabular-kes bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Cutoff Date
                </label>
                <input
                  type="date"
                  value={cutoffDate}
                  onChange={(e) => setCutoffDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Physical Ledger Folio Ref
                </label>
                <input
                  type="text"
                  value={referenceBookNo}
                  onChange={(e) => setReferenceBookNo(e.target.value)}
                  placeholder="FOLIO-BK-2025-102"
                  className="w-full px-3 py-2 text-xs sm:text-sm font-mono-code bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Audit Notes
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Verified against Bursar Votehead Ledger Book 2025"
                className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>

            <button
              type="submit"
              disabled={accessibleStudents.length === 0}
              className="px-4 py-2 text-xs sm:text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg cursor-pointer"
            >
              Post Verified Opening Balance
            </button>
          </form>
        </section>

        {/* Bulk CSV Opening Balance Import */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Upload className="w-4 h-4 text-emerald-600" />
              <span>Bulk CSV Opening Balance Import</span>
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="px-2.5 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 rounded-lg inline-flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV Template</span>
              </button>
              <label className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg cursor-pointer">
                <span>Upload .csv</span>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleCsvUpload}
                  className="sr-only"
                />
              </label>
            </div>
          </div>

          <textarea
            rows={4}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder="Paste CSV rows (admissionNo,balanceType,amount,cutoffDate,referenceBookNo,notes) or upload a .csv file above..."
            className="w-full px-3 py-2 text-xs font-mono-code bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
          />

          <div className="space-y-1.5">
            {parsedCsv.map((r) => (
              <div
                key={r.idx}
                className={`px-3 py-2 rounded-lg border text-xs flex items-center justify-between gap-2 ${
                  r.valid
                    ? "bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800"
                    : "bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800"
                }`}
              >
                <div className="min-w-0">
                  <span className="font-mono-code font-bold">{r.adm || "BLANK"}</span>
                  <span className="mx-2 text-slate-400">·</span>
                  <span>{r.balanceType}</span>
                  {!r.valid && (
                    <span className="ml-2 text-rose-700 dark:text-rose-300 font-semibold">
                      ({r.reason})
                    </span>
                  )}
                </div>
                <span className="font-bold tabular-kes shrink-0">
                  {Number.isFinite(r.amount) ? formatKsh(r.amount) : "--"}
                </span>
              </div>
            ))}
          </div>

          {bulkReport && (
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              {bulkReport}
            </p>
          )}

          <button
            type="button"
            onClick={handleBulkPost}
            className="px-4 py-2 text-xs sm:text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
          >
            Import Valid Rows ({parsedCsv.filter((r) => r.valid).length})
          </button>
        </section>
      </div>

      {/* Audit Log of Migrated Opening Balances */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Migrated Opening Balances Log
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <th className="py-3 px-4">Admission No</th>
                <th className="py-3 px-3">Cutoff Date</th>
                <th className="py-3 px-3">Folio Book Ref</th>
                <th className="py-3 px-3">Balance Type</th>
                <th className="py-3 px-3 text-right">Amount</th>
                <th className="py-3 px-3">Notes</th>
                <th className="py-3 px-4">Posted By</th>
              </tr>
            </thead>
            <tbody>
              {visibleBalances.map((ob) => (
                <tr
                  key={ob.id}
                  className="border-b border-slate-100 dark:border-slate-800 last:border-b-0"
                >
                  <td className="py-3 px-4 font-mono-code font-bold text-indigo-600 dark:text-indigo-400">
                    {ob.admissionNo}
                  </td>
                  <td className="py-3 px-3 text-slate-500">{ob.cutoffDate}</td>
                  <td className="py-3 px-3 font-mono-code font-semibold">
                    {ob.referenceBookNo}
                  </td>
                  <td className="py-3 px-3 font-semibold">
                    <span
                      className={
                        ob.balanceType === "Arrears (Debit)"
                          ? "text-amber-700 dark:text-amber-400"
                          : "text-emerald-700 dark:text-emerald-400"
                      }
                    >
                      {ob.balanceType}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right font-bold tabular-kes">
                    {formatKsh(ob.amount)}
                  </td>
                  <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                    {ob.notes}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-500">{ob.postedBy}</td>
                </tr>
              ))}
              {visibleBalances.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="py-8 text-center text-xs text-slate-500"
                  >
                    No opening balances recorded for this center filter.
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
