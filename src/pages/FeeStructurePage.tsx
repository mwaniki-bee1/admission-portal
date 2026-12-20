import React, { useEffect, useMemo, useState } from "react";
import { Printer } from "lucide-react";
import {
  INSTITUTION_INFO,
  StudentProfile,
  COURSE_FEES,
  EXTRA_CHARGES,
  formatExamBodyLabel,
  formatKes,
} from "../data/catalog";
import { INITIAL_COURSES } from "../data/seedData";
import { resolveCourseFeeAssessment } from "../utils/feeCalculator";

interface FeeStructurePageProps {
  student: StudentProfile;
}

export const FeeStructurePage: React.FC<FeeStructurePageProps> = ({ student }) => {
  const courses = useMemo(() => {
    const unique = new Set<string>([
      ...INITIAL_COURSES.map((c) => c.name),
      ...Object.keys(COURSE_FEES),
    ]);
    if (student.programme && student.programme !== "PENDING") {
      unique.add(student.programme);
    }
    return Array.from(unique);
  }, [student.programme]);

  const defaultCourse =
    student.programme && student.programme !== "PENDING" && courses.includes(student.programme)
      ? student.programme
      : courses[0];

  const [selectedCourse, setSelectedCourse] = useState(defaultCourse);

  useEffect(() => {
    if (student.programme && student.programme !== "PENDING") {
      setSelectedCourse(student.programme);
    }
  }, [student.programme]);

  const matchedCourse = INITIAL_COURSES.find((c) => c.name === selectedCourse);
  const assessment = useMemo(
    () =>
      resolveCourseFeeAssessment(
        selectedCourse,
        matchedCourse?.programType === "empowerment_center" ? "cec_manyatta" : "main_tvet",
        matchedCourse?.level || "",
        []
      ),
    [selectedCourse, matchedCourse]
  );

  const isCoreTuitionOrWorkshop = (name: string) => {
    const lower = name.toLowerCase();
    return (
      lower.includes("tuition") ||
      lower.includes("workshop") ||
      lower.includes("practical materials")
    );
  };

  const isOneOffCharge = (name: string) => {
    const lower = name.toLowerCase();
    return (
      lower.includes("registration & student id") ||
      lower.includes("caution")
    );
  };

  const statutoryRows = assessment.items
    .filter((i) => !isCoreTuitionOrWorkshop(i.name))
    .map(({ name, amount }) => {
      const oneOff = isOneOffCharge(name);
      const t1 = amount;
      const t2 = oneOff ? 0 : amount;
      const t3 = oneOff ? 0 : amount;
      return { name, t1, t2, t3, annual: t1 + t2 + t3 };
    });

  const coreRows = assessment.items
    .filter((i) => isCoreTuitionOrWorkshop(i.name))
    .map(({ name, amount }) => ({
      name,
      t1: amount,
      t2: amount,
      t3: amount,
      annual: amount * 3,
    }));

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
              FEE STRUCTURE
            </h3>
            <p className="text-sm mt-1 font-tabular">
              <strong>Intakes:</strong> {INSTITUTION_INFO.intakes}
            </p>
          </div>
        </div>

        <div className="text-center pb-5 mb-6 border-b border-[#bec3cf]/60">
          <h4 className="text-lg font-extrabold text-[#2d3553] uppercase tracking-wide">
            {selectedCourse}
          </h4>
          <p className="text-sm font-semibold text-[#1e3a8a] mt-1">
            {formatExamBodyLabel(selectedCourse)} · 2026/2027 Intake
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
              Optional Hostel Accommodation (Ksh. 6,500 per term) for both ladies and gentlemen, and Part-Time classes at Ksh. 1,500 per month are billed when opted in.
            </li>
            <li>
              {INSTITUTION_INFO.rplNotice}. Government Funding and guaranteed field attachment placement are available. Admissions open for {INSTITUTION_INFO.targetLearners} in {INSTITUTION_INFO.intakes}.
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
