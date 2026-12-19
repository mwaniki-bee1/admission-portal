import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { usePortalData } from "../../context/PortalDataContext";
import { KanbanItemRecord } from "../../types/portal";

const COLUMNS: KanbanItemRecord["column"][] = [
  "Pending",
  "In Review",
  "Approved",
];

export const WorkflowKanbanPage: React.FC = () => {
  const { staff } = useAuth();
  const { kanbanItems, canAccessCenter, moveKanbanItem } = usePortalData();
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");

  const visibleItems = kanbanItems
    .filter((k) => canAccessCenter(k.centerId))
    .filter((k) =>
      staff.department === "super_admin" ? true : k.department === staff.department
    )
    .filter((k) =>
      categoryFilter === "ALL" ? true : k.category === categoryFilter
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Operations &gt; Workflow Kanban
          </p>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
            Approval Workflow Kanban
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Track pending ID activations, receipt disputes, and departmental clearance approvals.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          {["ALL", "Activation", "Receipt Dispute", "Clearance"].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                categoryFilter === cat
                  ? "bg-indigo-600 text-white"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              {cat === "ALL" ? "All Tasks" : cat}
            </button>
          ))}
        </div>
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        {COLUMNS.map((col) => {
          const items = visibleItems.filter((i) => i.column === col);
          return (
            <div
              key={col}
              className="bg-slate-100/70 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                  {col}
                </h2>
                <span className="text-xs font-mono-code font-bold text-slate-500 tabular-kes">
                  {items.length}
                </span>
              </div>

              {items.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">
                  No tasks in {col}.
                </p>
              ) : (
                <div className="space-y-3">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                          {item.category}
                        </span>
                        <span className="font-mono-code">{item.updatedAt}</span>
                      </div>
                      <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {item.summary}
                      </p>

                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono-code text-slate-500">
                          {item.centerId}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {col !== "In Review" && (
                            <button
                              type="button"
                              onClick={() => moveKanbanItem(item.id, "In Review")}
                              className="px-2 py-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 rounded cursor-pointer"
                            >
                              Review
                            </button>
                          )}
                          {col !== "Approved" && (
                            <button
                              type="button"
                              onClick={() => moveKanbanItem(item.id, "Approved")}
                              className="px-2 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 rounded inline-flex items-center gap-1 cursor-pointer"
                            >
                              <span>Approve</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
};
