import React, { useState } from "react";
import { Plus, Save, Lock } from "lucide-react";
import {
  DepartmentName,
  ExamBody,
  FeeStructure,
  KnqfLevel,
  StudentType,
  UserRole,
  VoteheadItem,
  VoteheadName,
} from "../../types/finance";
import { ALL_VOTEHEADS, formatKes } from "../../data/mockTvetData";

interface FeeStructureManagerProps {
  role: UserRole;
  feeStructures: FeeStructure[];
  clearanceThreshold: number;
  onSaveFeeStructure: (structure: FeeStructure, isNew: boolean) => void;
  onUpdateClearanceThreshold: (newThreshold: number) => void;
}

const KNQF_LEVELS: KnqfLevel[] = [
  "Artisan Level 4",
  "Craft Level 5",
  "Diploma Level 6",
];

const DEPARTMENTS: DepartmentName[] = [
  "ICT",
  "Electrical & Electronic Engineering",
  "Mechanical / Automotive",
  "Hospitality",
  "Building & Civil",
  "Business",
];

export const FeeStructureManager: React.FC<FeeStructureManagerProps> = ({
  role,
  feeStructures,
  clearanceThreshold,
  onSaveFeeStructure,
  onUpdateClearanceThreshold,
}) => {
  const canEdit = role === "senior_bursar";

  const [filterLevel, setFilterLevel] = useState<string>("ALL");
  const [filterDept, setFilterDept] = useState<string>("ALL");
  const [filterType, setFilterType] = useState<string>("ALL");

  const [editing, setEditing] = useState<FeeStructure | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const filtered = feeStructures.filter((fs) => {
    if (filterLevel !== "ALL" && fs.knqfLevel !== filterLevel) return false;
    if (filterDept !== "ALL" && fs.department !== filterDept) return false;
    if (filterType !== "ALL" && fs.studentType !== filterType) return false;
    return true;
  });

  const handleStartNew = () => {
    if (!canEdit) return;
    setFeedback(null);
    setIsCreating(true);
    setEditing({
      id: `fs-${Date.now()}`,
      knqfLevel: "Diploma Level 6",
      department: "ICT",
      courseTitle: "Diploma in Information Communication Technology",
      termLabel: "Term 3 2026",
      studentType: "Day Scholar",
      examBody: "TVET CDACC",
      boardingSupplement: 0,
      voteheads: ALL_VOTEHEADS.map((vh) => ({
        votehead: vh,
        amount: vh === "Tuition" ? 18000 : 1500,
      })),
      updatedAt: new Date().toISOString(),
      updatedBy: "Senior Bursar",
    });
  };

  const handleVoteheadChange = (vh: VoteheadName, val: string) => {
    if (!editing) return;
    const amt = Math.max(0, Math.round(Number(val) || 0));
    const nextVoteheads: VoteheadItem[] = ALL_VOTEHEADS.map((name) => {
      const existing = editing.voteheads.find((v) => v.votehead === name);
      return {
        votehead: name,
        amount: name === vh ? amt : existing?.amount || 0,
      };
    });
    setEditing({ ...editing, voteheads: nextVoteheads });
  };

  const handleSaveEditor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !canEdit) return;
    onSaveFeeStructure(
      {
        ...editing,
        updatedAt: new Date().toISOString(),
      },
      isCreating
    );
    setFeedback(
      `${isCreating ? "Created" : "Updated"} fee structure for ${editing.courseTitle} (${editing.termLabel}) and logged to audit trail.`
    );
    setEditing(null);
    setIsCreating(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0F294A]">
            Dynamic Fee Structure &amp; Cohort Manager
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Manage KNQF Level, Department, Term/Module, and Day Scholar vs. Boarder votehead schedules.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-white border border-[#E2E8F0] rounded-lg px-3 py-2 text-xs">
            <span className="font-semibold text-slate-600">Exam Clearance Threshold:</span>
            <select
              aria-label="Exam Clearance Threshold"
              disabled={!canEdit}
              value={clearanceThreshold}
              onChange={(e) => onUpdateClearanceThreshold(Number(e.target.value))}
              className="font-bold text-[#0F294A] bg-transparent focus:outline-none disabled:opacity-60"
            >
              <option value={60}>60%</option>
              <option value={75}>75%</option>
              <option value={80}>80%</option>
              <option value={100}>100%</option>
            </select>
          </div>

          {canEdit ? (
            <button
              type="button"
              onClick={handleStartNew}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0F294A] hover:bg-[#173B6B] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New Fee Schedule</span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 bg-slate-100 border border-[#E2E8F0] rounded-lg px-3 py-2">
              <Lock className="w-3.5 h-3.5" />
              <span>Read-Only ({role.replace("_", " ")})</span>
            </span>
          )}
        </div>
      </div>

      {feedback && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-3 text-xs font-medium text-emerald-900">
          {feedback}
        </div>
      )}

      {/* Cohort Filter Bar */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">KNQF Level</label>
          <select
            value={filterLevel}
            onChange={(e) => setFilterLevel(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
          >
            <option value="ALL">All KNQF Levels</option>
            {KNQF_LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Department</label>
          <select
            value={filterDept}
            onChange={(e) => setFilterDept(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
          >
            <option value="ALL">All Departments</option>
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Student Type</label>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
          >
            <option value="ALL">Day Scholar &amp; Boarder</option>
            <option value="Day Scholar">Day Scholar</option>
            <option value="Boarder">Boarder</option>
          </select>
        </div>
      </div>

      {/* Inline Editor Panel */}
      {editing && canEdit && (
        <form
          onSubmit={handleSaveEditor}
          className="bg-white border border-[#0F294A] rounded-xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
            <h2 className="text-sm font-bold text-[#0F294A]">
              {isCreating ? "Create TVET Cohort Fee Structure" : `Edit Schedule: ${editing.courseTitle}`}
            </h2>
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setIsCreating(false);
              }}
              className="text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">KNQF Level</label>
              <select
                value={editing.knqfLevel}
                onChange={(e) => setEditing({ ...editing, knqfLevel: e.target.value as KnqfLevel })}
                className="w-full px-3 py-2 border border-[#E2E8F0] rounded-lg"
              >
                {KNQF_LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Department</label>
              <select
                value={editing.department}
                onChange={(e) =>
                  setEditing({ ...editing, department: e.target.value as DepartmentName })
                }
                className="w-full px-3 py-2 border border-[#E2E8F0] rounded-lg"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Student Type</label>
              <select
                value={editing.studentType}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    studentType: e.target.value as StudentType,
                    boardingSupplement: e.target.value === "Boarder" ? 7500 : 0,
                  })
                }
                className="w-full px-3 py-2 border border-[#E2E8F0] rounded-lg"
              >
                <option value="Day Scholar">Day Scholar</option>
                <option value="Boarder">Boarder</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Exam Body</label>
              <select
                value={editing.examBody}
                onChange={(e) => setEditing({ ...editing, examBody: e.target.value as ExamBody })}
                className="w-full px-3 py-2 border border-[#E2E8F0] rounded-lg"
              >
                <option value="TVET CDACC">TVET CDACC</option>
                <option value="KNEC">KNEC</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Course Title</label>
              <input
                type="text"
                value={editing.courseTitle}
                onChange={(e) => setEditing({ ...editing, courseTitle: e.target.value })}
                className="w-full px-3 py-2 border border-[#E2E8F0] rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Term / Module</label>
              <input
                type="text"
                value={editing.termLabel}
                onChange={(e) => setEditing({ ...editing, termLabel: e.target.value })}
                className="w-full px-3 py-2 border border-[#E2E8F0] rounded-lg"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {ALL_VOTEHEADS.map((vh) => {
              const currentAmt = editing.voteheads.find((v) => v.votehead === vh)?.amount || 0;
              return (
                <div key={vh}>
                  <label className="block font-semibold text-slate-600 mb-1">{vh} (KES)</label>
                  <input
                    type="number"
                    min={0}
                    max={250000}
                    value={currentAmt}
                    onChange={(e) => handleVoteheadChange(vh, e.target.value)}
                    className="w-full px-3 py-2 border border-[#E2E8F0] rounded-lg font-semibold tabular-kes"
                  />
                </div>
              );
            })}
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 text-xs font-bold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Save Fee Structure &amp; Log Audit</span>
            </button>
          </div>
        </form>
      )}

      {/* Fee Structure Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Course &amp; Cohort</th>
                <th className="py-3 px-3">Level / Dept</th>
                <th className="py-3 px-3">Type</th>
                <th className="py-3 px-3 text-right">Tuition</th>
                <th className="py-3 px-3 text-right">Exam Fee</th>
                <th className="py-3 px-3 text-right">Total Term Fee</th>
                {canEdit && <th className="py-3 px-4 text-right">Action</th>}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={canEdit ? 7 : 6} className="py-8 text-center text-slate-500">
                    No fee structures match the selected filters.
                  </td>
                </tr>
              ) : (
                filtered.map((fs) => {
                  const total = fs.voteheads.reduce((s, v) => s + v.amount, 0);
                  const tuition =
                    fs.voteheads.find((v) => v.votehead === "Tuition")?.amount || 0;
                  const exam =
                    fs.voteheads.find(
                      (v) => v.votehead === "Examination Fees (TVET CDACC / KNEC)"
                    )?.amount || 0;
                  return (
                    <tr
                      key={fs.id}
                      className="border-b border-[#E2E8F0] last:border-b-0 hover:bg-slate-50/70"
                    >
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#0F172A]">{fs.courseTitle}</p>
                        <p className="text-[11px] text-slate-500">
                          {fs.termLabel} · {fs.examBody}
                        </p>
                      </td>
                      <td className="py-3 px-3 text-slate-700">
                        <p className="font-medium">{fs.knqfLevel}</p>
                        <p className="text-[11px] text-slate-500">{fs.department}</p>
                      </td>
                      <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                        {fs.studentType}
                      </td>
                      <td className="py-3 px-3 text-right tabular-kes text-slate-700 whitespace-nowrap">
                        KES {formatKes(tuition)}
                      </td>
                      <td className="py-3 px-3 text-right tabular-kes text-slate-700 whitespace-nowrap">
                        KES {formatKes(exam)}
                      </td>
                      <td className="py-3 px-3 text-right font-bold tabular-kes text-[#0F294A] whitespace-nowrap">
                        KES {formatKes(total)}
                      </td>
                      {canEdit && (
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setIsCreating(false);
                              setEditing(fs);
                              setFeedback(null);
                            }}
                            className="px-3 py-1.5 text-xs font-semibold text-[#0F294A] border border-[#E2E8F0] hover:bg-slate-100 rounded-md cursor-pointer"
                          >
                            Edit
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
