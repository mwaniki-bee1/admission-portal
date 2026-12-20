import React, { useMemo, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { usePortalData } from "../../context/PortalDataContext";

type SignOffDept = "academics" | "finance" | "welfare" | "workshop";
type SignOffState = "Cleared" | "Pending" | "Hold";

export const ClearanceWorkflowAdminPage: React.FC = () => {
  const { staff } = useAuth();
  const { clearances, centers, canAccessCenter, updateClearanceSignOff } =
    usePortalData();
  const [toast, setToast] = useState<string | null>(null);

  const visibleClearances = useMemo(
    () => clearances.filter((c) => canAccessCenter(c.centerId)),
    [clearances, canAccessCenter]
  );

  const canSignDept = (dept: SignOffDept): boolean => {
    if (staff.department === "super_admin") return true;
    if (staff.department === "welfare") {
      return dept === "welfare" || dept === "workshop";
    }
    return staff.department === dept;
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Student Welfare &gt; Clearance
        </p>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
          Multi-Departmental Trainee Clearance Matrix
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Sign off graduation, NITA trade test, and transfer clearances across Academics, Finance, Welfare, and Workshop stores.
        </p>
      </div>

      {toast && (
        <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
          {toast}
        </div>
      )}

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <th className="py-3 px-4">Trainee</th>
                <th className="py-3 px-3">Purpose</th>
                <th className="py-3 px-3">Academics</th>
                <th className="py-3 px-3">Finance</th>
                <th className="py-3 px-3">Welfare</th>
                <th className="py-3 px-3">Workshop</th>
                <th className="py-3 px-4 text-right">Overall</th>
              </tr>
            </thead>
            <tbody>
              {visibleClearances.map((c) => {
                const center = centers.find((ct) => ct.id === c.centerId);
                const allCleared =
                  c.academics === "Cleared" &&
                  c.finance === "Cleared" &&
                  c.welfare === "Cleared" &&
                  c.workshop === "Cleared";

                const depts: SignOffDept[] = [
                  "academics",
                  "finance",
                  "welfare",
                  "workshop",
                ];

                return (
                  <tr
                    key={c.id}
                    className="border-b border-slate-100 dark:border-slate-800 last:border-b-0"
                  >
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {c.studentName}
                      </p>
                      <p className="text-[11px] font-mono-code text-slate-500">
                        {c.admissionNo} · {center?.shortName || c.centerId}
                      </p>
                    </td>
                    <td className="py-3 px-3 font-medium">{c.purpose}</td>

                    {depts.map((dept) => {
                      const val = c[dept];
                      const editable = canSignDept(dept);
                      return (
                        <td key={dept} className="py-3 px-3">
                          <select
                            disabled={!editable}
                            value={val}
                            onChange={(e) => {
                              const nextState = e.target.value as SignOffState;
                              updateClearanceSignOff(c.id, dept, nextState);
                              setToast(`Updated ${dept} sign-off for ${c.admissionNo} to ${nextState}.`);
                            }}
                            className={`px-2 py-1 text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-65 ${
                              val === "Cleared"
                                ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400"
                                : val === "Hold"
                                ? "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400"
                                : "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400"
                            }`}
                          >
                            <option value="Cleared">Cleared</option>
                            <option value="Pending">Pending</option>
                            <option value="Hold">Hold</option>
                          </select>
                        </td>
                      );
                    })}

                    <td className="py-3 px-4 text-right text-xs font-extrabold">
                      <span
                        className={
                          allCleared
                            ? "text-emerald-700 dark:text-emerald-400"
                            : "text-amber-700 dark:text-amber-400"
                        }
                      >
                        {allCleared ? "Fully Cleared" : "In Progress"}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {visibleClearances.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="py-10 text-center text-xs text-slate-500 dark:text-slate-400"
                  >
                    No clearance applications recorded for this branch filter yet.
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
