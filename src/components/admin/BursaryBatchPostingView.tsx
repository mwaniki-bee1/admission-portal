import React, { useState } from "react";
import { Lock, CheckCircle2, AlertCircle } from "lucide-react";
import { StudentAccount, UserRole } from "../../types/finance";
import { formatKes } from "../../data/mockTvetData";

export type BursarySource = "HELB" | "NG-CDF" | "County Bursary" | "Sponsor";

interface BursaryBatchPostingViewProps {
  role: UserRole;
  students: StudentAccount[];
  onPostBursaryBatch: (params: {
    source: BursarySource;
    eftReference: string;
    descriptionNote: string;
    allocations: Array<{ studentId: string; amount: number }>;
  }) => { ok: boolean; count?: number; total?: number; error?: string };
}

export const BursaryBatchPostingView: React.FC<BursaryBatchPostingViewProps> = ({
  role,
  students,
  onPostBursaryBatch,
}) => {
  const canPost = role === "cashier" || role === "senior_bursar";

  const [source, setSource] = useState<BursarySource>("HELB");
  const [eftReference, setEftReference] = useState("");
  const [descriptionNote, setDescriptionNote] = useState("Term 2 2026 Disbursement Batch");
  const [selectedMap, setSelectedMap] = useState<Record<string, boolean>>({});
  const [amountMap, setAmountMap] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const selectedAllocations = students
    .filter((s) => selectedMap[s.id])
    .map((s) => ({
      studentId: s.id,
      amount: Math.round(Number(amountMap[s.id] || 0)),
    }))
    .filter((a) => Number.isFinite(a.amount) && a.amount > 0);

  const batchTotal = selectedAllocations.reduce((sum, a) => sum + a.amount, 0);

  const handleToggleStudent = (id: string) => {
    setSelectedMap((prev) => {
      const next = !prev[id];
      if (next && !amountMap[id]) {
        setAmountMap((amtPrev) => ({ ...amtPrev, [id]: "10000" }));
      }
      return { ...prev, [id]: next };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!canPost) return;

    const cleanRef = eftReference.trim().toUpperCase();
    if (cleanRef.length < 5) {
      setFeedback({
        type: "error",
        text: "Enter a valid Cheque or EFT Reference number (at least 5 characters).",
      });
      return;
    }
    if (selectedAllocations.length === 0) {
      setFeedback({
        type: "error",
        text: "Select at least one student and enter a positive KES allocation.",
      });
      return;
    }

    const res = onPostBursaryBatch({
      source,
      eftReference: cleanRef,
      descriptionNote: descriptionNote.trim() || `${source} Batch Allocation`,
      allocations: selectedAllocations,
    });

    if (!res.ok) {
      setFeedback({ type: "error", text: res.error || "Batch posting failed." });
      return;
    }

    setEftReference("");
    setSelectedMap({});
    setAmountMap({});
    setFeedback({
      type: "success",
      text: `Posted ${source} batch ${cleanRef} across ${res.count} student ledger(s) totaling KES ${formatKes(
        res.total || 0
      )}.`,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0F294A]">
            HELB, NG-CDF &amp; County Bursary Batch Posting
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Credit multiple trainee accounts simultaneously from a single institutional Cheque or EFT disbursement.
          </p>
        </div>
        {!canPost && (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 bg-slate-100 border border-[#E2E8F0] rounded-lg px-3 py-2">
            <Lock className="w-3.5 h-3.5" />
            <span>Read-Only ({role.replace("_", " ")})</span>
          </span>
        )}
      </div>

      {feedback && (
        <div
          className={`flex items-start gap-2 rounded-lg px-4 py-3 text-xs font-medium border ${
            feedback.type === "error"
              ? "bg-red-50 border-red-200 text-red-900"
              : "bg-emerald-50 border-emerald-200 text-emerald-900"
          }`}
        >
          {feedback.type === "error" ? (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <label htmlFor="bursarySource" className="block font-semibold text-slate-600 mb-1">
              Funding Source
            </label>
            <select
              id="bursarySource"
              disabled={!canPost}
              value={source}
              onChange={(e) => setSource(e.target.value as BursarySource)}
              className="w-full px-3 py-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg font-semibold"
            >
              <option value="HELB">HELB (Higher Education Loans Board)</option>
              <option value="NG-CDF">NG-CDF (Constituency Bursary)</option>
              <option value="County Bursary">County Government Scholarship</option>
              <option value="Sponsor">Corporate / NGO Sponsor</option>
            </select>
          </div>

          <div>
            <label htmlFor="eftRef" className="block font-semibold text-slate-600 mb-1">
              Cheque / EFT Reference
            </label>
            <input
              id="eftRef"
              type="text"
              disabled={!canPost}
              maxLength={32}
              value={eftReference}
              onChange={(e) => setEftReference(e.target.value.toUpperCase())}
              placeholder="e.g., HELB-EFT-2026-9910"
              className="w-full px-3 py-2.5 font-mono-code uppercase bg-white border border-[#E2E8F0] rounded-lg"
              required
            />
          </div>

          <div>
            <label htmlFor="batchDesc" className="block font-semibold text-slate-600 mb-1">
              Batch Description
            </label>
            <input
              id="batchDesc"
              type="text"
              disabled={!canPost}
              maxLength={100}
              value={descriptionNote}
              onChange={(e) => setDescriptionNote(e.target.value)}
              className="w-full px-3 py-2.5 bg-white border border-[#E2E8F0] rounded-lg"
              required
            />
          </div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-sm font-bold text-[#0F294A]">
              Select Beneficiaries &amp; Allocation Amounts
            </h2>
            <p className="text-xs font-semibold text-slate-600 tabular-kes">
              Selected: {selectedAllocations.length} student(s) · Batch Total:{" "}
              <strong className="text-[#15803D]">KES {formatKes(batchTotal)}</strong>
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 w-12">Select</th>
                  <th className="py-3 px-3">Admission No</th>
                  <th className="py-3 px-3">Trainee Name</th>
                  <th className="py-3 px-3">Programme</th>
                  <th className="py-3 px-4 text-right w-44">Allocation (KES)</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => {
                  const checked = Boolean(selectedMap[s.id]);
                  return (
                    <tr key={s.id} className="border-b border-[#E2E8F0] last:border-b-0">
                      <td className="py-3 px-4">
                        <input
                          type="checkbox"
                          disabled={!canPost}
                          checked={checked}
                          onChange={() => handleToggleStudent(s.id)}
                          aria-label={`Select ${s.fullName}`}
                          className="w-4 h-4 accent-[#15803D] cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-3 font-mono-code font-bold text-[#0F294A] whitespace-nowrap">
                        {s.admissionNumber}
                      </td>
                      <td className="py-3 px-3 font-medium text-[#0F172A]">{s.fullName}</td>
                      <td className="py-3 px-3 text-slate-600">
                        {s.knqfLevel} · {s.department}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <input
                          type="number"
                          min={0}
                          max={250000}
                          disabled={!canPost || !checked}
                          value={amountMap[s.id] || ""}
                          onChange={(e) =>
                            setAmountMap((prev) => ({ ...prev, [s.id]: e.target.value }))
                          }
                          placeholder="0"
                          className="w-32 px-2.5 py-1.5 text-right text-xs font-bold tabular-kes border border-[#E2E8F0] rounded-md disabled:bg-slate-100"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="px-5 py-4 bg-[#F8FAFC] border-t border-[#E2E8F0] flex justify-end">
            <button
              type="submit"
              disabled={!canPost || selectedAllocations.length === 0}
              className="px-5 py-2.5 text-xs sm:text-sm font-bold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg cursor-pointer disabled:opacity-50"
            >
              Post Batch Credits (KES {formatKes(batchTotal)})
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
