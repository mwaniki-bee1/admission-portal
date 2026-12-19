import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../config/firebase";
import { useAuth } from "./AuthContext";
import { logAdminAction } from "../services/auditService";
import {
  isValidStructuredAdmissionNo,
  parseStructuredAdmissionNo,
} from "../utils/admissionClaim";
import {
  INITIAL_ACTIVATIONS,
  INITIAL_ADMISSION_CLAIMS,
  INITIAL_AUDIT_LOGS,
  INITIAL_CALENDAR_EVENTS,
  INITIAL_CENTERS,
  INITIAL_CLEARANCES,
  INITIAL_COURSES,
  INITIAL_DISPUTES,
  INITIAL_EXAM_CARDS,
  INITIAL_FEE_STRUCTURES,
  INITIAL_HOSTEL_ROOMS,
  INITIAL_INTAKE_EVENTS,
  INITIAL_KANBAN_ITEMS,
  INITIAL_OPENING_BALANCES,
  INITIAL_PROFORMAS,
  INITIAL_REPAIRS,
  INITIAL_RESULT_SLIPS,
  INITIAL_STUDENTS,
  INITIAL_STUDENT_REQUESTS,
  INITIAL_TRANSACTIONS,
  normalizeAdmissionDocId,
} from "../data/seedData";
import {
  AccountActivationRecord,
  AdmissionClaimRecord,
  AuditLogActionType,
  AuditLogRecord,
  CalendarEventRecord,
  CenterRecord,
  ClaimStatus,
  ClearanceStatusRecord,
  CourseRecord,
  ExamCardStatusRecord,
  FeeStructureRecord,
  HostelRoomRecord,
  IntakeEventRecord,
  KanbanItemRecord,
  LedgerTransactionRecord,
  OpeningBalanceRecord,
  ProformaInvoiceRecord,
  ReceiptDisputeRecord,
  RepairRequestRecord,
  ResultSlipRecord,
  StudentRecord,
  StudentRequestRecord,
} from "../types/portal";

export type PreRegisterStudentInput = Omit<
  StudentRecord,
  | "docId"
  | "departmentCode"
  | "admissionYear"
  | "accountActivated"
  | "accountClaimed"
  | "claimedUid"
  | "claimStatus"
  | "createdAt"
  | "createdBy"
> & {
  departmentCode?: string;
  admissionYear?: string;
  accountActivated?: boolean;
  accountClaimed?: boolean;
  claimedUid?: string | null;
  claimStatus?: ClaimStatus;
};

export interface StudentBalanceSummary {
  totalBilled: number;
  totalPaid: number;
  currentBalance: number;
  paidPct: number;
  clearedForExams: boolean;
}

interface PortalDataContextValue {
  centers: CenterRecord[];
  activeCenterFilter: string; // 'all' or specific centerId
  setActiveCenterFilter: (centerId: string) => void;
  activeCenterObj: CenterRecord | null;
  searchQuery: string;
  setSearchQuery: (q: string) => void;

  students: StudentRecord[];
  courses: CourseRecord[];
  transactions: LedgerTransactionRecord[];
  openingBalances: OpeningBalanceRecord[];
  disputes: ReceiptDisputeRecord[];
  feeStructures: FeeStructureRecord[];
  proformas: ProformaInvoiceRecord[];
  resultSlips: ResultSlipRecord[];
  examCards: ExamCardStatusRecord[];
  activations: AccountActivationRecord[];
  hostelRooms: HostelRoomRecord[];
  repairs: RepairRequestRecord[];
  studentRequests: StudentRequestRecord[];
  clearances: ClearanceStatusRecord[];
  calendarEvents: CalendarEventRecord[];
  intakeEvents: IntakeEventRecord[];
  kanbanItems: KanbanItemRecord[];
  auditLogs: AuditLogRecord[];
  admissionClaims: AdmissionClaimRecord[];

  getStudentBalance: (admissionNo: string) => StudentBalanceSummary;
  canAccessCenter: (centerId: string) => boolean;

  // Academics actions (Guardrail 1: Only Academics & Super Admin can create/pre-register students)
  createStudentProfile: (student: PreRegisterStudentInput) => Promise<{ ok: boolean; error?: string }>;
  importStudentsBatch: (rows: PreRegisterStudentInput[]) => Promise<{ ok: boolean; count: number; error?: string }>;
  resolveAdmissionClaim: (
    claimUid: string,
    decision: "Approved" | "Rejected",
    note?: string,
    overrideGmail?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  saveCourse: (course: CourseRecord) => void;
  updateStudentUnits: (admissionNo: string, units: string[]) => void;
  saveResultSlip: (slip: ResultSlipRecord) => void;
  toggleExamCard: (admissionNo: string, issued: boolean, overrideReason?: string) => void;

  // Finance actions
  postTransaction: (tx: Omit<LedgerTransactionRecord, "id" | "date" | "postedBy">) => { ok: boolean; error?: string };
  postOpeningBalance: (entry: Omit<OpeningBalanceRecord, "id" | "postedBy" | "postedAt">) => { ok: boolean; error?: string };
  resolveReceiptDispute: (disputeId: string, decision: "Approved" | "Rejected", resolutionNote: string) => void;
  saveFeeStructure: (fs: FeeStructureRecord) => void;
  createProformaInvoice: (admissionNo: string, sponsorName: string, totalAmount: number) => void;

  // Welfare actions
  reviewActivation: (activationId: string, decision: "Approved" | "Rejected", note?: string) => void;
  assignHostelBed: (roomId: string, admissionNo: string, bedLabel: string) => { ok: boolean; error?: string };
  removeHostelOccupant: (roomId: string, admissionNo: string) => void;
  updateRepairTicket: (id: string, status: RepairRequestRecord["status"], assignedTo?: string) => void;
  respondStudentRequest: (id: string, status: "Approved" | "Rejected", reply: string) => void;
  updateClearanceSignOff: (id: string, dept: "academics" | "finance" | "welfare" | "workshop", nextState: "Cleared" | "Pending" | "Hold") => void;

  // Centers & Operations actions
  toggleCenterService: (centerId: string, service: CenterRecord["allowedServices"][number]) => void;
  addCenter: (center: Omit<CenterRecord, "active">) => void;
  addCalendarEvent: (evt: Omit<CalendarEventRecord, "id">) => void;
  addIntakeEvent: (evt: Omit<IntakeEventRecord, "id">) => void;
  moveKanbanItem: (id: string, column: KanbanItemRecord["column"]) => void;
}

const PortalDataContext = createContext<PortalDataContextValue | null>(null);

export const PortalDataProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { staff, isLiveAuth, claimsVerified } = useAuth();

