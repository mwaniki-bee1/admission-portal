import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  collection,
  doc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { db } from "../config/firebase";
import { useAuth } from "./AuthContext";
import { logAdminAction } from "../services/auditService";
import {
  isValidStructuredAdmissionNo,
  parseStructuredAdmissionNo,
} from "../utils/admissionClaim";
import { resolveCourseFeeAssessment } from "../utils/feeCalculator";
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

interface ActionResult {
  ok: boolean;
  error?: string;
}

interface PortalDataContextValue {
  isLiveDataLoading: boolean;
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
  canWriteCenter: (centerId: string) => boolean;

  // Academics actions
  createStudentProfile: (student: PreRegisterStudentInput) => Promise<ActionResult & { billedAmount?: number }>;
  importStudentsBatch: (rows: PreRegisterStudentInput[]) => Promise<{ ok: boolean; count: number; error?: string }>;
  resolveAdmissionClaim: (
    claimUid: string,
    decision: "Approved" | "Rejected",
    note?: string,
    overrideGmail?: string
  ) => Promise<ActionResult>;
  saveCourse: (course: CourseRecord) => void;
  updateStudentUnits: (admissionNo: string, units: string[]) => void;
  updateStudentCourse: (
    admissionNo: string,
    courseName: string
  ) => Promise<ActionResult & { billedAmount?: number; feeUpdated?: boolean }>;
  saveResultSlip: (slip: ResultSlipRecord) => void;
  toggleExamCard: (admissionNo: string, issued: boolean, overrideReason?: string) => void;

  // Finance actions
  billStudentTermFee: (admissionNo: string) => Promise<ActionResult & { amount?: number }>;
  postTransaction: (tx: Omit<LedgerTransactionRecord, "id" | "date" | "postedBy">) => ActionResult;
  confirmStudentTransaction: (
    tx: LedgerTransactionRecord,
    decision: "Successful" | "Rejected"
  ) => Promise<ActionResult>;
  postOpeningBalance: (entry: Omit<OpeningBalanceRecord, "id" | "postedBy" | "postedAt">) => ActionResult;
  resolveReceiptDispute: (disputeId: string, decision: "Approved" | "Rejected", resolutionNote: string) => void;
  saveFeeStructure: (fs: FeeStructureRecord) => void;
  createProformaInvoice: (admissionNo: string, sponsorName: string, totalAmount: number) => void;

  // Welfare actions
  reviewActivation: (activationId: string, decision: "Approved" | "Rejected", note?: string) => void;
  addHostelRoom: (room: Omit<HostelRoomRecord, "id" | "occupants">) => ActionResult;
  assignHostelBed: (roomId: string, admissionNo: string, bedLabel: string) => ActionResult;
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

function formatErr(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) {
    if (err.message.includes("permission-denied") || err.message.includes("Missing or insufficient permissions")) {
      return "Firestore permission denied. Verify staff custom claims and deployed rules.";
    }
    return err.message;
  }
  return fallback;
}

function mapStudentDoc(docId: string, raw: Record<string, unknown>): StudentRecord {
  const adm = String(raw.admissionNo || raw.admissionNumber || docId);
  const parsed = parseStructuredAdmissionNo(adm);
  const totalBilled = Number(raw.totalBilled) || 0;
  const totalPaid = Number(raw.totalPaid) || 0;
  return {
    admissionNo: parsed.admissionNo,
    docId: String(raw.docId || docId),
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
    pendingClaimEmail: raw.pendingClaimEmail ? String(raw.pendingClaimEmail) : null,
    pendingClaimAt: raw.pendingClaimAt ? String(raw.pendingClaimAt) : null,
    registeredUnits: Array.isArray(raw.registeredUnits)
      ? raw.registeredUnits
          .map((u) =>
            typeof u === "string"
              ? u
              : String((u as { code?: string }).code || "")
          )
          .filter(Boolean)
      : [],
    totalBilled,
    totalPaid,
    createdAt: String(raw.createdAt || new Date().toISOString()),
    createdBy: String(raw.createdBy || "Academic Registrar"),
  };
}

