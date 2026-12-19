import React, { useMemo, useState } from "react";
import { CheckCircle2, Lock, Printer, Save } from "lucide-react";
import { AcademicResultSlipRecord, StaffAccount } from "../../../types/admin";
import { StudentAccount } from "../../../types/finance";
import { gradeFromScore } from "../../../data/catalog";
import { computeStudentLedgerSummary, formatKes } from "../../../data/mockTvetData";

interface AcademicsResultsManagerViewProps {
  staff: StaffAccount;
  students: StudentAccount[];
  results: AcademicResultSlipRecord[];
  onSaveMarksAndStatus: (
    recordId: string,
    units: AcademicResultSlipRecord["units"],
    nextStatus: AcademicResultSlipRecord["status"]
  ) => void;
}

export const AcademicsResultsManagerView: React.FC<
  AcademicsResultsManagerViewProps
> = ({ staff, students, results, onSaveMarksAndStatus }) => {
  const canEnterMarks = staff.permissions.includes("ENTER_MARKS");
  const canPublish = staff.permissions.includes("PUBLISH_RESULTS");
  const scopedDept = staff.designation === "HOD" || staff.designation === "LECTURER"
    ? staff.assignedAcademicDept
    : undefined;

  const visibleResults = useMemo(
    () =>
      scopedDept
        ? results.filter((r) => r.department === scopedDept)
        : results,
    [results, scopedDept]
  );

  const [selectedId, setSelectedId] = useState(visibleResults[0]?.id || results[0]?.id || "");
  const activeRecord =
    results.find((r) => r.id === selectedId) || visibleResults[0] || results[0];

  const [draftScores, setDraftScores] = useState<Record<string, number>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const activeStudent = students.find((s) => s.id === activeRecord?.studentId);
  const feeSummary = useMemo(
    () => (activeStudent ? computeStudentLedgerSummary(activeStudent, [], 100) : null),
    [activeStudent]
  );

  const handleScoreChange = (code: string, val: string) => {
    const score = Math.max(0, Math.min(100, Number(val) || 0));
    setDraftScores((prev) => ({ ...prev, [`${activeRecord.id}:${code}`]: score }));
  };

  const buildUpdatedUnits = () => {
    if (!activeRecord) return [];
    return activeRecord.units.map((u) => {
      const key = `${activeRecord.id}:${u.code}`;
      const score = draftScores[key] ?? u.score;
      const g = gradeFromScore(score);
      return {
        ...u,
        score,
        grade: g.grade,
        remarks: g.remark,
        moderated: true,
      };
    });
  };

  const handleSave = (targetStatus: AcademicResultSlipRecord["status"]) => {
    if (!activeRecord) return;
    if (targetStatus === "PUBLISHED" && !canPublish) return;
    if (!canEnterMarks && !canPublish) return;

    const updatedUnits = buildUpdatedUnits();
    onSaveMarksAndStatus(activeRecord.id, updatedUnits, targetStatus);
    setFeedback(
      `Saved ${activeRecord.admissionNumber} (${activeRecord.termLabel}) as ${targetStatus}.`
    );
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0F294A]">
            Results &amp; Academic Transcripts Manager
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Enter unit assessment marks, run CDACC/KNEC grade moderation, toggle result slip release, and preview printable transcripts.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="px-3.5 py-2 text-xs font-semibold text-[#0F294A] bg-white border border-[#E2E8F0] hover:bg-slate-50 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>Print Result Slip</span>
        </button>
      </div>

      {feedback && (
        <div className="no-print bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2.5 text-xs font-medium text-emerald-900">
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Candidate List */}
        <aside className="no-print lg:col-span-4 bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E2E8F0]">
            <h2 className="text-xs font-bold text-[#0F294A]">
              Candidate Result Slips ({visibleResults.length})
            </h2>
          </div>
          <div className="divide-y divide-[#E2E8F0]">
            {visibleResults.map((rec) => (
              <button
                key={rec.id}
                type="button"
                onClick={() => {
                  setSelectedId(rec.id);
                  setFeedback(null);
                }}
                className={`w-full text-left p-4 transition-colors cursor-pointer ${
                  activeRecord?.id === rec.id ? "bg-slate-50" : "hover:bg-slate-50/60"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-code text-xs font-bold text-[#0F294A]">
                    {rec.admissionNumber}
                  </span>
                  <span
                    className={`text-[11px] font-bold ${
                      rec.status === "PUBLISHED"
                        ? "text-[#15803D]"
                        : rec.status === "MODERATED"
                        ? "text-[#0F294A]"
                        : "text-[#D97706]"
                    }`}
                  >
                    {rec.status}
                  </span>
                </div>
                <p className="text-sm font-semibold text-[#0F172A] mt-0.5">{rec.studentName}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {rec.termLabel} · Mean: <strong className="tabular-kes">{rec.meanScore}%</strong>
                </p>
              </button>
            ))}
          </div>
        </aside>

        {/* Right Marks Editor & Official Slip */}
        <section className="lg:col-span-8 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-5 print-only-sheet">
          {activeRecord ? (
            <>
              <div className="flex flex-wrap justify-between gap-4 pb-4 border-b-2 border-[#0F294A]">
                <div>
                  <h2 className="text-base font-extrabold text-[#0F294A]">
                    KANGARU VOCATIONAL TRAINING CENTRE
                  </h2>
                  <p className="text-xs text-slate-600">
                    Office of the Academic Registrar · {activeRecord.examBody} Assessment
                  </p>
                </div>
                <div className="text-right text-xs">
                  <p className="font-bold text-[#0F294A]">PROVISIONAL RESULT SLIP</p>
                  <p className="font-mono-code">{activeRecord.termLabel}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <p className="text-slate-500">Candidate Name</p>
                  <p className="font-bold text-[#0F172A]">{activeRecord.studentName}</p>
                </div>
                <div>
                  <p className="text-slate-500">Admission Number</p>
                  <p className="font-mono-code font-bold text-[#0F294A]">
                    {activeRecord.admissionNumber}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Release Status</p>
                  <p
                    className={`font-bold ${
                      activeRecord.status === "PUBLISHED"
                        ? "text-[#15803D]"
                        : "text-[#D97706]"
                    }`}
                  >
                    {activeRecord.status}
                  </p>
                </div>
              </div>

              {feeSummary && feeSummary.netBalance > 0 && (
                <div className="no-print bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5 text-xs text-amber-950 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#D97706] shrink-0" />
                  <span>
                    Note: Student portal visibility enforces Finance clearance hold until KES{" "}
                    <strong className="tabular-kes">{formatKes(feeSummary.netBalance)}</strong> is settled.
                  </span>
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-3">Unit Code</th>
                      <th className="py-2.5 px-3">Module Title</th>
                      <th className="py-2.5 px-3 text-right">Score (%)</th>
                      <th className="py-2.5 px-3">Grade</th>
                      <th className="py-2.5 px-3">Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeRecord.units.map((u) => {
                      const key = `${activeRecord.id}:${u.code}`;
                      const currentScore = draftScores[key] ?? u.score;
                      const g = gradeFromScore(currentScore);
                      return (
                        <tr key={u.code} className="border-b border-[#E2E8F0] last:border-b-0">
                          <td className="py-2.5 px-3 font-mono-code font-bold text-[#0F294A]">
                            {u.code}
                          </td>
                          <td className="py-2.5 px-3 text-slate-800">{u.title}</td>
                          <td className="py-2.5 px-3 text-right">
                            {canEnterMarks ? (
                              <input
                                type="number"
                                min={0}
                                max={100}
                                value={currentScore}
                                onChange={(e) => handleScoreChange(u.code, e.target.value)}
                                className="w-20 px-2 py-1 text-right font-mono-code font-bold border border-[#E2E8F0] rounded"
                              />
                            ) : (
                              <span className="tabular-kes font-bold">{currentScore}%</span>
                            )}
                          </td>
                          <td
                            className={`py-2.5 px-3 font-bold ${
                              g.tier === "pass"
                                ? "text-[#15803D]"
                                : g.tier === "warn"
                                ? "text-[#D97706]"
                                : "text-[#DC2626]"
                            }`}
                          >
                            {g.grade}
                          </td>
                          <td className="py-2.5 px-3 text-slate-700">{g.remark}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {(canEnterMarks || canPublish) && (
                <div className="no-print pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center justify-end gap-2.5">
                  {canEnterMarks && (
                    <button
                      type="button"
                      onClick={() => handleSave("MODERATED")}
                      className="px-4 py-2 text-xs font-semibold text-[#0F294A] border border-[#E2E8F0] hover:bg-slate-100 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Save &amp; Mark Moderated</span>
                    </button>
                  )}
                  {canPublish && (
                    <>
                      {activeRecord.status === "PUBLISHED" ? (
                        <button
                          type="button"
                          onClick={() => handleSave("MODERATED")}
                          className="px-4 py-2 text-xs font-semibold text-[#D97706] border border-amber-300 hover:bg-amber-50 rounded-lg cursor-pointer"
                        >
                          Unpublish Result Slip
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleSave("PUBLISHED")}
                          className="px-4 py-2 text-xs font-bold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Publish Official Result Slip</span>
                        </button>
                      )}
                    </>
                  )}
                </div>
              )}
            </>
          ) : (
            <p className="text-xs text-slate-500 text-center py-8">
              Select a candidate to inspect or moderate marks.
            </p>
          )}
        </section>
      </div>
    </div>
  );
};
