import React, { useEffect, useMemo, useState } from "react";
import { Plus, Printer } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { usePortalData } from "../../context/PortalDataContext";
import { ResultSlipRecord, TermUnitScore } from "../../types/portal";

function computeGrade(score: number): {
  grade: TermUnitScore["grade"];
  remark: string;
} {
  if (score >= 80) return { grade: "Distinction", remark: "Competent" };
  if (score >= 65) return { grade: "Credit", remark: "Competent" };
  if (score >= 50) return { grade: "Pass", remark: "Competent" };
  if (score >= 40) return { grade: "Referred", remark: "Supplementary" };
  return { grade: "Fail", remark: "Retake" };
}

export const ResultSlipsMigrationPage: React.FC = () => {
  const { staff } = useAuth();
  const { students, courses, resultSlips, canAccessCenter, saveResultSlip } =
    usePortalData();

  const scopedStudents = useMemo(
    () => students.filter((s) => canAccessCenter(s.centerId)),
    [students, canAccessCenter]
  );

  const [selectedAdm, setSelectedAdm] = useState(
    scopedStudents[0]?.admissionNo || ""
  );
  const [priorStage, setPriorStage] = useState("Module I (Physical Register)");
  const [priorOutcome, setPriorOutcome] = useState("Pass / Competent");
  const [printMode, setPrintMode] = useState(false);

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

  useEffect(() => {
    const onAfterPrint = () => setPrintMode(false);
    window.addEventListener("afterprint", onAfterPrint);
    return () => window.removeEventListener("afterprint", onAfterPrint);
  }, []);

  const student =
    scopedStudents.find((s) => s.admissionNo === selectedAdm) ||
    scopedStudents[0];

  const activeSlip: ResultSlipRecord = useMemo(() => {
    const found = resultSlips.find((r) => r.admissionNo === student?.admissionNo);
    if (found) return found;
    const crs = courses.find((c) => c.name === student?.course);
    return {
      id: `res-${student?.docId || "new"}`,
      admissionNo: student?.admissionNo || "",
      centerId: student?.centerId || "main_tvet",
      term: student?.term || "Term 2 2026",
      priorOutcomes: [],
      unitScores: (crs?.units || []).map((u) => ({
        unitCode: u.code,
        unitTitle: u.title,
        score: 70,
        grade: "Credit",
        remark: "Competent",
      })),
      status: "Draft",
      updatedBy: staff.name,
      updatedAt: new Date().toISOString(),
    };
  }, [resultSlips, student, courses, staff.name]);

  const handleScoreChange = (idx: number, raw: number) => {
    if (!student) return;
    const score = Math.max(0, Math.min(100, Number(raw) || 0));
    const { grade, remark } = computeGrade(score);
    const updatedScores = activeSlip.unitScores.map((u, i) =>
      i === idx ? { ...u, score, grade, remark } : u
    );
    saveResultSlip({
      ...activeSlip,
      unitScores: updatedScores,
      updatedBy: staff.name,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAddPriorOutcome = (e: React.FormEvent) => {
    e.preventDefault();
    if (!student || !priorStage.trim() || !priorOutcome.trim()) return;
    saveResultSlip({
      ...activeSlip,
      priorOutcomes: [
        ...activeSlip.priorOutcomes,
        {
          stageLabel: priorStage.trim(),
          outcome: priorOutcome.trim(),
          recordedAt: new Date().toISOString().slice(0, 10),
        },
      ],
      updatedBy: staff.name,
      updatedAt: new Date().toISOString(),
    });
  };

  const togglePublish = () => {
    if (!student) return;
    saveResultSlip({
      ...activeSlip,
      status: activeSlip.status === "Published" ? "Draft" : "Published",
      updatedBy: staff.name,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Academics &gt; Result Slips &amp; Prior Outcomes
          </p>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
            Academic Result Slips &amp; Prior Outcome Migration
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Record summarized prior-stage outcomes alongside current-term scores and print official slips.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!student}
            onClick={togglePublish}
            className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg cursor-pointer"
          >
            {activeSlip.status === "Published" ? "Revert to Draft" : "Publish Result Slip"}
          </button>
          <button
            type="button"
            disabled={!student}
            onClick={() => {
              setPrintMode(true);
              setTimeout(() => window.print(), 120);
            }}
            className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print Result Slip</span>
          </button>
        </div>
      </div>

      {/* Trainee Selector */}
      <div className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-1 min-w-[240px]">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap">
            Trainee:
          </label>
          <select
            disabled={scopedStudents.length === 0}
            value={student?.admissionNo || ""}
            onChange={(e) => setSelectedAdm(e.target.value)}
            className="w-full max-w-md px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg disabled:opacity-60"
          >
            {scopedStudents.length === 0 && (
              <option value="">No trainees in active branch</option>
            )}
            {scopedStudents.map((s) => (
              <option key={s.docId} value={s.admissionNo}>
                {s.admissionNo} — {s.fullName} ({s.course})
              </option>
            ))}
          </select>
        </div>
        <span
          className={`text-xs font-bold ${
            activeSlip.status === "Published"
              ? "text-emerald-600 dark:text-emerald-400"
              : "text-amber-600 dark:text-amber-400"
          }`}
        >
          Status: {student ? activeSlip.status : "No Trainee Selected"}
        </span>
      </div>

      {!student ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-xs text-slate-500 dark:text-slate-400">
          No trainees found in your live Firebase database for this branch filter.
        </div>
      ) : (
      /* Prior Outcomes Migration + Printable Result Sheet */
      <div className={`grid grid-cols-1 ${printMode ? "" : "lg:grid-cols-3"} gap-6`}>
        <div className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Migrate Prior Physical Register Outcomes
          </h2>
          <form onSubmit={handleAddPriorOutcome} className="space-y-3">
            <input
              type="text"
              value={priorStage}
              onChange={(e) => setPriorStage(e.target.value)}
              placeholder="Stage (e.g. Module I, NITA Grade III)"
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
            <input
              type="text"
              value={priorOutcome}
              onChange={(e) => setPriorOutcome(e.target.value)}
              placeholder="Outcome (e.g. Pass, Competent)"
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
            <button
              type="submit"
              className="w-full py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Attach Prior Outcome</span>
            </button>
          </form>

          {activeSlip.priorOutcomes.length > 0 && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs">
              <p className="font-semibold text-slate-600 dark:text-slate-300">
                Recorded Historical Stages
              </p>
              {activeSlip.priorOutcomes.map((po, i) => (
                <div key={i} className="bg-slate-50 dark:bg-slate-800 p-2.5 rounded-lg">
                  <p className="font-bold text-slate-900 dark:text-white">
                    {po.stageLabel}
                  </p>
                  <p className="text-emerald-700 dark:text-emerald-400">
                    {po.outcome} · {po.recordedAt}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Result Slip Table (Printable Sheet) */}
        <div className="lg:col-span-2 print-only-sheet bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="border-b border-slate-200 dark:border-slate-800 pb-4 flex flex-wrap justify-between gap-4">
            <div>
              <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                KANGARU VOCATIONAL TRAINING CENTRE · PROVISIONAL RESULT SLIP
              </p>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white mt-0.5">
                {student?.fullName}
              </h2>
              <p className="text-xs font-mono-code text-slate-500">
                {student?.admissionNo} · {student?.course}
              </p>
            </div>
            <div className="text-xs sm:text-right text-slate-600 dark:text-slate-300">
              <p>Exam Body: <strong>{student?.examBody}</strong></p>
              <p>Term: <strong>{activeSlip.term}</strong></p>
            </div>
          </div>

          {activeSlip.priorOutcomes.length > 0 && (
            <div className="text-xs bg-slate-50 dark:bg-slate-800/60 p-3 rounded-lg">
              <p className="font-bold text-slate-700 dark:text-slate-200 mb-1">
                Prior Stage Outcomes (Migrated Registers)
              </p>
              {activeSlip.priorOutcomes.map((p, idx) => (
                <p key={idx} className="text-slate-600 dark:text-slate-300">
                  {p.stageLabel}: <strong>{p.outcome}</strong>
                </p>
              ))}
            </div>
          )}

          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 font-semibold text-slate-600 dark:text-slate-300">
                <th className="py-2.5 px-3">Unit Code</th>
                <th className="py-2.5 px-3">Unit Title</th>
                <th className="py-2.5 px-3 text-right">Score (%)</th>
                <th className="py-2.5 px-3">Grade</th>
                <th className="py-2.5 px-3">Remark</th>
              </tr>
            </thead>
            <tbody>
              {activeSlip.unitScores.map((u, idx) => (
                <tr
                  key={u.unitCode}
                  className="border-b border-slate-100 dark:border-slate-800 last:border-b-0"
                >
                  <td className="py-2.5 px-3 font-mono-code font-bold text-indigo-700 dark:text-indigo-400">
                    {u.unitCode}
                  </td>
                  <td className="py-2.5 px-3 font-medium text-slate-800 dark:text-slate-200">
                    {u.unitTitle}
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={u.score}
                      onChange={(e) => handleScoreChange(idx, Number(e.target.value))}
                      className="w-16 px-2 py-1 text-right font-mono-code tabular-kes bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded"
                    />
                  </td>
                  <td className="py-2.5 px-3 font-semibold">{u.grade}</td>
                  <td className="py-2.5 px-3 text-emerald-700 dark:text-emerald-400 font-medium">
                    {u.remark}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      )}
    </div>
  );
};
