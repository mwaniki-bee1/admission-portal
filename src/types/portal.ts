export type DepartmentRole = "super_admin" | "academics" | "finance" | "welfare";

export type CenterType = "main" | "empowerment";

export type ProgramType = "tvet_regular" | "empowerment_center";

export type CenterServiceKey =
  | "room_booking"
  | "nita_short_courses"
  | "knec_diploma"
  | "mpesa_stk"
  | "hostel_catering";

export interface CenterRecord {
  id: string;
  name: string;
  shortName: string;
  type: CenterType;
  location: string;
  wardOrSubCounty: string;
  coordinatorName: string;
  coordinatorPhone: string;
  allowedServices: CenterServiceKey[];
  active: boolean;
}

export interface StaffUser {
  uid: string;
  name: string;
  email: string;
  pfNumber: string;
  title: string;
  department: DepartmentRole;
  centerId: string; // 'all' for super_admin, 'main_tvet' or 'cec_*'
  isDemo: boolean;
}

export type AdminRoute =
  | "overview"
  | "analytics"
  | "academics-roster"
  | "academics-courses"
  | "academics-registration"
  | "academics-results"
  | "academics-exam-cards"
  | "finance-ledger"
  | "finance-opening-balances"
  | "finance-disputes"
  | "finance-structures"
  | "finance-proforma"
  | "welfare-activations"
  | "welfare-admissions"
  | "welfare-rooms"
  | "welfare-repairs"
  | "welfare-clearance"
  | "centers"
  | "calendar"
  | "events"
  | "kanban"
  | "security-audit";

export type ClaimStatus = "unclaimed" | "pending_verification" | "claimed";

export interface StudentRecord {
  admissionNo: string; // e.g., B144/36000/2025, ICT/109/2025, KVTC/ICT/2026/0412
  docId: string; // Normalized Firestore doc ID (e.g., B144_36000_2025)
  fullName: string;
  phone: string; // 2547XXXXXXXX
  nationalId: string;
  email: string;
  expectedGmail?: string; // Optional Registrar-verified Gmail address
  centerId: string;
  departmentCode: string; // Immutable after creation (e.g., B144, ICT, CEC-MNY)
  admissionYear: string; // Immutable after creation (e.g., 2025, 2026)
  programType: ProgramType; // Immutable after creation
  course: string;
  level:
    | "KNEC Artisan"
    | "KNEC Craft"
    | "KNEC Diploma"
    | "NITA Grade III"
    | "NITA Grade II"
    | "NITA Grade I"
    | "NITA Short Course"
    | "Modularized Levels 1–5"
    | "RPL Assessment";
  term: string;
  examBody: "KNEC" | "NITA" | "MODULARIZED" | "RPL" | "TVET CDACC";
  studyMode: "Full-Time" | "Day-Only" | "Part-Time";
  accountActivated: boolean;
  accountClaimed: boolean;
  claimedUid: string | null;
  claimStatus: ClaimStatus;
  claimedAt?: string;
  pendingClaimUid?: string | null;
  pendingClaimEmail?: string | null;
  pendingClaimAt?: string | null;
  registeredUnits: string[];
  totalBilled?: number;
  totalPaid?: number;
  createdAt: string;
  createdBy: string;
}

export interface AdmissionClaimRecord {
  uid: string;
  email: string;
  admissionNo: string;
  admissionDocId: string;
  centerId: string;
  fullName: string;
  claimStatus: ClaimStatus;
  mismatchReason: string;
  submittedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  resolutionNote?: string;
}

export interface CourseUnitItem {
  code: string;
  title: string;
  category: "Core Theory" | "Trade Practical" | "Common Unit";
}

export interface CourseRecord {
  id: string;
  code: string;
  name: string;
  level: StudentRecord["level"];
  examBody: StudentRecord["examBody"];
  programType: ProgramType;
  departmentName: string;
  durationTerms: number;
  units: CourseUnitItem[];
}

export interface PriorStageOutcome {
  stageLabel: string;
  outcome: string;
  recordedAt: string;
}

export interface TermUnitScore {
  unitCode: string;
  unitTitle: string;
  score: number;
  grade: "Distinction" | "Credit" | "Pass" | "Referred" | "Fail";
  remark: string;
}

export interface ResultSlipRecord {
  id: string;
  admissionNo: string;
  centerId: string;
  term: string;
  priorOutcomes: PriorStageOutcome[];
  unitScores: TermUnitScore[];
  status: "Draft" | "Published";
  updatedBy: string;
  updatedAt: string;
}

export interface ExamCardStatusRecord {
  id: string;
  admissionNo: string;
  centerId: string;
  term: string;
  examSeries: string;
  issued: boolean;
  overrideReason?: string;
  issuedBy?: string;
  issuedAt?: string;
}

export interface LedgerTransactionRecord {
  id: string;
  receiptRef: string;
  accountReference: string; // TVET-B144/36000/2025 or CEC-...
  admissionNo: string;
  centerId: string;
  programType: ProgramType;
  type: "DEBIT" | "CREDIT";
  channel: "M-Pesa STK" | "Bank Slip" | "CDF / MCA Bursary" | "Opening Balance" | "Dispute Adjustment" | "Term Billing";
  description: string;
  amount: number;
  term: string;
  date: string;
  postedBy: string;
  status?: string;
  studentDocId?: string;
  source?: "student_subcollection" | "ledger_entries";
}

