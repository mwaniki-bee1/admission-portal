import React, { useMemo, useState } from "react";
import { CheckCircle2, ShieldCheck, UserCheck, XCircle } from "lucide-react";
import { usePortalData } from "../../context/PortalDataContext";

export const AccountActivationsPage: React.FC = () => {
  const { activations, students, centers, canAccessCenter, reviewActivation } =
    usePortalData();

  const [statusFilter, setStatusFilter] = useState<
    "Pending" | "Approved" | "Rejected" | "All"
  >("Pending");
  const [notesById, setNotesById] = useState<Record<string, string>>({});

  const visibleActivations = useMemo(() => {
    return activations.filter((a) => {
      if (!canAccessCenter(a.centerId)) return false;
      if (statusFilter !== "All" && a.status !== statusFilter) return false;
      return true;
    });
  }, [activations, canAccessCenter, statusFilter]);

  const pendingCount = activations.filter(
    (a) => canAccessCenter(a.centerId) && a.status === "Pending"
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Student Welfare &gt; Account Activations
          </p>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
            Continuing Trainee Portal Account Activations
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Verify School ID Cards and Admission Letters submitted by continuing students claiming pre-loaded admission numbers.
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
        {visibleActivations.map((act) => {
          const center = centers.find((c) => c.id === act.centerId);
          const rosterMatch = students.find(
            (s) => s.admissionNo === act.admissionNo
          );
          const noteVal = notesById[act.id] ?? "";

          return (
            <article
              key={act.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 flex flex-col"
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
                <div>
                  <p className="font-mono-code text-xs font-bold text-indigo-600 dark:text-indigo-400">
                    {act.admissionNo} · {center?.shortName || act.centerId}
                  </p>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                    {act.studentName}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {act.phone} · {act.email}
                  </p>
                </div>
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  {act.submittedAt}
                </span>
              </div>

              <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1.5 text-xs">
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  Uploaded Proof: {act.documentType}
                </p>
                <p className="font-mono-code text-slate-600 dark:text-slate-300">
                  {act.documentPreviewLabel}
                </p>
                <p
                  className={`font-semibold inline-flex items-center gap-1 pt-1 ${
                    rosterMatch
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400"
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>
                    {rosterMatch
                      ? `Matched Academics Roster (${rosterMatch.course})`
                      : "Admission No not found in Academics roster"}
                  </span>
                </p>
              </div>

              {act.status === "Pending" ? (
                <div className="mt-auto space-y-3">
                  <input
                    type="text"
                    value={noteVal}
                    onChange={(e) =>
                      setNotesById((prev) => ({
                        ...prev,
                        [act.id]: e.target.value,
                      }))
                    }
                    placeholder="Welfare verification remark (optional)"
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={!rosterMatch}
                      onClick={() =>
                        reviewActivation(
                          act.id,
                          "Approved",
                          noteVal.trim() || "School ID verified against registry."
                        )
                      }
                      className="flex-1 py-2 px-3 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg cursor-pointer inline-flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Approve &amp; Activate Portal</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        reviewActivation(
                          act.id,
                          "Rejected",
                          noteVal.trim() ||
                            "Document mismatch — please re-upload clear School ID."
                        )
                      }
                      className="py-2 px-3 text-xs font-bold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-lg cursor-pointer inline-flex items-center justify-center gap-1.5"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>Reject</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-auto p-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs">
                  <p className="font-bold">
                    Decision:{" "}
                    <span
                      className={
                        act.status === "Approved"
                          ? "text-emerald-700 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      }
                    >
                      {act.status}
                    </span>{" "}
                    {act.reviewedBy ? `by ${act.reviewedBy}` : ""}
                  </p>
                  {act.reviewerNote && (
                    <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                      {act.reviewerNote}
                    </p>
                  )}
                </div>
              )}
            </article>
          );
        })}

        {visibleActivations.length === 0 && (
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-xs text-slate-500">
            <UserCheck className="w-8 h-8 mx-auto mb-2 text-slate-400" />
            No account activation requests in "{statusFilter}".
          </div>
        )}
      </div>
    </div>
  );
};
