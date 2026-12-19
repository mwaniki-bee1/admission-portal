import { DepartmentName, ExamBody, KnqfLevel, UserRole } from "./finance";

export type AdminDepartment = "FINANCE" | "ACADEMICS" | "SERVICES" | "EXECUTIVE";

export type StaffDesignation =
  | "CASHIER"
  | "SENIOR_BURSAR"
  | "AUDITOR"
  | "ACADEMIC_REGISTRAR"
  | "HOD"
  | "EXAM_OFFICER"
  | "LECTURER"
  | "DEAN_OF_STUDENTS"
  | "HOSTEL_WARDEN"
  | "ESTATES_OFFICER"
  | "ADMISSIONS_OFFICER"
  | "PRINCIPAL";

export type StaffPermission =
  | "VIEW_FINANCE"
  | "RECONCILE_PAYMENTS"
  | "APPROVE_PROFORMA"
  | "EDIT_FEE_STRUCTURES"
  | "ISSUE_CREDIT_NOTES"
  | "POST_BURSARY_BATCH"
  | "VIEW_ACADEMICS"
  | "APPROVE_REGISTRATIONS"
  | "OVERRIDE_EXAM_CLEARANCE"
  | "ENTER_MARKS"
  | "PUBLISH_RESULTS"
  | "VIEW_SERVICES"
  | "ALLOCATE_HOSTELS"
  | "MANAGE_REPAIRS"
  | "RESOLVE_INQUIRIES"
  | "SIGNOFF_CLEARANCE"
  | "ISSUE_ADMISSIONS"
  | "VIEW_AUDIT_LOGS";

export interface StaffAccount {
  uid: string;
  pfNumber: string;
  fullName: string;
  email: string;
  department: AdminDepartment;
  designation: StaffDesignation;
  legacyFinanceRole: UserRole;
  assignedAcademicDept?: DepartmentName;
  permissions: StaffPermission[];
}

export type FinanceAdminTab =
  | "payments"
  | "proforma"
  | "ledger"
  | "consolidated"
  | "fee-structures";

export type AcademicsAdminTab =
  | "registrations"
  | "exam-clearance"
  | "results";

export type ServicesAdminTab =
  | "hostels"
  | "repairs"
  | "inquiries"
  | "clearance"
  | "admissions";

export interface ProformaRequest {
  id: string;
  proformaRef: string;
  studentId: string;
  admissionNumber: string;
  studentName: string;
  programme: string;
  termLabel: string;
  sponsorType: "HELB" | "NG-CDF" | "County Bursary" | "Corporate Sponsor" | "Self / Guardian";
  sponsorName: string;
  includeHostel: boolean;
  lineItems: Array<{ votehead: string; amount: number }>;
  totalAmount: number;
  status: "PENDING_APPROVAL" | "APPROVED" | "ISSUED" | "REJECTED";
  requestedAt: string;
  approvedBy?: string;
  approvedAt?: string;
  notes?: string;
}

export interface TermRegistrationRecord {
  id: string;
  studentId: string;
  admissionNumber: string;
  studentName: string;
  programme: string;
  department: DepartmentName;
  knqfLevel: KnqfLevel;
  studyMode: "Full-Time" | "Part-Time";
  termLabel: string;
  units: Array<{ code: string; title: string; type: string; core: boolean }>;
  prerequisitesMet: boolean;
  reportedOnCampus: boolean;
  status: "AWAITING_APPROVAL" | "APPROVED" | "FLAGGED_HOLD" | "REJECTED";
  submittedAt: string;
  reviewedBy?: string;
  reviewerNote?: string;
}

export interface AcademicResultUnitEntry {
  code: string;
  title: string;
  score: number;
  grade: string;
  remarks: string;
  moderated: boolean;
}

