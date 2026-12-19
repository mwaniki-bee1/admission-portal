import React, { useMemo, useState } from "react";
import { CheckCircle2, FileWarning, XCircle } from "lucide-react";
import { usePortalData } from "../../context/PortalDataContext";
import { formatKsh } from "../../data/seedData";

export const ReceiptDisputeQueuePage: React.FC = () => {
  const { disputes, centers, canAccessCenter, resolveReceiptDispute } =
    usePortalData();

  const [statusFilter, setStatusFilter] = useState<
    "Pending" | "Approved" | "Rejected" | "All"
  >("Pending");
  const [notesById, setNotesById] = useState<Record<string, string>>({});

  const visibleDisputes = useMemo(() => {
    return disputes.filter((d) => {
      if (!canAccessCenter(d.centerId)) return false;
      if (statusFilter !== "All" && d.status !== statusFilter) return false;
      return true;
    });
  }, [disputes, canAccessCenter, statusFilter]);

  const pendingCount = disputes.filter(
    (d) => canAccessCenter(d.centerId) && d.status === "Pending"
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Finance &gt; Receipt Dispute Queue
          </p>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
            Physical Receipt Dispute Verification
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Inspect counter receipt photos submitted by trainees and post verified dispute adjustments directly to their fee ledger.
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1 rounded-xl">
          {(["Pending", "Approved", "Rejected", "All"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                statusFilter === tab
                  ? "bg-indigo-600 text-white"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              {tab}
              {tab === "Pending" ? ` (${pendingCount})` : ""}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {visibleDisputes.map((d) => {
          const center = centers.find((c) => c.id === d.centerId);
          const noteVal = notesById[d.id] ?? "";
          return (
            <article
              key={d.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col"
            >
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono-code text-xs font-bold text-indigo-600 dark:text-indigo-400">
                    {d.disputeRef} · Receipt {d.physicalReceiptNo}
                  </p>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                    {d.studentName}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono-code">{d.admissionNo}</span> ·{" "}
                    {center?.shortName || d.centerId} · Receipt Date {d.receiptDate}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-semibold text-slate-500">
                    Claimed Credit
                  </p>
                  <p className="text-lg font-extrabold text-emerald-700 dark:text-emerald-400 tabular-kes">
                    {formatKsh(d.claimedAmount)}
                  </p>
                </div>
              </div>

              <div className="p-5 space-y-4 flex-1 flex flex-col">
                <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-3">
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2">
                    Uploaded Counter Receipt Evidence
                  </p>
                  <img
                    src={d.receiptImageUrl}
                    alt={`Physical receipt ${d.physicalReceiptNo}`}
                    referrerPolicy="no-referrer"
                    className="w-full max-h-56 object-contain rounded border border-slate-200 dark:border-slate-700 bg-white"
                  />
                </div>

                <div className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/40 p-3 rounded-lg">
                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    Student Note:{" "}
                  </span>
                  {d.studentNotes}
                </div>

                {d.status === "Pending" ? (
                  <div className="mt-auto space-y-3 pt-2">
                    <input
                      type="text"
                      value={noteVal}
                      onChange={(e) =>
                        setNotesById((prev) => ({
                          ...prev,
                          [d.id]: e.target.value,
                        }))
                      }
                      placeholder="Bursar verification note (e.g. Verified in Cashbook #412)"
                      className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          resolveReceiptDispute(
                            d.id,
                            "Approved",
                            noteVal.trim() ||
                              `Verified counter receipt ${d.physicalReceiptNo} and credited account.`
                          )
                        }
                        className="flex-1 py-2 px-3 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer inline-flex items-center justify-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Approve &amp; Adjust Balance</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          resolveReceiptDispute(
                            d.id,
                            "Rejected",
                            noteVal.trim() ||
                              "Physical receipt number could not be matched in institutional cashbook."
                          )
                        }
                        className="py-2 px-3 text-xs font-bold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 rounded-lg cursor-pointer inline-flex items-center justify-center gap-1.5"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-auto p-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs space-y-1">
                    <p className="font-bold">
                      Status:{" "}
                      <span
                        className={
                          d.status === "Approved"
                            ? "text-emerald-700 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        }
                      >
                        {d.status}
                      </span>{" "}
                      by {d.resolvedBy}
                    </p>
                    {d.resolutionNote && (
                      <p className="text-slate-600 dark:text-slate-300">
                        {d.resolutionNote}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </article>
          );
        })}

        {visibleDisputes.length === 0 && (
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-xs text-slate-500">
            <FileWarning className="w-8 h-8 mx-auto mb-2 text-slate-400" />
            No receipt disputes found under "{statusFilter}" for this center.
          </div>
        )}
      </div>
    </div>
  );
};
