import {
  AuditLogEntry,
  FeeStructure,
  LedgerEntry,
  ManualPaymentSubmission,
  PortalActor,
  StudentAccount,
  StudentLedgerSummary,
  SuspenseTransaction,
  VoteheadName,
} from "../types/finance";

export const ALL_VOTEHEADS: VoteheadName[] = [
  "Tuition",
  "Caution Money",
  "Student Union",
  "Library & ICT",
  "Industrial Attachment",
  "Examination Fees (TVET CDACC / KNEC)",
];

export const ROLE_ACTORS: Record<PortalActor["role"], PortalActor> = {
  student: {
    uid: "demo-student-0412",
    name: "Brian Kamau Njoroge",
    email: "brian.njoroge@student.kangaruvtc.ac.ke",
    role: "student",
    studentId: "stu-0412",
  },
  cashier: {
    uid: "staff-cashier-01",
    name: "Grace Wanjiku Mwangi (Cashier)",
    email: "cashier@kangaruvtc.ac.ke",
    role: "cashier",
  },
  senior_bursar: {
    uid: "staff-bursar-01",
    name: "CPA Samuel Kiprotich (Senior Bursar)",
    email: "bursar@kangaruvtc.ac.ke",
    role: "senior_bursar",
  },
  principal_auditor: {
    uid: "staff-auditor-01",
    name: "Mercy Achieng Otieno (Principal Auditor)",
    email: "auditor@kangaruvtc.ac.ke",
    role: "principal_auditor",
  },
};

export const INITIAL_FEE_STRUCTURES: FeeStructure[] = [
  {
    id: "fs-dip-ict-t2-day",
    knqfLevel: "Diploma Level 6",
    department: "ICT",
    courseTitle: "Diploma in Information Communication Technology",
    termLabel: "Term 2 2026",
    studentType: "Day Scholar",
    examBody: "TVET CDACC",
    boardingSupplement: 0,
    voteheads: [
      { votehead: "Tuition", amount: 18500 },
      { votehead: "Caution Money", amount: 1000 },
      { votehead: "Student Union", amount: 800 },
      { votehead: "Library & ICT", amount: 2700 },
      { votehead: "Industrial Attachment", amount: 2500 },
      { votehead: "Examination Fees (TVET CDACC / KNEC)", amount: 4500 },
    ],
    updatedAt: "2026-05-02T08:30:00Z",
    updatedBy: "CPA Samuel Kiprotich",
  },
  {
    id: "fs-craft-elec-t2-board",
    knqfLevel: "Craft Level 5",
    department: "Electrical & Electronic Engineering",
    courseTitle: "Craft Certificate in Electrical Installation",
    termLabel: "Term 2 2026",
    studentType: "Boarder",
    examBody: "KNEC",
    boardingSupplement: 7500,
    voteheads: [
      { votehead: "Tuition", amount: 21500 },
      { votehead: "Caution Money", amount: 1000 },
      { votehead: "Student Union", amount: 800 },
      { votehead: "Library & ICT", amount: 1500 },
      { votehead: "Industrial Attachment", amount: 2200 },
      { votehead: "Examination Fees (TVET CDACC / KNEC)", amount: 3500 },
    ],
    updatedAt: "2026-05-02T09:00:00Z",
    updatedBy: "CPA Samuel Kiprotich",
  },
  {
    id: "fs-dip-build-t2-day",
    knqfLevel: "Diploma Level 6",
    department: "Building & Civil",
    courseTitle: "Diploma in Building Technology",
    termLabel: "Term 2 2026",
    studentType: "Day Scholar",
    examBody: "TVET CDACC",
    boardingSupplement: 0,
    voteheads: [
      { votehead: "Tuition", amount: 19500 },
      { votehead: "Caution Money", amount: 1000 },
      { votehead: "Student Union", amount: 800 },
      { votehead: "Library & ICT", amount: 1800 },
      { votehead: "Industrial Attachment", amount: 2500 },
      { votehead: "Examination Fees (TVET CDACC / KNEC)", amount: 4400 },
    ],
    updatedAt: "2026-05-03T10:15:00Z",
    updatedBy: "CPA Samuel Kiprotich",
  },
  {
    id: "fs-craft-mech-t2-day",
    knqfLevel: "Craft Level 5",
    department: "Mechanical / Automotive",
    courseTitle: "Craft Certificate in Automotive Engineering",
    termLabel: "Term 2 2026",
    studentType: "Day Scholar",
    examBody: "KNEC",
    boardingSupplement: 0,
    voteheads: [
      { votehead: "Tuition", amount: 17500 },
      { votehead: "Caution Money", amount: 1000 },
      { votehead: "Student Union", amount: 800 },
      { votehead: "Library & ICT", amount: 1500 },
      { votehead: "Industrial Attachment", amount: 2200 },
      { votehead: "Examination Fees (TVET CDACC / KNEC)", amount: 3500 },
    ],
    updatedAt: "2026-05-04T11:00:00Z",
    updatedBy: "CPA Samuel Kiprotich",
  },
  {
    id: "fs-art-hosp-t2-board",
    knqfLevel: "Artisan Level 4",
    department: "Hospitality",
    courseTitle: "Artisan in Food & Beverage Production",
    termLabel: "Term 2 2026",
    studentType: "Boarder",
    examBody: "TVET CDACC",
    boardingSupplement: 7500,
    voteheads: [
      { votehead: "Tuition", amount: 19000 },
      { votehead: "Caution Money", amount: 1000 },
      { votehead: "Student Union", amount: 800 },
      { votehead: "Library & ICT", amount: 1200 },
      { votehead: "Industrial Attachment", amount: 2000 },
      { votehead: "Examination Fees (TVET CDACC / KNEC)", amount: 3000 },
    ],
    updatedAt: "2026-05-05T08:45:00Z",
    updatedBy: "CPA Samuel Kiprotich",
  },
  {
    id: "fs-dip-bus-t2-day",
    knqfLevel: "Diploma Level 6",
    department: "Business",
    courseTitle: "Diploma in Supply Chain Management",
    termLabel: "Term 2 2026",
    studentType: "Day Scholar",
    examBody: "KNEC",
    boardingSupplement: 0,
    voteheads: [
      { votehead: "Tuition", amount: 15500 },
      { votehead: "Caution Money", amount: 1000 },
      { votehead: "Student Union", amount: 800 },
      { votehead: "Library & ICT", amount: 1700 },
      { votehead: "Industrial Attachment", amount: 2500 },
      { votehead: "Examination Fees (TVET CDACC / KNEC)", amount: 3500 },
    ],
    updatedAt: "2026-05-05T09:20:00Z",
    updatedBy: "CPA Samuel Kiprotich",
  },
];

