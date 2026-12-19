export interface FeeLineItem {
  name: string;
  amount: number;
}

export interface CourseUnit {
  code: string;
  title: string;
  type: "Practical" | "Theory" | "Trade Practical" | "Trade Theory";
  core: boolean;
}

export interface StudentProfile {
  fullName: string;
  admissionNumber: string;
  programme: string;
  currentStage?: string;
  studyMode?: "Full-Time" | "Part-Time";
  partTimeMonths?: number;
  email: string;
  phone?: string;
  idNumber?: string;
  gender?: string;
  dob?: string;
  profilePicBase64?: string;
  totalBilled?: number;
  totalPaid?: number;
  registeredUnits?: Array<{ code: string; title: string; type: string }>;
  lastRegisteredAt?: string;
  createdAt?: string;
}

export interface TransactionRecord {
  id: string;
  date: string;
  reference: string;
  description: string;
  category?: string;
  type: "DEBIT" | "CREDIT";
  amount: number;
  status: string;
  academicYear?: string;
  term?: string;
}

export interface ResultUnit {
  code: string;
  title: string;
  score: number;
  grade: string;
  remarks: string;
}

export interface TermResultDoc {
  termId: string;
  status: "Draft" | "Published";
  units: ResultUnit[];
  overallRemark: string;
  publishedAt?: string;
}

export const STATUTORY_FEES: FeeLineItem[] = [
  { name: "Registration & Student ID", amount: 1500 },
  { name: "Caution Money (Refundable)", amount: 1000 },
  { name: "Activity & Student Council", amount: 1000 },
  { name: "Medical & Insurance Levy", amount: 1000 },
  { name: "KNEC / NITA Exam Registration", amount: 2500 },
];

export const COURSE_FEES: Record<string, { tuition: number; workshop: number }> = {
  "Artisan in Building Technology (KNEC)": { tuition: 16500, workshop: 3500 },
  "Artisan in Fashion Design and Garment Making (KNEC)": { tuition: 15500, workshop: 3000 },
  "Artisan in Electrical Installation (KNEC)": { tuition: 17500, workshop: 4000 },
  "Artisan in Appropriate Carpentry and Joinery (KNEC)": { tuition: 16000, workshop: 3500 },
  "Trade Test in Electrical Wireman (NITA)": { tuition: 14500, workshop: 3500 },
  "Trade Test in Motor Vehicle Mechanics (NITA)": { tuition: 16000, workshop: 4500 },
  "Trade Test in Carpentry and Joinery (NITA)": { tuition: 14000, workshop: 3000 },
  "Trade Test in Beauty Therapy (NITA)": { tuition: 14500, workshop: 4000 },
  "Trade Test in Hairdressing (NITA)": { tuition: 14000, workshop: 3500 },
  "Trade Test in Electrical Installation (NITA)": { tuition: 15000, workshop: 3500 },
};

export const EXTRA_CHARGES: Record<string, number> = {
  "Hostel Accommodation (Per Term)": 6500,
  "Supplementary / Retake Exam Fee": 1500,
  "Replacement Student ID": 500,
};

export const PART_TIME_CONFIG = {
  monthlyRate: 1500,
  registrationFee: 500,
};

export function calculateTermFee(programmeName: string): { items: FeeLineItem[]; total: number } {
  const course = COURSE_FEES[programmeName] || { tuition: 15000, workshop: 3000 };
  const statutoryTotal = STATUTORY_FEES.reduce((sum, item) => sum + item.amount, 0);
  return {
    items: [
      { name: "Tuition Fee", amount: course.tuition },
      { name: "Workshop & Practical Materials", amount: course.workshop },
      ...STATUTORY_FEES,
    ],
    total: course.tuition + course.workshop + statutoryTotal,
  };
}

