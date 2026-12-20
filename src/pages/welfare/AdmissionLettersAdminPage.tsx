import React, { useEffect, useMemo, useState } from "react";
import { Printer } from "lucide-react";
import { usePortalData } from "../../context/PortalDataContext";
import { INSTITUTION_INFO } from "../../data/catalog";
import { formatKsh } from "../../data/seedData";

export const AdmissionLettersAdminPage: React.FC = () => {
  const {
    students,
    centers,
    feeStructures,
    canAccessCenter,
    getStudentBalance,
  } = usePortalData();

  const accessibleStudents = useMemo(
    () => students.filter((s) => canAccessCenter(s.centerId)),
    [students, canAccessCenter]
  );

  const [selectedAdm, setSelectedAdm] = useState(
    accessibleStudents[0]?.admissionNo || ""
  );

  useEffect(() => {
    if (
      accessibleStudents.length > 0 &&
      !accessibleStudents.some((s) => s.admissionNo === selectedAdm)
    ) {
      setSelectedAdm(accessibleStudents[0].admissionNo);
    } else if (accessibleStudents.length === 0 && selectedAdm !== "") {
      setSelectedAdm("");
    }
  }, [accessibleStudents, selectedAdm]);

  const stu =
    accessibleStudents.find((s) => s.admissionNo === selectedAdm) ||
    accessibleStudents[0];

  const center = stu ? centers.find((c) => c.id === stu.centerId) : null;
  const matchedFee = stu
    ? feeStructures.find(
        (fs) => fs.centerId === stu.centerId && fs.course === stu.course
      ) || feeStructures.find((fs) => fs.centerId === stu.centerId)
    : null;
  const bal = stu ? getStudentBalance(stu.admissionNo) : null;

  const accountRef = stu
    ? `${stu.programType === "empowerment_center" ? "CEC" : "TVET"}-${stu.admissionNo}`
    : "";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 no-print">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Student Welfare &gt; Admission Letters
          </p>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
            Official Admission Letters (Main TVET &amp; MCA Centers)
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Generate printable admission letters tailored with campus location, Paybill reference, and course fee summary.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            disabled={accessibleStudents.length === 0}
            value={stu?.admissionNo || ""}
            onChange={(e) => setSelectedAdm(e.target.value)}
            className="px-3 py-2 text-xs sm:text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg disabled:opacity-60"
          >
            {accessibleStudents.length === 0 && (
              <option value="">No trainees in active branch</option>
            )}
            {accessibleStudents.map((s) => (
              <option key={s.docId} value={s.admissionNo}>
                {s.admissionNo} — {s.fullName}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={!stu}
            onClick={() => window.print()}
            className="px-3.5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print Letter</span>
          </button>
        </div>
      </div>

      {!stu && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-xs text-slate-500 dark:text-slate-400">
          No trainees found in your live Firebase database for this branch filter.
        </div>
      )}

      {stu && center && (
        <section className="print-only-sheet bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 max-w-4xl space-y-6">
          <header className="border-b-2 border-slate-900 dark:border-slate-700 pb-4 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-extrabold tracking-wider text-indigo-700 dark:text-indigo-400">
                {INSTITUTION_INFO.accreditation.toUpperCase()} · {INSTITUTION_INFO.regNo}
              </p>
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">
                {center.name}
              </h2>
              <p className="text-xs italic font-semibold text-amber-700 dark:text-amber-400">
                {INSTITUTION_INFO.tagline}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                {center.type === "main" ? INSTITUTION_INFO.location : `${center.location} (${center.wardOrSubCounty})`} · Mobile:{" "}
                {INSTITUTION_INFO.phone} · {INSTITUTION_INFO.email}
              </p>
            </div>
            <div className="text-right font-mono-code text-xs">
              <p className="font-bold text-slate-900 dark:text-white">
                REF: {stu.admissionNo}
              </p>
              <p className="text-slate-500">Intake: {stu.term}</p>
            </div>
          </header>

          <div className="space-y-3 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
            <p className="font-bold text-slate-900 dark:text-white">
              Dear {stu.fullName},
            </p>
            <p>
              Following your application and verification by the Academic Registrar, we are pleased to offer you admission to{" "}
              <strong>{center.name}</strong> to pursue:
            </p>
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-slate-500">Course / Trade Programme</p>
                <p className="font-bold text-slate-900 dark:text-white mt-0.5">
                  {stu.course}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Level &amp; Examining Body</p>
                <p className="font-bold text-slate-900 dark:text-white mt-0.5">
                  {stu.level} ({stu.examBody})
                </p>
              </div>
              <div>
                <p className="text-slate-500">Admission Number</p>
                <p className="font-mono-code font-bold text-indigo-700 dark:text-indigo-400 mt-0.5">
                  {stu.admissionNo}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Study Mode &amp; Paybill Ref</p>
                <p className="font-mono-code font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">
                  {stu.studyMode} · {accountRef}
                </p>
              </div>
            </div>

            <p>
              Your total prescribed term assessment is{" "}
              <strong className="tabular-kes">
                {formatKsh(matchedFee?.totalAmount ?? bal?.totalBilled ?? 0)}
              </strong>
              . All M-Pesa Daraja Paybill fee payments must use Account Reference{" "}
              <strong className="font-mono-code">{accountRef}</strong> so your ledger updates automatically.
            </p>

            {center.type === "empowerment" ? (
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Note: This MCA Empowerment Center operates as a <strong>Day-Only Training Center</strong>. Boarding/hostel facilities are only provided at Kangaru VTC Main Campus.
              </p>
            ) : (
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Boarding facilities for both ladies and gentlemen are available at {INSTITUTION_INFO.name} Main Campus. {INSTITUTION_INFO.rplNotice}. Guaranteed field attachment placement applies to all trainees.
              </p>
            )}
          </div>

          <footer className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
            <div>
              <p className="font-bold text-slate-800 dark:text-slate-200">
                Signed: Dean of Students &amp; Welfare
              </p>
              <p>
                {INSTITUTION_INFO.name} · {INSTITUTION_INFO.phone} · {INSTITUTION_INFO.email}
              </p>
            </div>
            <p className="font-mono-code">Portal: kvtc-student-portal.web.app</p>
          </footer>
        </section>
      )}
    </div>
  );
};
