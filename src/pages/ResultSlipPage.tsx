import React, { useState, useEffect } from "react";
import { doc, getDoc } from "firebase/firestore";
import { Lock, Clock, Printer } from "lucide-react";
import { db } from "../firebase";
import {
  INSTITUTION_INFO,
  StudentProfile,
  TermResultDoc,
  gradeFromScore,
  formatKes,
} from "../data/catalog";
import { INITIAL_COURSES } from "../data/seedData";
import { getEffectiveStudentBilling } from "../utils/feeCalculator";
import { PortalRoute } from "../types/routes";

interface ResultSlipPageProps {
  uid: string;
  student: StudentProfile;
  onNavigate: (route: PortalRoute) => void;
}

const TERM_OPTIONS = [
  { id: "2026-2027-Term1", label: "2026/2027 - Term 1" },
  { id: "2026-2027-Term2", label: "2026/2027 - Term 2" },
  { id: "2026-2027-Term3", label: "2026/2027 - Term 3" },
];

export const ResultSlipPage: React.FC<ResultSlipPageProps> = ({
  uid,
  student,
  onNavigate,
}) => {
  const [termId, setTermId] = useState(TERM_OPTIONS[0].id);
  const [resultDoc, setResultDoc] = useState<TermResultDoc | null>(null);
  const [loading, setLoading] = useState(true);

  const { balance } = getEffectiveStudentBilling(student, INITIAL_COURSES);

  useEffect(() => {
    const load = async () => {
      if (balance > 0) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const snap = await getDoc(doc(db, "students", uid, "results", termId));
        if (snap.exists()) {
          setResultDoc(snap.data() as TermResultDoc);
        } else {
          setResultDoc(null);
        }
      } catch {
        setResultDoc(null);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [uid, termId, balance]);

  const termLabel = TERM_OPTIONS.find((t) => t.id === termId)?.label || termId;
  const isPublished = balance <= 0 && resultDoc && resultDoc.status === "Published";
  const units = resultDoc?.units || [];
  const totalScore = units.reduce((sum, u) => sum + (Number(u.score) || 0), 0);
  const meanScore = units.length > 0 ? (totalScore / units.length).toFixed(1) : "0.0";

  const issuedDate = resultDoc?.publishedAt
    ? new Date(resultDoc.publishedAt).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });

  return (
    <div className="space-y-6">
      <div className="no-print">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#2d3553]">Academic Result Slip</h1>
        <p className="text-sm text-[#565d7b] mt-1">
          View and print your official end-of-term assessment results once published by the Academic Registrar.
        </p>
      </div>

      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <label htmlFor="resultTerm" className="text-sm font-semibold text-[#565d7b]">
            Academic Period:
          </label>
          <select
            id="resultTerm"
            value={termId}
            onChange={(e) => setTermId(e.target.value)}
            className="neu-input px-4 py-2.5 text-sm font-medium"
          >
            {TERM_OPTIONS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        {isPublished && (
          <button
            type="button"
            onClick={() => window.print()}
            className="neu-btn px-5 py-2.5 text-sm font-bold text-[#007a3d] inline-flex items-center gap-2 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print Result Slip</span>
          </button>
        )}
      </div>

      {balance > 0 ? (
        <section className="neu-card p-8 sm:p-10 text-center space-y-4 border-t-4 border-[#c81e1e]">
          <div className="w-16 h-16 mx-auto rounded-full neu-inset flex items-center justify-center text-[#c81e1e]">
            <Lock className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-[#c81e1e]">
            Results Withheld — Outstanding Fee Balance
          </h2>
          <p className="text-sm text-[#565d7b] max-w-lg mx-auto leading-relaxed">
            Your official result slip cannot be displayed while you have an unpaid balance of{" "}
            <strong className="font-tabular text-[#c81e1e]">Ksh. {formatKes(balance)}</strong>.
            Clear your balance via M-Pesa to unlock your academic records immediately.
          </p>
          <button
            type="button"
            onClick={() => onNavigate("fee-payment")}
            className="px-6 py-3 rounded-xl font-bold text-sm text-white bg-[#1e3a8a] hover:bg-[#172554] shadow-md cursor-pointer"
          >
            Clear Balance via M-Pesa
          </button>
        </section>
      ) : loading ? (
        <section className="neu-card p-10 text-center text-sm text-[#565d7b]">
          Checking academic records for {termLabel}...
        </section>
      ) : !isPublished ? (
        <section className="neu-card p-8 sm:p-10 text-center space-y-4 border-t-4 border-[#d97706]">
          <div className="w-16 h-16 mx-auto rounded-full neu-inset flex items-center justify-center text-[#d97706]">
            <Clock className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-[#1e3a8a]">Results Not Yet Published</h2>
          <p className="text-sm text-[#565d7b] max-w-lg mx-auto leading-relaxed">
            Assessment marks for <strong>{termLabel}</strong> have not yet been finalized and published by the{" "}
            <strong>Office of the Registrar (Academic Affairs)</strong>. Your result slip will appear here automatically once moderation is complete.
          </p>
        </section>
      ) : (
        <section className="neu-card printable-area p-7 sm:p-10">
          <div className="flex flex-col sm:flex-row justify-between gap-4 pb-6 mb-6 border-b-2 border-[#bec3cf]">
            <div>
              <h2 className="text-xl font-extrabold text-[#1e3a8a]">
                {INSTITUTION_INFO.name}
              </h2>
              <p className="text-xs font-semibold italic text-[#d97706]">
                {INSTITUTION_INFO.tagline}
              </p>
              <p className="text-sm text-[#565d7b]">
                {INSTITUTION_INFO.location} · Mobile: {INSTITUTION_INFO.phone}
              </p>
              <p className="text-sm text-[#565d7b]">
                Email: {INSTITUTION_INFO.email} · <strong>{INSTITUTION_INFO.regNo}</strong>
              </p>
            </div>
            <div className="sm:text-right">
              <h3 className="text-xl font-extrabold text-[#007a3d] tracking-wide">
                PROVISIONAL RESULT SLIP
              </h3>
              <p className="text-sm mt-1">
                <strong>Period:</strong> {termLabel}
              </p>
              <p className="text-sm font-tabular">
                <strong>Date Issued:</strong> {issuedDate}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8 text-sm">
            <div>
              <span className="block text-xs font-semibold uppercase text-[#565d7b]">
                Candidate Name
              </span>
              <span className="font-semibold text-[#2d3553]">{student.fullName || "--"}</span>
            </div>
            <div>
              <span className="block text-xs font-semibold uppercase text-[#565d7b]">
                Admission No
              </span>
              <span className="font-semibold font-tabular text-[#2d3553]">
                {student.admissionNumber || "--"}
              </span>
            </div>
            <div>
              <span className="block text-xs font-semibold uppercase text-[#565d7b]">
                Programme / Trade
              </span>
              <span className="font-semibold text-[#2d3553]">{student.programme || "--"}</span>
            </div>
            <div>
              <span className="block text-xs font-semibold uppercase text-[#565d7b]">
                Examining Body
              </span>
              <span className="font-semibold text-[#2d3553]">
                {(student.programme || "").includes("(NITA)")
                  ? "NITA Trade Test"
                  : "KNEC Artisan"}
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b-2 border-[#bec3cf] bg-[#bec3cf]/20 text-xs uppercase tracking-wider text-[#2d3553]">
                  <th className="py-3 px-3">Unit Code</th>
                  <th className="py-3 px-3">Subject / Trade Module Title</th>
                  <th className="py-3 px-3 text-right">Score (%)</th>
                  <th className="py-3 px-3">Grade</th>
                  <th className="py-3 px-3">Remarks</th>
                </tr>
              </thead>
              <tbody>
                {units.map((u) => {
                  const score = Number(u.score) || 0;
                  const g = gradeFromScore(score);
                  return (
                    <tr key={u.code} className="border-b border-[#bec3cf]/60">
                      <td className="py-3 px-3 font-bold font-tabular">{u.code}</td>
                      <td className="py-3 px-3">{u.title}</td>
                      <td className="py-3 px-3 text-right font-tabular">
                        {score.toFixed(1)}%
                      </td>
                      <td
                        className={`py-3 px-3 font-bold ${
                          g.tier === "pass"
                            ? "text-[#007a3d]"
                            : g.tier === "warn"
                            ? "text-[#d97706]"
                            : "text-[#c81e1e]"
                        }`}
                      >
                        {u.grade || g.grade}
                      </td>
                      <td className="py-3 px-3">{u.remarks || g.remark}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-6 p-4 rounded-xl bg-[#007a3d]/10 print-border flex flex-wrap items-center justify-between gap-4 text-sm">
            <div>
              <span className="text-[#565d7b]">Mean Score:</span>{" "}
              <strong className="font-tabular text-base text-[#1e3a8a] ml-1">
                {meanScore}%
              </strong>
            </div>
            <div>
              <span className="text-[#565d7b]">Board Recommendation:</span>{" "}
              <strong className="text-base text-[#007a3d] ml-1">
                {resultDoc?.overallRemark || "COMPETENT — PASS"}
              </strong>
            </div>
          </div>

          <div className="mt-10 text-xs text-[#565d7b]">
            <p className="italic">
              * Grading Key: 80–100% Distinction | 65–79% Credit | 50–64% Pass | 40–49% Referred | Below 40% Fail.
            </p>
            <div className="grid grid-cols-2 gap-12 mt-14 max-w-xl text-center">
              <div>
                <div className="border-b border-[#2d3553] mb-1.5" />
                <p>Head of Department (Technical)</p>
              </div>
              <div>
                <div className="border-b border-[#2d3553] mb-1.5" />
                <p>Registrar (Academic Affairs) &amp; Stamp</p>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