export function calculatePartTimeFee(months = 1, includeReg = false): { items: FeeLineItem[]; total: number } {
  const numMonths = Math.max(1, Math.min(6, Number(months) || 1));
  const tuitionTotal = PART_TIME_CONFIG.monthlyRate * numMonths;
  const items: FeeLineItem[] = [
    {
      name: `Part-Time Practical Classes (${numMonths} Month${numMonths > 1 ? "s" : ""} @ Ksh. 1,500)`,
      amount: tuitionTotal,
    },
  ];
  if (includeReg) {
    items.push({
      name: "Short-Course / Part-Time Registration",
      amount: PART_TIME_CONFIG.registrationFee,
    });
  }
  return {
    items,
    total: items.reduce((sum, item) => sum + item.amount, 0),
  };
}

export const DEFAULT_CURRICULUM: Record<string, CourseUnit[]> = {
  "Artisan in Building Technology (KNEC)": [
    { code: "BT-101", title: "Masonry & Concrete Practice", type: "Practical", core: true },
    { code: "BT-102", title: "Building Construction & Drawing", type: "Theory", core: true },
    { code: "GS-101", title: "Trade Calculations & Technical Science", type: "Theory", core: true },
    { code: "GS-102", title: "Communication Skills & Entrepreneurship", type: "Theory", core: true },
    { code: "ICT-100", title: "Basic Computer Applications (Elective)", type: "Practical", core: false },
  ],
  "Artisan in Fashion Design and Garment Making (KNEC)": [
    { code: "FD-101", title: "Garment Construction & Pattern Drafting", type: "Practical", core: true },
    { code: "FD-102", title: "Textile Science & Clothing Materials", type: "Theory", core: true },
    { code: "GS-101", title: "Trade Calculations & Sketching", type: "Theory", core: true },
    { code: "GS-102", title: "Communication Skills & Entrepreneurship", type: "Theory", core: true },
    { code: "ICT-100", title: "Digital Fashion & Computer Basics (Elective)", type: "Practical", core: false },
  ],
  "Artisan in Electrical Installation (KNEC)": [
    { code: "EI-101", title: "Electrical Installation Practice", type: "Practical", core: true },
    { code: "EI-102", title: "Electrical Principles & Regulations", type: "Theory", core: true },
    { code: "GS-101", title: "Engineering Mathematics & Science", type: "Theory", core: true },
    { code: "GS-102", title: "Communication Skills & Entrepreneurship", type: "Theory", core: true },
    { code: "SOL-105", title: "Solar PV System Sizing Basics (Elective)", type: "Practical", core: false },
  ],
  "Artisan in Appropriate Carpentry and Joinery (KNEC)": [
    { code: "CJ-101", title: "Carpentry & Joinery Workshop Practice", type: "Practical", core: true },
    { code: "CJ-102", title: "Timber Technology & Technical Drawing", type: "Theory", core: true },
    { code: "GS-101", title: "Trade Calculations & Science", type: "Theory", core: true },
    { code: "GS-102", title: "Communication Skills & Entrepreneurship", type: "Theory", core: true },
    { code: "ICT-100", title: "Basic Computer Applications (Elective)", type: "Practical", core: false },
  ],
  "Trade Test in Electrical Wireman (NITA)": [
    { code: "NITA-EW1", title: "Domestic & Industrial Wiring Practical", type: "Trade Practical", core: true },
    { code: "NITA-EW2", title: "Electrical Wiring Theory & Safety", type: "Trade Theory", core: true },
    { code: "NITA-GS1", title: "Workshop Safety & Entrepreneurship", type: "Theory", core: false },
  ],
  "Trade Test in Motor Vehicle Mechanics (NITA)": [
    { code: "NITA-MVM1", title: "Engine Systems & Transmission Practical", type: "Trade Practical", core: true },
    { code: "NITA-MVM2", title: "Motor Vehicle Technology Theory", type: "Trade Theory", core: true },
    { code: "NITA-GS1", title: "Auto-Electrical Diagnostics Basics", type: "Practical", core: false },
  ],
  "Trade Test in Carpentry and Joinery (NITA)": [
    { code: "NITA-CJ1", title: "Woodwork & Joinery Practical", type: "Trade Practical", core: true },
    { code: "NITA-CJ2", title: "Carpentry Theory & Workshop Safety", type: "Trade Theory", core: true },
    { code: "NITA-GS1", title: "Furniture Finishing & Entrepreneurship", type: "Practical", core: false },
  ],
  "Trade Test in Beauty Therapy (NITA)": [
    { code: "NITA-BT1", title: "Facial, Manicure & Skin Care Practical", type: "Trade Practical", core: true },
    { code: "NITA-BT2", title: "Cosmetology & Salon Hygiene Theory", type: "Trade Theory", core: true },
    { code: "NITA-GS1", title: "Salon Management & Customer Care", type: "Theory", core: false },
  ],
  "Trade Test in Hairdressing (NITA)": [
    { code: "NITA-HD1", title: "Hair Styling, Braiding & Chemical Treatment", type: "Trade Practical", core: true },
    { code: "NITA-HD2", title: "Trichology & Hairdressing Theory", type: "Trade Theory", core: true },
    { code: "NITA-GS1", title: "Salon Management & Customer Care", type: "Theory", core: false },
  ],
  "Trade Test in Electrical Installation (NITA)": [
    { code: "NITA-EI1", title: "Electrical Installation & Testing Practical", type: "Trade Practical", core: true },
    { code: "NITA-EI2", title: "Electrical Installation Theory & IEE Regs", type: "Trade Theory", core: true },
    { code: "NITA-GS1", title: "Solar Installation Basics", type: "Practical", core: false },
  ],
};

