import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { usePortalData } from "../../context/PortalDataContext";

export const TermUnitRegistrationPage: React.FC = () => {
  const { students, courses, canAccessCenter, updateStudentUnits } =
    usePortalData();

  const scopedStudents = useMemo(
    () => students.filter((s) => canAccessCenter(s.centerId)),
    [students, canAccessCenter]
  );

  const [selectedAdm, setSelectedAdm] = useState(
    scopedStudents[0]?.admissionNo || ""
  );
  const [savedToast, setSavedToast] = useState<string | null>(null);

  useEffect(() => {
    if (
      scopedStudents.length > 0 &&
      !scopedStudents.some((s) => s.admissionNo === selectedAdm)
    ) {
      setSelectedAdm(scopedStudents[0].admissionNo);
    } else if (scopedStudents.length === 0 && selectedAdm !== "") {
      setSelectedAdm("");
    }
  }, [scopedStudents, selectedAdm]);

  const selectedStudent =
    scopedStudents.find((s) => s.admissionNo === selectedAdm) ||
    scopedStudents[0];

  const matchingCourse = courses.find(
    (c) => c.name === selectedStudent?.course
  );

  const toggleUnit = (unitCode: string) => {
    if (!selectedStudent) return;
    const current = selectedStudent.registeredUnits;
    const next = current.includes(unitCode)
      ? current.filter((u) => u !== unitCode)
      : [...current, unitCode];
    updateStudentUnits(selectedStudent.admissionNo, next);
    setSavedToast(
      `Updated Term 2 2026 units for ${selectedStudent.admissionNo}.`
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Academics &gt; Term &amp; Unit Registration
        </p>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
          Term &amp; Unit Registration
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Register trainees for active term units and review unit enrollment lists.
        </p>
      </div>

      {savedToast && (
        <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{savedToast}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
            Select Trainee in Active Center
          </label>
          <select
            disabled={scopedStudents.length === 0}
            value={selectedStudent?.admissionNo || ""}
            onChange={(e) => {
              setSelectedAdm(e.target.value);
              setSavedToast(null);
            }}
            className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg disabled:opacity-60"
          >
            {scopedStudents.length === 0 && (
              <option value="">No trainees in active branch</option>
            )}
            {scopedStudents.map((s) => (
              <option key={s.docId} value={s.admissionNo}>
                {s.admissionNo} — {s.fullName}
              </option>
            ))}
          </select>

          {selectedStudent && (
            <div className="pt-2 text-xs text-slate-600 dark:text-slate-300 space-y-1">
              <p>
                Programme: <strong>{selectedStudent.course}</strong>
              </p>
              <p>
                Active Term: <strong>{selectedStudent.term}</strong>
              </p>
              <p className="tabular-kes">
                Registered Units:{" "}
                <strong>{selectedStudent.registeredUnits.length}</strong>
              </p>
            </div>
          )}
        </div>

        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Curriculum Units for {selectedStudent?.fullName || "Selected Trainee"}
          </h2>

          {!matchingCourse ? (
            <p className="text-xs text-slate-500">
              No matching curriculum units found for this programme.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {matchingCourse.units.map((u) => {
                const checked =
                  selectedStudent?.registeredUnits.includes(u.code) ?? false;
                return (
                  <label
                    key={u.code}
                    className="py-3 flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        <span className="font-mono-code text-indigo-600 dark:text-indigo-400">
                          {u.code}
                        </span>{" "}
                        · {u.title}
                      </p>
                      <p className="text-[11px] text-slate-500">{u.category}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleUnit(u.code)}
                      className="w-4 h-4 accent-indigo-600 cursor-pointer"
                    />
                  </label>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
