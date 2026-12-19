import React, { useMemo, useState } from "react";
import { CheckCircle2, ClipboardList, Wrench, XCircle } from "lucide-react";
import { usePortalData } from "../../context/PortalDataContext";
import { RepairRequestRecord } from "../../types/portal";

export const RepairRequestsAdminPage: React.FC = () => {
  const {
    repairs,
    studentRequests,
    centers,
    canAccessCenter,
    updateRepairTicket,
    respondStudentRequest,
  } = usePortalData();

  const [activeTab, setActiveTab] = useState<"repairs" | "requests">("repairs");
  const [assigneeDraft, setAssigneeDraft] = useState<Record<string, string>>({});
  const [replyDraft, setReplyDraft] = useState<Record<string, string>>({});

  const visibleRepairs = useMemo(
    () => repairs.filter((r) => canAccessCenter(r.centerId)),
    [repairs, canAccessCenter]
  );

  const visibleRequests = useMemo(
    () => studentRequests.filter((r) => canAccessCenter(r.centerId)),
    [studentRequests, canAccessCenter]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Student Welfare &gt; Repair &amp; Student Requests
          </p>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
            Campus Maintenance &amp; Student Services Desk
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Assign facility repair technicians and process deferments, attachment letters, and ID replacement requests.
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab("repairs")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
              activeTab === "repairs"
                ? "bg-indigo-600 text-white"
                : "text-slate-600 dark:text-slate-300"
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Repair Tickets ({visibleRepairs.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("requests")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
              activeTab === "requests"
                ? "bg-indigo-600 text-white"
                : "text-slate-600 dark:text-slate-300"
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span>Student Requests ({visibleRequests.length})</span>
          </button>
        </div>
      </div>

      {activeTab === "repairs" ? (
        <div className="space-y-4">
          {visibleRepairs.map((t) => {
            const center = centers.find((c) => c.id === t.centerId);
            const assignedVal = assigneeDraft[t.id] ?? t.assignedTo;
            return (
              <article
                key={t.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono-code font-bold text-indigo-600 dark:text-indigo-400">
                      {t.ticketRef}
                    </span>
                    <span className="text-slate-400">·</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {center?.shortName || t.centerId}
                    </span>
                    <span className="text-slate-400">·</span>
                    <span
                      className={`font-bold ${
                        t.priority === "Urgent"
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-amber-700 dark:text-amber-400"
                      }`}
                    >
                      {t.priority} Priority
                    </span>
                  </div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    {t.location} — {t.category}
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {t.description} (Reported by{" "}
                    <span className="font-mono-code">{t.admissionNo}</span> on{" "}
                    {t.createdAt})
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <input
                    type="text"
                    value={assignedVal}
                    onChange={(e) =>
                      setAssigneeDraft((prev) => ({
                        ...prev,
                        [t.id]: e.target.value,
                      }))
                    }
                    placeholder="Assign technician"
                    className="px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                  <select
                    value={t.status}
                    onChange={(e) =>
                      updateRepairTicket(
                        t.id,
                        e.target.value as RepairRequestRecord["status"],
                        assignedVal
                      )
                    }
                    className="px-3 py-1.5 text-xs font-bold bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    <option value="Open">Open</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {visibleRequests.map((r) => {
            const center = centers.find((c) => c.id === r.centerId);
            const replyVal = replyDraft[r.id] ?? r.staffReply ?? "";
            return (
              <article
                key={r.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 flex flex-col"
              >
                <div className="flex items-start justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                  <div>
                    <p className="font-mono-code text-xs font-bold text-indigo-600 dark:text-indigo-400">
                      {r.requestRef} · {r.category}
                    </p>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                      {r.studentName}
                    </h2>
                    <p className="text-xs text-slate-500">
                      <span className="font-mono-code">{r.admissionNo}</span> ·{" "}
                      {center?.shortName || r.centerId} · {r.submittedAt}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-bold ${
                      r.status === "Approved"
                        ? "text-emerald-700 dark:text-emerald-400"
                        : r.status === "Rejected"
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-amber-700 dark:text-amber-400"
                    }`}
                  >
                    {r.status}
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                  {r.details}
                </p>

                <div className="mt-auto space-y-2.5">
                  <input
                    type="text"
                    value={replyVal}
                    onChange={(e) =>
                      setReplyDraft((prev) => ({
                        ...prev,
                        [r.id]: e.target.value,
                      }))
                    }
                    placeholder="Official Welfare Office response..."
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        respondStudentRequest(
                          r.id,
                          "Approved",
                          replyVal.trim() || "Approved by Student Welfare Office."
                        )
                      }
                      className="flex-1 py-2 px-3 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Approve</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        respondStudentRequest(
                          r.id,
                          "Rejected",
                          replyVal.trim() || "Declined — contact Welfare desk."
                        )
                      }
                      className="py-2 px-3 text-xs font-bold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>Decline</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
