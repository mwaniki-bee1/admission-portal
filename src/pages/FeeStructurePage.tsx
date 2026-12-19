import React, { useState } from "react";
import { Printer } from "lucide-react";
import {
  StudentProfile,
  COURSE_FEES,
  STATUTORY_FEES,
  EXTRA_CHARGES,
  formatKes,
} from "../data/catalog";

interface FeeStructurePageProps {
  student: StudentProfile;
}

export const FeeStructurePage: React.FC<FeeStructurePageProps> = ({ student }) => {
  const courses = Object.keys(COURSE_FEES);
  const defaultCourse = COURSE_FEES[student.programme]
    ? student.programme
    : courses[0];

  const [selectedCourse, setSelectedCourse] = useState(defaultCourse);

  const course = COURSE_FEES[selectedCourse] || { tuition: 15000, workshop: 3000 };

  const statutoryRows = STATUTORY_FEES.map(({ name, amount }) => {
    const isOneOff =
      name.toLowerCase().includes("registration & student id") ||
      name.toLowerCase().includes("caution");
    const t1 = amount;
    const t2 = isOneOff ? 0 : amount;
    const t3 = isOneOff ? 0 : amount;
    return { name, t1, t2, t3, annual: t1 + t2 + t3 };
  });

  const coreRows = [
    {
      name: "Tuition Fee",
      t1: course.tuition,
      t2: course.tuition,
      t3: course.tuition,
      annual: course.tuition * 3,
    },
    {
      name: "Workshop & Practical Training Materials",
      t1: course.workshop,
      t2: course.workshop,
      t3: course.workshop,
      annual: course.workshop * 3,
    },
  ];

  const allCompulsory = [...statutoryRows, ...coreRows];
  const totalT1 = allCompulsory.reduce((s, r) => s + r.t1, 0);
  const totalT2 = allCompulsory.reduce((s, r) => s + r.t2, 0);
  const totalT3 = allCompulsory.reduce((s, r) => s + r.t3, 0);
  const totalYear = totalT1 + totalT2 + totalT3;

  const fmtCell = (n: number) => (n > 0 ? formatKes(n) : "-");

  return (
    <div className="space-y-6">
      <div className="no-print">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#2d3553]">
          Programme Fee Structure
        </h1>
        <p className="text-sm text-[#565d7b] mt-1">
          Standard tuition, workshop, and statutory fee breakdown across all three terms.
        </p>
      </div>

      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="feeStructureCourse" className="text-sm font-semibold text-[#565d7b]">
            Programme:
          </label>
          <select
            id="feeStructureCourse"
            value={selectedCourse}
            onChange={(e) => setSelectedCourse(e.target.value)}
            className="neu-input px-4 py-2.5 text-sm font-medium max-w-md"
          >
            {courses.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="neu-btn px-5 py-2.5 text-sm font-bold text-[#007a3d] inline-flex items-center gap-2 cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>Print Structure</span>
        </button>
      </div>

      <section className="neu-card printable-area p-7 sm:p-10">
        <div className="flex flex-col sm:flex-row justify-between gap-4 pb-6 mb-6 border-b-2 border-[#bec3cf]">
          <div>
            <h2 className="text-xl font-extrabold text-[#2d3553]">
              Kangaru Vocational Training Centre
            </h2>
            <p className="text-sm text-[#565d7b]">
              Office of the Registrar (Academic Affairs) · Embu, Kenya
            </p>
            <p className="text-sm text-[#565d7b]">
              <strong>TVETA Reg No:</strong> TVETA/PUBLIC/VTC/0085/2021
            </p>
          </div>
          <div className="sm:text-right">
            <h3 className="text-xl font-extrabold text-[#1e3a8a] tracking-wide">
              FEE STRUCTURE
            </h3>
            <p className="text-sm mt-1 font-tabular">
              <strong>Academic Year:</strong> 2026/2027
            </p>
          </div>
        </div>

        <div className="text-center pb-5 mb-6 border-b border-[#bec3cf]/60">
          <h4 className="text-lg font-extrabold text-[#2d3553] uppercase tracking-wide">
            {selectedCourse}
          </h4>
          <p className="text-sm font-semibold text-[#1e3a8a] mt-1">
            {selectedCourse.includes("(NITA)")
              ? "National Industrial Training Authority (NITA) Trade Test — 2026/2027 Intake"
              : "Kenya National Examinations Council (KNEC) Artisan — 2026/2027 Intake"}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b-2 border-[#bec3cf] bg-[#bec3cf]/20 text-xs uppercase tracking-wider text-[#2d3553]">
                <th className="py-3 px-3">Votehead / Fee Description</th>
                <th className="py-3 px-3 text-right">Term 1 (Ksh)</th>
                <th className="py-3 px-3 text-right">Term 2 (Ksh)</th>
                <th className="py-3 px-3 text-right">Term 3 (Ksh)</th>
                <th className="py-3 px-3 text-right">Annual Total (Ksh)</th>
              </tr>
            </thead>
            <tbody>
              <tr className="bg-[#bec3cf]/25 font-bold text-[#2d3553]">
                <td colSpan={5} className="py-2.5 px-3">
                  A. Statutory &amp; Institutional Levies
                </td>
              </tr>
              {statutoryRows.map((r) => (
                <tr key={r.name} className="border-b border-[#bec3cf]/50">
                  <td className="py-2.5 px-3">{r.name}</td>
                  <td className="py-2.5 px-3 text-right font-tabular">{fmtCell(r.t1)}</td>
                  <td className="py-2.5 px-3 text-right font-tabular">{fmtCell(r.t2)}</td>
                  <td className="py-2.5 px-3 text-right font-tabular">{fmtCell(r.t3)}</td>
                  <td className="py-2.5 px-3 text-right font-tabular font-semibold">
                    {fmtCell(r.annual)}
                  </td>
                </tr>
              ))}

              <tr className="bg-[#bec3cf]/25 font-bold text-[#2d3553]">
                <td colSpan={5} className="py-2.5 px-3">
                  B. Tuition &amp; Workshop Charges
                </td>
              </tr>
              {coreRows.map((r) => (
                <tr key={r.name} className="border-b border-[#bec3cf]/50">
                  <td className="py-2.5 px-3">{r.name}</td>
                  <td className="py-2.5 px-3 text-right font-tabular">{fmtCell(r.t1)}</td>
                  <td className="py-2.5 px-3 text-right font-tabular">{fmtCell(r.t2)}</td>
                  <td className="py-2.5 px-3 text-right font-tabular">{fmtCell(r.t3)}</td>
                  <td className="py-2.5 px-3 text-right font-tabular font-semibold">
                    {fmtCell(r.annual)}
                  </td>
                </tr>
              ))}

              <tr className="border-t-2 border-[#2d3553] font-bold text-base">
                <td className="py-3.5 px-3">TOTAL COMPULSORY FEES:</td>
                <td className="py-3.5 px-3 text-right font-tabular">{fmtCell(totalT1)}</td>
                <td className="py-3.5 px-3 text-right font-tabular">{fmtCell(totalT2)}</td>
                <td className="py-3.5 px-3 text-right font-tabular">{fmtCell(totalT3)}</td>
                <td className="py-3.5 px-3 text-right font-tabular text-[#1e3a8a]">
                  {fmtCell(totalYear)}
                </td>
              </tr>

              <tr className="bg-[#bec3cf]/25 font-bold text-[#2d3553]">
                <td colSpan={5} className="py-2.5 px-3">
                  C. Optional &amp; Conditional Charges (Billed Only When Applicable)
                </td>
              </tr>
              {Object.entries(EXTRA_CHARGES).map(([name, amt]) => (
                <tr key={name} className="border-b border-[#bec3cf]/50">
                  <td className="py-2.5 px-3">{name}</td>
                  <td className="py-2.5 px-3 text-right font-tabular">{fmtCell(amt)}</td>
                  <td className="py-2.5 px-3 text-right">-</td>
                  <td className="py-2.5 px-3 text-right">-</td>
                  <td className="py-2.5 px-3 text-right text-[#565d7b]">As Applicable</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-8 text-xs text-[#565d7b]">
          <p className="font-bold text-[#2d3553] mb-2">Important Notes:</p>
          <ol className="list-decimal list-inside space-y-1.5 leading-relaxed">
            <li>
              Fees must be paid via M-Pesa STK Push on the Student Portal or official Kangaru VTC Paybill (123456).
            </li>
            <li>
              Optional Hostel Accommodation (Ksh. 6,500 per term) and Part-Time monthly schedules (Ksh. 1,500/month) are billed when opted in.
            </li>
            <li>
              Candidates must clear 100% of billed fees prior to downloading their Examination Card or Result Slip.
            </li>
          </ol>
        </div>
      </section>
    </div>
  );
};
