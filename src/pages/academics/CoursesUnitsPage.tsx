import React, { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { usePortalData } from "../../context/PortalDataContext";
import { INSTITUTION_INFO } from "../../data/catalog";
import { CourseRecord } from "../../types/portal";

export const CoursesUnitsPage: React.FC = () => {
  const { courses, activeCenterObj, saveCourse } = usePortalData();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [level, setLevel] = useState<CourseRecord["level"]>("NITA Grade III");
  const [unitCode, setUnitCode] = useState("");
  const [unitTitle, setUnitTitle] = useState("");

  const visibleCourses = useMemo(() => {
    if (!activeCenterObj) return courses;
    if (activeCenterObj.type === "empowerment") {
      return courses.filter((c) => c.programType === "empowerment_center");
    }
    return courses;
  }, [courses, activeCenterObj]);

  const handleCreateCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim()) return;
    const isNita =
      level === "NITA Grade III" ||
      level === "NITA Grade II" ||
      level === "NITA Grade I" ||
      level === "NITA Short Course";
    const isRpl = level === "RPL Assessment";
    const isMod = level === "Modularized Levels 1–5";
    const examBody: CourseRecord["examBody"] = isRpl
      ? "RPL"
      : isMod
        ? "MODULARIZED"
        : isNita
          ? "NITA"
          : "KNEC";
    saveCourse({
      id: `crs-${Date.now()}`,
      code: code.trim().toUpperCase(),
      name: name.trim(),
      level,
      examBody,
      programType: isNita ? "empowerment_center" : "tvet_regular",
      departmentName: isRpl ? "RPL & Trade Assessment" : "Technical Training",
      durationTerms: isRpl ? 1 : isNita ? 2 : 6,
      units:
        unitCode.trim() && unitTitle.trim()
          ? [
              {
                code: unitCode.trim().toUpperCase(),
                title: unitTitle.trim(),
                category: "Trade Practical",
              },
            ]
          : [],
    });
    setName("");
    setCode("");
    setUnitCode("");
    setUnitTitle("");
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Academics &gt; Courses &amp; Units
        </p>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
          NITA, KNEC, MODULARIZED &amp; RPL Course Catalog
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          {activeCenterObj?.type === "empowerment"
            ? `Showing NITA Grades III, II, I trades enabled for ${activeCenterObj.name}.`
            : `${INSTITUTION_INFO.examBodiesSummary} · ${INSTITUTION_INFO.rplNotice}.`}
        </p>
      </div>

      <section className="bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/60 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="space-y-1">
          <p className="font-bold text-emerald-900 dark:text-emerald-200">
            Official {INSTITUTION_INFO.shortName} Intakes: {INSTITUTION_INFO.intakes} ({INSTITUTION_INFO.targetLearners})
          </p>
          <p className="text-emerald-800 dark:text-emerald-300">
            Trades Offered: {INSTITUTION_INFO.officialTrades.join(" · ")}
          </p>
        </div>
        <span className="font-mono-code font-bold text-emerald-800 dark:text-emerald-200 whitespace-nowrap">
          Part-Time: Ksh. {INSTITUTION_INFO.partTimeMonthlyFee.toLocaleString("en-KE")} / mo
        </span>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {visibleCourses.map((crs) => (
          <div
            key={crs.id}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-mono-code font-bold text-indigo-600 dark:text-indigo-400">
                  {crs.code} · {crs.examBody}
                </p>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                  {crs.name}
                </h2>
                <p className="text-xs text-slate-500">
                  {crs.level} · {crs.departmentName} · {crs.durationTerms} Term(s)
                </p>
              </div>
            </div>

            <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-1.5">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Curriculum Units ({crs.units.length})
              </p>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {crs.units.map((u) => (
                  <div
                    key={u.code}
                    className="py-1.5 flex items-center justify-between gap-2"
                  >
                    <span>
                      <strong className="font-mono-code text-slate-900 dark:text-white">
                        {u.code}
                      </strong>{" "}
                      — {u.title}
                    </span>
                    <span className="text-slate-500 shrink-0">{u.category}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </section>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4 inline-flex items-center gap-1.5">
          <Plus className="w-4 h-4 text-indigo-600" />
          <span>Add New NITA, KNEC, MODULARIZED or RPL Programme</span>
        </h2>
        <form
          onSubmit={handleCreateCourse}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3"
        >
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Course Code (e.g. NITA-PLB-1)"
            className="px-3 py-2 text-xs font-mono-code bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
          />
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Programme Name"
            className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg lg:col-span-2"
          />
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value as CourseRecord["level"])}
            className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
          >
            <option value="NITA Grade III">NITA Grade III</option>
            <option value="NITA Grade II">NITA Grade II</option>
            <option value="NITA Grade I">NITA Grade I</option>
            <option value="NITA Short Course">NITA Short Course</option>
            <option value="KNEC Artisan">KNEC Artisan</option>
            <option value="KNEC Craft">KNEC Craft</option>
            <option value="KNEC Diploma">KNEC Diploma</option>
            <option value="Modularized Levels 1–5">Modularized Levels 1–5</option>
            <option value="RPL Assessment">RPL Assessment</option>
          </select>
          <input
            type="text"
            value={unitCode}
            onChange={(e) => setUnitCode(e.target.value)}
            placeholder="Initial Unit Code (optional)"
            className="px-3 py-2 text-xs font-mono-code bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
          />
          <input
            type="text"
            value={unitTitle}
            onChange={(e) => setUnitTitle(e.target.value)}
            placeholder="Initial Unit Title (optional)"
            className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg lg:col-span-2"
          />
          <button
            type="submit"
            className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer"
          >
            Add Programme
          </button>
        </form>
      </section>
    </div>
  );
};