export const INITIAL_STUDENTS: StudentAccount[] = [
  {
    id: "stu-0412",
    admissionNumber: "KVTC/ICT/2026/0412",
    fullName: "Brian Kamau Njoroge",
    nationalId: "39481204",
    phone: "254712345678",
    email: "brian.njoroge@student.kangaruvtc.ac.ke",
    knqfLevel: "Diploma Level 6",
    department: "ICT",
    courseTitle: "Diploma in Information Communication Technology",
    termLabel: "Term 2 2026",
    studentType: "Day Scholar",
    examBody: "TVET CDACC",
    examSeries: "July/August",
    attachmentEligible: true,
    registeredUnits: [
      { code: "ICT/CU/OS/01/6/A", title: "Computer Networking & Routing", creditHours: 40, examBody: "TVET CDACC" },
      { code: "ICT/CU/OS/02/6/A", title: "Database Design & SQL Administration", creditHours: 45, examBody: "TVET CDACC" },
      { code: "ICT/CU/OS/03/6/A", title: "Web Systems & Cloud Deployment", creditHours: 40, examBody: "TVET CDACC" },
      { code: "ICT/CU/OS/04/6/A", title: "Information Security & Governance", creditHours: 35, examBody: "TVET CDACC" },
    ],
  },
  {
    id: "stu-0189",
    admissionNumber: "KVTC/ELE/2026/0189",
    fullName: "Faith Muthoni Kiplagat",
    nationalId: "40112983",
    phone: "254722890112",
    email: "faith.kiplagat@student.kangaruvtc.ac.ke",
    knqfLevel: "Craft Level 5",
    department: "Electrical & Electronic Engineering",
    courseTitle: "Craft Certificate in Electrical Installation",
    termLabel: "Term 2 2026",
    studentType: "Boarder",
    examBody: "KNEC",
    examSeries: "July/August",
    attachmentEligible: true,
    registeredUnits: [
      { code: "1601/201", title: "Electrical Installation Practice", creditHours: 50, examBody: "KNEC" },
      { code: "1601/202", title: "Electrical Principles & IEE Regulations", creditHours: 40, examBody: "KNEC" },
      { code: "1601/203", title: "Solar PV Sizing & Maintenance", creditHours: 35, examBody: "KNEC" },
    ],
  },
  {
    id: "stu-0274",
    admissionNumber: "KVTC/BLD/2026/0274",
    fullName: "Kevin Omondi Otieno",
    nationalId: "38764512",
    phone: "254733456789",
    email: "kevin.otieno@student.kangaruvtc.ac.ke",
    knqfLevel: "Diploma Level 6",
    department: "Building & Civil",
    courseTitle: "Diploma in Building Technology",
    termLabel: "Term 2 2026",
    studentType: "Day Scholar",
    examBody: "TVET CDACC",
    examSeries: "July/August",
    attachmentEligible: false,
    registeredUnits: [
      { code: "BLD/CU/OS/01/6/A", title: "Site Surveying & Setting Out", creditHours: 45, examBody: "TVET CDACC" },
      { code: "BLD/CU/OS/02/6/A", title: "Reinforced Concrete & Masonry Works", creditHours: 50, examBody: "TVET CDACC" },
      { code: "BLD/CU/OS/03/6/A", title: "AutoCAD Structural Detailing", creditHours: 35, examBody: "TVET CDACC" },
    ],
  },
  {
    id: "stu-0305",
    admissionNumber: "KVTC/MEC/2026/0305",
    fullName: "Dennis Kipchoge Ruto",
    nationalId: "41223901",
    phone: "254798112233",
    email: "dennis.ruto@student.kangaruvtc.ac.ke",
    knqfLevel: "Craft Level 5",
    department: "Mechanical / Automotive",
    courseTitle: "Craft Certificate in Automotive Engineering",
    termLabel: "Term 2 2026",
    studentType: "Day Scholar",
    examBody: "KNEC",
    examSeries: "November/December",
    attachmentEligible: true,
    registeredUnits: [
      { code: "1503/201", title: "Engine Overhaul & Fuel Injection", creditHours: 50, examBody: "KNEC" },
      { code: "1503/202", title: "Vehicle Transmission & Chassis", creditHours: 40, examBody: "KNEC" },
      { code: "1503/203", title: "Auto-Electrical Diagnostics", creditHours: 35, examBody: "KNEC" },
    ],
  },
  {
    id: "stu-0519",
    admissionNumber: "KVTC/HSP/2026/0519",
    fullName: "Amina Hassan Mohamed",
    nationalId: "40991230",
    phone: "254711908765",
    email: "amina.mohamed@student.kangaruvtc.ac.ke",
    knqfLevel: "Artisan Level 4",
    department: "Hospitality",
    courseTitle: "Artisan in Food & Beverage Production",
    termLabel: "Term 2 2026",
    studentType: "Boarder",
    examBody: "TVET CDACC",
    examSeries: "March/April",
    attachmentEligible: true,
    registeredUnits: [
      { code: "HSP/CU/OS/01/4/A", title: "Institutional Catering & Baking", creditHours: 45, examBody: "TVET CDACC" },
      { code: "HSP/CU/OS/02/4/A", title: "Food Safety, Hygiene & HACCP", creditHours: 30, examBody: "TVET CDACC" },
    ],
  },
  {
    id: "stu-0614",
    admissionNumber: "KVTC/BUS/2026/0614",
    fullName: "Sharon Nyambura Kariuki",
    nationalId: "39802145",
    phone: "254724556677",
    email: "sharon.kariuki@student.kangaruvtc.ac.ke",
    knqfLevel: "Diploma Level 6",
    department: "Business",
    courseTitle: "Diploma in Supply Chain Management",
    termLabel: "Term 2 2026",
    studentType: "Day Scholar",
    examBody: "KNEC",
    examSeries: "July/August",
    attachmentEligible: true,
    registeredUnits: [
      { code: "2903/201", title: "Public Procurement & PPOA Compliance", creditHours: 40, examBody: "KNEC" },
      { code: "2903/202", title: "Warehouse & Inventory Control", creditHours: 35, examBody: "KNEC" },
      { code: "2903/203", title: "Logistics & Clearing Operations", creditHours: 35, examBody: "KNEC" },
    ],
  },
];

