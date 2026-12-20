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

export const INSTITUTION_INFO = {
  name: "Kangaru Vocational Training Centre",
  shortName: "Kangaru VTC",
  tagline: "Technical Training for Life",
  accreditation: "TVETA & NITA Accredited Technical Training Institute",
  regNo: "TVETA/PUBLIC/VTC/0085/2021",
  location: "Along Embu - Meru Highway, 3kms from Embu Town",
  phone: "0712 177 293",
  phoneE164: "254712177293",
  email: "kangaruvtc@gmail.com",
  intakes: "January, May & September",
  targetLearners: "Class 8 & Form 4 leavers",
  examBodiesSummary:
    "NITA (Grades III, II, I) · KNEC (Artisan & Craft) · MODULARIZED (Levels 1, 2, 3, 4 & 5)",
  rplNotice: "We also offer Recognition of Prior Learning (RPL)",
  partTimeMonthlyFee: 1500,
  highlights: [
    "Boarding facilities for both ladies and gentlemen",
    "Serene and conducive environment for training",
    "Well equipped workshops",
    "Government Funding",
    "Affordable — pocket friendly school fees",
    "Guaranteed field attachment placement",
  ],
  officialTrades: [
    "Electrical Installation",
    "Cosmetology (Hair Dressing & Beauty Therapy)",
    "Motor Vehicle Technology",
    "Masonry",
    "Plumbing/PPF",
    "Fashion Design and Garment Making",
    "Information Communication Technology (ICT)",
  ],
} as const;

export function formatExamBodyLabel(programme: string): string {
  const p = (programme || "").toLowerCase();
  if (p.includes("rpl") || p.includes("prior learning")) {
    return "Recognition of Prior Learning (RPL)";
  }
  if (p.includes("modularized")) {
    return "MODULARIZED (Levels 1, 2, 3, 4 & 5)";
  }
  if (p.includes("cdacc")) {
    return "TVET CDACC";
  }
  if (p.includes("(nita)") || p.includes("— nita") || p.includes("grade")) {
    return "NITA (Grades III, II, I)";
  }
  return "KNEC (Artisan & Craft)";
}

export const STATUTORY_FEES: FeeLineItem[] = [
  { name: "Registration & Student ID", amount: 1500 },
  { name: "Caution Money (Refundable)", amount: 1000 },
  { name: "Activity & Student Council", amount: 1000 },
  { name: "Medical & Insurance Levy", amount: 1000 },
  { name: "KNEC / NITA Exam Registration", amount: 2500 },
];

export const COURSE_FEES: Record<string, { tuition: number; workshop: number }> = {
  // Official 7 Trades from the Kangaru VTC Flyer
  "Electrical Installation (KNEC Craft)": { tuition: 17500, workshop: 4000 },
  "Electrical Installation (KNEC Artisan)": { tuition: 16500, workshop: 3500 },
  "Electrical Installation (NITA Grades III, II, I)": { tuition: 15000, workshop: 3500 },
  "Cosmetology — Hair Dressing & Beauty Therapy (NITA)": { tuition: 14500, workshop: 4000 },
  "Motor Vehicle Technology (KNEC Artisan & Craft)": { tuition: 17000, workshop: 4500 },
  "Motor Vehicle Technology (NITA Grades III, II, I)": { tuition: 16000, workshop: 4500 },
  "Masonry (KNEC Artisan)": { tuition: 16500, workshop: 3500 },
  "Masonry (NITA Grades III, II, I)": { tuition: 14500, workshop: 3000 },
  "Plumbing/PPF (KNEC Artisan)": { tuition: 16500, workshop: 3500 },
  "Plumbing/PPF (NITA Grades III, II, I)": { tuition: 14500, workshop: 3500 },
  "Fashion Design and Garment Making (KNEC Artisan)": { tuition: 15500, workshop: 3000 },
  "Fashion Design and Garment Making (NITA Grades III, II, I)": { tuition: 14000, workshop: 3000 },
  "Information Communication Technology (ICT) — MODULARIZED Levels 1–5": {
    tuition: 16000,
    workshop: 3000,
  },
  "Information Communication Technology (ICT) — KNEC Craft": {
    tuition: 17500,
    workshop: 3500,
  },
  "Recognition of Prior Learning (RPL) Assessment": { tuition: 6500, workshop: 2000 },

  // Legacy aliases retained so existing Firestore student records keep exact historical fees
  "Artisan in Building Technology (KNEC)": { tuition: 16500, workshop: 3500 },
  "Artisan in Fashion Design and Garment Making (KNEC)": { tuition: 15500, workshop: 3000 },
  "Artisan in Electrical Installation (KNEC)": { tuition: 17500, workshop: 4000 },
  "Craft Certificate in Electrical Installation (KNEC)": { tuition: 17500, workshop: 4000 },
  "Trade Test in Electrical Wireman (NITA)": { tuition: 14500, workshop: 3500 },
  "Trade Test in Motor Vehicle Mechanics (NITA)": { tuition: 16000, workshop: 4500 },
  "Trade Test in Beauty Therapy (NITA)": { tuition: 14500, workshop: 4000 },
  "Trade Test in Hairdressing (NITA)": { tuition: 14000, workshop: 3500 },
  "Trade Test in Electrical Installation (NITA)": { tuition: 15000, workshop: 3500 },
};

