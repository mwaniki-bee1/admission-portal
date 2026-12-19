export type UserRole =
  | "student"
  | "cashier"
  | "senior_bursar"
  | "principal_auditor";

export type KnqfLevel =
  | "Artisan Level 4"
  | "Craft Level 5"
  | "Diploma Level 6";

export type DepartmentName =
  | "ICT"
  | "Electrical & Electronic Engineering"
  | "Mechanical / Automotive"
  | "Hospitality"
  | "Building & Civil"
  | "Business";

export type StudentType = "Day Scholar" | "Boarder";

export type ExamBody = "TVET CDACC" | "KNEC";

export type ExamSeries = "March/April" | "July/August" | "November/December";

export type VoteheadName =
  | "Tuition"
  | "Caution Money"
  | "Student Union"
  | "Library & ICT"
  | "Industrial Attachment"
  | "Examination Fees (TVET CDACC / KNEC)";

export type LedgerEntryType =
  | "INVOICE"
  | "PAYMENT"
  | "BURSARY"
  | "CREDIT_NOTE"
  | "REVERSAL";

export type PaymentChannel =
  | "M-Pesa STK"
  | "M-Pesa Paybill"
  | "Bank Deposit"
  | "eCitizen Paybill"
  | "HELB"
  | "NG-CDF"
  | "County Bursary"
  | "Sponsor"
  | "System Billing"
  | "Bursar Adjustment";

export interface VoteheadItem {
  votehead: VoteheadName;
  amount: number;
}

export interface FeeStructure {
  id: string;
  knqfLevel: KnqfLevel;
  department: DepartmentName;
  courseTitle: string;
  termLabel: string;
  studentType: StudentType;
  examBody: ExamBody;
  voteheads: VoteheadItem[];
  boardingSupplement: number;
  updatedAt: string;
  updatedBy: string;
}

export interface RegisteredUnit {
  code: string;
  title: string;
  creditHours: number;
  examBody: ExamBody;
}

export interface ClearanceOverride {
  enabled: boolean;
  reason: string;
  approvedBy: string;
  approvedAt: string;
}

/**
 * StudentAccount strictly stores demographic, academic, and administrative metadata.
 * Financial balances are NEVER stored as editable fields; they are dynamically computed
 * from immutable append-only `ledger_entries`.
 */
export interface StudentAccount {
  id: string;
  authUid?: string;
  admissionNumber: string;
  fullName: string;
  nationalId: string;
  phone: string;
  email: string;
  knqfLevel: KnqfLevel;
  department: DepartmentName;
  courseTitle: string;
  termLabel: string;
  studentType: StudentType;
  examBody: ExamBody;
  examSeries: ExamSeries;
  registeredUnits: RegisteredUnit[];
  attachmentEligible: boolean;
  clearanceOverride?: ClearanceOverride;
}

export interface LedgerEntry {
  id: string;
  serialNo: string;
  studentId: string;
  admissionNumber: string;
  type: LedgerEntryType;
  channel: PaymentChannel;
  description: string;
  amount: number; // Always positive; direction determined by type (INVOICE & REVERSAL debit, PAYMENT/BURSARY/CREDIT_NOTE credit)
  termLabel: string;
  voteheadAllocations: Partial<Record<VoteheadName, number>>;
  mpesaReceiptNumber?: string;
  checkoutRequestID?: string;
  externalReference?: string; // Bank slip ref, eCitizen ref, HELB/NG-CDF EFT ref
  reversalOfEntryId?: string;
  reasonCode?: string;
  supervisorApprovedBy?: string;
  createdAt: string;
  createdBy: string;
  createdByRole: UserRole;
  immutable: true;
}

export interface SuspenseTransaction {
  id: string;
  mpesaReceiptNumber: string;
  checkoutRequestID?: string;
  amount: number;
  payerPhone: string;
  payerName: string;
  enteredAccountRef: string;
  channel: "M-Pesa Paybill" | "M-Pesa STK" | "Bank Deposit" | "eCitizen Paybill";
  receivedAt: string;
  status: "UNALLOCATED" | "MATCHED";
  matchedStudentId?: string;
  matchedAdmissionNumber?: string;
  matchedBy?: string;
  matchedAt?: string;
}

export interface ManualPaymentSubmission {
  id: string;
  studentId: string;
  admissionNumber: string;
  studentName: string;
  channel: "Bank Deposit Slip" | "eCitizen Paybill";
  reference: string;
  bankOrAgency: string;
  amount: number;
  submittedAt: string;
  status: "PENDING_VERIFICATION" | "POSTED" | "REJECTED";
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action:
    | "FEE_STRUCTURE_CREATE"
    | "FEE_STRUCTURE_UPDATE"
    | "MPESA_PAYMENT_POSTED"
    | "SUSPENSE_MATCHED"
    | "BURSARY_BATCH_POSTED"
    | "CREDIT_NOTE_ISSUED"
    | "ENTRY_REVERSAL_ISSUED"
    | "EXAM_CARD_OVERRIDE"
    | "CLEARANCE_THRESHOLD_UPDATED"
    | "MANUAL_DEPOSIT_VERIFIED"
    | "MANUAL_DEPOSIT_REJECTED";
  targetType: "student" | "ledger_entry" | "fee_structure" | "suspense" | "system";
  targetId: string;
  summary: string;
  beforeValue?: string;
  afterValue?: string;
  timestamp: string;
}

export interface StudentLedgerSummary {
  totalDebits: number;
  totalCredits: number;
  netBalance: number; // totalDebits - totalCredits
  paidPercentage: number;
  clearanceThreshold: number;
  isFinanciallyCleared: boolean;
  isOverrideCleared: boolean;
  isExamCardUnlocked: boolean;
  shortfallToUnlock: number;
  examFeeBilled: number;
  examFeePaid: number;
  voteheadBreakdown: Array<{
    votehead: VoteheadName;
    invoiced: number;
    credited: number;
    balance: number;
  }>;
  entriesWithRunningBalance: Array<
    LedgerEntry & {
      debitAmount: number;
      creditAmount: number;
      runningBalance: number;
    }
  >;
}

export type MpesaStkStatus =
  | "IDLE"
  | "INITIATED"
  | "AWAITING_PIN"
  | "CONFIRMED"
  | "FAILED";

export interface PortalActor {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  studentId?: string;
}