export interface OpeningBalanceRecord {
  id: string;
  admissionNo: string;
  centerId: string;
  cutoffDate: string;
  balanceType: "Arrears (Debit)" | "Overpayment (Credit)";
  amount: number;
  referenceBookNo: string;
  notes: string;
  postedBy: string;
  postedAt: string;
}

export interface ReceiptDisputeRecord {
  id: string;
  disputeRef: string;
  admissionNo: string;
  studentName: string;
  centerId: string;
  claimedAmount: number;
  physicalReceiptNo: string;
  receiptDate: string;
  studentNotes: string;
  receiptImageUrl: string;
  status: "Pending" | "Approved" | "Rejected";
  resolutionNote?: string;
  resolvedBy?: string;
  resolvedAt?: string;
}

export interface FeeVoteheadLine {
  votehead: string;
  amount: number;
}

export interface FeeStructureRecord {
  id: string;
  centerId: string;
  course: string;
  level: StudentRecord["level"];
  term: string;
  lines: FeeVoteheadLine[];
  totalAmount: number;
  updatedAt: string;
}

export interface ProformaInvoiceRecord {
  id: string;
  proformaRef: string;
  admissionNo: string;
  studentName: string;
  centerId: string;
  sponsorName: string;
  term: string;
  totalAmount: number;
  status: "Draft" | "Issued";
  createdAt: string;
}

export interface AccountActivationRecord {
  id: string;
  admissionNo: string;
  studentName: string;
  centerId: string;
  phone: string;
  email: string;
  documentType: "School ID Card" | "Admission Letter";
  documentPreviewLabel: string;
  submittedAt: string;
  status: "Pending" | "Approved" | "Rejected";
  reviewedBy?: string;
  reviewerNote?: string;
}

export interface HostelRoomRecord {
  id: string;
  centerId: string; // 'main_tvet'
  blockName: string;
  roomNumber: string;
  capacity: number;
  occupants: Array<{
    admissionNo: string;
    studentName: string;
    bedLabel: string;
  }>;
}

export interface RepairRequestRecord {
  id: string;
  ticketRef: string;
  centerId: string;
  admissionNo: string;
  location: string;
  category: "Plumbing" | "Electrical" | "Workshop Equipment" | "Hostel Furniture" | "ICT / Network";
  description: string;
  priority: "Urgent" | "Standard";
  assignedTo: string;
  status: "Open" | "In Progress" | "Resolved";
  createdAt: string;
}

export interface StudentRequestRecord {
  id: string;
  requestRef: string;
  centerId: string;
  admissionNo: string;
  studentName: string;
  category: string;
  details: string;
  effectiveTerm?: string;
  status: "Pending" | "Approved" | "Rejected";
  staffReply?: string;
  submittedAt: string;
  studentDocId?: string;
  attachmentUrl?: string;
  attachmentDataUrl?: string;
  attachmentName?: string;
  attachmentType?: string;
  attachmentSize?: number;
}

export interface ClearanceStatusRecord {
  id: string;
  admissionNo: string;
  studentName: string;
  centerId: string;
  purpose: "Graduation" | "NITA Trade Test" | "Transfer / Leaving";
  academics: "Cleared" | "Pending" | "Hold";
  finance: "Cleared" | "Pending" | "Hold";
  welfare: "Cleared" | "Pending" | "Hold";
  workshop: "Cleared" | "Pending" | "Hold";
  updatedAt: string;
}

export interface CalendarEventRecord {
  id: string;
  title: string;
  category: "Term Dates" | "KNEC Window" | "NITA Assessment" | "Fee Deadline";
  startDate: string;
  endDate: string;
  centerId: string; // 'all' or specific center
  notes: string;
}

export interface IntakeEventRecord {
  id: string;
  title: string;
  centerId: string;
  eventDate: string;
  type: "Intake Reporting" | "Graduation" | "Registration Deadline" | "MCA Outreach";
  targetCount: number;
  registeredCount: number;
  status: "Upcoming" | "Active" | "Completed";
}

export interface KanbanItemRecord {
  id: string;
  title: string;
  category: "Activation" | "Receipt Dispute" | "Clearance";
  admissionNo: string;
  centerId: string;
  department: Exclude<DepartmentRole, "super_admin">;
  column: "Pending" | "In Review" | "Approved";
  summary: string;
  updatedAt: string;
}

export type AuditLogActionType =
  | "STUDENT_CREATE"
  | "STUDENT_CSV_IMPORT"
  | "STUDENT_CLAIM_ATTEMPT"
  | "STUDENT_CLAIM_PENDING"
  | "STUDENT_CLAIM_VERIFIED"
  | "STUDENT_CLAIM_APPROVED"
  | "STUDENT_CLAIM_REJECTED"
  | "OPENING_BALANCE_POST"
  | "RECEIPT_DISPUTE_RESOLVE"
  | "MANUAL_PAYMENT_POST"
  | "GRADE_SAVE"
  | "EXAM_CARD_TOGGLE"
  | "ACCOUNT_ACTIVATION_REVIEW"
  | "CLAIMS_UPDATE";

export interface AuditLogRecord {
  id: string;
  actionType: AuditLogActionType;
  targetCollection: string;
  targetDocId: string;
  admissionNo?: string;
  centerId: string;
  department: DepartmentRole;
  summary: string;
  performedByUid: string;
  performedByName: string;
  performedByEmail: string;
  performedAt: string;
  beforeSnapshot?: string;
  afterSnapshot?: string;
}