export function gradeFromScore(score: number | string): {
  grade: string;
  remark: string;
  tier: "pass" | "warn" | "fail" | "none";
} {
  if (score === "" || score === null || score === undefined) {
    return { grade: "--", remark: "--", tier: "none" };
  }
  const s = Number(score);
  if (Number.isNaN(s)) return { grade: "--", remark: "--", tier: "none" };
  if (s >= 80) return { grade: "Distinction", remark: "Competent", tier: "pass" };
  if (s >= 65) return { grade: "Credit", remark: "Competent", tier: "pass" };
  if (s >= 50) return { grade: "Pass", remark: "Competent", tier: "pass" };
  if (s >= 40) return { grade: "Referred", remark: "Supplementary", tier: "warn" };
  return { grade: "Fail", remark: "Retake", tier: "fail" };
}

export function formatKes(amount: number): string {
  return Number(amount || 0).toLocaleString("en-KE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export const RENDER_MPESA_BASE_URL = "https://kvtc-mpesa-backend.onrender.com";

export function isSafeImageDataUrl(value?: string): value is string {
  if (!value || value.length > 500_000) return false;
  return /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(value);
}

export function isValidMpesaCode(code: string): boolean {
  return /^[A-Z0-9]{8,12}$/.test(code.trim().toUpperCase());
}

export function normalizeKenyanPhone(phone: string): string | null {
  let normalized = phone.trim().replace(/\s+/g, "");
  if (normalized.startsWith("+")) normalized = normalized.slice(1);
  if (normalized.startsWith("0")) normalized = "254" + normalized.slice(1);
  return /^254(7|1)\d{8}$/.test(normalized) ? normalized : null;
}

export function validateStrongPassword(pwd: string): { valid: boolean; message?: string } {
  if (pwd.length < 12) {
    return { valid: false, message: "Password must be at least 12 characters long." };
  }
  if (!/[A-Z]/.test(pwd) || !/[a-z]/.test(pwd) || !/[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(pwd)) {
    return {
      valid: false,
      message: "Password must include uppercase, lowercase, and at least one number or symbol.",
    };
  }
  return { valid: true };
}

export function isValidAdmissionNumber(adm: string): boolean {
  const clean = adm.trim().toUpperCase();
  return (
    clean.length >= 6 &&
    clean.length <= 32 &&
    /^[A-Z0-9]{2,8}(?:\/[A-Z0-9]{2,8}){1,3}\/[0-9]{2,6}$/.test(clean)
  );
}