export const INITIAL_LEDGER_ENTRIES: LedgerEntry[] = [
  // Student 0412: Brian Kamau Njoroge (Total Invoiced 30,000; Paid 21,500 = 71.7% -> slightly below 75% hold: 1,000 shortfall!)
  {
    id: "led-001",
    serialNo: "INV-2026-00412",
    studentId: "stu-0412",
    admissionNumber: "KVTC/ICT/2026/0412",
    type: "INVOICE",
    channel: "System Billing",
    description: "Term 2 2026 Tuition & Statutory Fee Assessment (Diploma Level 6 - ICT)",
    amount: 30000,
    termLabel: "Term 2 2026",
    voteheadAllocations: {
      Tuition: 18500,
      "Caution Money": 1000,
      "Student Union": 800,
      "Library & ICT": 2700,
      "Industrial Attachment": 2500,
      "Examination Fees (TVET CDACC / KNEC)": 4500,
    },
    createdAt: "2026-05-04T08:00:00Z",
    createdBy: "staff-bursar-01",
    createdByRole: "senior_bursar",
    immutable: true,
  },
  {
    id: "led-002",
    serialNo: "RCT-2026-10041",
    studentId: "stu-0412",
    admissionNumber: "KVTC/ICT/2026/0412",
    type: "PAYMENT",
    channel: "M-Pesa STK",
    description: "M-Pesa Express Tuition & Statutory Fee Payment",
    amount: 14000,
    termLabel: "Term 2 2026",
    mpesaReceiptNumber: "SLB84K92MP",
    checkoutRequestID: "ws_CO_05052026_091244",
    voteheadAllocations: {
      Tuition: 9500,
      "Caution Money": 1000,
      "Student Union": 800,
      "Library & ICT": 2700,
    },
    createdAt: "2026-05-05T09:14:22Z",
    createdBy: "demo-student-0412",
    createdByRole: "student",
    immutable: true,
  },
  {
    id: "led-003",
    serialNo: "BRS-2026-00218",
    studentId: "stu-0412",
    admissionNumber: "KVTC/ICT/2026/0412",
    type: "BURSARY",
    channel: "NG-CDF",
    description: "Manyatta Constituency NG-CDF Bursary Disbursement (Batch #09)",
    amount: 7500,
    termLabel: "Term 2 2026",
    externalReference: "NGCDF-EFT-88412",
    voteheadAllocations: {
      Tuition: 4000,
      "Examination Fees (TVET CDACC / KNEC)": 3500,
    },
    createdAt: "2026-05-18T11:30:00Z",
    createdBy: "staff-bursar-01",
    createdByRole: "senior_bursar",
    immutable: true,
  },

  // Student 0189: Faith Muthoni (Boarder, 30,500 invoiced, 30,500 paid = 100% cleared)
  {
    id: "led-004",
    serialNo: "INV-2026-00189",
    studentId: "stu-0189",
    admissionNumber: "KVTC/ELE/2026/0189",
    type: "INVOICE",
    channel: "System Billing",
    description: "Term 2 2026 Boarding & Workshop Assessment (Craft Level 5 - Electrical)",
    amount: 30500,
    termLabel: "Term 2 2026",
    voteheadAllocations: {
      Tuition: 21500,
      "Caution Money": 1000,
      "Student Union": 800,
      "Library & ICT": 1500,
      "Industrial Attachment": 2200,
      "Examination Fees (TVET CDACC / KNEC)": 3500,
    },
    createdAt: "2026-05-04T08:05:00Z",
    createdBy: "staff-bursar-01",
    createdByRole: "senior_bursar",
    immutable: true,
  },
  {
    id: "led-005",
    serialNo: "BRS-2026-00219",
    studentId: "stu-0189",
    admissionNumber: "KVTC/ELE/2026/0189",
    type: "BURSARY",
    channel: "HELB",
    description: "HELB TVET Loan & Upkeep Tuition Remittance (Q2-2026)",
    amount: 20500,
    termLabel: "Term 2 2026",
    externalReference: "HELB-EFT-2026-7719",
    voteheadAllocations: {
      Tuition: 17000,
      "Examination Fees (TVET CDACC / KNEC)": 3500,
    },
    createdAt: "2026-05-12T10:20:00Z",
    createdBy: "staff-bursar-01",
    createdByRole: "senior_bursar",
    immutable: true,
  },
  {
    id: "led-006",
    serialNo: "RCT-2026-10088",
    studentId: "stu-0189",
    admissionNumber: "KVTC/ELE/2026/0189",
    type: "PAYMENT",
    channel: "M-Pesa Paybill",
    description: "M-Pesa Paybill Balance Clearance",
    amount: 10000,
    termLabel: "Term 2 2026",
    mpesaReceiptNumber: "SLC91P44RT",
    voteheadAllocations: {
      Tuition: 4500,
      "Caution Money": 1000,
      "Student Union": 800,
      "Library & ICT": 1500,
      "Industrial Attachment": 2200,
    },
    createdAt: "2026-05-19T14:40:00Z",
    createdBy: "staff-cashier-01",
    createdByRole: "cashier",
    immutable: true,
  },

  // Student 0274: Kevin Omondi (30,000 invoiced, 11,000 paid -> 36.7% Hold)
  {
    id: "led-007",
    serialNo: "INV-2026-00274",
    studentId: "stu-0274",
    admissionNumber: "KVTC/BLD/2026/0274",
    type: "INVOICE",
    channel: "System Billing",
    description: "Term 2 2026 Fee Assessment (Diploma Level 6 - Building & Civil)",
    amount: 30000,
    termLabel: "Term 2 2026",
    voteheadAllocations: {
      Tuition: 19500,
      "Caution Money": 1000,
      "Student Union": 800,
      "Library & ICT": 1800,
      "Industrial Attachment": 2500,
      "Examination Fees (TVET CDACC / KNEC)": 4400,
    },
    createdAt: "2026-05-04T08:10:00Z",
    createdBy: "staff-bursar-01",
    createdByRole: "senior_bursar",
    immutable: true,
  },
  {
    id: "led-008",
    serialNo: "RCT-2026-10102",
    studentId: "stu-0274",
    admissionNumber: "KVTC/BLD/2026/0274",
    type: "PAYMENT",
    channel: "M-Pesa STK",
    description: "M-Pesa Partial Fee Installment",
    amount: 11000,
    termLabel: "Term 2 2026",
    mpesaReceiptNumber: "SLD12X77KQ",
    checkoutRequestID: "ws_CO_21052026_110512",
    voteheadAllocations: {
      Tuition: 9200,
      "Caution Money": 1000,
      "Student Union": 800,
    },
    createdAt: "2026-05-21T11:06:10Z",
    createdBy: "staff-cashier-01",
    createdByRole: "cashier",
    immutable: true,
  },

  // Student 0305: Dennis Kipchoge (26,500 invoiced, 22,500 paid = 84.9% Cleared)
  {
    id: "led-009",
    serialNo: "INV-2026-00305",
    studentId: "stu-0305",
    admissionNumber: "KVTC/MEC/2026/0305",
    type: "INVOICE",
    channel: "System Billing",
    description: "Term 2 2026 Fee Assessment (Craft Level 5 - Automotive)",
    amount: 26500,
    termLabel: "Term 2 2026",
    voteheadAllocations: {
      Tuition: 17500,
      "Caution Money": 1000,
      "Student Union": 800,
      "Library & ICT": 1500,
      "Industrial Attachment": 2200,
      "Examination Fees (TVET CDACC / KNEC)": 3500,
    },
    createdAt: "2026-05-04T08:15:00Z",
    createdBy: "staff-bursar-01",
    createdByRole: "senior_bursar",
    immutable: true,
  },
  {
    id: "led-010",
    serialNo: "BRS-2026-00225",
    studentId: "stu-0305",
    admissionNumber: "KVTC/MEC/2026/0305",
    type: "BURSARY",
    channel: "County Bursary",
    description: "Embu County Ward Scholarship Bursary",
    amount: 10000,
    termLabel: "Term 2 2026",
    externalReference: "EMBU-CO-BUR-4402",
    voteheadAllocations: {
      Tuition: 6500,
      "Examination Fees (TVET CDACC / KNEC)": 3500,
    },
    createdAt: "2026-05-16T09:00:00Z",
    createdBy: "staff-bursar-01",
    createdByRole: "senior_bursar",
    immutable: true,
  },
  {
    id: "led-011",
    serialNo: "RCT-2026-10114",
    studentId: "stu-0305",
    admissionNumber: "KVTC/MEC/2026/0305",
    type: "PAYMENT",
    channel: "Bank Deposit",
    description: "KCB Embu Branch Cash Deposit Slip",
    amount: 12500,
    termLabel: "Term 2 2026",
    externalReference: "KCB-EMBU-992104",
    voteheadAllocations: {
      Tuition: 9200,
      "Caution Money": 1000,
      "Student Union": 800,
      "Library & ICT": 1500,
    },
    createdAt: "2026-05-22T15:10:00Z",
    createdBy: "staff-cashier-01",
    createdByRole: "cashier",
    immutable: true,
  },

  // Student 0519: Amina Hassan (27,000 invoiced, 23,000 paid = 85.2% Cleared)
  {
    id: "led-012",
    serialNo: "INV-2026-00519",
    studentId: "stu-0519",
    admissionNumber: "KVTC/HSP/2026/0519",
    type: "INVOICE",
    channel: "System Billing",
    description: "Term 2 2026 Boarding & Catering Fee Assessment (Artisan Level 4)",
    amount: 27000,
    termLabel: "Term 2 2026",
    voteheadAllocations: {
      Tuition: 19000,
      "Caution Money": 1000,
      "Student Union": 800,
      "Library & ICT": 1200,
      "Industrial Attachment": 2000,
      "Examination Fees (TVET CDACC / KNEC)": 3000,
    },
    createdAt: "2026-05-04T08:20:00Z",
    createdBy: "staff-bursar-01",
    createdByRole: "senior_bursar",
    immutable: true,
  },
  {
    id: "led-013",
    serialNo: "RCT-2026-10145",
    studentId: "stu-0519",
    admissionNumber: "KVTC/HSP/2026/0519",
    type: "PAYMENT",
    channel: "eCitizen Paybill",
    description: "eCitizen 222222 Fee Payment",
    amount: 23000,
    termLabel: "Term 2 2026",
    externalReference: "ECIT-77102938",
    voteheadAllocations: {
      Tuition: 17000,
      "Caution Money": 1000,
      "Student Union": 800,
      "Library & ICT": 1200,
      "Examination Fees (TVET CDACC / KNEC)": 3000,
    },
    createdAt: "2026-05-24T13:20:00Z",
    createdBy: "staff-cashier-01",
    createdByRole: "cashier",
    immutable: true,
  },

  // Student 0614: Sharon Nyambura (25,000 invoiced, 14,500 paid = 58.0% Hold)
  {
    id: "led-014",
    serialNo: "INV-2026-00614",
    studentId: "stu-0614",
    admissionNumber: "KVTC/BUS/2026/0614",
    type: "INVOICE",
    channel: "System Billing",
    description: "Term 2 2026 Fee Assessment (Diploma Level 6 - Business)",
    amount: 25000,
    termLabel: "Term 2 2026",
    voteheadAllocations: {
      Tuition: 15500,
      "Caution Money": 1000,
      "Student Union": 800,
      "Library & ICT": 1700,
      "Industrial Attachment": 2500,
      "Examination Fees (TVET CDACC / KNEC)": 3500,
    },
    createdAt: "2026-05-04T08:25:00Z",
    createdBy: "staff-bursar-01",
    createdByRole: "senior_bursar",
    immutable: true,
  },
  {
    id: "led-015",
    serialNo: "RCT-2026-10170",
    studentId: "stu-0614",
    admissionNumber: "KVTC/BUS/2026/0614",
    type: "PAYMENT",
    channel: "M-Pesa Paybill",
    description: "M-Pesa Paybill Installment",
    amount: 14500,
    termLabel: "Term 2 2026",
    mpesaReceiptNumber: "SLE67M19VC",
    voteheadAllocations: {
      Tuition: 11000,
      "Caution Money": 1000,
      "Student Union": 800,
      "Library & ICT": 1700,
    },
    createdAt: "2026-05-26T16:05:00Z",
    createdBy: "staff-cashier-01",
    createdByRole: "cashier",
    immutable: true,
  },
];

