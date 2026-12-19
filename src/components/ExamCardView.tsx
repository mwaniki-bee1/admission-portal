import React from "react";
import { Lock, Printer, ShieldCheck, CheckCircle2 } from "lucide-react";
import { StudentAccount, StudentLedgerSummary } from "../types/finance";
import { formatKes } from "../data/mockTvetData";

interface ExamCardViewProps {
  student: StudentAccount;
  summary: StudentLedgerSummary;
  onOpenPayMpesa: (suggestedAmount?: number) => void;
}

export const ExamCardView: React.FC<ExamCardViewProps> = ({
  student,
  summary,
  onOpenPayMpesa,
}) => {
  const initials = student.fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");

  if (!summary.isExamCardUnlocked) {
    return (
      <div className="bg-white border border-red-200 rounded-xl p-8 sm:p-10 text-center max-w-2xl mx-auto space-y-5">
        <div className="w-14 h-14 mx-auto rounded-full bg-red-50 border border-red-200 flex items-center justify-center text-[#DC2626]">
          <Lock className="w-6 h-6" />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold text-[#DC2626]">FINANCIAL HOLD — EXAMINATION &amp; ATTACHMENT CARD BLOCKED</p>
          <h1 className="text-2xl font-bold text-[#0F172A]">
            Fee Threshold Not Yet Met ({summary.paidPercentage.toFixed(1)}% / {summary.clearanceThreshold}%)
          </h1>
          <p className="text-sm text-slate-600 max-w-lg mx-auto">
            Kangaru Vocational Training Centre policy requires at least{" "}
            <strong>{summary.clearanceThreshold}%</strong> of billed term fees to unlock the{" "}
            {student.examBody} Examination Card and Industrial Attachment Clearance.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 text-left text-sm">
          <div>
            <p className="text-xs text-slate-500">Total Billed</p>
            <p className="font-bold tabular-kes text-[#0F294A]">
              KES {formatKes(summary.totalDebits)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Verified Credits</p>
            <p className="font-bold tabular-kes text-[#15803D]">
              KES {formatKes(summary.totalCredits)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Shortfall to Unlock</p>
            <p className="font-bold tabular-kes text-[#DC2626]">
              KES {formatKes(summary.shortfallToUnlock)}
            </p>
          </div>
        </div>

        <div className="pt-2">
          <button
            type="button"
            onClick={() => onOpenPayMpesa(summary.shortfallToUnlock)}
            className="px-6 py-3 rounded-lg font-bold text-sm text-white bg-[#15803D] hover:bg-[#166534] transition-colors cursor-pointer"
          >
            Pay Shortfall via M-Pesa (KES {formatKes(summary.shortfallToUnlock)})
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0F294A]">
            Official Examination &amp; Attachment Clearance Card
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            {student.examBody} · {student.examSeries} Assessment Series ·{" "}
            {summary.isOverrideCleared ? "Cleared via Bursar Override" : `Cleared (${summary.paidPercentage.toFixed(1)}% Paid)`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="px-4 py-2.5 text-sm font-semibold text-white bg-[#0F294A] hover:bg-[#173B6B] rounded-lg inline-flex items-center gap-2 cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>Print A4 Exam Card</span>
        </button>
      </div>

      {/* Printable Official Exam Card */}
      <article className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden print-only-sheet">
        {/* Institutional Navy Banner */}
        <div className="bg-[#0F294A] text-white px-6 py-5 flex flex-col sm:flex-row justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-emerald-300">
              TVETA Reg No: TVETA/PUBLIC/VTC/0085/2021
            </p>
            <h2 className="text-xl font-extrabold mt-0.5">
              Kangaru Vocational Training Centre
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Office of the Registrar &amp; Finance Officer · Embu, Kenya
            </p>
          </div>
          <div className="sm:text-right">
            <p className="text-sm font-extrabold tracking-wide">
              OFFICIAL EXAMINATION CARD
            </p>
            <p className="text-xs text-slate-200 mt-1">
              {student.examBody} · {student.examSeries} 2026 Series
            </p>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          {/* Candidate Details + Portrait Placeholder */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-6 pb-6 border-b border-[#E2E8F0]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1 text-sm">
              <div>
                <p className="text-xs text-slate-500">Candidate Full Name</p>
                <p className="font-bold text-[#0F172A]">{student.fullName}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Admission Number</p>
                <p className="font-mono-code font-bold text-[#0F294A]">
                  {student.admissionNumber}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">National ID No</p>
                <p className="font-mono-code font-semibold text-[#0F172A]">
                  {student.nationalId}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">KNQF Level &amp; Department</p>
                <p className="font-semibold text-[#0F172A]">
                  {student.knqfLevel} · {student.department}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Course Title</p>
                <p className="font-semibold text-[#0F172A]">{student.courseTitle}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Attachment Eligibility</p>
                <p className="font-semibold text-[#15803D] inline-flex items-center gap-1 mt-0.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {student.attachmentEligible
                      ? "Cleared for Industrial Attachment"
                      : "Exam Only"}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex flex-col items-center gap-2 shrink-0">
              <div
                aria-label={`Candidate portrait placeholder for ${student.fullName}`}
                className="w-28 h-32 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] flex flex-col items-center justify-center text-[#0F294A]"
              >
                <span className="text-2xl font-extrabold tracking-tight">{initials}</span>
                <span className="text-[10px] font-medium text-slate-500 mt-1">
                  CANDIDATE PHOTO
                </span>
              </div>
              <div className="border-2 border-[#15803D] rounded-md px-3 py-1 text-center text-[#15803D]">
                <p className="text-[11px] font-extrabold tracking-wide inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>FINANCE CLEARED</span>
                </p>
                <p className="text-[10px] font-mono-code">
                  {summary.paidPercentage.toFixed(0)}% · {student.termLabel}
                </p>
              </div>
            </div>
          </div>

          {summary.isOverrideCleared && student.clearanceOverride && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 text-xs text-amber-900">
              <strong>Bursar Override Note:</strong> {student.clearanceOverride.reason} (Approved by{" "}
              {student.clearanceOverride.approvedBy})
            </div>
          )}

          {/* Registered Units Table */}
          <div>
            <h3 className="text-xs font-bold text-slate-600 mb-2">
              Registered {student.examBody} Assessment Units
            </h3>
            <table className="w-full text-left border-collapse text-sm border border-[#E2E8F0]">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-3">Unit Code</th>
                  <th className="py-2.5 px-3">Competency / Subject Title</th>
                  <th className="py-2.5 px-3 text-right">Hours</th>
                  <th className="py-2.5 px-3">Invigilator Sign</th>
                </tr>
              </thead>
              <tbody>
                {student.registeredUnits.map((u) => (
                  <tr key={u.code} className="border-b border-[#E2E8F0] last:border-b-0">
                    <td className="py-2.5 px-3 font-mono-code font-bold text-[#0F294A]">
                      {u.code}
                    </td>
                    <td className="py-2.5 px-3 text-[#0F172A]">{u.title}</td>
                    <td className="py-2.5 px-3 text-right tabular-kes text-slate-600">
                      {u.creditHours}
                    </td>
                    <td className="py-2.5 px-3 text-slate-400">__________________</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Signature Footer */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 pt-8 text-center text-xs text-slate-600">
            <div>
              <div className="border-b border-slate-400 mb-1.5" />
              <p>Candidate Signature</p>
            </div>
            <div>
              <div className="border-b border-slate-400 mb-1.5" />
              <p>Finance Officer (Stamp &amp; Date)</p>
            </div>
            <div>
              <div className="border-b border-slate-400 mb-1.5" />
              <p>Academic Registrar / Principal</p>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
};