  const [centers, setCenters] = useState<CenterRecord[]>(INITIAL_CENTERS);
  const [activeCenterFilter, setActiveCenterFilterState] = useState<string>(
    staff.department === "super_admin" ? "all" : staff.centerId
  );
  const [searchQuery, setSearchQuery] = useState("");

  const [students, setStudents] = useState<StudentRecord[]>(INITIAL_STUDENTS);
  const [courses, setCourses] = useState<CourseRecord[]>(INITIAL_COURSES);
  const [transactions, setTransactions] =
    useState<LedgerTransactionRecord[]>(INITIAL_TRANSACTIONS);
  const [openingBalances, setOpeningBalances] = useState<OpeningBalanceRecord[]>(
    INITIAL_OPENING_BALANCES
  );
  const [disputes, setDisputes] = useState<ReceiptDisputeRecord[]>(INITIAL_DISPUTES);
  const [feeStructures, setFeeStructures] = useState<FeeStructureRecord[]>(
    INITIAL_FEE_STRUCTURES
  );
  const [proformas, setProformas] = useState<ProformaInvoiceRecord[]>(INITIAL_PROFORMAS);
  const [resultSlips, setResultSlips] = useState<ResultSlipRecord[]>(INITIAL_RESULT_SLIPS);
  const [examCards, setExamCards] = useState<ExamCardStatusRecord[]>(INITIAL_EXAM_CARDS);
  const [activations, setActivations] =
    useState<AccountActivationRecord[]>(INITIAL_ACTIVATIONS);
  const [hostelRooms, setHostelRooms] = useState<HostelRoomRecord[]>(INITIAL_HOSTEL_ROOMS);
  const [repairs, setRepairs] = useState<RepairRequestRecord[]>(INITIAL_REPAIRS);
  const [studentRequests, setStudentRequests] = useState<StudentRequestRecord[]>(
    INITIAL_STUDENT_REQUESTS
  );
  const [clearances, setClearances] =
    useState<ClearanceStatusRecord[]>(INITIAL_CLEARANCES);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEventRecord[]>(
    INITIAL_CALENDAR_EVENTS
  );
  const [intakeEvents, setIntakeEvents] =
    useState<IntakeEventRecord[]>(INITIAL_INTAKE_EVENTS);
  const [kanbanItems, setKanbanItems] =
    useState<KanbanItemRecord[]>(INITIAL_KANBAN_ITEMS);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>(INITIAL_AUDIT_LOGS);
  const [admissionClaims, setAdmissionClaims] = useState<AdmissionClaimRecord[]>(
    INITIAL_ADMISSION_CLAIMS
  );

  const recordAudit = (params: {
    actionType: AuditLogActionType;
    targetCollection: string;
    targetDocId: string;
    admissionNo?: string;
    centerId: string;
    summary: string;
    beforeSnapshot?: unknown;
    afterSnapshot?: unknown;
  }) => {
    void logAdminAction({
      staff,
      isLiveAuth,
      ...params,
    }).then((entry) => {
      setAuditLogs((prev) => {
        if (prev.some((existing) => existing.id === entry.id)) return prev;
        return [entry, ...prev];
      });
    });
  };

