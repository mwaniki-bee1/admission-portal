import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Layers, Plus, Trash2 } from "lucide-react";
import { usePortalData } from "../../context/PortalDataContext";
import { formatKsh } from "../../data/seedData";
import {
  FeeStructureRecord,
  FeeVoteheadLine,
  StudentRecord,
} from "../../types/portal";

export const FeeStructuresAdminPage: React.FC = () => {
  const {
    feeStructures,
    centers,
    courses,
    activeCenterFilter,
    canAccessCenter,
    saveFeeStructure,
  } = usePortalData();

  const accessibleCenters = useMemo(
    () =>
      centers.filter(
        (c) => activeCenterFilter === "all" || c.id === activeCenterFilter
      ),
    [centers, activeCenterFilter]
  );

  const visibleStructures = useMemo(
    () => feeStructures.filter((fs) => canAccessCenter(fs.centerId)),
    [feeStructures, canAccessCenter]
  );

  const [editingId, setEditingId] = useState<string>("");
  const [centerId, setCenterId] = useState<string>(
    accessibleCenters[0]?.id || "main_tvet"
  );
  const [course, setCourse] = useState<string>(
    courses[0]?.name || "Artisan in Building Technology (KNEC)"
  );
  const [level, setLevel] = useState<StudentRecord["level"]>("KNEC Artisan");
  const [term, setTerm] = useState("Term 1 2026");
  const [lines, setLines] = useState<FeeVoteheadLine[]>([
    { votehead: "Tuition & Workshop Materials", amount: 9500 },
    { votehead: "Caution Money", amount: 1000 },
    { votehead: "Student Union & Welfare", amount: 750 },
    { votehead: "Library & ICT", amount: 1500 },
    { votehead: "Examination Fees (KNEC)", amount: 3000 },
  ]);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (
      accessibleCenters.length > 0 &&
      !accessibleCenters.some((c) => c.id === centerId)
    ) {
      setCenterId(accessibleCenters[0].id);
    }
  }, [accessibleCenters, centerId]);

  useEffect(() => {
    if (courses.length > 0 && !courses.some((c) => c.name === course)) {
      setCourse(courses[0].name);
    }
  }, [courses, course]);

  const totalAmount = useMemo(
    () => lines.reduce((sum, l) => sum + (Number(l.amount) || 0), 0),
    [lines]
  );

  const handleLoadIntoEditor = (fs: FeeStructureRecord) => {
    setEditingId(fs.id);
    setCenterId(fs.centerId);
    setCourse(fs.course);
    setLevel(fs.level);
    setTerm(fs.term);
    setLines(fs.lines.map((l) => ({ ...l })));
    setSavedMsg(null);
  };

  const handleAddLine = () => {
    setLines((prev) => [...prev, { votehead: "New Votehead", amount: 500 }]);
  };

  const handleRemoveLine = (index: number) => {
    setLines((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedLines = lines
      .map((l) => ({
        votehead: l.votehead.trim(),
        amount: Math.max(0, Number(l.amount) || 0),
      }))
      .filter((l) => l.votehead.length > 0);

    const record: FeeStructureRecord = {
      id: editingId || `fs-${Date.now()}`,
      centerId,
      course,
      level,
      term: term.trim() || "Term 1 2026",
      lines: cleanedLines,
      totalAmount: cleanedLines.reduce((s, l) => s + l.amount, 0),
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    saveFeeStructure(record);
    setEditingId(record.id);
    setSavedMsg(
      `Saved votehead schedule for ${record.course} (${formatKsh(record.totalAmount)}).`
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Finance &gt; Fee Structures
        </p>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
          Votehead Fee Structures (Main TVET &amp; MCA Centers)
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Configure official KNEC, TVET CDACC, and NITA short-course votehead allocations per center.
        </p>
      </div>

      {/* Editor */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-600" />
            <span>
              {editingId ? "Edit Fee Votehead Schedule" : "Create Fee Votehead Schedule"}
            </span>
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId("");
                setSavedMsg(null);
              }}
              className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
            >
              + New Schedule
            </button>
          )}
        </div>

        {savedMsg && (
          <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{savedMsg}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Campus / Empowerment Center
              </label>
              <select
                value={centerId}
                onChange={(e) => setCenterId(e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              >
                {accessibleCenters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.shortName}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Course / Programme
              </label>
              <select
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Level
              </label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as StudentRecord["level"])}
                className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              >
                <option value="KNEC Artisan">KNEC Artisan</option>
                <option value="KNEC Craft">KNEC Craft</option>
                <option value="KNEC Diploma">KNEC Diploma</option>
                <option value="NITA Grade III">NITA Grade III</option>
                <option value="NITA Short Course">NITA Short Course</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Term / Intake Label
              </label>
              <input
                type="text"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>
            <div className="md:col-span-3 flex items-center justify-between bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-4 py-2">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Computed Schedule Total:
              </span>
              <span className="text-base font-extrabold text-indigo-700 dark:text-indigo-400 tabular-kes">
                {formatKsh(totalAmount)}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Votehead Breakdown Lines
              </p>
              <button
                type="button"
                onClick={handleAddLine}
                className="px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 rounded-lg inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Votehead</span>
              </button>
            </div>

            {lines.map((line, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  type="text"
                  value={line.votehead}
                  onChange={(e) =>
                    setLines((prev) =>
                      prev.map((item, idx) =>
                        idx === i ? { ...item, votehead: e.target.value } : item
                      )
                    )
                  }
                  className="flex-1 px-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
                <input
                  type="number"
                  min="0"
                  value={line.amount}
                  onChange={(e) =>
                    setLines((prev) =>
                      prev.map((item, idx) =>
                        idx === i
                          ? { ...item, amount: Number(e.target.value) || 0 }
                          : item
                      )
                    )
                  }
                  className="w-36 px-3 py-2 text-xs sm:text-sm text-right tabular-kes bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveLine(i)}
                  aria-label="Remove votehead"
                  className="p-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <button
            type="submit"
            className="px-4 py-2 text-xs sm:text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer"
          >
            Save Fee Structure
          </button>
        </form>
      </section>

      {/* Active Fee Structures Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {visibleStructures.map((fs) => {
          const center = centers.find((c) => c.id === fs.centerId);
          return (
            <section
              key={fs.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                    {center?.shortName || fs.centerId} · {fs.level} · {fs.term}
                  </p>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white mt-0.5">
                    {fs.course}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => handleLoadIntoEditor(fs)}
                  className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg cursor-pointer shrink-0"
                >
                  Edit
                </button>
              </div>

              <div className="p-5">
                <table className="w-full text-xs sm:text-sm">
                  <tbody>
                    {fs.lines.map((l, idx) => (
                      <tr
                        key={idx}
                        className="border-b border-slate-100 dark:border-slate-800 last:border-b-0"
                      >
                        <td className="py-2 text-slate-700 dark:text-slate-300">
                          {l.votehead}
                        </td>
                        <td className="py-2 text-right font-semibold tabular-kes text-slate-900 dark:text-white">
                          {formatKsh(l.amount)}
                        </td>
                      </tr>
                    ))}
                    <tr className="border-t-2 border-slate-200 dark:border-slate-700">
                      <td className="pt-3 font-extrabold text-slate-900 dark:text-white">
                        Total Fee Assessment
                      </td>
                      <td className="pt-3 text-right font-extrabold tabular-kes text-emerald-700 dark:text-emerald-400">
                        {formatKsh(fs.totalAmount)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