export const INITIAL_SUSPENSE_TRANSACTIONS: SuspenseTransaction[] = [
  {
    id: "susp-001",
    mpesaReceiptNumber: "SLF88N41XZ",
    amount: 4500,
    payerPhone: "254712345678",
    payerName: "MARY NJOROGE",
    enteredAccountRef: "0712345678",
    channel: "M-Pesa Paybill",
    receivedAt: "2026-06-08T09:42:11Z",
    status: "UNALLOCATED",
  },
  {
    id: "susp-002",
    mpesaReceiptNumber: "SLG21K09PW",
    amount: 9500,
    payerPhone: "254733456789",
    payerName: "KEVIN OTIENO",
    enteredAccountRef: "KVTC/BLD/2026/274",
    channel: "M-Pesa Paybill",
    receivedAt: "2026-06-09T14:15:40Z",
    status: "UNALLOCATED",
  },
  {
    id: "susp-003",
    mpesaReceiptNumber: "SLH04Q88LM",
    amount: 6000,
    payerPhone: "254724556677",
    payerName: "PETER KARIUKI",
    enteredAccountRef: "FEES TERM 2",
    channel: "M-Pesa Paybill",
    receivedAt: "2026-06-10T11:28:05Z",
    status: "UNALLOCATED",
  },
];

