import { FeeLineItem, calculateTermFee, COURSE_FEES, STATUTORY_FEES } from "../data/catalog";
import { FeeStructureRecord, StudentRecord } from "../types/portal";

export interface ResolvedCourseFee {
  items: FeeLineItem[];
  total: number;
  source: "fee_structure" | "catalog" | "level_default";
}

/**
 * Resolves the official term fee breakdown and total for a course & campus.
 * Prefers configured center-specific feeStructures, then matches catalog.ts COURSE_FEES,
 * then applies realistic Kenyan TVET / NITA defaults based on qualification level.
 */
export function resolveCourseFeeAssessment(
  courseName: string,
  centerId: string,
  level: StudentRecord["level"] | string,
  feeStructures: FeeStructureRecord[] = []
): ResolvedCourseFee {
  const normalizedCourse = (courseName || "").trim().toLowerCase();

  // 1. Exact center + course match in configured feeStructures
  const exactStructure = feeStructures.find(
    (fs) =>
      fs.centerId === centerId &&
      fs.course.trim().toLowerCase() === normalizedCourse &&
      fs.totalAmount > 0
  );
  if (exactStructure) {
    return {
      items: exactStructure.lines.map((l) => ({ name: l.votehead, amount: l.amount })),
      total: exactStructure.totalAmount,
      source: "fee_structure",
    };
  }

  // 2. Any center exact course match in feeStructures
  const anyCenterStructure = feeStructures.find(
    (fs) => fs.course.trim().toLowerCase() === normalizedCourse && fs.totalAmount > 0
  );
  if (anyCenterStructure) {
    return {
      items: anyCenterStructure.lines.map((l) => ({ name: l.votehead, amount: l.amount })),
      total: anyCenterStructure.totalAmount,
      source: "fee_structure",
    };
  }

  // 3. Exact match in catalog COURSE_FEES
  if (COURSE_FEES[courseName]) {
    const calc = calculateTermFee(courseName);
    return { ...calc, source: "catalog" };
  }

  // 4. Fuzzy match against catalog COURSE_FEES (handles "Grade III" wording variations)
  const simplified = normalizedCourse.replace(/grade\s+[ivx0-9]+\s+/g, "").replace(/craft certificate in /g, "artisan in ");
  const matchedKey = Object.keys(COURSE_FEES).find((key) => {
    const kLow = key.toLowerCase();
    return kLow === simplified || kLow.includes(simplified) || simplified.includes(kLow);
  });
  if (matchedKey) {
    const calc = calculateTermFee(matchedKey);
    return { ...calc, source: "catalog" };
  }

  // 5. Realistic level-based defaults aligned with Kangaru VTC & MCA Empowerment Centers
  const lvl = String(level || "").toLowerCase();
  if (lvl.includes("rpl") || normalizedCourse.includes("rpl")) {
    const items: FeeLineItem[] = [
      { name: "RPL Portfolio Assessment Fee", amount: 6500 },
      { name: "Practical Competency Verification", amount: 2000 },
    ];
    return {
      items,
      total: items.reduce((s, i) => s + i.amount, 0),
      source: "level_default",
    };
  }

  if (lvl.includes("short course")) {
    const items: FeeLineItem[] = [
      { name: "Practical Tuition", amount: 6000 },
      { name: "Workshop Materials & Kit", amount: 1500 },
      { name: "NITA Assessment Fee", amount: 2000 },
    ];
    return {
      items,
      total: items.reduce((s, i) => s + i.amount, 0),
      source: "level_default",
    };
  }

  if (lvl.includes("modularized")) {
    const items: FeeLineItem[] = [
      { name: "Modularized Tuition Fee", amount: 16000 },
      { name: "Practical & Lab Materials", amount: 3000 },
      ...STATUTORY_FEES,
    ];
    return {
      items,
      total: items.reduce((s, i) => s + i.amount, 0),
      source: "level_default",
    };
  }

  if (lvl.includes("nita")) {
    const items: FeeLineItem[] = [
      { name: "Trade Test Tuition", amount: 9500 },
      { name: "Workshop & Practical Materials", amount: 2500 },
      { name: "NITA Trade Test Fee", amount: 2500 },
    ];
    return {
      items,
      total: items.reduce((s, i) => s + i.amount, 0),
      source: "level_default",
    };
  }

  if (lvl.includes("diploma")) {
    const statutoryTotal = STATUTORY_FEES.reduce((sum, item) => sum + item.amount, 0);
    const tuition = 17500;
    const workshop = 3500;
    return {
      items: [
        { name: "Tuition Fee", amount: tuition },
        { name: "Workshop & Practical Materials", amount: workshop },
        ...STATUTORY_FEES,
      ],
      total: tuition + workshop + statutoryTotal,
      source: "level_default",
    };
  }

  const fallback = calculateTermFee(courseName);
  return { ...fallback, source: "level_default" };
}

export interface EffectiveStudentBilling {
  billed: number;
  paid: number;
  balance: number;
  isEstimated: boolean;
  items: FeeLineItem[];
}

/**
 * Returns the student's effective total billed, total paid, and current balance.
 * Uses the authoritative Firestore totalBilled when > 0; otherwise falls back to
 * the official course fee assessment for the student's assigned programme so
 * dashboards, statements, and clearance locks never falsely show Ksh. 0.00 / negative balance.
 */
export function getEffectiveStudentBilling(
  student: { programme?: string; totalBilled?: number; totalPaid?: number },
  availableCourses: Array<{ name: string; level?: string; programType?: string }> = []
): EffectiveStudentBilling {
  const storedBilled = Number(student.totalBilled) || 0;
  const paid = Number(student.totalPaid) || 0;

  if (storedBilled > 0) {
    return {
      billed: storedBilled,
      paid,
      balance: storedBilled - paid,
      isEstimated: false,
      items: [],
    };
  }

  const programme = (student.programme || "").trim();
  if (programme && programme !== "PENDING") {
    const matched = availableCourses.find((c) => c.name === programme);
    const centerId =
      matched?.programType === "empowerment_center" ? "cec_manyatta" : "main_tvet";
    const resolved = resolveCourseFeeAssessment(
      programme,
      centerId,
      matched?.level || "",
      []
    );
    return {
      billed: resolved.total,
      paid,
      balance: resolved.total - paid,
      isEstimated: true,
      items: resolved.items,
    };
  }

  return {
    billed: 0,
    paid,
    balance: 0 - paid,
    isEstimated: false,
    items: [],
  };
}

