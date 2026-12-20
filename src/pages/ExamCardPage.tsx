import React from "react";
import { Lock, Printer, AlertTriangle } from "lucide-react";
import {
  INSTITUTION_INFO,
  StudentProfile,
  DEFAULT_CURRICULUM,
  formatExamBodyLabel,
  formatKes,
  isSafeImageDataUrl,
} from "../data/catalog";
import { INITIAL_COURSES } from "../data/seedData";
import { getEffectiveStudentBilling } from "../utils/feeCalculator";
import { PortalRoute } from "../types/routes";

interface ExamCardPageProps {
  student: StudentProfile;
  onNavigate: (route: PortalRoute) => void;
}

export const ExamCardPage: React.FC<ExamCardPageProps> = ({ student, onNavigate }) => {
  const { balance } = getEffectiveStudentBilling(student, INITIAL_COURSES);

  const incompleteProfile = !student.programme || student.programme === "PENDING";

  const fallbackAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(
    student.fullName || "Student"
  )}&background=bec3cf&color=2d3553`;

  const units =
    student.registeredUnits && student.registeredUnits.length > 0
      ? student.registeredUnits
      : DEFAULT_CURRICULUM[student.programme] || [
          { code: "TRD-101", title: "Core Trade Practice", type: "Practical" },
          { code: "TRD-102", title: "Core Trade Theory", type: "Theory" },
        ];

  const issuedDate = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="space-y-6">
      <div className="no-print">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#2d3553]">Examination Card</h1>
        <p className="text-sm text-[#565d7b] mt-1">
          Download and print your official KNEC / NITA End-of-Term Examination Card.
        </p>
      </div>

      {incompleteProfile ? (
        <section className="neu-card p-8 text-center space-y-4">
          <AlertTriangle className="w-10 h-10 text-[#d97706] mx-auto" />
          <h2 className="text-xl font-bold text-[#2d3553]">Programme Registration Incomplete</h2>
          <p className="text-sm text-[#565d7b] max-w-md mx-auto">
            Please complete your admission number and programme details on the Dashboard before generating an Examination Card.
          </p>
          <button
            type="button"
            onClick={() => onNavigate("dashboard")}
            className="neu-btn px-6 py-3 text-sm font-bold text-[#1e3a8a] cursor-pointer"
          >
            Return to Dashboard
          </button>
        </section>
      ) : balance > 0 ? (
        <section className="neu-card p-8 sm:p-10 text-center space-y-4 border-t-4 border-[#c81e1e]">
          <div className="w-16 h-16 mx-auto rounded-full neu-inset flex items-center justify-center text-[#c81e1e]">
            <Lock className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-[#c81e1e]">
            Examination Card Locked — Fee Arrears Detected
          </h2>
          <p className="text-base text-[#2d3553]">
            You currently have an outstanding fee balance of{" "}
            <strong className="font-tabular text-[#c81e1e]">
              Ksh. {formatKes(balance)}
            </strong>
            .
          </p>
          <p className="text-sm text-[#565d7b] max-w-lg mx-auto">
            Per Kangaru VTC examination regulations, candidates must clear 100% of their billed fees before downloading or printing an Exam Card.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate("fee-payment")}
              className="px-6 py-3 rounded-xl font-bold text-sm text-white bg-[#007a3d] hover:bg-[#006633] shadow-md cursor-pointer"
            >
              Pay Balance via M-Pesa
            </button>
            <button
              type="button"
              onClick={() => onNavigate("fee-statement")}
              className="neu-btn px-6 py-3 text-sm font-semibold text-[#2d3553] cursor-pointer"
            >
              View Fee Statement
            </button>
          </div>
        </section>
      ) : (
        <>
          <div className="no-print flex justify-end">
            <button
              type="button"
              onClick={() => window.print()}
              className="neu-btn px-5 py-2.5 text-sm font-bold text-[#007a3d] inline-flex items-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print Exam Card</span>
            </button>
          </div>

          <section className="neu-card printable-area p-7 sm:p-10">
            <div className="flex flex-col sm:flex-row justify-between gap-4 pb-6 mb-6 border-b-2 border-[#bec3cf]">
              <div>
                <h2 className="text-xl font-extrabold text-[#2d3553]">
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
                <h3 className="text-xl font-extrabold text-[#1e3a8a] tracking-wide">
                  EXAMINATION CARD
                </h3>
                <p className="text-sm mt-1">
                  <strong>Exam Body:</strong> {formatExamBodyLabel(student.programme)}
                </p>
                <p className="text-sm font-tabular">
                  <strong>Date Issued:</strong> {issuedDate}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row justify-between items-start gap-6 pb-6 mb-6 border-b border-[#bec3cf]/60">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1 text-sm">
                <div>
                  <span className="block text-xs font-semibold uppercase text-[#565d7b]">
                    Candidate Name
                  </span>
                  <span className="font-semibold text-[#2d3553]">{student.fullName || "--"}</span>
                </div>
                <div>
                  <span className="block text-xs font-semibold uppercase text-[#565d7b]">
                    Admission Number
                  </span>
                  <span className="font-semibold font-tabular text-[#2d3553]">
                    {student.admissionNumber || "--"}
                  </span>
                </div>
                <div>
                  <span className="block text-xs font-semibold uppercase text-[#565d7b]">
                    National ID / Birth Cert No
                  </span>
                  <span className="font-semibold font-tabular text-[#2d3553]">
                    {student.idNumber && student.idNumber !== "--"
                      ? student.idNumber
                      : "Not Provided"}
                  </span>
                </div>
                <div>
                  <span className="block text-xs font-semibold uppercase text-[#565d7b]">
                    Current Stage / Term
                  </span>
                  <span className="font-semibold text-[#2d3553]">
                    {student.currentStage || "Term 1"}
                  </span>
                </div>
                <div>
                  <span className="block text-xs font-semibold uppercase text-[#565d7b]">
                    Programme
                  </span>
                  <span className="font-semibold text-[#2d3553]">{student.programme}</span>
                </div>
                <div>
                  <span className="block text-xs font-semibold uppercase text-[#565d7b]">
                    Finance Clearance
                  </span>
                  <span className="inline-block mt-0.5 px-3 py-0.5 rounded text-xs font-bold border border-[#007a3d] text-[#007a3d]">
                    CLEARED
                  </span>
                </div>
              </div>

              <div className="w-28 h-28 rounded-xl overflow-hidden neu-inset print-border shrink-0">
                <img
                  src={
                    isSafeImageDataUrl(student.profilePicBase64)
                      ? student.profilePicBase64
                      : fallbackAvatar
                  }
                  alt={student.fullName || "Candidate"}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b-2 border-[#bec3cf] bg-[#bec3cf]/20 text-xs uppercase tracking-wider text-[#2d3553]">
                    <th className="py-3 px-3">Code</th>
                    <th className="py-3 px-3">Subject / Trade Module Title</th>
                    <th className="py-3 px-3">Type</th>
                    <th className="py-3 px-3">Invigilator Sign</th>
                  </tr>
                </thead>
                <tbody>
                  {units.map((u) => (
                    <tr key={u.code} className="border-b border-[#bec3cf]/60">
                      <td className="py-3 px-3 font-bold font-tabular">{u.code}</td>
                      <td className="py-3 px-3">{u.title}</td>
                      <td className="py-3 px-3">{u.type}</td>
                      <td className="py-3 px-3 text-[#94a3b8]">________________</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-6 p-4 rounded-xl bg-[#bec3cf]/20 print-border text-xs text-[#565d7b]">
              <p className="font-bold text-[#2d3553] mb-1.5">
                Candidate Examination Instructions:
              </p>
              <ul className="list-disc list-inside space-y-1 leading-relaxed">
                <li>
                  Present this printed Examination Card together with your Student ID or National ID before entering the examination venue or workshop.
                </li>
                <li>
                  Mobile phones, smartwatches, and unauthorized notes are strictly prohibited in the examination room.
                </li>
                <li>Any alteration on this document renders it invalid.</li>
              </ul>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-10 mt-12 text-center text-xs text-[#565d7b]">
              <div>
                <div className="border-b border-[#2d3553] mb-1.5" />
                <p>Candidate Signature</p>
              </div>
              <div>
                <div className="border-b border-[#2d3553] mb-1.5" />
                <p>Finance Officer (Stamp)</p>
              </div>
              <div>
                <div className="border-b border-[#2d3553] mb-1.5" />
                <p>Exams Officer / Principal</p>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
};