export const EXTRA_CHARGES: Record<string, number> = {
  "Hostel Accommodation (Per Term)": 6500,
  "Part-Time Classes (Per Month)": 1500,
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
  "Electrical Installation (KNEC Craft)": [
    { code: "EI-201", title: "Domestic & Industrial Wiring Practice", type: "Practical", core: true },
    { code: "EI-202", title: "Electrical Principles & IEE Regulations", type: "Theory", core: true },
    { code: "EI-203", title: "Solar PV System Sizing & Installation", type: "Practical", core: true },
    { code: "GS-201", title: "Entrepreneurship & Communication Skills", type: "Theory", core: true },
    { code: "ICT-100", title: "Basic Computer Applications (Elective)", type: "Practical", core: false },
  ],
  "Electrical Installation (KNEC Artisan)": [
    { code: "EI-101", title: "Electrical Installation Practice", type: "Practical", core: true },
    { code: "EI-102", title: "Electrical Principles & Regulations", type: "Theory", core: true },
    { code: "GS-101", title: "Engineering Mathematics & Science", type: "Theory", core: true },
    { code: "GS-102", title: "Communication Skills & Entrepreneurship", type: "Theory", core: true },
  ],
  "Electrical Installation (NITA Grades III, II, I)": [
    { code: "NITA-EI1", title: "Electrical Installation & Testing Practical", type: "Trade Practical", core: true },
    { code: "NITA-EI2", title: "Electrical Installation Theory & IEE Regs", type: "Trade Theory", core: true },
    { code: "NITA-GS1", title: "Workshop Safety & Entrepreneurship", type: "Theory", core: false },
  ],
  "Cosmetology — Hair Dressing & Beauty Therapy (NITA)": [
    { code: "COS-101", title: "Hair Dressing, Braiding & Chemical Treatment", type: "Trade Practical", core: true },
    { code: "COS-102", title: "Beauty Therapy, Facial, Manicure & Skin Care", type: "Trade Practical", core: true },
    { code: "COS-103", title: "Trichology, Hygiene & Salon Management", type: "Trade Theory", core: true },
  ],
  "Motor Vehicle Technology (KNEC Artisan & Craft)": [
    { code: "MVT-101", title: "Engine Systems, Brakes & Transmission Practical", type: "Practical", core: true },
    { code: "MVT-102", title: "Auto-Electrical & Vehicle Diagnostics", type: "Practical", core: true },
    { code: "MVT-103", title: "Motor Vehicle Technology Theory", type: "Theory", core: true },
    { code: "GS-101", title: "Trade Calculations & Workshop Safety", type: "Theory", core: true },
  ],
  "Motor Vehicle Technology (NITA Grades III, II, I)": [
    { code: "NITA-MVT1", title: "Engine Overhaul, Servicing & Suspension Practical", type: "Trade Practical", core: true },
    { code: "NITA-MVT2", title: "Motor Vehicle Technology & Safety Theory", type: "Trade Theory", core: true },
    { code: "NITA-MVT3", title: "Auto-Electrical Diagnostics Basics", type: "Practical", core: false },
  ],
  "Masonry (KNEC Artisan)": [
    { code: "MSN-101", title: "Bricklaying, Blockwork & Concrete Practice", type: "Practical", core: true },
    { code: "MSN-102", title: "Building Construction & Technical Drawing", type: "Theory", core: true },
    { code: "MSN-103", title: "Plastering, Tiling & Site Setting Out", type: "Practical", core: true },
    { code: "GS-101", title: "Trade Calculations & Entrepreneurship", type: "Theory", core: true },
  ],
  "Masonry (NITA Grades III, II, I)": [
    { code: "NITA-MSN1", title: "Masonry Wall Construction & Finishing Practical", type: "Trade Practical", core: true },
    { code: "NITA-MSN2", title: "Concrete Mixes, Safety & Trade Theory", type: "Trade Theory", core: true },
  ],
  "Plumbing/PPF (KNEC Artisan)": [
    { code: "PLB-101", title: "Pipe Fitting, Joining & Sanitary Appliances", type: "Practical", core: true },
    { code: "PLB-102", title: "Water Supply, Drainage & PPF Systems Theory", type: "Theory", core: true },
    { code: "PLB-103", title: "Sheet Metal & Pipe Bending Practice", type: "Practical", core: true },
    { code: "GS-101", title: "Trade Calculations & Workshop Safety", type: "Theory", core: true },
  ],
  "Plumbing/PPF (NITA Grades III, II, I)": [
    { code: "NITA-PLB1", title: "Plumbing & Pipe Fitting (PPF) Practical", type: "Trade Practical", core: true },
    { code: "NITA-PLB2", title: "Water Reticulation & Drainage Theory", type: "Trade Theory", core: true },
  ],
  "Fashion Design and Garment Making (KNEC Artisan)": [
    { code: "FD-101", title: "Garment Construction & Pattern Drafting", type: "Practical", core: true },
    { code: "FD-102", title: "Textile Science & Clothing Materials", type: "Theory", core: true },
    { code: "GS-101", title: "Fashion Sketching & Trade Calculations", type: "Theory", core: true },
    { code: "GS-102", title: "Communication Skills & Entrepreneurship", type: "Theory", core: true },
  ],
  "Fashion Design and Garment Making (NITA Grades III, II, I)": [
    { code: "NITA-FD1", title: "Pattern Drafting, Cutting & Garment Assembly", type: "Trade Practical", core: true },
    { code: "NITA-FD2", title: "Sewing Machine Maintenance & Textiles Theory", type: "Trade Theory", core: true },
  ],
  "Information Communication Technology (ICT) — MODULARIZED Levels 1–5": [
    { code: "ICT-101", title: "Computer Applications & Digital Literacy", type: "Practical", core: true },
    { code: "ICT-102", title: "Computer Hardware, Repair & Maintenance", type: "Practical", core: true },
    { code: "ICT-103", title: "Networking Basics & Internet Technologies", type: "Theory", core: true },
    { code: "ICT-104", title: "Web Design & Database Fundamentals", type: "Practical", core: false },
  ],
  "Information Communication Technology (ICT) — KNEC Craft": [
    { code: "ICT-201", title: "Structured Programming & Databases", type: "Practical", core: true },
    { code: "ICT-202", title: "Operating Systems & Computer Support", type: "Practical", core: true },
    { code: "ICT-203", title: "Systems Analysis & Design", type: "Theory", core: true },
    { code: "GS-201", title: "Entrepreneurship & Communication Skills", type: "Theory", core: true },
  ],
  "Recognition of Prior Learning (RPL) Assessment": [
    { code: "RPL-101", title: "Portfolio of Evidence & Prior Work Verification", type: "Theory", core: true },
    { code: "RPL-102", title: "Practical Trade Competency Assessment", type: "Trade Practical", core: true },
  ],
  // Legacy curriculum aliases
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
  ],
  "Artisan in Electrical Installation (KNEC)": [
    { code: "EI-101", title: "Electrical Installation Practice", type: "Practical", core: true },
    { code: "EI-102", title: "Electrical Principles & Regulations", type: "Theory", core: true },
    { code: "GS-101", title: "Engineering Mathematics & Science", type: "Theory", core: true },
    { code: "GS-102", title: "Communication Skills & Entrepreneurship", type: "Theory", core: true },
  ],
  "Craft Certificate in Electrical Installation (KNEC)": [
    { code: "EI-201", title: "Domestic & Industrial Wiring Practice", type: "Practical", core: true },
    { code: "EI-202", title: "Electrical Principles & IEE Regulations", type: "Theory", core: true },
    { code: "EI-203", title: "Solar PV System Sizing", type: "Practical", core: true },
    { code: "GS-201", title: "Entrepreneurship & Communication Skills", type: "Theory", core: true },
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

