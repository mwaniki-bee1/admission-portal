import React, { useState } from "react";
import { Printer } from "lucide-react";
import {
  INSTITUTION_INFO,
  StudentProfile,
  COURSE_FEES,
  EXTRA_CHARGES,
  FeeLineItem,
  calculatePartTimeFee,
  formatKes,
} from "../data/catalog";
import { INITIAL_COURSES } from "../data/seedData";
import { resolveCourseFeeAssessment } from "../utils/feeCalculator";

interface ProformaPageProps {
  student: StudentProfile;
}

export const ProformaPage: React.FC<ProformaPageProps> = ({ student }) => {
  const [selectedTerm, setSelectedTerm] = useState("Term 1 (New Intake)");
  const [includeHostel, setIncludeHostel] = useState(false);

  const programme =
    student.programme && student.programme !== "PENDING"
      ? student.programme
      : Object.keys(COURSE_FEES)[0];

  const matchedCourse = INITIAL_COURSES.find((c) => c.name === programme);
  const resolvedFee = resolveCourseFeeAssessment(
    programme,
    matchedCourse?.programType === "empowerment_center" ? "cec_manyatta" : "main_tvet",
    matchedCourse?.level || "",
    []
  );

  const isPartTime = selectedTerm === "Part-Time (1 Month)";
  const isTerm1 = selectedTerm.includes("Term 1");

  let items: FeeLineItem[] = [];
  if (isPartTime) {
    items = [...calculatePartTimeFee(1, true).items];
  } else if (isTerm1) {
    items = [...resolvedFee.items];
  } else {
    items = resolvedFee.items.filter(
      (item) =>
        !item.name.toLowerCase().includes("registration & student id") &&
        !item.name.toLowerCase().includes("caution")
    );
  }

  if (includeHostel) {
    items.push({
      name: "Hostel Accommodation (Per Term)",
      amount: EXTRA_CHARGES["Hostel Accommodation (Per Term)"] || 6500,
    });
  }

  const total = items.reduce((sum, item) => sum + item.amount, 0);
  const cleanAdm = (student.admissionNumber || "000").replace(/\//g, "");
  const refNo = `PRF-${new Date().getFullYear()}-${cleanAdm}`;
  const todayStr = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="space-y-6">
      <div className="no-print">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#2d3553]">Proforma Invoice</h1>
        <p className="text-sm text-[#565d7b] mt-1">
          Generate and print an official fee quotation for sponsors, bursaries, or CDF applications.
        </p>
      </div>

      {/* Controls */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2.5">
            <label htmlFor="proformaTerm" className="text-sm font-semibold text-[#565d7b]">
              Academic Term:
            </label>
            <select
              id="proformaTerm"
              value={selectedTerm}
              onChange={(e) => setSelectedTerm(e.target.value)}
              className="neu-input px-4 py-2.5 text-sm font-medium"
            >
              <option value="Term 1 (New Intake)">2026/2027 - Term 1 (New Intake)</option>
              <option value="Term 2 (Continuing)">2026/2027 - Term 2 (Continuing)</option>
              <option value="Term 3 (Continuing)">2026/2027 - Term 3 (Continuing)</option>
              <option value="Part-Time (1 Month)">Part-Time Monthly Schedule</option>
            </select>
          </div>

          <label className="inline-flex items-center gap-2 text-sm font-medium text-[#2d3553] cursor-pointer">
            <input
              type="checkbox"
              checked={includeHostel}
              onChange={(e) => setIncludeHostel(e.target.checked)}
              className="w-4 h-4 accent-[#007a3d]"
            />
            <span>Include Hostel Accommodation (Ksh. 6,500)</span>
          </label>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="neu-btn px-5 py-2.5 text-sm font-bold text-[#007a3d] inline-flex items-center gap-2 cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>Print Proforma</span>
        </button>
      </div>

      {/* Printable Invoice */}
      <section className="neu-card printable-area p-7 sm:p-10">
        <div className="flex flex-col sm:flex-row justify-between gap-4 pb-6 mb-6 border-b-2 border-[#bec3cf]">
          <div>
            <h2 className="text-xl font-extrabold text-[#2d3553]">
              {INSTITUTION_INFO.name}
            </h2>
            <p className="text-xs font-semibold italic text-[#d97706]">
              {INSTITUTION_INFO.tagline}
            </p>
            <p className="text-sm text-[#565d7b]">{INSTITUTION_INFO.location}</p>
            <p className="text-sm text-[#565d7b]">
              Mobile: {INSTITUTION_INFO.phone} · Email: {INSTITUTION_INFO.email}
            </p>
            <p className="text-sm text-[#565d7b]">
              <strong>{INSTITUTION_INFO.accreditation}</strong> ({INSTITUTION_INFO.regNo})
            </p>
          </div>
          <div className="sm:text-right">
            <h3 className="text-xl font-extrabold text-[#1e3a8a] tracking-wide">
              PROFORMA INVOICE
            </h3>
            <p className="text-sm mt-1 font-tabular">
              <strong>Ref No:</strong> {refNo}
            </p>
            <p className="text-sm font-tabular">
              <strong>Date:</strong> {todayStr}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8 text-sm">
          <div>
            <span className="block text-xs font-semibold uppercase text-[#565d7b]">
              Student Name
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
              Programme
            </span>
            <span className="font-semibold text-[#2d3553]">{programme}</span>
          </div>
          <div>
            <span className="block text-xs font-semibold uppercase text-[#565d7b]">
              Academic Term
            </span>
            <span className="font-semibold text-[#2d3553]">2026/2027 - {selectedTerm}</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b-2 border-[#bec3cf] bg-[#bec3cf]/20 text-xs uppercase tracking-wider text-[#2d3553]">
                <th className="py-3 px-3 w-14">No.</th>
                <th className="py-3 px-3">Fee Votehead / Description</th>
                <th className="py-3 px-3 text-right">Amount (Ksh)</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, idx) => (
                <tr key={item.name} className="border-b border-[#bec3cf]/60">
                  <td className="py-3 px-3 font-tabular">{idx + 1}</td>
                  <td className="py-3 px-3">{item.name}</td>
                  <td className="py-3 px-3 text-right font-tabular">{formatKes(item.amount)}</td>
                </tr>
              ))}
              <tr className="border-t-2 border-[#2d3553] font-bold text-base">
                <td colSpan={2} className="py-4 px-3 text-right">
                  TOTAL EXPECTED FEES:
                </td>
                <td className="py-4 px-3 text-right font-tabular text-[#1e3a8a]">
                  Ksh. {formatKes(total)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="mt-10 text-xs text-[#565d7b]">
          <p className="italic">
            * This is a quotation, not a receipt of payment. Pay via M-Pesa Express on the Student Portal or Paybill 123456 (Account: {student.admissionNumber}).
          </p>
          <div className="grid grid-cols-2 gap-12 mt-14 max-w-xl">
            <div className="text-center">
              <div className="border-b border-[#2d3553] mb-1.5" />
              <p>Student Signature</p>
            </div>
            <div className="text-center">
              <div className="border-b border-[#2d3553] mb-1.5" />
              <p>Finance Officer (Stamp)</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