  // Sync live Firestore audit_logs for verified Super Admin sessions
  useEffect(() => {
    if (!isLiveAuth || !claimsVerified || staff.department !== "super_admin") {
      return;
    }

    const q = query(
      collection(db, "audit_logs"),
      orderBy("performedAt", "desc"),
      limit(200)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        if (snap.empty) return;
        const rows: AuditLogRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            actionType: (data.actionType as AuditLogActionType) || "STUDENT_CREATE",
            targetCollection: String(data.targetCollection || ""),
            targetDocId: String(data.targetDocId || d.id),
            admissionNo: data.admissionNo ? String(data.admissionNo) : undefined,
            centerId: String(data.centerId || "main_tvet"),
            department: data.department || "super_admin",
            summary: String(data.summary || ""),
            performedByUid: String(data.performedByUid || ""),
            performedByName: String(data.performedByName || "Staff"),
            performedByEmail: String(data.performedByEmail || ""),
            performedAt: String(data.performedAt || new Date().toISOString()),
            beforeSnapshot: data.beforeSnapshot ? String(data.beforeSnapshot) : undefined,
            afterSnapshot: data.afterSnapshot ? String(data.afterSnapshot) : undefined,
          };
        });
        setAuditLogs(rows);
      },
      () => {
        // Retain current state if permissions or index unavailable
      }
    );

    return () => unsub();
  }, [isLiveAuth, claimsVerified, staff.department]);

  // Sync live Firestore student roster & pending Gmail claims for verified live staff
  useEffect(() => {
    if (!isLiveAuth || !claimsVerified) {
      return;
    }

    const canAllCenters = staff.department === "super_admin" || staff.centerId === "all";
    const studentsQuery = canAllCenters
      ? query(collection(db, "students"), limit(200))
      : query(
          collection(db, "students"),
          where("centerId", "==", staff.centerId),
          limit(200)
        );

    const unsubStudents = onSnapshot(
      studentsQuery,
      (snap) => {
        if (snap.empty) return;
        const liveStudents: StudentRecord[] = snap.docs
          .filter((d) => Boolean(d.data().admissionNo))
          .map((d) => {
            const raw = d.data() as Record<string, unknown>;
            const adm = String(raw.admissionNo || d.id);
            const parsed = parseStructuredAdmissionNo(adm);
            return {
              admissionNo: parsed.admissionNo,
              docId: String(raw.docId || d.id),
              fullName: String(raw.fullName || "Trainee"),
              phone: String(raw.phone || ""),
              nationalId: String(raw.nationalId || raw.idNumber || ""),
              email: String(raw.email || ""),
              expectedGmail: raw.expectedGmail ? String(raw.expectedGmail) : "",
              centerId: String(raw.centerId || "main_tvet"),
              departmentCode: String(raw.departmentCode || parsed.departmentCode),
              admissionYear: String(raw.admissionYear || parsed.admissionYear),
              programType:
                raw.programType === "empowerment_center"
                  ? "empowerment_center"
                  : "tvet_regular",
              course: String(raw.course || raw.programme || ""),
              level: (raw.level as StudentRecord["level"]) || "KNEC Artisan",
              term: String(raw.term || raw.currentStage || "Term 2 2026"),
              examBody: (raw.examBody as StudentRecord["examBody"]) || "KNEC",
              studyMode: (raw.studyMode as StudentRecord["studyMode"]) || "Full-Time",
              accountActivated: Boolean(raw.accountActivated),
              accountClaimed: Boolean(raw.accountClaimed),
              claimedUid: raw.claimedUid ? String(raw.claimedUid) : null,
              claimStatus: (raw.claimStatus as ClaimStatus) || "unclaimed",
              claimedAt: raw.claimedAt ? String(raw.claimedAt) : undefined,
              pendingClaimUid: raw.pendingClaimUid ? String(raw.pendingClaimUid) : null,
              pendingClaimEmail: raw.pendingClaimEmail
                ? String(raw.pendingClaimEmail)
                : null,
              pendingClaimAt: raw.pendingClaimAt ? String(raw.pendingClaimAt) : null,
              registeredUnits: Array.isArray(raw.registeredUnits)
                ? raw.registeredUnits.map((u) =>
                    typeof u === "string"
                      ? u
                      : String((u as { code?: string }).code || "")
                  ).filter(Boolean)
                : [],
              createdAt: String(raw.createdAt || new Date().toISOString()),
              createdBy: String(raw.createdBy || "Academic Registrar"),
            };
          });

        if (liveStudents.length > 0) {
          setStudents((prev) => {
            const byId = new Map(prev.map((s) => [s.docId, s]));
            liveStudents.forEach((ls) => byId.set(ls.docId, ls));
            return Array.from(byId.values());
          });
        }
      },
      () => {
        // Retain current local roster if Firestore permissions/network unavailable
      }
    );

    let unsubClaims = () => {};
    if (staff.department === "academics" || staff.department === "super_admin") {
      const claimsQuery = canAllCenters
        ? query(collection(db, "admission_claims"), limit(100))
        : query(
            collection(db, "admission_claims"),
            where("centerId", "==", staff.centerId),
            limit(100)
          );

      unsubClaims = onSnapshot(
        claimsQuery,
        (snap) => {
          if (snap.empty) return;
          const liveClaims = snap.docs.map((d) => {
            const raw = d.data() as Record<string, unknown>;
            return {
              uid: String(raw.uid || d.id),
              email: String(raw.email || ""),
              admissionNo: String(raw.admissionNo || ""),
              admissionDocId: String(raw.admissionDocId || ""),
              centerId: String(raw.centerId || "main_tvet"),
              fullName: String(raw.fullName || ""),
              claimStatus: (raw.claimStatus as ClaimStatus) || "pending_verification",
              mismatchReason: String(raw.mismatchReason || ""),
              submittedAt: String(raw.submittedAt || new Date().toISOString()),
              reviewedBy: raw.reviewedBy ? String(raw.reviewedBy) : undefined,
              reviewedAt: raw.reviewedAt ? String(raw.reviewedAt) : undefined,
              resolutionNote: raw.resolutionNote ? String(raw.resolutionNote) : undefined,
            };
          });
          setAdmissionClaims((prev) => {
            const byUid = new Map(prev.map((c) => [c.uid, c]));
            liveClaims.forEach((lc) => byUid.set(lc.uid, lc));
            return Array.from(byUid.values());
          });
        },
        () => {
          // Retain current claims
        }
      );
    }

    return () => {
      unsubStudents();
      unsubClaims();
    };
  }, [isLiveAuth, claimsVerified, staff.department, staff.centerId]);

  // Sync center filter whenever staff role/center changes (Guardrail 2 & 3)
  useEffect(() => {
    if (staff.department === "super_admin" || staff.centerId === "all") {
      setActiveCenterFilterState("all");
    } else {
      setActiveCenterFilterState(staff.centerId);
    }
  }, [staff.department, staff.centerId]);

  const setActiveCenterFilter = (centerId: string) => {
    // Guardrail 2: Only super_admin can switch centers freely
    if (staff.department !== "super_admin" && staff.centerId !== "all") {
      return;
    }
    setActiveCenterFilterState(centerId);
  };

  const activeCenterObj = useMemo(() => {
    if (activeCenterFilter === "all") return null;
    return centers.find((c) => c.id === activeCenterFilter) || null;
  }, [centers, activeCenterFilter]);

  const canAccessCenter = (centerId: string): boolean => {
    if (activeCenterFilter === "all") return true;
    return centerId === activeCenterFilter;
  };

  const getStudentBalance = (admissionNo: string): StudentBalanceSummary => {
    const stuTxs = transactions.filter((t) => t.admissionNo === admissionNo);
    const totalBilled = stuTxs
      .filter((t) => t.type === "DEBIT")
      .reduce((s, t) => s + t.amount, 0);
    const totalPaid = stuTxs
      .filter((t) => t.type === "CREDIT")
      .reduce((s, t) => s + t.amount, 0);
    const currentBalance = totalBilled - totalPaid;
    const paidPct =
      totalBilled > 0 ? Math.min(100, Math.round((totalPaid / totalBilled) * 100)) : 100;
    const stu = students.find((s) => s.admissionNo === admissionNo);
    const hasUnits = Boolean(stu && stu.registeredUnits.length > 0);
    const clearedForExams = paidPct >= 75 && hasUnits;
    return { totalBilled, totalPaid, currentBalance, paidPct, clearedForExams };
  };

  // Guardrail 1: Strictly enforce Academics / Super Admin creation of pre-approved student records
  const createStudentProfile: PortalDataContextValue["createStudentProfile"] = async (
    input
  ) => {
    if (staff.department !== "academics" && staff.department !== "super_admin") {
      return {
        ok: false,
        error: "Guardrail 1: Only Academics or Super Admin can pre-register student profiles.",
      };
    }
    if (!canAccessCenter(input.centerId)) {
      return {
        ok: false,
        error: `Branch isolation: Center ${input.centerId} is outside your assigned scope.`,
      };
    }

    const cleanAdm = input.admissionNo.trim().toUpperCase();
    if (!isValidStructuredAdmissionNo(cleanAdm)) {
      return {
        ok: false,
        error:
          "Invalid admission format. Use DEPT/NUMBER/YEAR (e.g. ICT/109/2025) or KVTC/DEPT/YEAR/NUM.",
      };
    }

    const parsed = parseStructuredAdmissionNo(cleanAdm);
    const docId = parsed.docId || normalizeAdmissionDocId(cleanAdm);
    if (students.some((s) => s.docId === docId)) {
      return {
        ok: false,
        error: `Student admission number ${cleanAdm} already exists.`,
      };
    }

    const cleanExpectedGmail = (input.expectedGmail || "").trim().toLowerCase();
    const record: StudentRecord = {
      ...input,
      admissionNo: parsed.admissionNo,
      docId,
      departmentCode: input.departmentCode || parsed.departmentCode,
      admissionYear: input.admissionYear || parsed.admissionYear,
      expectedGmail: cleanExpectedGmail,
      accountActivated: false,
      accountClaimed: false,
      claimedUid: null,
      claimStatus: "unclaimed",
      pendingClaimUid: null,
      pendingClaimEmail: null,
      pendingClaimAt: null,
      createdAt: new Date().toISOString(),
      createdBy: staff.name,
    };

    if (isLiveAuth) {
      try {
        await setDoc(doc(db, "students", docId), {
          ...record,
          // Student Portal compatibility aliases
          admissionNumber: record.admissionNo,
          programme: record.course,
          currentStage: record.term,
          totalBilled: 0,
          totalPaid: 0,
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `students/${docId}`);
      }
    }

    setStudents((prev) => [record, ...prev]);
    recordAudit({
      actionType: "STUDENT_CREATE",
      targetCollection: "students",
      targetDocId: docId,
      admissionNo: parsed.admissionNo,
      centerId: record.centerId,
      summary: `Pre-registered admission ${parsed.admissionNo} for ${record.fullName} (${record.course})${
        cleanExpectedGmail ? ` · Expected Gmail: ${cleanExpectedGmail}` : ""
      }`,
      afterSnapshot: {
        admissionNo: parsed.admissionNo,
        centerId: record.centerId,
        departmentCode: record.departmentCode,
        admissionYear: record.admissionYear,
        programType: record.programType,
        expectedGmail: cleanExpectedGmail || null,
        claimStatus: "unclaimed",
      },
    });
    return { ok: true };
  };

  const importStudentsBatch: PortalDataContextValue["importStudentsBatch"] = async (
    rows
  ) => {
    if (staff.department !== "academics" && staff.department !== "super_admin") {
      return {
        ok: false,
        count: 0,
        error: "Guardrail 1: Only Academics or Super Admin can import student rosters.",
      };
    }

    const now = new Date().toISOString();
    const newRecords: StudentRecord[] = [];
    const seen = new Set(students.map((s) => s.docId));

    for (const r of rows) {
      const cleanAdm = r.admissionNo.trim().toUpperCase();
      if (!isValidStructuredAdmissionNo(cleanAdm) || !canAccessCenter(r.centerId)) {
        continue;
      }
      const parsed = parseStructuredAdmissionNo(cleanAdm);
      const docId = parsed.docId || normalizeAdmissionDocId(cleanAdm);
      if (seen.has(docId)) continue;
      seen.add(docId);
      newRecords.push({
        ...r,
        admissionNo: parsed.admissionNo,
        docId,
        departmentCode: r.departmentCode || parsed.departmentCode,
        admissionYear: r.admissionYear || parsed.admissionYear,
        expectedGmail: (r.expectedGmail || "").trim().toLowerCase(),
        accountActivated: false,
        accountClaimed: false,
        claimedUid: null,
        claimStatus: "unclaimed",
        pendingClaimUid: null,
        pendingClaimEmail: null,
        pendingClaimAt: null,
        createdAt: now,
        createdBy: staff.name,
      });
    }

    if (newRecords.length === 0) {
      return {
        ok: false,
        count: 0,
        error: "All rows already exist, failed format/center validation, or CSV was empty.",
      };
    }

    if (isLiveAuth) {
      try {
        const batch = writeBatch(db);
        newRecords.forEach((rec) => {
          batch.set(doc(db, "students", rec.docId), {
            ...rec,
            admissionNumber: rec.admissionNo,
            programme: rec.course,
            currentStage: rec.term,
            totalBilled: 0,
            totalPaid: 0,
          });
        });
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, "students");
      }
    }

    setStudents((prev) => [...newRecords, ...prev]);
    recordAudit({
      actionType: "STUDENT_CSV_IMPORT",
      targetCollection: "students",
      targetDocId: `batch-${Date.now()}`,
      centerId: newRecords[0].centerId,
      summary: `Pre-registered ${newRecords.length} student record(s) via CSV roster`,
      afterSnapshot: {
        count: newRecords.length,
        sampleAdmissions: newRecords.slice(0, 5).map((r) => r.admissionNo),
      },
    });
    return { ok: true, count: newRecords.length };
  };

  const resolveAdmissionClaim: PortalDataContextValue["resolveAdmissionClaim"] = async (
    claimUid,
    decision,
    note,
    overrideGmail
  ) => {
    if (staff.department !== "academics" && staff.department !== "super_admin") {
      return {
        ok: false,
        error: "Only Academics or Super Admin staff may resolve pending Gmail claims.",
      };
    }

    const targetClaim = admissionClaims.find((c) => c.uid === claimUid);
    if (!targetClaim) {
      return { ok: false, error: "Pending Gmail claim record not found." };
    }
    if (!canAccessCenter(targetClaim.centerId)) {
      return {
        ok: false,
        error: "Branch isolation: This admission claim belongs to another campus.",
      };
    }

    const nowIso = new Date().toISOString();
    const cleanEmail = (overrideGmail || targetClaim.email).trim().toLowerCase();
    const targetStudent = students.find(
      (s) => s.docId === targetClaim.admissionDocId || s.admissionNo === targetClaim.admissionNo
    );

    if (decision === "Approved" && targetStudent?.accountClaimed && targetStudent.claimedUid !== targetClaim.uid) {
      return {
        ok: false,
        error: `Admission ${targetClaim.admissionNo} was already claimed by another account.`,
      };
    }

    if (isLiveAuth) {
      try {
        if (decision === "Approved") {
          await updateDoc(doc(db, "students", targetClaim.admissionDocId), {
            claimedUid: targetClaim.uid,
            accountClaimed: true,
            claimStatus: "claimed",
            accountActivated: true,
            email: cleanEmail,
            expectedGmail: cleanEmail,
            claimedAt: nowIso,
            pendingClaimUid: null,
            pendingClaimEmail: null,
            pendingClaimAt: null,
          });
          await updateDoc(doc(db, "admission_claims", targetClaim.uid), {
            claimStatus: "claimed",
            reviewedBy: staff.name,
            reviewedAt: nowIso,
            resolutionNote: note || "Approved and linked by Academic Registrar.",
          });
        } else {
          await updateDoc(doc(db, "students", targetClaim.admissionDocId), {
            claimStatus: "unclaimed",
            pendingClaimUid: null,
            pendingClaimEmail: null,
            pendingClaimAt: null,
          });
          await updateDoc(doc(db, "admission_claims", targetClaim.uid), {
            claimStatus: "unclaimed",
            reviewedBy: staff.name,
            reviewedAt: nowIso,
            resolutionNote: note || "Rejected mismatched Gmail claim.",
          });
        }
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.UPDATE,
          `students/${targetClaim.admissionDocId}`
        );
      }
    }

    setStudents((prev) =>
      prev.map((s) => {
        if (s.docId !== targetClaim.admissionDocId && s.admissionNo !== targetClaim.admissionNo) {
          return s;
        }
        if (decision === "Approved") {
          return {
            ...s,
            claimedUid: targetClaim.uid,
            accountClaimed: true,
            claimStatus: "claimed",
            accountActivated: true,
            email: cleanEmail,
            expectedGmail: cleanEmail,
            claimedAt: nowIso,
            pendingClaimUid: null,
            pendingClaimEmail: null,
            pendingClaimAt: null,
          };
        }
        return {
          ...s,
          claimStatus: "unclaimed",
          pendingClaimUid: null,
          pendingClaimEmail: null,
          pendingClaimAt: null,
        };
      })
    );

    setAdmissionClaims((prev) =>
      prev.map((c) =>
        c.uid === claimUid
          ? {
              ...c,
              claimStatus: decision === "Approved" ? "claimed" : "unclaimed",
              reviewedBy: staff.name,
              reviewedAt: nowIso,
              resolutionNote:
                note ||
                (decision === "Approved"
                  ? "Approved and linked by Academic Registrar."
                  : "Rejected mismatched Gmail claim."),
            }
          : c
      )
    );

    recordAudit({
      actionType:
        decision === "Approved" ? "STUDENT_CLAIM_APPROVED" : "STUDENT_CLAIM_REJECTED",
      targetCollection: "students",
      targetDocId: targetClaim.admissionDocId,
      admissionNo: targetClaim.admissionNo,
      centerId: targetClaim.centerId,
      summary:
        decision === "Approved"
          ? `Approved & linked Gmail (${cleanEmail}) to admission ${targetClaim.admissionNo}`
          : `Rejected mismatched Gmail (${targetClaim.email}) for admission ${targetClaim.admissionNo} and reset to unclaimed`,
      beforeSnapshot: {
        claimStatus: targetStudent?.claimStatus || "pending_verification",
        pendingClaimEmail: targetClaim.email,
      },
      afterSnapshot: {
        claimStatus: decision === "Approved" ? "claimed" : "unclaimed",
        claimedUid: decision === "Approved" ? targetClaim.uid : null,
        linkedEmail: decision === "Approved" ? cleanEmail : null,
      },
    });

    return { ok: true };
  };

  const saveCourse = (course: CourseRecord) => {
    setCourses((prev) => {
      const exists = prev.some((c) => c.id === course.id);
      return exists
        ? prev.map((c) => (c.id === course.id ? course : c))
        : [course, ...prev];
    });
  };

  const updateStudentUnits = (admissionNo: string, units: string[]) => {
    setStudents((prev) =>
      prev.map((s) =>
        s.admissionNo === admissionNo ? { ...s, registeredUnits: units } : s
      )
    );
  };

  const saveResultSlip = (slip: ResultSlipRecord) => {
    const previous = resultSlips.find((r) => r.id === slip.id);
    setResultSlips((prev) => {
      const exists = prev.some((r) => r.id === slip.id);
      return exists ? prev.map((r) => (r.id === slip.id ? slip : r)) : [slip, ...prev];
    });
    recordAudit({
      actionType: "GRADE_SAVE",
      targetCollection: "result_slips",
      targetDocId: slip.id,
      admissionNo: slip.admissionNo,
      centerId: slip.centerId,
      summary: `${slip.status === "Published" ? "Published" : "Saved draft"} result slip (${slip.term}, ${slip.unitScores.length} units) for ${slip.admissionNo}`,
      beforeSnapshot: previous
        ? { status: previous.status, unitCount: previous.unitScores.length }
        : undefined,
      afterSnapshot: {
        status: slip.status,
        unitCount: slip.unitScores.length,
      },
    });
  };

  const toggleExamCard = (
    admissionNo: string,
    issued: boolean,
    overrideReason?: string
  ) => {
    const stu = students.find((s) => s.admissionNo === admissionNo);
    if (!stu) return;
    const existingCard = examCards.find((e) => e.admissionNo === admissionNo);
    const cardId = existingCard?.id || `ec-${Date.now()}`;

    setExamCards((prev) => {
      const existing = prev.find((e) => e.admissionNo === admissionNo);
      if (existing) {
        return prev.map((e) =>
          e.admissionNo === admissionNo
            ? {
                ...e,
                issued,
                overrideReason: overrideReason ?? e.overrideReason,
                issuedBy: staff.name,
                issuedAt: new Date().toISOString(),
              }
            : e
        );
      }
      return [
        {
          id: cardId,
          admissionNo,
          centerId: stu.centerId,
          term: stu.term,
          examSeries: `${stu.examBody} 2026`,
          issued,
          overrideReason,
          issuedBy: staff.name,
          issuedAt: new Date().toISOString(),
        },
        ...prev,
      ];
    });

    recordAudit({
      actionType: "EXAM_CARD_TOGGLE",
      targetCollection: "exam_cards",
      targetDocId: cardId,
      admissionNo,
      centerId: stu.centerId,
      summary: `${issued ? "Issued" : "Withheld"} ${stu.examBody} exam card for ${stu.fullName}${overrideReason ? ` (Override: ${overrideReason})` : ""}`,
      beforeSnapshot: existingCard ? { issued: existingCard.issued } : undefined,
      afterSnapshot: { issued, overrideReason: overrideReason || null },
    });
  };

  const postTransaction: PortalDataContextValue["postTransaction"] = (tx) => {
    const stu = students.find((s) => s.admissionNo === tx.admissionNo);
    if (!stu) {
      return {
        ok: false,
        error: "Guardrail 1: Student admission number not found in Academics roster.",
      };
    }
    const created: LedgerTransactionRecord = {
      ...tx,
      id: `tx-${Date.now()}`,
      date: new Date().toISOString(),
      postedBy: staff.name,
    };
    if (isLiveAuth) {
      void setDoc(doc(collection(db, "ledger_entries"), created.id), created).catch(
        (err) => handleFirestoreError(err, OperationType.CREATE, "ledger_entries")
      );
    }
    setTransactions((prev) => [created, ...prev]);
    recordAudit({
      actionType: "MANUAL_PAYMENT_POST",
      targetCollection: "ledger_entries",
      targetDocId: created.id,
      admissionNo: created.admissionNo,
      centerId: created.centerId,
      summary: `Posted ${created.channel} ${created.type} Ksh. ${created.amount.toLocaleString()} (Ref ${created.receiptRef})`,
      afterSnapshot: {
        receiptRef: created.receiptRef,
        type: created.type,
        amount: created.amount,
        channel: created.channel,
      },
    });
    return { ok: true };
  };

  const postOpeningBalance: PortalDataContextValue["postOpeningBalance"] = (entry) => {
    const stu = students.find((s) => s.admissionNo === entry.admissionNo);
    if (!stu) {
      return {
        ok: false,
        error: "Guardrail 1: Student must exist in Academics roster first.",
      };
    }
    const ob: OpeningBalanceRecord = {
      ...entry,
      id: `ob-${Date.now()}`,
      postedBy: staff.name,
      postedAt: new Date().toISOString(),
    };
    setOpeningBalances((prev) => [ob, ...prev]);

    const prefix = stu.programType === "empowerment_center" ? "CEC" : "TVET";
    const ledgerEntry: LedgerTransactionRecord = {
      id: `tx-ob-${Date.now()}`,
      receiptRef: entry.referenceBookNo,
      accountReference: `${prefix}-${stu.admissionNo}`,
      admissionNo: stu.admissionNo,
      centerId: stu.centerId,
      programType: stu.programType,
      type: entry.balanceType === "Arrears (Debit)" ? "DEBIT" : "CREDIT",
      channel: "Opening Balance",
      description: `Migrated Opening Balance (${entry.referenceBookNo}) — ${entry.notes}`,
      amount: entry.amount,
      term: stu.term,
      date: new Date().toISOString(),
      postedBy: staff.name,
    };
    setTransactions((prev) => [ledgerEntry, ...prev]);

    recordAudit({
      actionType: "OPENING_BALANCE_POST",
      targetCollection: "opening_balances",
      targetDocId: ob.id,
      admissionNo: stu.admissionNo,
      centerId: stu.centerId,
      summary: `Posted ${entry.balanceType} opening balance Ksh. ${entry.amount.toLocaleString()} (Book Ref ${entry.referenceBookNo})`,
      afterSnapshot: {
        balanceType: entry.balanceType,
        amount: entry.amount,
        referenceBookNo: entry.referenceBookNo,
      },
    });
    return { ok: true };
  };

  const resolveReceiptDispute: PortalDataContextValue["resolveReceiptDispute"] = (
    disputeId,
    decision,
    resolutionNote
  ) => {
    const target = disputes.find((d) => d.id === disputeId);
    if (!target || target.status !== "Pending") return;

    setDisputes((prev) =>
      prev.map((d) =>
        d.id === disputeId
          ? {
              ...d,
              status: decision,
              resolutionNote,
              resolvedBy: staff.name,
              resolvedAt: new Date().toISOString(),
            }
          : d
      )
    );

    if (decision === "Approved") {
      const stu = students.find((s) => s.admissionNo === target.admissionNo);
      if (stu) {
        const prefix = stu.programType === "empowerment_center" ? "CEC" : "TVET";
        const adjTx: LedgerTransactionRecord = {
          id: `tx-dsp-${Date.now()}`,
          receiptRef: target.physicalReceiptNo,
          accountReference: `${prefix}-${stu.admissionNo}`,
          admissionNo: stu.admissionNo,
          centerId: stu.centerId,
          programType: stu.programType,
          type: "CREDIT",
          channel: "Dispute Adjustment",
          description: `Approved Receipt Dispute ${target.disputeRef} (${target.physicalReceiptNo})`,
          amount: target.claimedAmount,
          term: stu.term,
          date: new Date().toISOString(),
          postedBy: staff.name,
        };
        setTransactions((prev) => [adjTx, ...prev]);
      }
    }

    recordAudit({
      actionType: "RECEIPT_DISPUTE_RESOLVE",
      targetCollection: "receipt_disputes",
      targetDocId: disputeId,
      admissionNo: target.admissionNo,
      centerId: target.centerId,
      summary: `${decision} receipt dispute ${target.disputeRef} (${target.physicalReceiptNo}, Ksh. ${target.claimedAmount.toLocaleString()})`,
      beforeSnapshot: { status: target.status },
      afterSnapshot: { status: decision, resolutionNote },
    });
  };

  const saveFeeStructure = (fs: FeeStructureRecord) => {
    setFeeStructures((prev) => {
      const exists = prev.some((f) => f.id === fs.id);
      return exists ? prev.map((f) => (f.id === fs.id ? fs : f)) : [fs, ...prev];
    });
  };

  const createProformaInvoice = (
    admissionNo: string,
    sponsorName: string,
    totalAmount: number
  ) => {
    const stu = students.find((s) => s.admissionNo === admissionNo);
    if (!stu) return;
    const item: ProformaInvoiceRecord = {
      id: `prf-${Date.now()}`,
      proformaRef: `KVTC-PRF-2026-${100 + proformas.length}`,
      admissionNo: stu.admissionNo,
      studentName: stu.fullName,
      centerId: stu.centerId,
      sponsorName,
      term: stu.term,
      totalAmount,
      status: "Issued",
      createdAt: new Date().toISOString(),
    };
    setProformas((prev) => [item, ...prev]);
  };

  const reviewActivation: PortalDataContextValue["reviewActivation"] = (
    activationId,
    decision,
    note
  ) => {
    const target = activations.find((a) => a.id === activationId);
    if (!target) return;
    setActivations((prev) =>
      prev.map((a) =>
        a.id === activationId
          ? {
              ...a,
              status: decision,
              reviewedBy: staff.name,
              reviewerNote: note,
            }
          : a
      )
    );
    if (decision === "Approved") {
      setStudents((prev) =>
        prev.map((s) =>
          s.admissionNo === target.admissionNo ? { ...s, accountActivated: true } : s
        )
      );
    }

    recordAudit({
      actionType: "ACCOUNT_ACTIVATION_REVIEW",
      targetCollection: "activations",
      targetDocId: activationId,
      admissionNo: target.admissionNo,
      centerId: target.centerId,
      summary: `${decision} account activation claim for ${target.studentName} (${target.documentType})`,
      beforeSnapshot: { status: target.status },
      afterSnapshot: { status: decision, reviewerNote: note || null },
    });
  };

  const assignHostelBed: PortalDataContextValue["assignHostelBed"] = (
    roomId,
    admissionNo,
    bedLabel
  ) => {
    const stu = students.find((s) => s.admissionNo === admissionNo);
    if (!stu) return { ok: false, error: "Student not found in roster." };
    if (stu.centerId !== "main_tvet") {
      return {
        ok: false,
        error: "Hostel rooms are only available for Main TVET campus trainees.",
      };
    }
    const room = hostelRooms.find((r) => r.id === roomId);
    if (!room) return { ok: false, error: "Hostel room not found." };
    if (room.occupants.length >= room.capacity) {
      return { ok: false, error: `Room ${room.roomNumber} is full.` };
    }
    if (room.occupants.some((o) => o.admissionNo === admissionNo)) {
      return { ok: false, error: "Student is already assigned to this room." };
    }
    setHostelRooms((prev) =>
      prev.map((r) =>
        r.id === roomId
          ? {
              ...r,
              occupants: [
                ...r.occupants,
                { admissionNo: stu.admissionNo, studentName: stu.fullName, bedLabel },
              ],
            }
          : r
      )
    );
    return { ok: true };
  };

  const removeHostelOccupant = (roomId: string, admissionNo: string) => {
    setHostelRooms((prev) =>
      prev.map((r) =>
        r.id === roomId
          ? {
              ...r,
              occupants: r.occupants.filter((o) => o.admissionNo !== admissionNo),
            }
          : r
      )
    );
  };

  const updateRepairTicket = (
    id: string,
    status: RepairRequestRecord["status"],
    assignedTo?: string
  ) => {
    setRepairs((prev) =>
      prev.map((t) =>
        t.id === id
          ? { ...t, status, assignedTo: assignedTo ?? t.assignedTo }
          : t
      )
    );
  };

  const respondStudentRequest = (
    id: string,
    status: "Approved" | "Rejected",
    reply: string
  ) => {
    setStudentRequests((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status, staffReply: reply } : r))
    );
  };

  const updateClearanceSignOff = (
    id: string,
    dept: "academics" | "finance" | "welfare" | "workshop",
    nextState: "Cleared" | "Pending" | "Hold"
  ) => {
    setClearances((prev) =>
      prev.map((c) =>
        c.id === id
          ? { ...c, [dept]: nextState, updatedAt: new Date().toISOString() }
          : c
      )
    );
  };

  const toggleCenterService = (
    centerId: string,
    service: CenterRecord["allowedServices"][number]
  ) => {
    setCenters((prev) =>
      prev.map((c) => {
        if (c.id !== centerId) return c;
        const has = c.allowedServices.includes(service);
        return {
          ...c,
          allowedServices: has
            ? c.allowedServices.filter((s) => s !== service)
            : [...c.allowedServices, service],
        };
      })
    );
  };

  const addCenter = (center: Omit<CenterRecord, "active">) => {
    setCenters((prev) => [...prev, { ...center, active: true }]);
  };

  const addCalendarEvent = (evt: Omit<CalendarEventRecord, "id">) => {
    setCalendarEvents((prev) => [{ ...evt, id: `cal-${Date.now()}` }, ...prev]);
  };

  const addIntakeEvent = (evt: Omit<IntakeEventRecord, "id">) => {
    setIntakeEvents((prev) => [{ ...evt, id: `evt-${Date.now()}` }, ...prev]);
  };

  const moveKanbanItem = (id: string, column: KanbanItemRecord["column"]) => {
    setKanbanItems((prev) =>
      prev.map((k) =>
        k.id === id
          ? { ...k, column, updatedAt: new Date().toISOString().slice(0, 10) }
          : k
      )
    );
  };

  return (
    <PortalDataContext.Provider
      value={{
        centers,
        activeCenterFilter,
        setActiveCenterFilter,
        activeCenterObj,
        searchQuery,
        setSearchQuery,
        students,
        courses,
        transactions,
        openingBalances,
        disputes,
        feeStructures,
        proformas,
        resultSlips,
        examCards,
        activations,
        hostelRooms,
        repairs,
        studentRequests,
        clearances,
        calendarEvents,
        intakeEvents,
        kanbanItems,
        auditLogs,
        admissionClaims,
        getStudentBalance,
        canAccessCenter,
        createStudentProfile,
        importStudentsBatch,
        resolveAdmissionClaim,
        saveCourse,
        updateStudentUnits,
        saveResultSlip,
        toggleExamCard,
        postTransaction,
        postOpeningBalance,
        resolveReceiptDispute,
        saveFeeStructure,
        createProformaInvoice,
        reviewActivation,
        assignHostelBed,
        removeHostelOccupant,
        updateRepairTicket,
        respondStudentRequest,
        updateClearanceSignOff,
        toggleCenterService,
        addCenter,
        addCalendarEvent,
        addIntakeEvent,
        moveKanbanItem,
      }}
    >
      {children}
    </PortalDataContext.Provider>
  );
};

export function usePortalData(): PortalDataContextValue {
  const ctx = useContext(PortalDataContext);
  if (!ctx) {
    throw new Error("usePortalData must be used inside PortalDataProvider");
  }
  return ctx;
}