export interface AcademicResultSlipRecord {
  id: string;
  studentId: string;
  admissionNumber: string;
  studentName: string;
  programme: string;
  department: DepartmentName;
  examBody: ExamBody;
  termId: string;
  termLabel: string;
  units: AcademicResultUnitEntry[];
  meanScore: number;
  overallRemark: string;
  status: "DRAFT" | "MODERATED" | "PUBLISHED";
  enteredBy: string;
  publishedAt?: string;
}

export interface HostelRoomSlot {
  id: string;
  blockName: "Nyayo Block A (Male)" | "Kirinyaga Hall B (Female)" | "Mt. Kenya Annex";
  roomCode: string;
  floor: string;
  capacity: number;
  occupants: Array<{
    studentId: string;
    admissionNumber: string;
    studentName: string;
    bedNo: string;
  }>;
}

export interface HostelAllocationRequest {
  id: string;
  studentId: string;
  admissionNumber: string;
  studentName: string;
  department: DepartmentName;
  requestedBlock: "Nyayo Block A (Male)" | "Kirinyaga Hall B (Female)" | "Mt. Kenya Annex";
  assignedRoomCode?: string;
  assignedBedNo?: string;
  roomPreference: string;
  termLabel: string;
  boardingFeePaid: boolean;
  status: "PENDING" | "ALLOCATED" | "TRANSFERRED" | "CHECKED_OUT";
  requestedAt: string;
  assignedBy?: string;
}

export interface RepairTicketRecord {
  id: string;
  ticketNo: string;
  studentId: string;
  admissionNumber: string;
  studentName: string;
  hostelBlock: string;
  location: string;
  category: "Plumbing" | "Electrical" | "Furniture" | "ICT / Wi-Fi";
  issue: string;
  priority: "Urgent" | "Normal";
  assignedTechnician?: string;
  status: "Open" | "In Progress" | "Resolved";
  createdAt: string;
  resolvedAt?: string;
  staffNote?: string;
}

export interface StudentInquiryRecord {
  id: string;
  requestNo: string;
  studentId: string;
  admissionNumber: string;
  studentName: string;
  programme: string;
  requestType:
    | "Academic Deferment"
    | "ID Replacement"
    | "Recommendation Letter"
    | "Attachment Letter"
    | "Call Off Studies"
    | "Resumption of Studies";
  effectiveTerm: string;
  reason: string;
  status: "Pending Review" | "In Progress" | "Approved" | "Rejected";
  staffResponse?: string;
  createdAt: string;
  updatedAt: string;
  handledBy?: string;
}

export interface ClearanceSignOffItem {
  status: "PENDING" | "CLEARED" | "HOLD";
  signedBy?: string;
  signedAt?: string;
  note?: string;
}

export interface DepartmentalClearanceRecord {
  id: string;
  clearanceRef: string;
  studentId: string;
  admissionNumber: string;
  studentName: string;
  programme: string;
  department: DepartmentName;
  clearanceCategory: "Graduation Clearance (KNEC / NITA)" | "Withdrawal / Transfer Clearance";
  signOffs: {
    finance: ClearanceSignOffItem;
    library: ClearanceSignOffItem;
    services: ClearanceSignOffItem;
    academics: ClearanceSignOffItem;
  };
  certificateIssued: boolean;
  certificateSerial?: string;
  createdAt: string;
}

export interface ApplicantAdmissionRecord {
  id: string;
  applicationRef: string;
  applicantName: string;
  nationalId: string;
  phone: string;
  email: string;
  kcseMeanGrade: string;
  knqfLevel: KnqfLevel;
  programme: string;
  department: DepartmentName;
  intakeTerm: string;
  assignedAdmissionNo: string;
  serialNo: string;
  term1Fees: number;
  status: "PENDING_VERIFICATION" | "VERIFIED" | "ADMISSION_ISSUED" | "REJECTED";
  verifiedBy?: string;
  issuedAt?: string;
}

export interface OversightAuditEntry {
  id: string;
  actorId: string;
  actorName: string;
  pfNumber?: string;
  designation?: StaffDesignation;
  department: AdminDepartment | "STUDENT";
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  beforeValue?: string;
  afterValue?: string;
  timestamp: string;
}