export const PortalDataProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { staff, isLiveAuth, claimsVerified } = useAuth();

  // Reference catalogs keep institutional defaults only until live Firestore docs exist
  const [centers, setCenters] = useState<CenterRecord[]>(INITIAL_CENTERS);
  const [courses, setCourses] = useState<CourseRecord[]>(INITIAL_COURSES);
  const [feeStructures, setFeeStructures] = useState<FeeStructureRecord[]>(
    INITIAL_FEE_STRUCTURES
  );
  const [calendarEvents, setCalendarEvents] = useState<CalendarEventRecord[]>(
    INITIAL_CALENDAR_EVENTS
  );
  const [intakeEvents, setIntakeEvents] =
    useState<IntakeEventRecord[]>(INITIAL_INTAKE_EVENTS);

  const [activeCenterFilter, setActiveCenterFilterState] = useState<string>(
    staff.department === "super_admin" ? "all" : staff.centerId
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [isLiveDataLoading, setIsLiveDataLoading] = useState<boolean>(isLiveAuth);

  // Operational records: strictly empty [] when signed into live Firebase Admin (NO fake students/ledgers!)
  const [students, setStudents] = useState<StudentRecord[]>(
    isLiveAuth ? [] : INITIAL_STUDENTS
  );
  const [globalLedgerTxs, setGlobalLedgerTxs] = useState<LedgerTransactionRecord[]>(
    isLiveAuth ? [] : INITIAL_TRANSACTIONS
  );
  const [subcollectionTxsMap, setSubcollectionTxsMap] = useState<
    Record<string, LedgerTransactionRecord[]>
  >({});
  const [openingBalances, setOpeningBalances] = useState<OpeningBalanceRecord[]>(
    isLiveAuth ? [] : INITIAL_OPENING_BALANCES
  );
  const [disputes, setDisputes] = useState<ReceiptDisputeRecord[]>(
    isLiveAuth ? [] : INITIAL_DISPUTES
  );
  const [proformas, setProformas] = useState<ProformaInvoiceRecord[]>(
    isLiveAuth ? [] : INITIAL_PROFORMAS
  );
  const [resultSlips, setResultSlips] = useState<ResultSlipRecord[]>(
    isLiveAuth ? [] : INITIAL_RESULT_SLIPS
  );
  const [examCards, setExamCards] = useState<ExamCardStatusRecord[]>(
    isLiveAuth ? [] : INITIAL_EXAM_CARDS
  );
  const [activations, setActivations] = useState<AccountActivationRecord[]>(
    isLiveAuth ? [] : INITIAL_ACTIVATIONS
  );
  const [hostelRooms, setHostelRooms] = useState<HostelRoomRecord[]>(
    isLiveAuth ? [] : INITIAL_HOSTEL_ROOMS
  );
  const [repairs, setRepairs] = useState<RepairRequestRecord[]>(
    isLiveAuth ? [] : INITIAL_REPAIRS
  );
  const [globalRequests, setGlobalRequests] = useState<StudentRequestRecord[]>(
    isLiveAuth ? [] : INITIAL_STUDENT_REQUESTS
  );
  const [subRequestsMap, setSubRequestsMap] = useState<
    Record<string, StudentRequestRecord[]>
  >({});
  const [clearances, setClearances] = useState<ClearanceStatusRecord[]>(
    isLiveAuth ? [] : INITIAL_CLEARANCES
  );
  const [kanbanItems, setKanbanItems] = useState<KanbanItemRecord[]>(
    isLiveAuth ? [] : INITIAL_KANBAN_ITEMS
  );
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>(
    isLiveAuth ? [] : INITIAL_AUDIT_LOGS
  );
  const [admissionClaims, setAdmissionClaims] = useState<AdmissionClaimRecord[]>(
    isLiveAuth ? [] : INITIAL_ADMISSION_CLAIMS
  );

  // Merge global ledger_entries with real-time per-student transactions subcollections
  const transactions = useMemo(() => {
    const merged: LedgerTransactionRecord[] = [];
    const seenKeys = new Set<string>();

    const addUnique = (tx: LedgerTransactionRecord) => {
      const dedupeKey = `${tx.admissionNo}|${tx.receiptRef}|${tx.type}|${tx.amount}`;
      if (seenKeys.has(tx.id) || (tx.receiptRef && tx.receiptRef !== "--" && seenKeys.has(dedupeKey))) {
        return;
      }
      seenKeys.add(tx.id);
      if (tx.receiptRef && tx.receiptRef !== "--") seenKeys.add(dedupeKey);
      merged.push(tx);
    };

    // Prioritize student subcollection records (they reflect real-time Daraja callbacks & Pending Confirmation status)
    Object.values(subcollectionTxsMap).forEach((list) => list.forEach(addUnique));
    globalLedgerTxs.forEach(addUnique);

    merged.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    return merged;
  }, [globalLedgerTxs, subcollectionTxsMap]);

  // Merge top-level student_requests with live per-student requests subcollections
  const studentRequests = useMemo(() => {
    const byId = new Map<string, StudentRequestRecord>();
    globalRequests.forEach((r) => byId.set(r.id, r));
    Object.values(subRequestsMap).forEach((list) =>
      list.forEach((r) => byId.set(r.id, r))
    );
    return Array.from(byId.values()).sort((a, b) =>
      (b.submittedAt || "").localeCompare(a.submittedAt || "")
    );
  }, [globalRequests, subRequestsMap]);

  // Clear mock seed data immediately whenever transitioning to live Firebase Auth
  useEffect(() => {
    if (isLiveAuth) {
      setStudents([]);
      setGlobalLedgerTxs([]);
      setSubcollectionTxsMap({});
      setOpeningBalances([]);
      setDisputes([]);
      setProformas([]);
      setResultSlips([]);
      setExamCards([]);
      setActivations([]);
      setHostelRooms([]);
      setRepairs([]);
      setGlobalRequests([]);
      setSubRequestsMap({});
      setClearances([]);
      setKanbanItems([]);
      setAuditLogs([]);
      setAdmissionClaims([]);
      setIsLiveDataLoading(true);
    } else {
      setStudents(INITIAL_STUDENTS);
      setGlobalLedgerTxs(INITIAL_TRANSACTIONS);
      setSubcollectionTxsMap({});
      setOpeningBalances(INITIAL_OPENING_BALANCES);
      setDisputes(INITIAL_DISPUTES);
      setProformas(INITIAL_PROFORMAS);
      setResultSlips(INITIAL_RESULT_SLIPS);
      setExamCards(INITIAL_EXAM_CARDS);
      setActivations(INITIAL_ACTIVATIONS);
      setHostelRooms(INITIAL_HOSTEL_ROOMS);
      setRepairs(INITIAL_REPAIRS);
      setGlobalRequests(INITIAL_STUDENT_REQUESTS);
      setSubRequestsMap({});
      setClearances(INITIAL_CLEARANCES);
      setKanbanItems(INITIAL_KANBAN_ITEMS);
      setAuditLogs(INITIAL_AUDIT_LOGS);
      setAdmissionClaims(INITIAL_ADMISSION_CLAIMS);
      setCenters(INITIAL_CENTERS);
      setCourses(INITIAL_COURSES);
      setFeeStructures(INITIAL_FEE_STRUCTURES);
      setCalendarEvents(INITIAL_CALENDAR_EVENTS);
      setIntakeEvents(INITIAL_INTAKE_EVENTS);
      setIsLiveDataLoading(false);
    }
  }, [isLiveAuth]);

  const recordAudit = useCallback(
    (params: {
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
    },
    [staff, isLiveAuth]
  );

  // Sync ALL live Firestore collections strictly replacing state (zero fake seed leakage)
  useEffect(() => {
    if (!isLiveAuth || !claimsVerified) {
      return;
    }

    const canAllCenters = staff.department === "super_admin" || staff.centerId === "all";
    const scopedQuery = (colName: string, maxDocs = 200) =>
      canAllCenters
        ? query(collection(db, colName), limit(maxDocs))
        : query(
            collection(db, colName),
            where("centerId", "==", staff.centerId),
            limit(maxDocs)
          );

    const unsubs: Array<() => void> = [];

    // 1. Students (strict live roster)
    unsubs.push(
      onSnapshot(
        scopedQuery("students", 500),
        (snap) => {
          const liveStudents: StudentRecord[] = snap.docs
            .filter((d) => {
              const data = d.data();
              return Boolean(data.admissionNo || data.admissionNumber);
            })
            .map((d) => mapStudentDoc(d.id, d.data() as Record<string, unknown>));
          setStudents(liveStudents);
          setIsLiveDataLoading(false);
        },
        () => {
          setStudents([]);
          setIsLiveDataLoading(false);
        }
      )
    );

    // 2. Admission Claims (Academics / Super Admin)
    if (staff.department === "academics" || staff.department === "super_admin") {
      unsubs.push(
        onSnapshot(
          scopedQuery("admission_claims", 150),
          (snap) => {
            setAdmissionClaims(
              snap.docs.map((d) => {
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
              })
            );
          },
          () => setAdmissionClaims([])
        )
      );
    }

    // 3. Audit Logs (Super Admin only)
    if (staff.department === "super_admin") {
      unsubs.push(
        onSnapshot(
          query(collection(db, "audit_logs"), orderBy("performedAt", "desc"), limit(200)),
          (snap) => {
            setAuditLogs(
              snap.docs.map((d) => {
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
              })
            );
          },
          () => setAuditLogs([])
        )
      );
    }

    // 4. Ledger entries, opening balances, disputes, proformas
    unsubs.push(
      onSnapshot(
        scopedQuery("ledger_entries", 500),
        (snap) => {
          setGlobalLedgerTxs(
            snap.docs.map((d) => {
              const r = d.data() as Record<string, unknown>;
              return {
                id: d.id,
                receiptRef: String(r.receiptRef || r.reference || d.id),
                accountReference: String(r.accountReference || ""),
                admissionNo: String(r.admissionNo || ""),
                centerId: String(r.centerId || "main_tvet"),
                programType:
                  r.programType === "empowerment_center"
                    ? "empowerment_center"
                    : "tvet_regular",
                type: r.type === "DEBIT" ? "DEBIT" : "CREDIT",
                channel: (r.channel as LedgerTransactionRecord["channel"]) || "M-Pesa STK",
                description: String(r.description || ""),
                amount: Number(r.amount) || 0,
                term: String(r.term || "Term 2 2026"),
                date: String(r.date || new Date().toISOString()),
                postedBy: String(r.postedBy || "System"),
                status: r.status ? String(r.status) : "Successful",
                source: "ledger_entries",
              };
            })
          );
        },
        () => setGlobalLedgerTxs([])
      )
    );

    unsubs.push(
      onSnapshot(
        scopedQuery("opening_balances", 200),
        (snap) => {
          setOpeningBalances(snap.docs.map((d) => ({ ...(d.data() as OpeningBalanceRecord), id: d.id })));
        },
        () => setOpeningBalances([])
      )
    );

    unsubs.push(
      onSnapshot(
        scopedQuery("receipt_disputes", 200),
        (snap) => {
          setDisputes(snap.docs.map((d) => ({ ...(d.data() as ReceiptDisputeRecord), id: d.id })));
        },
        () => setDisputes([])
      )
    );

    unsubs.push(
      onSnapshot(
        scopedQuery("proformas", 200),
        (snap) => {
          setProformas(snap.docs.map((d) => ({ ...(d.data() as ProformaInvoiceRecord), id: d.id })));
        },
        () => setProformas([])
      )
    );

    // 5. Academics records
    unsubs.push(
      onSnapshot(
        scopedQuery("result_slips", 300),
        (snap) => {
          setResultSlips(snap.docs.map((d) => ({ ...(d.data() as ResultSlipRecord), id: d.id })));
        },
        () => setResultSlips([])
      )
    );

    unsubs.push(
      onSnapshot(
        scopedQuery("exam_cards", 300),
        (snap) => {
          setExamCards(snap.docs.map((d) => ({ ...(d.data() as ExamCardStatusRecord), id: d.id })));
        },
        () => setExamCards([])
      )
    );

    // 6. Welfare records
    if (staff.department === "welfare" || staff.department === "super_admin") {
      unsubs.push(
        onSnapshot(
          scopedQuery("activations", 200),
          (snap) => {
            setActivations(snap.docs.map((d) => ({ ...(d.data() as AccountActivationRecord), id: d.id })));
          },
          () => setActivations([])
        )
      );
    }

    unsubs.push(
      onSnapshot(
        scopedQuery("hostel_rooms", 100),
        (snap) => {
          setHostelRooms(snap.docs.map((d) => ({ ...(d.data() as HostelRoomRecord), id: d.id })));
        },
        () => setHostelRooms([])
      )
    );

    unsubs.push(
      onSnapshot(
        scopedQuery("repairs", 200),
        (snap) => {
          setRepairs(snap.docs.map((d) => ({ ...(d.data() as RepairRequestRecord), id: d.id })));
        },
        () => setRepairs([])
      )
    );

    unsubs.push(
      onSnapshot(
        scopedQuery("student_requests", 200),
        (snap) => {
          setGlobalRequests(snap.docs.map((d) => ({ ...(d.data() as StudentRequestRecord), id: d.id })));
        },
        () => setGlobalRequests([])
      )
    );

    unsubs.push(
      onSnapshot(
        scopedQuery("clearances", 200),
        (snap) => {
          setClearances(snap.docs.map((d) => ({ ...(d.data() as ClearanceStatusRecord), id: d.id })));
        },
        () => setClearances([])
      )
    );

    unsubs.push(
      onSnapshot(
        scopedQuery("kanban_items", 200),
        (snap) => {
          setKanbanItems(snap.docs.map((d) => ({ ...(d.data() as KanbanItemRecord), id: d.id })));
        },
        () => setKanbanItems([])
      )
    );

    // 7. Reference catalogs (keep institutional defaults ONLY when Firestore collection is empty or malformed)
    unsubs.push(
      onSnapshot(
        collection(db, "centers"),
        (snap) => {
          if (!snap.empty) {
            const valid = snap.docs
              .map((d) => ({ ...(d.data() as CenterRecord), id: d.id }))
              .filter((c) => typeof c.name === "string" && c.name.trim().length > 0);
            if (valid.length > 0) setCenters(valid);
          }
        },
        () => {}
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, "courses"),
        (snap) => {
          const valid = snap.docs
            .map((d) => ({ ...(d.data() as CourseRecord), id: d.id }))
            .filter((c) => typeof c.name === "string" && c.name.trim().length > 0);
          if (valid.length === 0) {
            setCourses(INITIAL_COURSES);
            return;
          }
          const byName = new Map<string, CourseRecord>();
          INITIAL_COURSES.forEach((c) => byName.set(c.name.trim().toLowerCase(), c));
          valid.forEach((c) => byName.set(c.name.trim().toLowerCase(), c));
          setCourses(Array.from(byName.values()));
        },
        () => {}
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, "fee_structures"),
        (snap) => {
          if (!snap.empty) {
            setFeeStructures(
              snap.docs.map((d) => ({ ...(d.data() as FeeStructureRecord), id: d.id }))
            );
          }
        },
        () => {}
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, "calendar_events"),
        (snap) => {
          if (!snap.empty) {
            setCalendarEvents(
              snap.docs.map((d) => ({ ...(d.data() as CalendarEventRecord), id: d.id }))
            );
          }
        },
        () => {}
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, "intake_events"),
        (snap) => {
          if (!snap.empty) {
            setIntakeEvents(
              snap.docs.map((d) => ({ ...(d.data() as IntakeEventRecord), id: d.id }))
            );
          }
        },
        () => {}
      )
    );

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [isLiveAuth, claimsVerified, staff.department, staff.centerId]);

  // Live bridge: subscribe to each live student's `transactions` (Finance/Super Admin) and `requests` (All Staff)
  const studentIdsKey = useMemo(
    () => students.map((s) => s.docId).sort().join(","),
    [students]
  );

  useEffect(() => {
    if (!isLiveAuth || !claimsVerified || students.length === 0) {
      setSubcollectionTxsMap({});
      setSubRequestsMap({});
      return;
    }

    const canReadTx = staff.department === "finance" || staff.department === "super_admin";
    const unsubs: Array<() => void> = [];

    for (const stu of students) {
      if (canReadTx) {
        const txQuery = query(
          collection(db, "students", stu.docId, "transactions"),
          orderBy("date", "desc"),
          limit(100)
        );
        unsubs.push(
          onSnapshot(
            txQuery,
            (snap) => {
              const prefix = stu.programType === "empowerment_center" ? "CEC" : "TVET";
              const rows: LedgerTransactionRecord[] = snap.docs.map((d) => {
                const r = d.data() as Record<string, unknown>;
                const isDebit = r.type === "DEBIT";
                const rawDesc = String(r.description || "");
                const rawCat = String(r.category || "");
                let channel: LedgerTransactionRecord["channel"] = "M-Pesa STK";
                if (isDebit) channel = "Term Billing";
                else if (rawDesc.toLowerCase().includes("bank")) channel = "Bank Slip";
                else if (rawDesc.toLowerCase().includes("bursary") || rawDesc.toLowerCase().includes("cdf")) channel = "CDF / MCA Bursary";
                else if (rawCat.toLowerCase().includes("opening")) channel = "Opening Balance";
                return {
                  id: `sub-${stu.docId}-${d.id}`,
                  receiptRef: String(r.reference || r.receiptRef || d.id),
                  accountReference: `${prefix}-${stu.admissionNo}`,
                  admissionNo: stu.admissionNo,
                  centerId: stu.centerId,
                  programType: stu.programType,
                  type: isDebit ? "DEBIT" : "CREDIT",
                  channel,
                  description: rawDesc || `${rawCat || "Fee"} transaction`,
                  amount: Number(r.amount) || 0,
                  term: String(r.term || stu.term),
                  date: String(r.date || new Date().toISOString()),
                  postedBy: String(r.postedBy || (isDebit ? "System Billing" : "Student Portal / M-Pesa")),
                  status: String(r.status || (isDebit ? "Billed" : "Successful")),
                  studentDocId: stu.docId,
                  source: "student_subcollection",
                };
              });
              setSubcollectionTxsMap((prev) => ({ ...prev, [stu.docId]: rows }));
            },
            () => {}
          )
        );
      }

      const reqQuery = query(
        collection(db, "students", stu.docId, "requests"),
        orderBy("createdAt", "desc"),
        limit(50)
      );
      unsubs.push(
        onSnapshot(
          reqQuery,
          (snap) => {
            const rows: StudentRequestRecord[] = snap.docs.map((d) => {
              const r = d.data() as Record<string, unknown>;
              const rawStatus = String(r.status || "Pending");
              const normalizedStatus: StudentRequestRecord["status"] =
                rawStatus === "Approved"
                  ? "Approved"
                  : rawStatus === "Rejected"
                  ? "Rejected"
                  : "Pending";
              return {
                id: `${stu.docId}__${d.id}`,
                requestRef: `SRQ-${d.id.slice(0, 6).toUpperCase()}`,
                centerId: stu.centerId,
                admissionNo: stu.admissionNo,
                studentName: stu.fullName,
                category: String(r.requestType || r.category || "Student Request"),
                details: String(r.reason || r.details || ""),
                effectiveTerm: r.effectiveTerm ? String(r.effectiveTerm) : undefined,
                status: normalizedStatus,
                staffReply: r.staffReply ? String(r.staffReply) : undefined,
                submittedAt: String(r.createdAt || new Date().toISOString()),
                studentDocId: stu.docId,
                attachmentUrl: r.attachmentUrl ? String(r.attachmentUrl) : undefined,
                attachmentDataUrl: r.attachmentDataUrl ? String(r.attachmentDataUrl) : undefined,
                attachmentName: r.attachmentName ? String(r.attachmentName) : undefined,
                attachmentType: r.attachmentType ? String(r.attachmentType) : undefined,
                attachmentSize: typeof r.attachmentSize === "number" ? r.attachmentSize : undefined,
              };
            });
            setSubRequestsMap((prev) => ({ ...prev, [stu.docId]: rows }));
          },
          () => {}
        )
      );
    }

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [isLiveAuth, claimsVerified, staff.department, studentIdsKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sync center filter whenever staff role/center changes
  useEffect(() => {
    if (staff.department === "super_admin" || staff.centerId === "all") {
      setActiveCenterFilterState("all");
    } else {
      setActiveCenterFilterState(staff.centerId);
    }
  }, [staff.department, staff.centerId]);

  const setActiveCenterFilter = (centerId: string) => {
    if (staff.department !== "super_admin" && staff.centerId !== "all") return;
    setActiveCenterFilterState(centerId);
  };

  const activeCenterObj = useMemo(() => {
    if (activeCenterFilter === "all") return null;
    return centers.find((c) => c.id === activeCenterFilter) || null;
  }, [centers, activeCenterFilter]);

  const canAccessCenter = useCallback(
    (centerId: string): boolean => {
      if (activeCenterFilter === "all") return true;
      return centerId === activeCenterFilter;
    },
    [activeCenterFilter]
  );

  // Write permission check based on verified staff claims (independent of top-bar view filter)
  const canWriteCenter = useCallback(
    (centerId: string): boolean => {
      if (staff.department === "super_admin" || staff.centerId === "all") {
        return true;
      }
      return centerId === staff.centerId;
    },
    [staff.department, staff.centerId]
  );

  const getStudentBalance = useCallback(
    (admissionNo: string): StudentBalanceSummary => {
      const stu = students.find((s) => s.admissionNo === admissionNo);
      const stuTxs = transactions.filter(
        (t) =>
          t.admissionNo === admissionNo &&
          t.status !== "Failed" &&
          t.status !== "Rejected" &&
          t.status !== "Pending Confirmation"
      );

      let totalBilled = stuTxs
        .filter((t) => t.type === "DEBIT")
        .reduce((s, t) => s + t.amount, 0);
      let totalPaid = stuTxs
        .filter((t) => t.type === "CREDIT")
        .reduce((s, t) => s + t.amount, 0);

      // Fall back to authoritative Firestore summary fields if transactions aren't loaded for this role
      if (stu && stuTxs.length === 0) {
        totalBilled = Number(stu.totalBilled) || 0;
        totalPaid = Number(stu.totalPaid) || 0;
      }

      const currentBalance = totalBilled - totalPaid;
      const paidPct =
        totalBilled > 0
          ? Math.min(100, Math.round((totalPaid / totalBilled) * 100))
          : 0;
      const hasUnits = Boolean(stu && stu.registeredUnits.length > 0);
      const clearedForExams = totalBilled > 0 && paidPct >= 75 && hasUnits;
      return { totalBilled, totalPaid, currentBalance, paidPct, clearedForExams };
    },
    [transactions, students]
  );

  // Guardrail 1: Academics / Super Admin creates pre-approved student WITH automatic term fee allocation
  const createStudentProfile: PortalDataContextValue["createStudentProfile"] = async (
    input
  ) => {
    if (staff.department !== "academics" && staff.department !== "super_admin") {
      return {
        ok: false,
        error: "Guardrail 1: Only Academics or Super Admin can pre-register student profiles.",
      };
    }
    if (!canWriteCenter(input.centerId)) {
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
    const fee = resolveCourseFeeAssessment(
      input.course,
      input.centerId,
      input.level,
      feeStructures
    );
    const nowIso = new Date().toISOString();
    const invRef = `INV-${nowIso.slice(0, 4)}-${docId.slice(-5).replace(/[^A-Z0-9]/g, "0")}`;
    const prefix = input.programType === "empowerment_center" ? "CEC" : "TVET";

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
      totalBilled: fee.total,
      totalPaid: 0,
      createdAt: nowIso,
      createdBy: staff.name,
    };

    if (isLiveAuth) {
      try {
        await setDoc(doc(db, "students", docId), {
          ...record,
          admissionNumber: record.admissionNo,
          programme: record.course,
          currentStage: record.term,
          totalBilled: fee.total,
          totalPaid: 0,
          feeBalance: fee.total,
        });

        // Write initial Term Billing DEBIT so Student Fee Statement & Admin Ledger stay in sync
        const billTxId = `bill-${docId}-${Date.now()}`;
        await setDoc(doc(db, "students", docId, "transactions", billTxId), {
          date: nowIso,
          reference: invRef,
          description: `${record.term} Tuition & Statutory Fees — ${record.course}`,
          category: "TermBilling",
          type: "DEBIT",
          amount: fee.total,
          status: "Billed",
          term: record.term,
          postedBy: staff.name,
        }).catch((err) => {
          console.warn("Student subcollection TermBilling write failed:", err);
        });

        await setDoc(doc(db, "ledger_entries", billTxId), {
          id: billTxId,
          receiptRef: invRef,
          accountReference: `${prefix}-${record.admissionNo}`,
          admissionNo: record.admissionNo,
          centerId: record.centerId,
          programType: record.programType,
          type: "DEBIT",
          channel: "Term Billing",
          description: `${record.term} Tuition & Statutory Fees — ${record.course}`,
          amount: fee.total,
          term: record.term,
          date: nowIso,
          postedBy: staff.name,
          status: "Billed",
        }).catch((err) => {
          console.warn("Global ledger TermBilling write failed:", err);
        });
      } catch (err) {
        return {
          ok: false,
          error: formatErr(err, "Could not save pre-registered student to Firestore."),
        };
      }
    } else {
      setStudents((prev) => [record, ...prev]);
      setGlobalLedgerTxs((prev) => [
        {
          id: `bill-${Date.now()}`,
          receiptRef: invRef,
          accountReference: `${prefix}-${record.admissionNo}`,
          admissionNo: record.admissionNo,
          centerId: record.centerId,
          programType: record.programType,
          type: "DEBIT",
          channel: "Term Billing",
          description: `${record.term} Tuition & Statutory Fees — ${record.course}`,
          amount: fee.total,
          term: record.term,
          date: nowIso,
          postedBy: staff.name,
          status: "Billed",
        },
        ...prev,
      ]);
    }

    recordAudit({
      actionType: "STUDENT_CREATE",
      targetCollection: "students",
      targetDocId: docId,
      admissionNo: parsed.admissionNo,
      centerId: record.centerId,
      summary: `Pre-registered ${parsed.admissionNo} (${record.fullName}) · Auto-billed Ksh. ${fee.total.toLocaleString()}`,
      afterSnapshot: {
        admissionNo: parsed.admissionNo,
        centerId: record.centerId,
        totalBilled: fee.total,
        expectedGmail: cleanExpectedGmail || null,
      },
    });
    return { ok: true, billedAmount: fee.total };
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
    const newRecords: Array<{ record: StudentRecord; feeTotal: number }> = [];
    const seen = new Set(students.map((s) => s.docId));

    for (const r of rows) {
      const cleanAdm = r.admissionNo.trim().toUpperCase();
      if (!isValidStructuredAdmissionNo(cleanAdm) || !canWriteCenter(r.centerId)) {
        continue;
      }
      const parsed = parseStructuredAdmissionNo(cleanAdm);
      const docId = parsed.docId || normalizeAdmissionDocId(cleanAdm);
      if (seen.has(docId)) continue;
      seen.add(docId);

      const fee = resolveCourseFeeAssessment(r.course, r.centerId, r.level, feeStructures);
      newRecords.push({
        feeTotal: fee.total,
        record: {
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
          totalBilled: fee.total,
          totalPaid: 0,
          createdAt: now,
          createdBy: staff.name,
        },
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
        newRecords.forEach(({ record: rec, feeTotal }) => {
          batch.set(doc(db, "students", rec.docId), {
            ...rec,
            admissionNumber: rec.admissionNo,
            programme: rec.course,
            currentStage: rec.term,
            totalBilled: feeTotal,
            totalPaid: 0,
            feeBalance: feeTotal,
          });
        });
        await batch.commit();

        // Best-effort initial TermBilling transactions
        await Promise.all(
          newRecords.map(({ record: rec, feeTotal }) => {
            const billTxId = `bill-${rec.docId}-${Date.now()}`;
            const invRef = `INV-${now.slice(0, 4)}-${rec.docId.slice(-5).replace(/[^A-Z0-9]/g, "0")}`;
            const prefix = rec.programType === "empowerment_center" ? "CEC" : "TVET";
            return Promise.all([
              setDoc(doc(db, "students", rec.docId, "transactions", billTxId), {
                date: now,
                reference: invRef,
                description: `${rec.term} Tuition & Statutory Fees — ${rec.course}`,
                category: "TermBilling",
                type: "DEBIT",
                amount: feeTotal,
                status: "Billed",
                term: rec.term,
                postedBy: staff.name,
              }).catch(() => {}),
              setDoc(doc(db, "ledger_entries", billTxId), {
                id: billTxId,
                receiptRef: invRef,
                accountReference: `${prefix}-${rec.admissionNo}`,
                admissionNo: rec.admissionNo,
                centerId: rec.centerId,
                programType: rec.programType,
                type: "DEBIT",
                channel: "Term Billing",
                description: `${rec.term} Tuition & Statutory Fees — ${rec.course}`,
                amount: feeTotal,
                term: rec.term,
                date: now,
                postedBy: staff.name,
                status: "Billed",
              }).catch(() => {}),
            ]);
          })
        );
      } catch (err) {
        return {
          ok: false,
          count: 0,
          error: formatErr(err, "Failed to commit batch CSV import."),
        };
      }
    } else {
      setStudents((prev) => [...newRecords.map((x) => x.record), ...prev]);
    }

    recordAudit({
      actionType: "STUDENT_CSV_IMPORT",
      targetCollection: "students",
      targetDocId: `batch-${Date.now()}`,
      centerId: newRecords[0].record.centerId,
      summary: `Pre-registered ${newRecords.length} student record(s) via CSV roster with automatic fee billing`,
      afterSnapshot: {
        count: newRecords.length,
        sampleAdmissions: newRecords.slice(0, 5).map((r) => r.record.admissionNo),
      },
    });
    return { ok: true, count: newRecords.length };
  };

  // Manual 1-click term fee billing for existing pre-registered students with totalBilled === 0
  const billStudentTermFee: PortalDataContextValue["billStudentTermFee"] = async (
    admissionNo
  ) => {
    const stu = students.find((s) => s.admissionNo === admissionNo);
    if (!stu) return { ok: false, error: "Student not found in roster." };

    const fee = resolveCourseFeeAssessment(stu.course, stu.centerId, stu.level, feeStructures);
    const nowIso = new Date().toISOString();
    const billTxId = `bill-${stu.docId}-${Date.now()}`;
    const invRef = `INV-${nowIso.slice(0, 4)}-${Date.now().toString().slice(-5)}`;
    const prefix = stu.programType === "empowerment_center" ? "CEC" : "TVET";

    if (isLiveAuth) {
      try {
        const currentBilled = Number(stu.totalBilled) || 0;
        const currentPaid = Number(stu.totalPaid) || 0;
        const newBilled = currentBilled + fee.total;
        await updateDoc(doc(db, "students", stu.docId), {
          totalBilled: newBilled,
          feeBalance: newBilled - currentPaid,
        });
        await setDoc(doc(db, "students", stu.docId, "transactions", billTxId), {
          date: nowIso,
          reference: invRef,
          description: `${stu.term} Tuition & Statutory Fees — ${stu.course}`,
          category: "TermBilling",
          type: "DEBIT",
          amount: fee.total,
          status: "Billed",
          term: stu.term,
          postedBy: staff.name,
        });
        await setDoc(doc(db, "ledger_entries", billTxId), {
          id: billTxId,
          receiptRef: invRef,
          accountReference: `${prefix}-${stu.admissionNo}`,
          admissionNo: stu.admissionNo,
          centerId: stu.centerId,
          programType: stu.programType,
          type: "DEBIT",
          channel: "Term Billing",
          description: `${stu.term} Tuition & Statutory Fees — ${stu.course}`,
          amount: fee.total,
          term: stu.term,
          date: nowIso,
          postedBy: staff.name,
          status: "Billed",
        });
      } catch (err) {
        return { ok: false, error: formatErr(err, "Could not bill student term fee.") };
      }
    } else {
      setStudents((prev) =>
        prev.map((s) =>
          s.docId === stu.docId
            ? { ...s, totalBilled: (Number(s.totalBilled) || 0) + fee.total }
            : s
        )
      );
      setGlobalLedgerTxs((prev) => [
        {
          id: billTxId,
          receiptRef: invRef,
          accountReference: `${prefix}-${stu.admissionNo}`,
          admissionNo: stu.admissionNo,
          centerId: stu.centerId,
          programType: stu.programType,
          type: "DEBIT",
          channel: "Term Billing",
          description: `${stu.term} Tuition & Statutory Fees — ${stu.course}`,
          amount: fee.total,
          term: stu.term,
          date: nowIso,
          postedBy: staff.name,
          status: "Billed",
        },
        ...prev,
      ]);
    }

    return { ok: true, amount: fee.total };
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

    if (
      decision === "Approved" &&
      targetStudent?.accountClaimed &&
      targetStudent.claimedUid !== targetClaim.uid
    ) {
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
        return {
          ok: false,
          error: formatErr(err, "Failed to update admission claim in Firestore."),
        };
      }
    } else {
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
    }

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
          : `Rejected mismatched Gmail (${targetClaim.email}) for admission ${targetClaim.admissionNo}`,
    });

    return { ok: true };
  };

  const saveCourse = (course: CourseRecord) => {
    setCourses((prev) => {
      const exists = prev.some((c) => c.id === course.id);
      return exists ? prev.map((c) => (c.id === course.id ? course : c)) : [course, ...prev];
    });
    if (isLiveAuth) {
      void setDoc(doc(db, "courses", course.id), course).catch((err) =>
        console.error("Failed to save course:", err)
      );
    }
  };

  const updateStudentUnits = (admissionNo: string, units: string[]) => {
    const stu = students.find((s) => s.admissionNo === admissionNo);
    setStudents((prev) =>
      prev.map((s) =>
        s.admissionNo === admissionNo ? { ...s, registeredUnits: units } : s
      )
    );
    if (isLiveAuth && stu) {
      void updateDoc(doc(db, "students", stu.docId), { registeredUnits: units }).catch(
        (err) => console.error("Failed to update units:", err)
      );
    }
  };

  const updateStudentCourse: PortalDataContextValue["updateStudentCourse"] = async (
    admissionNo,
    courseName
  ) => {
    if (staff.department !== "academics" && staff.department !== "super_admin") {
      return {
        ok: false,
        error: "Only Academics or Super Admin can assign or change courses.",
      };
    }
    const stu = students.find((s) => s.admissionNo === admissionNo);
    if (!stu) return { ok: false, error: "Student not found in roster." };
    if (!canWriteCenter(stu.centerId)) {
      return {
        ok: false,
        error: `Branch isolation: Center ${stu.centerId} is outside your assigned scope.`,
      };
    }
    const matchedCourse = courses.find((c) => c.name === courseName);
    if (!matchedCourse) {
      return { ok: false, error: "Selected course was not found in the catalog." };
    }

    const fee = resolveCourseFeeAssessment(
      matchedCourse.name,
      stu.centerId,
      matchedCourse.level,
      feeStructures
    );
    const totalPaid = Number(stu.totalPaid) || 0;
    const shouldUpdateFee = totalPaid === 0 || staff.department === "super_admin";
    const nextUnits = matchedCourse.units.map((u) => u.code);
    const nowIso = new Date().toISOString();
    const invRef = `INV-${nowIso.slice(0, 4)}-${Date.now().toString().slice(-5)}`;
    const billTxId = `bill-crs-${stu.docId}-${Date.now()}`;
    const prefix = stu.programType === "empowerment_center" ? "CEC" : "TVET";

    const updatePayload: Record<string, unknown> = {
      course: matchedCourse.name,
      programme: matchedCourse.name,
      level: matchedCourse.level,
      examBody: matchedCourse.examBody,
      registeredUnits: nextUnits,
    };

    if (shouldUpdateFee) {
      updatePayload.totalBilled = fee.total;
      updatePayload.feeBalance = Math.max(0, fee.total - totalPaid);
    }

    if (isLiveAuth) {
      try {
        await updateDoc(doc(db, "students", stu.docId), updatePayload);
        if (shouldUpdateFee) {
          await setDoc(doc(db, "students", stu.docId, "transactions", billTxId), {
            date: nowIso,
            reference: invRef,
            description: `${stu.term} Tuition & Statutory Fees — ${matchedCourse.name}`,
            category: "TermBilling",
            type: "DEBIT",
            amount: fee.total,
            status: "Billed",
            term: stu.term,
            postedBy: staff.name,
          }).catch((err) => console.warn("Subcollection billing write warning:", err));

          await setDoc(doc(db, "ledger_entries", billTxId), {
            id: billTxId,
            receiptRef: invRef,
            accountReference: `${prefix}-${stu.admissionNo}`,
            admissionNo: stu.admissionNo,
            centerId: stu.centerId,
            programType: stu.programType,
            type: "DEBIT",
            channel: "Term Billing",
            description: `${stu.term} Tuition & Statutory Fees — ${matchedCourse.name}`,
            amount: fee.total,
            term: stu.term,
            date: nowIso,
            postedBy: staff.name,
            status: "Billed",
          }).catch((err) => console.warn("Global ledger billing write warning:", err));
        }
      } catch (err) {
        return {
          ok: false,
          error: formatErr(err, "Could not update student course."),
        };
      }
    } else {
      setStudents((prev) =>
        prev.map((s) =>
          s.docId === stu.docId
            ? {
                ...s,
                course: matchedCourse.name,
                level: matchedCourse.level,
                examBody: matchedCourse.examBody,
                registeredUnits: nextUnits,
                ...(shouldUpdateFee ? { totalBilled: fee.total } : {}),
              }
            : s
        )
      );
      if (shouldUpdateFee) {
        setGlobalLedgerTxs((prev) => [
          {
            id: billTxId,
            receiptRef: invRef,
            accountReference: `${prefix}-${stu.admissionNo}`,
            admissionNo: stu.admissionNo,
            centerId: stu.centerId,
            programType: stu.programType,
            type: "DEBIT",
            channel: "Term Billing",
            description: `${stu.term} Tuition & Statutory Fees — ${matchedCourse.name}`,
            amount: fee.total,
            term: stu.term,
            date: nowIso,
            postedBy: staff.name,
            status: "Billed",
          },
          ...prev,
        ]);
      }
    }

    return {
      ok: true,
      billedAmount: shouldUpdateFee ? fee.total : undefined,
      feeUpdated: shouldUpdateFee,
    };
  };

  const saveResultSlip = (slip: ResultSlipRecord) => {
    setResultSlips((prev) => {
      const exists = prev.some((r) => r.id === slip.id);
      return exists ? prev.map((r) => (r.id === slip.id ? slip : r)) : [slip, ...prev];
    });
    if (isLiveAuth) {
      void setDoc(doc(db, "result_slips", slip.id), slip).catch((err) =>
        console.error("Failed to save result slip:", err)
      );
      const stu = students.find((s) => s.admissionNo === slip.admissionNo);
      if (stu) {
        const termSlug = slip.term.replace(/\s+/g, "_");
        void setDoc(doc(db, "students", stu.docId, "results", termSlug), {
          termId: slip.term,
          status: slip.status,
          units: slip.unitScores.map((u) => ({
            code: u.unitCode,
            title: u.unitTitle,
            score: u.score,
            grade: u.grade,
            remarks: u.remark,
          })),
          overallRemark: slip.status === "Published" ? "Released by Registrar" : "Draft",
          publishedAt: slip.status === "Published" ? new Date().toISOString() : null,
        }).catch(() => {});
      }
    }
    recordAudit({
      actionType: "GRADE_SAVE",
      targetCollection: "result_slips",
      targetDocId: slip.id,
      admissionNo: slip.admissionNo,
      centerId: slip.centerId,
      summary: `${slip.status === "Published" ? "Published" : "Saved draft"} result slip (${slip.term}) for ${slip.admissionNo}`,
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
    const cardId = existingCard?.id || `ec-${stu.docId}`;
    const updatedCard: ExamCardStatusRecord = {
      id: cardId,
      admissionNo,
      centerId: stu.centerId,
      term: stu.term,
      examSeries: `${stu.examBody} 2026`,
      issued,
      overrideReason: overrideReason ?? existingCard?.overrideReason,
      issuedBy: staff.name,
      issuedAt: new Date().toISOString(),
    };

    setExamCards((prev) => {
      const exists = prev.some((e) => e.admissionNo === admissionNo);
      return exists
        ? prev.map((e) => (e.admissionNo === admissionNo ? updatedCard : e))
        : [updatedCard, ...prev];
    });

    if (isLiveAuth) {
      void setDoc(doc(db, "exam_cards", cardId), updatedCard).catch((err) =>
        console.error("Failed to save exam card:", err)
      );
      if (staff.department === "super_admin") {
        void updateDoc(doc(db, "students", stu.docId), {
          examCardApproved: issued,
        }).catch(() => {});
      }
    }

    recordAudit({
      actionType: "EXAM_CARD_TOGGLE",
      targetCollection: "exam_cards",
      targetDocId: cardId,
      admissionNo,
      centerId: stu.centerId,
      summary: `${issued ? "Issued" : "Withheld"} ${stu.examBody} exam card for ${stu.fullName}`,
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
      status: tx.type === "DEBIT" ? "Billed" : "Successful",
    };

    if (isLiveAuth) {
      void setDoc(doc(db, "ledger_entries", created.id), created).catch((err) =>
        console.error("Failed writing ledger_entries:", err)
      );
      // Mirror directly into the Student Portal subcollection & update authoritative balance!
      void setDoc(doc(db, "students", stu.docId, "transactions", created.id), {
        date: created.date,
        reference: created.receiptRef,
        description: created.description,
        category: created.channel,
        type: created.type,
        amount: created.amount,
        status: created.status,
        term: created.term,
        postedBy: created.postedBy,
      }).catch((err) => console.error("Failed writing student transaction:", err));

      const balUpdate =
        created.type === "CREDIT"
          ? { totalPaid: increment(created.amount), feeBalance: increment(-created.amount) }
          : { totalBilled: increment(created.amount), feeBalance: increment(created.amount) };
      void updateDoc(doc(db, "students", stu.docId), balUpdate).catch((err) =>
        console.error("Failed updating student balance:", err)
      );
    } else {
      setGlobalLedgerTxs((prev) => [created, ...prev]);
    }

    recordAudit({
      actionType: "MANUAL_PAYMENT_POST",
      targetCollection: "ledger_entries",
      targetDocId: created.id,
      admissionNo: created.admissionNo,
      centerId: created.centerId,
      summary: `Posted ${created.channel} ${created.type} Ksh. ${created.amount.toLocaleString()} (Ref ${created.receiptRef})`,
    });
    return { ok: true };
  };

  const confirmStudentTransaction: PortalDataContextValue["confirmStudentTransaction"] = async (
    tx,
    decision
  ) => {
    if (staff.department !== "finance" && staff.department !== "super_admin") {
      return { ok: false, error: "Only Finance or Super Admin can verify manual payments." };
    }
    if (!tx.studentDocId || !tx.id.startsWith(`sub-${tx.studentDocId}-`)) {
      return { ok: false, error: "Transaction is not a pending student submission." };
    }
    const rawTxId = tx.id.replace(`sub-${tx.studentDocId}-`, "");

    if (isLiveAuth) {
      try {
        await updateDoc(doc(db, "students", tx.studentDocId, "transactions", rawTxId), {
          status: decision,
          verifiedBy: staff.name,
          verifiedAt: new Date().toISOString(),
        });
        if (decision === "Successful") {
          await updateDoc(doc(db, "students", tx.studentDocId), {
            totalPaid: increment(tx.amount),
            feeBalance: increment(-tx.amount),
          });
        }
      } catch (err) {
        return { ok: false, error: formatErr(err, "Could not update payment status.") };
      }
    }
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
    const prefix = stu.programType === "empowerment_center" ? "CEC" : "TVET";
    const isDebit = entry.balanceType === "Arrears (Debit)";
    const ledgerEntry: LedgerTransactionRecord = {
      id: `tx-ob-${Date.now()}`,
      receiptRef: entry.referenceBookNo,
      accountReference: `${prefix}-${stu.admissionNo}`,
      admissionNo: stu.admissionNo,
      centerId: stu.centerId,
      programType: stu.programType,
      type: isDebit ? "DEBIT" : "CREDIT",
      channel: "Opening Balance",
      description: `Migrated Opening Balance (${entry.referenceBookNo}) — ${entry.notes}`,
      amount: entry.amount,
      term: stu.term,
      date: new Date().toISOString(),
      postedBy: staff.name,
      status: isDebit ? "Billed" : "Successful",
    };

    if (isLiveAuth) {
      void setDoc(doc(db, "opening_balances", ob.id), ob).catch(() => {});
      void setDoc(doc(db, "ledger_entries", ledgerEntry.id), ledgerEntry).catch(() => {});
      void setDoc(doc(db, "students", stu.docId, "transactions", ledgerEntry.id), {
        date: ledgerEntry.date,
        reference: ledgerEntry.receiptRef,
        description: ledgerEntry.description,
        category: "Opening Balance",
        type: ledgerEntry.type,
        amount: ledgerEntry.amount,
        status: ledgerEntry.status,
      }).catch(() => {});
      void updateDoc(
        doc(db, "students", stu.docId),
        isDebit
          ? { totalBilled: increment(entry.amount), feeBalance: increment(entry.amount) }
          : { totalPaid: increment(entry.amount), feeBalance: increment(-entry.amount) }
      ).catch(() => {});
    } else {
      setOpeningBalances((prev) => [ob, ...prev]);
      setGlobalLedgerTxs((prev) => [ledgerEntry, ...prev]);
    }

    recordAudit({
      actionType: "OPENING_BALANCE_POST",
      targetCollection: "opening_balances",
      targetDocId: ob.id,
      admissionNo: stu.admissionNo,
      centerId: stu.centerId,
      summary: `Posted ${entry.balanceType} opening balance Ksh. ${entry.amount.toLocaleString()} (Book Ref ${entry.referenceBookNo})`,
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
    const nowIso = new Date().toISOString();

    if (isLiveAuth) {
      void updateDoc(doc(db, "receipt_disputes", disputeId), {
        status: decision,
        resolutionNote,
        resolvedBy: staff.name,
        resolvedAt: nowIso,
      }).catch(() => {});
    } else {
      setDisputes((prev) =>
        prev.map((d) =>
          d.id === disputeId
            ? { ...d, status: decision, resolutionNote, resolvedBy: staff.name, resolvedAt: nowIso }
            : d
        )
      );
    }

    if (decision === "Approved") {
      const stu = students.find((s) => s.admissionNo === target.admissionNo);
      if (stu) {
        postTransaction({
          receiptRef: target.physicalReceiptNo,
          accountReference: `${stu.programType === "empowerment_center" ? "CEC" : "TVET"}-${stu.admissionNo}`,
          admissionNo: stu.admissionNo,
          centerId: stu.centerId,
          programType: stu.programType,
          type: "CREDIT",
          channel: "Dispute Adjustment",
          description: `Approved Receipt Dispute ${target.disputeRef} (${target.physicalReceiptNo})`,
          amount: target.claimedAmount,
          term: stu.term,
        });
      }
    }
  };

  const saveFeeStructure = (fs: FeeStructureRecord) => {
    setFeeStructures((prev) => {
      const exists = prev.some((f) => f.id === fs.id);
      return exists ? prev.map((f) => (f.id === fs.id ? fs : f)) : [fs, ...prev];
    });
    if (isLiveAuth) {
      void setDoc(doc(db, "fee_structures", fs.id), fs).catch(() => {});
    }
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
    if (isLiveAuth) {
      void setDoc(doc(db, "proformas", item.id), item).catch(() => {});
    } else {
      setProformas((prev) => [item, ...prev]);
    }
  };

  const reviewActivation: PortalDataContextValue["reviewActivation"] = (
    activationId,
    decision,
    note
  ) => {
    const target = activations.find((a) => a.id === activationId);
    if (!target) return;

    if (isLiveAuth) {
      void updateDoc(doc(db, "activations", activationId), {
        status: decision,
        reviewedBy: staff.name,
        reviewerNote: note || "",
      }).catch(() => {});
      const stu = students.find((s) => s.admissionNo === target.admissionNo);
      if (decision === "Approved" && stu) {
        void updateDoc(doc(db, "students", stu.docId), {
          accountActivated: true,
        }).catch(() => {});
      }
    } else {
      setActivations((prev) =>
        prev.map((a) =>
          a.id === activationId
            ? { ...a, status: decision, reviewedBy: staff.name, reviewerNote: note }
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
    }
  };

  const addHostelRoom: PortalDataContextValue["addHostelRoom"] = (room) => {
    const created: HostelRoomRecord = {
      ...room,
      id: `rm-${Date.now()}`,
      occupants: [],
    };
    if (isLiveAuth) {
      void setDoc(doc(db, "hostel_rooms", created.id), created).catch(() => {});
    } else {
      setHostelRooms((prev) => [created, ...prev]);
    }
    return { ok: true };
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
    if (!room) return { ok: false, error: "Select or create a hostel room first." };
    if (room.occupants.length >= room.capacity) {
      return { ok: false, error: `Room ${room.roomNumber} is full.` };
    }
    if (room.occupants.some((o) => o.admissionNo === admissionNo)) {
      return { ok: false, error: "Student is already assigned to this room." };
    }
    const nextOccupants = [
      ...room.occupants,
      { admissionNo: stu.admissionNo, studentName: stu.fullName, bedLabel },
    ];
    if (isLiveAuth) {
      void updateDoc(doc(db, "hostel_rooms", roomId), { occupants: nextOccupants }).catch(() => {});
    } else {
      setHostelRooms((prev) =>
        prev.map((r) => (r.id === roomId ? { ...r, occupants: nextOccupants } : r))
      );
    }
    return { ok: true };
  };

  const removeHostelOccupant = (roomId: string, admissionNo: string) => {
    const room = hostelRooms.find((r) => r.id === roomId);
    if (!room) return;
    const nextOccupants = room.occupants.filter((o) => o.admissionNo !== admissionNo);
    if (isLiveAuth) {
      void updateDoc(doc(db, "hostel_rooms", roomId), { occupants: nextOccupants }).catch(() => {});
    } else {
      setHostelRooms((prev) =>
        prev.map((r) => (r.id === roomId ? { ...r, occupants: nextOccupants } : r))
      );
    }
  };

  const updateRepairTicket = (
    id: string,
    status: RepairRequestRecord["status"],
    assignedTo?: string
  ) => {
    const existing = repairs.find((t) => t.id === id);
    if (isLiveAuth) {
      void updateDoc(doc(db, "repairs", id), {
        status,
        assignedTo: assignedTo ?? existing?.assignedTo ?? "",
      }).catch(() => {});
    } else {
      setRepairs((prev) =>
        prev.map((t) =>
          t.id === id ? { ...t, status, assignedTo: assignedTo ?? t.assignedTo } : t
        )
      );
    }
  };

  const respondStudentRequest = (
    id: string,
    status: "Approved" | "Rejected",
    reply: string
  ) => {
    const req = studentRequests.find((r) => r.id === id);
    if (isLiveAuth && req) {
      if (req.studentDocId && id.startsWith(`${req.studentDocId}__`)) {
        const rawReqId = id.slice(req.studentDocId.length + 2);
        void updateDoc(doc(db, "students", req.studentDocId, "requests", rawReqId), {
          status,
          staffReply: reply,
          reviewedBy: staff.name,
          reviewedAt: new Date().toISOString(),
        }).catch(() => {});
      } else {
        void updateDoc(doc(db, "student_requests", id), {
          status,
          staffReply: reply,
        }).catch(() => {});
      }
    } else {
      setGlobalRequests((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status, staffReply: reply } : r))
      );
    }
  };

  const updateClearanceSignOff = (
    id: string,
    dept: "academics" | "finance" | "welfare" | "workshop",
    nextState: "Cleared" | "Pending" | "Hold"
  ) => {
    const nowIso = new Date().toISOString();
    if (isLiveAuth) {
      void updateDoc(doc(db, "clearances", id), {
        [dept]: nextState,
        updatedAt: nowIso,
      }).catch(() => {});
    } else {
      setClearances((prev) =>
        prev.map((c) => (c.id === id ? { ...c, [dept]: nextState, updatedAt: nowIso } : c))
      );
    }
  };

  const toggleCenterService = (
    centerId: string,
    service: CenterRecord["allowedServices"][number]
  ) => {
    const target = centers.find((c) => c.id === centerId);
    if (!target) return;
    const has = target.allowedServices.includes(service);
    const nextServices = has
      ? target.allowedServices.filter((s) => s !== service)
      : [...target.allowedServices, service];
    setCenters((prev) =>
      prev.map((c) => (c.id === centerId ? { ...c, allowedServices: nextServices } : c))
    );
    if (isLiveAuth) {
      void setDoc(doc(db, "centers", centerId), { ...target, allowedServices: nextServices }).catch(() => {});
    }
  };

  const addCenter = (center: Omit<CenterRecord, "active">) => {
    const created = { ...center, active: true };
    setCenters((prev) => [...prev, created]);
    if (isLiveAuth) {
      void setDoc(doc(db, "centers", created.id), created).catch(() => {});
    }
  };

  const addCalendarEvent = (evt: Omit<CalendarEventRecord, "id">) => {
    const created = { ...evt, id: `cal-${Date.now()}` };
    setCalendarEvents((prev) => [created, ...prev]);
    if (isLiveAuth) {
      void setDoc(doc(db, "calendar_events", created.id), created).catch(() => {});
    }
  };

  const addIntakeEvent = (evt: Omit<IntakeEventRecord, "id">) => {
    const created = { ...evt, id: `evt-${Date.now()}` };
    setIntakeEvents((prev) => [created, ...prev]);
    if (isLiveAuth) {
      void setDoc(doc(db, "intake_events", created.id), created).catch(() => {});
    }
  };

  const moveKanbanItem = (id: string, column: KanbanItemRecord["column"]) => {
    const updatedAt = new Date().toISOString().slice(0, 10);
    if (isLiveAuth) {
      void updateDoc(doc(db, "kanban_items", id), { column, updatedAt }).catch(() => {});
    } else {
      setKanbanItems((prev) =>
        prev.map((k) => (k.id === id ? { ...k, column, updatedAt } : k))
      );
    }
  };

  return (
    <PortalDataContext.Provider
      value={{
        isLiveDataLoading,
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
        canWriteCenter,
        createStudentProfile,
        importStudentsBatch,
        resolveAdmissionClaim,
        saveCourse,
        updateStudentUnits,
        updateStudentCourse,
        saveResultSlip,
        toggleExamCard,
        billStudentTermFee,
        postTransaction,
        confirmStudentTransaction,
        postOpeningBalance,
        resolveReceiptDispute,
        saveFeeStructure,
        createProformaInvoice,
        reviewActivation,
        addHostelRoom,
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