export const INITIAL_MANUAL_SUBMISSIONS: ManualPaymentSubmission[] = [
  {
    id: "man-001",
    studentId: "stu-0274",
    admissionNumber: "KVTC/BLD/2026/0274",
    studentName: "Kevin Omondi Otieno",
    channel: "Bank Deposit Slip",
    reference: "EQB-02819442",
    bankOrAgency: "Equity Bank Embu Branch",
    amount: 8500,
    submittedAt: "2026-06-09T10:15:00Z",
    status: "PENDING_VERIFICATION",
  },
  {
    id: "man-002",
    studentId: "stu-0614",
    admissionNumber: "KVTC/BUS/2026/0614",
    studentName: "Sharon Nyambura Kariuki",
    channel: "eCitizen Paybill",
    reference: "ECIT-90481123",
    bankOrAgency: "eCitizen Paybill 222222",
    amount: 5500,
    submittedAt: "2026-06-10T15:30:00Z",
    status: "PENDING_VERIFICATION",
  },
];

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: "aud-001",
    actorId: "staff-bursar-01",
    actorName: "CPA Samuel Kiprotich",
    actorRole: "senior_bursar",
    action: "FEE_STRUCTURE_UPDATE",
    targetType: "fee_structure",
    targetId: "fs-dip-ict-t2-day",
    summary: "Published Term 2 2026 fee schedule for Diploma Level 6 — ICT (Day Scholar).",
    beforeValue: "Total: KES 28,500",
    afterValue: "Total: KES 30,000",
    timestamp: "2026-05-02T08:30:00Z",
  },
  {
    id: "aud-002",
    actorId: "staff-bursar-01",
    actorName: "CPA Samuel Kiprotich",
    actorRole: "senior_bursar",
    action: "BURSARY_BATCH_POSTED",
    targetType: "ledger_entry",
    targetId: "NGCDF-EFT-88412",
    summary: "Posted Manyatta NG-CDF Batch #09 allocation (KES 7,500) to KVTC/ICT/2026/0412.",
    afterValue: "Batch Total: KES 7,500",
    timestamp: "2026-05-18T11:30:00Z",
  },
  {
    id: "aud-003",
    actorId: "staff-cashier-01",
    actorName: "Grace Wanjiku Mwangi",
    actorRole: "cashier",
    action: "MPESA_PAYMENT_POSTED",
    targetType: "ledger_entry",
    targetId: "SLC91P44RT",
    summary: "Confirmed Paybill receipt SLC91P44RT (KES 10,000) for KVTC/ELE/2026/0189.",
    afterValue: "Credit: KES 10,000",
    timestamp: "2026-05-19T14:40:00Z",
  },
];

