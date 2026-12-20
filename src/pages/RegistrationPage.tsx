import React, { useState, useEffect } from "react";
import { doc, getDoc, updateDoc, collection, addDoc, increment } from "firebase/firestore";
import { CheckCircle2, ArrowRight } from "lucide-react";
import { db } from "../firebase";
import {
  StudentProfile,
  CourseUnit,
  DEFAULT_CURRICULUM,
  PART_TIME_CONFIG,
  formatKes,
} from "../data/catalog";
import { PortalRoute } from "../types/routes";

interface RegistrationPageProps {
  uid: string;
  student: StudentProfile;
  onNavigate: (route: PortalRoute) => void;
}

const TERMS = [
  { id: "Term 1", title: "Term 1 (Sept – Dec)", desc: "Foundation Theory & Workshop Safety" },
  { id: "Term 2", title: "Term 2 (Jan – Apr)", desc: "Intermediate Trade Practice & Projects" },
  { id: "Term 3", title: "Term 3 (May – Aug)", desc: "Final KNEC / NITA Trade Assessment" },
];

export const RegistrationPage: React.FC<RegistrationPageProps> = ({
  uid,
  student,
  onNavigate,
}) => {
  const programme = student.programme || "Programme Not Set";
  const [studyMode, setStudyMode] = useState<"Full-Time" | "Part-Time">(
    student.studyMode || "Full-Time"
  );
  const [partTimeMonths, setPartTimeMonths] = useState<number>(student.partTimeMonths || 1);
  const [billPartTimeNow, setBillPartTimeNow] = useState(true);
  const [selectedTerm, setSelectedTerm] = useState<string>(
    student.currentStage?.startsWith("Term") ? student.currentStage : "Term 1"
  );

  const [modules, setModules] = useState<CourseUnit[]>([]);
  const [selectedCodes, setSelectedCodes] = useState<string[]>([]);
  const [loadingUnits, setLoadingUnits] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveBanner, setSaveBanner] = useState<string | null>(null);

  useEffect(() => {
    const loadCurriculum = async () => {
      setLoadingUnits(true);
      try {
        const courseSnap = await getDoc(doc(db, "courses", programme));
        let resolved: CourseUnit[] = [];
        if (courseSnap.exists() && Array.isArray(courseSnap.data().units) && courseSnap.data().units.length > 0) {
          resolved = courseSnap.data().units as CourseUnit[];
        } else {
          resolved = DEFAULT_CURRICULUM[programme] || [
            { code: "TRD-101", title: "Core Trade Practice", type: "Practical", core: true },
            { code: "TRD-102", title: "Core Trade Theory", type: "Theory", core: true },
          ];
        }
        setModules(resolved);

        const savedCodes = (student.registeredUnits || []).map((u) => u.code);
        if (savedCodes.length > 0) {
          setSelectedCodes(savedCodes);
        } else {
          setSelectedCodes(resolved.filter((m) => m.core).map((m) => m.code));
        }
      } catch {
        const fallback = DEFAULT_CURRICULUM[programme] || [
          { code: "TRD-101", title: "Core Trade Practice", type: "Practical", core: true },
          { code: "TRD-102", title: "Core Trade Theory", type: "Theory", core: true },
        ];
        setModules(fallback);
        const savedCodes = (student.registeredUnits || []).map((u) => u.code);
        setSelectedCodes(
          savedCodes.length > 0 ? savedCodes : fallback.filter((m) => m.core).map((m) => m.code)
        );
      } finally {
        setLoadingUnits(false);
      }
    };
    loadCurriculum();
  }, [programme, student.registeredUnits]);

  const handleToggleUnit = (code: string, isCore: boolean) => {
    if (studyMode === "Full-Time" && isCore) return;
    setSelectedCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const handleSwitchMode = (mode: "Full-Time" | "Part-Time") => {
    setStudyMode(mode);
    if (mode === "Full-Time") {
      // Ensure all core units are selected in Full-Time mode
      const coreCodes = modules.filter((m) => m.core).map((m) => m.code);
      setSelectedCodes((prev) => Array.from(new Set([...prev, ...coreCodes])));
    }
  };

  const handleConfirmRegistration = async () => {
    setSaveBanner(null);
    const chosenUnits = modules
      .filter((m) => selectedCodes.includes(m.code))
      .map((m) => ({ code: m.code, title: m.title, type: m.type }));

    if (chosenUnits.length === 0) {
      setSaveBanner("Please select at least one module to register.");
      return;
    }

    setSaving(true);
    try {
      const nowIso = new Date().toISOString();
      const stageLabel =
        studyMode === "Part-Time" ? `Part-Time (${partTimeMonths} Mo)` : selectedTerm;

      const updates: Record<string, unknown> = {
        studyMode,
        currentStage: stageLabel,
        registeredUnits: chosenUnits,
        lastRegisteredAt: nowIso,
      };
      if (studyMode === "Part-Time") {
        updates.partTimeMonths = partTimeMonths;
      }

      await updateDoc(doc(db, "students", uid), updates);

      if (studyMode === "Part-Time" && billPartTimeNow) {
        const monthlyBill = partTimeMonths * PART_TIME_CONFIG.monthlyRate;
        await addDoc(collection(db, "students", uid, "transactions"), {
          date: nowIso,
          reference: `PT-${Date.now().toString().slice(-6)}`,
          description: `Part-Time Practical Classes (${partTimeMonths} Month${
            partTimeMonths > 1 ? "s" : ""
          } @ Ksh. 1,500)`,
          category: "Tuition",
          type: "DEBIT",
          amount: monthlyBill,
          status: "Billed",
        });
        await updateDoc(doc(db, "students", uid), {
          totalBilled: increment(monthlyBill),
        });
      }

      setSaveBanner(
        `Registration confirmed for ${stageLabel} with ${chosenUnits.length} module(s).`
      );
    } catch {
      setSaveBanner("Failed to save registration. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const registeredCount = student.registeredUnits?.length || 0;

  return (
    <div className="space-y-7">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#2d3553]">
          Term &amp; Unit Registration
        </h1>
        <p className="text-sm text-[#565d7b] mt-1">
          Report for the active intake (January, May &amp; September) and confirm your NITA, KNEC, MODULARIZED (Levels 1–5), or RPL trade modules.
        </p>
      </div>

      {/* Candidate Banner */}
      <section className="neu-card p-6 sm:p-7 border-t-4 border-[#007a3d]">
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#d97706] mb-1">
              Technical Training for Life
            </p>
            <h2 className="text-xl font-bold text-[#1e3a8a]">{student.fullName || "--"}</h2>
            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-[#565d7b]">
              <span className="font-tabular font-semibold">{student.admissionNumber || "--"}</span>
              <span aria-hidden="true">·</span>
              <span>{programme}</span>
            </div>
          </div>

          <div className="sm:text-right text-sm">
            <p
              className={`font-bold ${
                registeredCount > 0 ? "text-[#007a3d]" : "text-[#d97706]"
              }`}
            >
              {registeredCount > 0
                ? `Registered (${registeredCount} Units)`
                : "Registration Pending"}
            </p>
            <p className="text-xs text-[#565d7b] mt-1">
              Active Stage: <strong className="text-[#2d3553]">{student.currentStage || "Term 1"}</strong>
            </p>
          </div>
        </div>
      </section>

      {/* Study Mode Selector */}
      <section className="neu-card p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-[#1e3a8a]">Study Mode &amp; Billing Schedule</h3>
            <p className="text-sm text-[#565d7b]">
              Select regular full-time term attendance or flexible monthly part-time sessions.
            </p>
          </div>
          <span className="text-xs font-bold text-[#007a3d] font-tabular">
            Part-Time Rate: Ksh. 1,500 / Month
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <button
            type="button"
            onClick={() => handleSwitchMode("Full-Time")}
            className={`text-left p-5 transition-all cursor-pointer ${
              studyMode === "Full-Time" ? "neu-btn-pressed border-b-2 border-[#007a3d]" : "neu-card-sm"
            }`}
          >
            <h4 className="font-bold text-[#1e3a8a] mb-1">Full-Time (Regular Term)</h4>
            <p className="text-xs text-[#565d7b]">
              Standard 3-month term syllabus &amp; KNEC / NITA terminal exams
            </p>
          </button>

          <button
            type="button"
            onClick={() => handleSwitchMode("Part-Time")}
            className={`text-left p-5 transition-all cursor-pointer ${
              studyMode === "Part-Time" ? "neu-btn-pressed border-b-2 border-[#007a3d]" : "neu-card-sm"
            }`}
          >
            <h4 className="font-bold text-[#1e3a8a] mb-1">Part-Time (Monthly Flexible)</h4>
            <p className="text-xs text-[#565d7b]">
              Ksh. 1,500 per month — ideal for modular skill blocks &amp; evening/weekend trainees
            </p>
          </button>
        </div>

        {studyMode === "Part-Time" && (
          <div className="neu-inset p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <label
                  htmlFor="partTimeMonths"
                  className="block text-xs font-bold text-[#1e3a8a] mb-1"
                >
                  Select Duration (Months)
                </label>
                <select
                  id="partTimeMonths"
                  value={partTimeMonths}
                  onChange={(e) => setPartTimeMonths(Number(e.target.value))}
                  className="neu-input px-4 py-2 text-sm font-medium"
                >
                  {[1, 2, 3, 4].map((m) => (
                    <option key={m} value={m}>
                      {m} Month{m > 1 ? "s" : ""} — Ksh. {formatKes(m * PART_TIME_CONFIG.monthlyRate)}
                    </option>
                  ))}
                </select>
              </div>
              <p className="text-sm font-bold text-[#d97706] font-tabular">
                Billable Tuition: Ksh. {formatKes(partTimeMonths * PART_TIME_CONFIG.monthlyRate)}
              </p>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#2d3553] cursor-pointer">
              <input
                type="checkbox"
                checked={billPartTimeNow}
                onChange={(e) => setBillPartTimeNow(e.target.checked)}
                className="w-4 h-4 accent-[#007a3d]"
              />
              <span>Post this Part-Time tuition charge to my fee ledger on confirmation</span>
            </label>
          </div>
        )}
      </section>

      {/* Step 1: Select Active Term */}
      <section className="neu-card p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-lg font-bold text-[#1e3a8a]">01. Select Academic Term</h3>
            <p className="text-sm text-[#565d7b]">
              Choose the term you are reporting for in the 2026/2027 academic calendar.
            </p>
          </div>
          <span className="text-xs font-bold text-[#1e3a8a]">2026/2027 Calendar</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {TERMS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSelectedTerm(t.id)}
              className={`text-left p-5 transition-all cursor-pointer ${
                selectedTerm === t.id ? "neu-btn-pressed border-b-2 border-[#007a3d]" : "neu-card-sm"
              }`}
            >
              <h4 className="font-bold text-[#1e3a8a] mb-1">{t.title}</h4>
              <p className="text-xs text-[#565d7b]">{t.desc}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Step 2: Trade Modules */}
      <section className="neu-card p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div>
            <h3 className="text-lg font-bold text-[#1e3a8a]">02. Register Trade Units / Modules</h3>
            <p className="text-sm text-[#565d7b]">
              Core trade units are pre-selected for full-time trainees. Confirmed units appear automatically on your Examination Card.
            </p>
          </div>
          <span className="text-xs font-bold text-[#c81e1e]">
            {programme.includes("(NITA)") ? "NITA Trade Test" : "KNEC Artisan"}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#bec3cf] text-xs uppercase tracking-wider text-[#565d7b]">
                <th className="py-3 pr-3 w-14">Select</th>
                <th className="py-3 pr-4">Unit Code</th>
                <th className="py-3 pr-4">Subject / Trade Module Title</th>
                <th className="py-3 pr-4">Assessment Type</th>
                <th className="py-3">Category</th>
              </tr>
            </thead>
            <tbody>
              {loadingUnits ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-[#565d7b]">
                    Loading programme modules...
                  </td>
                </tr>
              ) : (
                modules.map((unit) => {
                  const checked = selectedCodes.includes(unit.code);
                  const locked = studyMode === "Full-Time" && unit.core;
                  return (
                    <tr key={unit.code} className="border-b border-[#bec3cf]/50">
                      <td className="py-3.5 pr-3">
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={locked}
                          onChange={() => handleToggleUnit(unit.code, unit.core)}
                          aria-label={`Select ${unit.code} ${unit.title}`}
                          className="w-5 h-5 accent-[#007a3d] cursor-pointer disabled:cursor-not-allowed"
                        />
                      </td>
                      <td className="py-3.5 pr-4 font-bold font-tabular text-[#1e3a8a]">
                        {unit.code}
                      </td>
                      <td className="py-3.5 pr-4 font-semibold text-[#2d3553]">{unit.title}</td>
                      <td className="py-3.5 pr-4 text-[#565d7b]">{unit.type}</td>
                      <td className="py-3.5 text-xs font-bold">
                        <span className={unit.core ? "text-[#c81e1e]" : "text-[#d97706]"}>
                          {unit.core ? "Core / Mandatory" : "Optional / Modular"}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {saveBanner && (
          <div className="mt-5 flex items-center gap-2 text-sm font-semibold text-[#007a3d]">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{saveBanner}</span>
          </div>
        )}

        <div className="mt-6 pt-5 border-t border-[#bec3cf]/60 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-[#3d4468]">
            Selected Modules:{" "}
            <strong className="font-tabular text-[#007a3d]">{selectedCodes.length}</strong>
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate("exam-cards")}
              className="neu-btn px-4 py-2.5 text-sm font-semibold text-[#1e3a8a] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>View Exam Card</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleConfirmRegistration}
              disabled={saving}
              className="px-6 py-3 rounded-xl font-bold text-sm text-white bg-[#007a3d] hover:bg-[#006633] shadow-md transition-colors cursor-pointer disabled:opacity-60"
            >
              {saving ? "Saving Registration..." : "Confirm & Register Units"}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
