import React from "react";
import { Printer } from "lucide-react";
import { StudentProfile, calculateTermFee, formatKes } from "../data/catalog";

interface AdmissionLetterPageProps {
  student: StudentProfile;
}

export const AdmissionLetterPage: React.FC<AdmissionLetterPageProps> = ({ student }) => {
  const programme =
    student.programme && student.programme !== "PENDING"
      ? student.programme
      : "Artisan in Electrical Installation (KNEC)";
  const termFee = calculateTermFee(programme);
  const createdStr = student.createdAt
    ? new Date(student.createdAt).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    : new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      });

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#2d3553]">Admission Letter</h1>
          <p className="text-sm text-[#565d7b] mt-1">
            Download or print your official Kangaru Vocational Training Centre admission letter.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="neu-btn px-5 py-2.5 text-sm font-bold text-[#007a3d] inline-flex items-center gap-2 cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>Print Admission Letter</span>
        </button>
      </div>

      <section className="neu-card printable-area p-8 sm:p-12 space-y-6 text-sm leading-relaxed text-[#2d3553]">
        <div className="flex flex-col sm:flex-row justify-between gap-4 pb-6 border-b-2 border-[#bec3cf]">
          <div>
            <h2 className="text-xl font-extrabold text-[#1e3a8a]">
              KANGARU VOCATIONAL TRAINING CENTRE
            </h2>
            <p className="text-[#565d7b]">Office of the Principal &amp; Academic Registrar</p>
            <p className="text-[#565d7b]">P.O. Box 1200-60100, Embu, Kenya</p>
            <p className="text-[#565d7b]">
              <strong>TVETA Reg No:</strong> TVETA/PUBLIC/VTC/0085/2021
            </p>
          </div>
          <div className="sm:text-right font-tabular">
            <p>
              <strong>Ref:</strong> KVTC/ADM/{(student.admissionNumber || "2026").replace(/\//g, "-")}
            </p>
            <p>
              <strong>Date:</strong> {createdStr}
            </p>
          </div>
        </div>

        <div className="space-y-1">
          <p className="font-bold text-base">{student.fullName || "Trainee"}</p>
          <p>
            Admission No: <strong className="font-tabular">{student.admissionNumber || "--"}</strong>
          </p>
          <p>Email: {student.email || "--"}</p>
        </div>

        <h3 className="text-base font-extrabold uppercase underline underline-offset-4 text-[#1e3a8a]">
          RE: OFFER OF ADMISSION — 2026/2027 ACADEMIC INTAKE
        </h3>

        <p>
          Following your application to Kangaru Vocational Training Centre, I am pleased to inform you that you have been admitted to pursue:
        </p>

        <div className="p-4 rounded-xl bg-[#bec3cf]/20 print-border space-y-1.5">
          <p>
            <strong>Programme:</strong> {programme}
          </p>
          <p>
            <strong>Examining Body:</strong>{" "}
            {programme.includes("(NITA)")
              ? "National Industrial Training Authority (NITA)"
              : "Kenya National Examinations Council (KNEC)"}
          </p>
          <p>
            <strong>Study Mode:</strong> {student.studyMode || "Full-Time"} ({student.currentStage || "Term 1"})
          </p>
          <p>
            <strong>Term 1 Compulsory Fees:</strong>{" "}
            <span className="font-tabular font-bold">Ksh. {formatKes(termFee.total)}</span>
          </p>
        </div>

        <div className="space-y-2">
          <p className="font-bold">Reporting Requirements:</p>
          <ol className="list-decimal list-inside space-y-1 text-[#3d4468]">
            <li>Original and copy of your National ID or Birth Certificate.</li>
            <li>Original and copy of KCSE / KCPE result slip or school leaving certificate.</li>
            <li>Two recent passport-size photographs and appropriate workshop PPE / apron.</li>
            <li>Fee payment receipt via M-Pesa Express on the portal or Paybill 123456.</li>
          </ol>
        </div>

        <p>
          We congratulate you on your admission and welcome you to Kangaru Vocational Training Centre — <em>Technical Training for Life</em>.
        </p>

        <div className="pt-10 grid grid-cols-2 gap-12 max-w-lg text-xs text-center">
          <div>
            <div className="border-b border-[#2d3553] mb-1.5" />
            <p className="font-bold">Academic Registrar</p>
          </div>
          <div>
            <div className="border-b border-[#2d3553] mb-1.5" />
            <p className="font-bold">Principal, Kangaru VTC</p>
          </div>
        </div>
      </section>
    </div>
  );
};