export function formatKes(amount: number): string {
  return Number(amount || 0).toLocaleString("en-KE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function isDebitEntry(entry: LedgerEntry): boolean {
  return entry.type === "INVOICE" || entry.type === "REVERSAL";
}

/**
 * Computes a student's complete financial standing dynamically from append-only `ledger_entries`.
 * Never trusts or mutates a cached balance field.
 */
export function computeStudentLedgerSummary(
  student: StudentAccount,
  allEntries: LedgerEntry[],
  clearanceThreshold = 75
): StudentLedgerSummary {
  const entries = allEntries
    .filter((e) => e.studentId === student.id)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  let totalDebits = 0;
  let totalCredits = 0;
  let runningBalance = 0;

  const voteheadMap: Record<VoteheadName, { invoiced: number; credited: number }> = {
    Tuition: { invoiced: 0, credited: 0 },
    "Caution Money": { invoiced: 0, credited: 0 },
    "Student Union": { invoiced: 0, credited: 0 },
    "Library & ICT": { invoiced: 0, credited: 0 },
    "Industrial Attachment": { invoiced: 0, credited: 0 },
    "Examination Fees (TVET CDACC / KNEC)": { invoiced: 0, credited: 0 },
  };

  const entriesWithRunningBalance = entries.map((entry) => {
    const debit = isDebitEntry(entry);
    const debitAmount = debit ? entry.amount : 0;
    const creditAmount = debit ? 0 : entry.amount;

    totalDebits += debitAmount;
    totalCredits += creditAmount;
    runningBalance += debitAmount - creditAmount;

    ALL_VOTEHEADS.forEach((vh) => {
      const alloc = Number(entry.voteheadAllocations?.[vh] || 0);
      if (alloc > 0) {
        if (debit) {
          voteheadMap[vh].invoiced += alloc;
        } else {
          voteheadMap[vh].credited += alloc;
        }
      }
    });

    return {
      ...entry,
      debitAmount,
      creditAmount,
      runningBalance,
    };
  });

  const netBalance = totalDebits - totalCredits;
  const paidPercentage =
    totalDebits > 0
      ? Math.max(0, Math.min(100, (totalCredits / totalDebits) * 100))
      : 100;

  const requiredCredit = Math.ceil((totalDebits * clearanceThreshold) / 100);
  const shortfallToUnlock = Math.max(0, requiredCredit - totalCredits);
  const isFinanciallyCleared = totalDebits === 0 || paidPercentage >= clearanceThreshold;
  const isOverrideCleared = Boolean(student.clearanceOverride?.enabled);
  const isExamCardUnlocked = isFinanciallyCleared || isOverrideCleared;

  const voteheadBreakdown = ALL_VOTEHEADS.map((vh) => ({
    votehead: vh,
    invoiced: voteheadMap[vh].invoiced,
    credited: voteheadMap[vh].credited,
    balance: voteheadMap[vh].invoiced - voteheadMap[vh].credited,
  }));

  const examVh = voteheadMap["Examination Fees (TVET CDACC / KNEC)"];

  return {
    totalDebits,
    totalCredits,
    netBalance,
    paidPercentage,
    clearanceThreshold,
    isFinanciallyCleared,
    isOverrideCleared,
    isExamCardUnlocked,
    shortfallToUnlock,
    examFeeBilled: examVh.invoiced,
    examFeePaid: examVh.credited,
    voteheadBreakdown,
    entriesWithRunningBalance,
  };
}

/**
 * Automatically distributes a payment across unpaid voteheads in institutional priority order
 * (Statutory -> Exam Fees -> Tuition -> Attachment) when explicit votehead splits aren't given.
 */
export function allocatePaymentToVoteheads(
  amount: number,
  summary: StudentLedgerSummary
): Partial<Record<VoteheadName, number>> {
  const priorityOrder: VoteheadName[] = [
    "Caution Money",
    "Student Union",
    "Library & ICT",
    "Examination Fees (TVET CDACC / KNEC)",
    "Industrial Attachment",
    "Tuition",
  ];

  let remaining = Math.max(0, amount);
  const allocations: Partial<Record<VoteheadName, number>> = {};

  for (const vh of priorityOrder) {
    if (remaining <= 0) break;
    const item = summary.voteheadBreakdown.find((v) => v.votehead === vh);
    const due = Math.max(0, item?.balance || 0);
    if (due > 0) {
      const applied = Math.min(remaining, due);
      allocations[vh] = applied;
      remaining -= applied;
    }
  }

  if (remaining > 0) {
    allocations.Tuition = (allocations.Tuition || 0) + remaining;
  }

  return allocations;
}
