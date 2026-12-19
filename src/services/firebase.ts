import { initializeApp, getApps } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithPopup,
  signOut,
  User,
} from "firebase/auth";
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  addDoc,
  collection,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  where,
  limit,
  updateDoc,
  serverTimestamp,
  Unsubscribe,
} from "firebase/firestore";
import {
  AuditLogEntry,
  DepartmentName,
  ExamBody,
  FeeStructure,
  KnqfLevel,
  LedgerEntry,
  ManualPaymentSubmission,
  PaymentChannel,
  StudentAccount,
  SuspenseTransaction,
  UserRole,
  VoteheadName,
} from "../types/finance";
import { ALL_VOTEHEADS, allocatePaymentToVoteheads, computeStudentLedgerSummary } from "../data/mockTvetData";
import { calculateTermFee, COURSE_FEES, DEFAULT_CURRICULUM } from "../data/catalog";
import {
  AdminDepartment,
  StaffAccount,
  StaffDesignation,
  StaffPermission,
} from "../types/admin";
import { DEMO_STAFF_ACCOUNTS } from "../data/mockAdminOversightData";

const firebaseConfig = {
  apiKey:
    import.meta.env.VITE_FIREBASE_API_KEY ||
    "AIzaSyDmxcZ6GTYVVj5He3gHOHSA8uAM36oDLF8",
  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ||
    "kvtc-student-portal.firebaseapp.com",
  projectId:
    import.meta.env.VITE_FIREBASE_PROJECT_ID || "kvtc-student-portal",
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ||
    "kvtc-student-portal.firebasestorage.app",
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "916452644142",
  appId:
    import.meta.env.VITE_FIREBASE_APP_ID ||
    "1:916452644142:web:988d5c02c8ff3ca18316bf",
};

export const app =
  getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export interface FirestoreUserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  studentId?: string;
  staffAccount?: StaffAccount;
}

const VALID_DEPARTMENTS: AdminDepartment[] = [
  "FINANCE",
  "ACADEMICS",
  "SERVICES",
  "EXECUTIVE",
];

function buildStaffAccountFromDoc(
  uid: string,
  d: Record<string, unknown>,
  fallbackRole: UserRole
): StaffAccount | undefined {
  const email = String(d.email || "").toLowerCase();
  const matchedDemo = DEMO_STAFF_ACCOUNTS.find(
    (s) => s.email.toLowerCase() === email || s.pfNumber === String(d.pfNumber || "").toUpperCase()
  );

  const rawDept = String(d.department || "").toUpperCase() as AdminDepartment;
  const department: AdminDepartment = VALID_DEPARTMENTS.includes(rawDept)
    ? rawDept
    : matchedDemo?.department || "FINANCE";

  const rawDesig = String(d.designation || "").toUpperCase() as StaffDesignation;
  const designation: StaffDesignation =
    rawDesig ||
    matchedDemo?.designation ||
    (fallbackRole === "cashier"
      ? "CASHIER"
      : fallbackRole === "principal_auditor"
      ? "AUDITOR"
      : "SENIOR_BURSAR");

  const permissions: StaffPermission[] = Array.isArray(d.permissions)
    ? (d.permissions as StaffPermission[])
    : matchedDemo?.permissions || [
        "VIEW_FINANCE",
        "RECONCILE_PAYMENTS",
        "APPROVE_PROFORMA",
        "EDIT_FEE_STRUCTURES",
        "ISSUE_CREDIT_NOTES",
        "POST_BURSARY_BATCH",
      ];

  return {
    uid,
    pfNumber: String(d.pfNumber || matchedDemo?.pfNumber || `PF-KVTC-${uid.slice(0, 4).toUpperCase()}`),
    fullName: String(d.fullName || d.displayName || matchedDemo?.fullName || "KVTC Staff"),
    email: String(d.email || matchedDemo?.email || ""),
    department,
    designation,
    legacyFinanceRole: fallbackRole,
    assignedAcademicDept:
      (d.assignedAcademicDept as StaffAccount["assignedAcademicDept"]) ||
      matchedDemo?.assignedAcademicDept,
    permissions,
  };
}

/**
 * Resolves a Staff PF Number (e.g. PF-KVTC-0148) or Institutional Email to an email address
 * via Firestore `staff_directory` or known institutional staff registry.
 */
export async function resolveStaffLoginEmail(identifier: string): Promise<string> {
  const trimmed = identifier.trim();
  if (trimmed.includes("@")) return trimmed;

  const normalizedPf = trimmed.toUpperCase();
  try {
    const q = query(
      collection(db, "users"),
      where("pfNumber", "==", normalizedPf),
      limit(1)
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      const email = snap.docs[0].data().email;
      if (email) return String(email);
    }
  } catch {
    // Fallback to institutional registry below if unauthenticated list query is blocked
  }

  const demoMatch = DEMO_STAFF_ACCOUNTS.find(
    (s) => s.pfNumber.toUpperCase() === normalizedPf
  );
  if (demoMatch) return demoMatch.email;

  return trimmed;
}

export async function signInWithFirebaseEmail(
  email: string,
  password: string
): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function signUpStudentWithFirebase(params: {
  fullName: string;
  admissionNumber: string;
  programme: string;
  email: string;
  password: string;
  phone?: string;
}): Promise<User> {
  const cleanEmail = params.email.trim();
  const cleanName = params.fullName.trim();
  const cleanAdm = params.admissionNumber.trim().toUpperCase();
  const cred = await createUserWithEmailAndPassword(auth, cleanEmail, params.password);
  const user = cred.user;
  const feeBreakdown = calculateTermFee(params.programme);
  const nowIso = new Date().toISOString();

  await setDoc(doc(db, "students", user.uid), {
    authUid: user.uid,
    fullName: cleanName,
    admissionNumber: cleanAdm,
    programme: params.programme,
    currentStage: "Term 1",
    studyMode: "Full-Time",
    email: cleanEmail,
    phone: params.phone || "",
    totalBilled: feeBreakdown.total,
    totalPaid: 0,
    createdAt: nowIso,
  });

  await addDoc(collection(db, "students", user.uid, "transactions"), {
    date: nowIso,
    reference: `INV-${Date.now().toString().slice(-6)}`,
    description: `Term 1 Fees - ${params.programme}`,
    category: "Tuition",
    type: "DEBIT",
    amount: feeBreakdown.total,
    status: "Billed",
  });

  return user;
}

export async function sendFirebasePasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function signInWithFirebaseGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  const cred = await signInWithPopup(auth, provider);
  const user = cred.user;

  // Ensure student profile exists if user is not staff
  const roleProfile = await fetchUserRoleProfile(user.uid);
  if (!roleProfile || roleProfile.role === "student") {
    const stuRef = doc(db, "students", user.uid);
    const stuSnap = await getDoc(stuRef);
    if (!stuSnap.exists()) {
      await setDoc(stuRef, {
        authUid: user.uid,
        fullName: user.displayName || "KVTC Student",
        admissionNumber: "PENDING",
        programme: Object.keys(COURSE_FEES)[0],
        currentStage: "Term 1",
        studyMode: "Full-Time",
        email: user.email || "",
        totalBilled: 0,
        totalPaid: 0,
        createdAt: new Date().toISOString(),
      });
    }
  }
  return user;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

/**
 * Resolves the authoritative role strictly from Firestore (`users/{uid}` or `admins/{uid}`).
 * Client code must NEVER allow overriding or elevating the role returned here.
 */
export async function fetchUserRoleProfile(
  uid: string
): Promise<FirestoreUserProfile | null> {
  try {
    const userSnap = await getDoc(doc(db, "users", uid));
    if (userSnap.exists()) {
      const d = userSnap.data() as Record<string, unknown>;
      const rawRole = String(d.role || "").toLowerCase();
      const rawDept = String(d.department || "").toUpperCase();
      const hasStaffDept = VALID_DEPARTMENTS.includes(rawDept as AdminDepartment);
      const hasStaffMeta = hasStaffDept || Boolean(d.designation) || Boolean(d.pfNumber);

      if (
        rawRole === "cashier" ||
        rawRole === "senior_bursar" ||
        rawRole === "principal_auditor" ||
        (rawRole !== "student" && hasStaffMeta)
      ) {
        const legacyRole: UserRole =
          rawRole === "cashier" ||
          rawRole === "senior_bursar" ||
          rawRole === "principal_auditor"
            ? rawRole
            : rawDept === "EXECUTIVE"
            ? "principal_auditor"
            : "senior_bursar";
        const staffAccount = buildStaffAccountFromDoc(uid, d, legacyRole);
        return {
          uid,
          email: String(d.email || ""),
          displayName: String(d.displayName || d.fullName || staffAccount?.fullName || "KVTC Staff"),
          role: staffAccount?.legacyFinanceRole || legacyRole,
          staffAccount,
        };
      }

      return {
        uid,
        email: String(d.email || ""),
        displayName: String(d.displayName || d.fullName || "Portal User"),
        role: "student",
        studentId: d.studentId ? String(d.studentId) : uid,
      };
    }

    const adminSnap = await getDoc(doc(db, "admins", uid));
    if (adminSnap.exists()) {
      const d = adminSnap.data() as Record<string, unknown>;
      const rawRole = String(d.role || "senior_bursar");
      const validRole: UserRole =
        rawRole === "cashier" || rawRole === "principal_auditor"
          ? rawRole
          : "senior_bursar";
      return {
        uid,
        email: String(d.email || ""),
        displayName: String(d.fullName || d.displayName || "Senior Bursar"),
        role: validRole,
        staffAccount: buildStaffAccountFromDoc(uid, d, validRole),
      };
    }

    // Default authenticated student profile
    const stuSnap = await getDoc(doc(db, "students", uid));
    if (stuSnap.exists()) {
      const d = stuSnap.data();
      return {
        uid,
        email: String(d.email || ""),
        displayName: String(d.fullName || "KVTC Student"),
        role: "student",
        studentId: uid,
      };
    }

    return {
      uid,
      email: auth.currentUser?.email || "",
      displayName: auth.currentUser?.displayName || "KVTC Student",
      role: "student",
      studentId: uid,
    };
  } catch {
    return null;
  }
}

function inferDepartmentFromProgramme(programme: string): DepartmentName {
  const p = programme.toLowerCase();
  if (p.includes("ict") || p.includes("computer")) return "ICT";
  if (p.includes("electrical") || p.includes("wireman") || p.includes("solar")) {
    return "Electrical & Electronic Engineering";
  }
  if (p.includes("motor") || p.includes("mechanic") || p.includes("automotive")) {
    return "Mechanical / Automotive";
  }
  if (p.includes("fashion") || p.includes("beauty") || p.includes("hair") || p.includes("food") || p.includes("catering")) {
    return "Hospitality";
  }
  if (p.includes("building") || p.includes("carpentry") || p.includes("civil") || p.includes("masonry")) {
    return "Building & Civil";
  }
  return "Business";
}

function inferKnqfLevelFromProgramme(programme: string): KnqfLevel {
  const p = programme.toLowerCase();
  if (p.includes("diploma")) return "Diploma Level 6";
  if (p.includes("craft")) return "Craft Level 5";
  return "Artisan Level 4";
}

function inferExamBodyFromProgramme(programme: string): ExamBody {
  return programme.toLowerCase().includes("cdacc") ? "TVET CDACC" : "KNEC";
}

export function allocateInvoiceVoteheads(
  amount: number,
  category?: string
): Partial<Record<VoteheadName, number>> {
  if (category === "Exam_Retake" || category === "Examination Fees (TVET CDACC / KNEC)") {
    return { "Examination Fees (TVET CDACC / KNEC)": amount };
  }
  if (category === "Hostel") {
    return { Tuition: amount };
  }
  if (amount <= 0) return {};

  // Standard Kenyan TVET votehead weights summing to ~100%
  const caution = Math.min(1000, Math.round(amount * 0.04));
  const union = Math.min(800, Math.round(amount * 0.03));
  const library = Math.min(2000, Math.round(amount * 0.08));
  const attachment = Math.min(2500, Math.round(amount * 0.09));
  const exam = Math.min(3500, Math.round(amount * 0.14));
  const tuition = Math.max(0, amount - (caution + union + library + attachment + exam));

  return {
    Tuition: tuition,
    "Caution Money": caution,
    "Student Union": union,
    "Library & ICT": library,
    "Industrial Attachment": attachment,
    "Examination Fees (TVET CDACC / KNEC)": exam,
  };
}

export function mapFirestoreStudentDoc(
  uid: string,
  data: Record<string, unknown>
): StudentAccount {
  const programme = String(data.programme || "Trade Test in Electrical Wireman (NITA)");
  const examBody = inferExamBodyFromProgramme(programme);
  const rawUnits = Array.isArray(data.registeredUnits)
    ? data.registeredUnits
    : DEFAULT_CURRICULUM[programme] || [];

  const registeredUnits = rawUnits.map((u: Record<string, unknown>) => ({
    code: String(u.code || "UNIT"),
    title: String(u.title || "Registered Module"),
    creditHours: Number(u.creditHours) || 40,
    examBody,
  }));

  const override =
    data.clearanceOverride && typeof data.clearanceOverride === "object"
      ? (data.clearanceOverride as StudentAccount["clearanceOverride"])
      : undefined;

  return {
    id: uid,
    authUid: String(data.authUid || uid),
    admissionNumber: String(data.admissionNumber || "PENDING"),
    fullName: String(data.fullName || "KVTC Student"),
    nationalId: String(data.idNumber || data.nationalId || "--"),
    phone: String(data.phone || ""),
    email: String(data.email || ""),
    knqfLevel: inferKnqfLevelFromProgramme(programme),
    department: inferDepartmentFromProgramme(programme),
    courseTitle: programme,
    termLabel: String(data.currentStage || "Term 1 2026"),
    studentType: data.studyMode === "Part-Time" ? "Day Scholar" : "Day Scholar",
    examBody,
    examSeries: "July/August",
    registeredUnits,
    attachmentEligible: true,
    clearanceOverride: override,
  };
}

/**
 * Converts `students/{uid}/transactions` (including live Render M-Pesa STK Push callbacks)
 * into append-only double-entry `LedgerEntry[]` with votehead allocations computed dynamically.
 */
export function mapStudentTransactionsToLedger(
  student: StudentAccount,
  rawTxs: Array<{ id: string; data: Record<string, unknown> }>,
  totalBilledFallback = 0,
  clearanceThreshold = 75
): { entries: LedgerEntry[]; pendingManuals: ManualPaymentSubmission[] } {
  const sorted = [...rawTxs].sort(
    (a, b) =>
      new Date(String(a.data.date || 0)).getTime() -
      new Date(String(b.data.date || 0)).getTime()
  );

  const entries: LedgerEntry[] = [];
  const pendingManuals: ManualPaymentSubmission[] = [];

  const hasDebit = sorted.some((t) => t.data.type === "DEBIT");
  if (!hasDebit && totalBilledFallback > 0) {
    entries.push({
      id: `base-inv-${student.id}`,
      serialNo: `INV-${student.admissionNumber.slice(-5)}`,
      studentId: student.id,
      admissionNumber: student.admissionNumber,
      type: "INVOICE",
      channel: "System Billing",
      description: `${student.termLabel} Fee Assessment — ${student.courseTitle}`,
      amount: totalBilledFallback,
      termLabel: student.termLabel,
      voteheadAllocations: allocateInvoiceVoteheads(totalBilledFallback),
      createdAt: new Date(Date.now() - 86400000).toISOString(),
      createdBy: "system",
      createdByRole: "senior_bursar",
      immutable: true,
    });
  }

  for (const tx of sorted) {
    const d = tx.data;
    const status = String(d.status || "Successful");
    const amount = Math.max(0, Number(d.amount) || 0);
    if (amount <= 0 || status === "Failed" || status === "Rejected") continue;

    const ref = String(d.reference || tx.id);
    const dateIso = String(d.date || new Date().toISOString());
    const category = d.category ? String(d.category) : undefined;

    if (status === "Pending Confirmation") {
      pendingManuals.push({
        id: tx.id,
        studentId: student.id,
        admissionNumber: student.admissionNumber,
        studentName: student.fullName,
        channel: ref.startsWith("ECIT") ? "eCitizen Paybill" : "Bank Deposit Slip",
        reference: ref,
        bankOrAgency: String(d.description || "Manual Paybill / Bank Submission"),
        amount,
        submittedAt: dateIso,
        status: "PENDING_VERIFICATION",
      });
      continue;
    }

    const isDebit = d.type === "DEBIT";
    if (isDebit) {
      entries.push({
        id: tx.id,
        serialNo: ref,
        studentId: student.id,
        admissionNumber: student.admissionNumber,
        type: "INVOICE",
        channel: "System Billing",
        description: String(d.description || "Institutional Fee Charge"),
        amount,
        termLabel: String(d.term || student.termLabel),
        voteheadAllocations: allocateInvoiceVoteheads(amount, category),
        createdAt: dateIso,
        createdBy: "system",
        createdByRole: "senior_bursar",
        immutable: true,
      });
    } else {
      // CREDIT from M-Pesa STK Push callback or Bursar posting
      const runningSummary = computeStudentLedgerSummary(
        student,
        entries,
        clearanceThreshold
      );
      let voteheadAllocations: Partial<Record<VoteheadName, number>>;

      if (d.voteheadAllocations && typeof d.voteheadAllocations === "object") {
        voteheadAllocations = d.voteheadAllocations as Partial<Record<VoteheadName, number>>;
      } else if (
        category &&
        ALL_VOTEHEADS.includes(category as VoteheadName)
      ) {
        const vh = category as VoteheadName;
        const vhDue = Math.max(
          0,
          runningSummary.voteheadBreakdown.find((v) => v.votehead === vh)?.balance || 0
        );
        if (vhDue >= amount || vhDue === 0) {
          voteheadAllocations = { [vh]: amount };
        } else {
          const remainder = amount - vhDue;
          const rest = allocatePaymentToVoteheads(remainder, runningSummary);
          voteheadAllocations = { ...rest, [vh]: (rest[vh] || 0) + vhDue };
        }
      } else if (category === "Exam_Retake") {
        voteheadAllocations = { "Examination Fees (TVET CDACC / KNEC)": amount };
      } else {
        voteheadAllocations = allocatePaymentToVoteheads(amount, runningSummary);
      }

      const desc = String(d.description || "M-Pesa Fee Payment");
      const channel: PaymentChannel = desc.toLowerCase().includes("bank")
        ? "Bank Deposit"
        : desc.toLowerCase().includes("ecitizen")
        ? "eCitizen Paybill"
        : desc.toLowerCase().includes("paybill")
        ? "M-Pesa Paybill"
        : "M-Pesa STK";

      entries.push({
        id: tx.id,
        serialNo: ref.startsWith("RCT") ? ref : `RCT-${ref}`,
        studentId: student.id,
        admissionNumber: student.admissionNumber,
        type: "PAYMENT",
        channel,
        description: desc,
        amount,
        termLabel: String(d.term || student.termLabel),
        voteheadAllocations,
        mpesaReceiptNumber: /^[A-Z0-9]{8,12}$/.test(ref) ? ref : undefined,
        externalReference: !/^[A-Z0-9]{8,12}$/.test(ref) ? ref : undefined,
        createdAt: dateIso,
        createdBy: student.id,
        createdByRole: "student",
        immutable: true,
      });
    }
  }

  return { entries, pendingManuals };
}

/**
 * Live Firestore subscription for an authenticated student (`students/{uid}`,
 * `students/{uid}/transactions` where Render M-Pesa STK Push writes, and `ledger_entries`).
 */
export function subscribeToLiveStudentAccount(
  uid: string,
  clearanceThreshold: number,
  callbacks: {
    onData: (payload: {
      student: StudentAccount;
      ledgerEntries: LedgerEntry[];
      manualSubmissions: ManualPaymentSubmission[];
    }) => void;
    onError: (message: string) => void;
  }
): () => void {
  let rawStudentDoc: Record<string, unknown> | null = null;
  let rawStudentTxs: Array<{ id: string; data: Record<string, unknown> }> = [];
  let extraLedgerEntries: LedgerEntry[] = [];

  const emit = () => {
    if (!rawStudentDoc) return;
    const student = mapFirestoreStudentDoc(uid, rawStudentDoc);
    const totalBilled = Number(rawStudentDoc.totalBilled) || 0;
    const { entries, pendingManuals } = mapStudentTransactionsToLedger(
      student,
      rawStudentTxs,
      totalBilled,
      clearanceThreshold
    );

    // Merge any `ledger_entries` documents posted by Bursar/Cashier avoiding duplicate receipt IDs
    const seenIds = new Set(entries.map((e) => e.id));
    const seenReceipts = new Set(
      entries.map((e) => e.mpesaReceiptNumber?.toUpperCase()).filter(Boolean)
    );
    const merged = [...entries];
    for (const le of extraLedgerEntries) {
      const rec = le.mpesaReceiptNumber?.toUpperCase();
      if (!seenIds.has(le.id) && (!rec || !seenReceipts.has(rec))) {
        merged.push(le);
      }
    }

    callbacks.onData({
      student,
      ledgerEntries: merged,
      manualSubmissions: pendingManuals,
    });
  };

  const unsubStudent: Unsubscribe = onSnapshot(
    doc(db, "students", uid),
    (snap) => {
      rawStudentDoc = snap.exists()
        ? (snap.data() as Record<string, unknown>)
        : {
            fullName: auth.currentUser?.displayName || "KVTC Student",
            admissionNumber: "PENDING",
            programme: Object.keys(COURSE_FEES)[0],
            currentStage: "Term 1",
            email: auth.currentUser?.email || "",
          };
      emit();
    },
    (err) => callbacks.onError(err.message)
  );

  const unsubTxs: Unsubscribe = onSnapshot(
    query(collection(db, "students", uid, "transactions"), orderBy("date", "asc")),
    (snap) => {
      rawStudentTxs = snap.docs.map((d) => ({
        id: d.id,
        data: d.data() as Record<string, unknown>,
      }));
      emit();
    },
    (err) => callbacks.onError(err.message)
  );

  const unsubLedger: Unsubscribe = onSnapshot(
    query(collection(db, "ledger_entries"), where("studentId", "==", uid), limit(100)),
    (snap) => {
      extraLedgerEntries = snap.docs.map((d) => d.data() as LedgerEntry);
      emit();
    },
    () => {
      // Non-fatal if `ledger_entries` hasn't been populated yet
    }
  );

  return () => {
    unsubStudent();
    unsubTxs();
    unsubLedger();
  };
}

/**
 * Loads all live students, transactions, fee structures, suspense, and audit logs for verified Finance Staff.
 */
export async function fetchLiveFinanceWorkspaceData(clearanceThreshold = 75): Promise<{
  students: StudentAccount[];
  ledgerEntries: LedgerEntry[];
  manualSubmissions: ManualPaymentSubmission[];
  feeStructures: FeeStructure[];
  suspenseItems: SuspenseTransaction[];
  auditLogs: AuditLogEntry[];
}> {
  const studentsSnap = await getDocs(query(collection(db, "students"), limit(200)));
  const students: StudentAccount[] = [];
  const allEntries: LedgerEntry[] = [];
  const allManuals: ManualPaymentSubmission[] = [];

  for (const stuDoc of studentsSnap.docs) {
    const stuData = stuDoc.data() as Record<string, unknown>;
    const stu = mapFirestoreStudentDoc(stuDoc.id, stuData);
    students.push(stu);

    try {
      const txSnap = await getDocs(
        query(collection(db, "students", stuDoc.id, "transactions"), limit(100))
      );
      const rawTxs = txSnap.docs.map((d) => ({
        id: d.id,
        data: d.data() as Record<string, unknown>,
      }));
      const { entries, pendingManuals } = mapStudentTransactionsToLedger(
        stu,
        rawTxs,
        Number(stuData.totalBilled) || 0,
        clearanceThreshold
      );
      allEntries.push(...entries);
      allManuals.push(...pendingManuals);
    } catch {
      // Continue loading remaining trainees
    }
  }

  // Also load `ledger_entries`, `fee_structures`, `suspense_transactions`, `audit_logs` if present
  let feeStructures: FeeStructure[] = [];
  let suspenseItems: SuspenseTransaction[] = [];
  let auditLogs: AuditLogEntry[] = [];

  try {
    const leSnap = await getDocs(query(collection(db, "ledger_entries"), limit(500)));
    const seenIds = new Set(allEntries.map((e) => e.id));
    leSnap.docs.forEach((d) => {
      const le = d.data() as LedgerEntry;
      if (!seenIds.has(le.id)) allEntries.push(le);
    });
  } catch {
    // ignore
  }

  try {
    const fsSnap = await getDocs(query(collection(db, "fee_structures"), limit(50)));
    feeStructures = fsSnap.docs.map((d) => d.data() as FeeStructure);
  } catch {
    // ignore
  }

  try {
    const suSnap = await getDocs(query(collection(db, "suspense_transactions"), limit(100)));
    suspenseItems = suSnap.docs.map((d) => d.data() as SuspenseTransaction);
  } catch {
    // ignore
  }

  try {
    const audSnap = await getDocs(query(collection(db, "audit_logs"), limit(100)));
    auditLogs = audSnap.docs.map((d) => d.data() as AuditLogEntry);
  } catch {
    // ignore
  }

  return {
    students,
    ledgerEntries: allEntries,
    manualSubmissions: allManuals,
    feeStructures,
    suspenseItems,
    auditLogs,
  };
}

export async function submitManualTransactionToFirestore(
  studentUid: string,
  params: {
    reference: string;
    description: string;
    amount: number;
    category?: string;
  }
): Promise<{ ok: boolean; error?: string }> {
  if (!auth.currentUser) return { ok: false, error: "Not authenticated" };
  try {
    await addDoc(collection(db, "students", studentUid, "transactions"), {
      date: new Date().toISOString(),
      reference: params.reference,
      description: params.description,
      category: params.category || "Tuition",
      type: "CREDIT",
      amount: params.amount,
      status: "Pending Confirmation",
    });
    return { ok: true };
  } catch (err: unknown) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to submit deposit claim.",
    };
  }
}

export async function approveOrRejectStudentManualTx(
  studentUid: string,
  txId: string,
  decision: "POSTED" | "REJECTED"
): Promise<{ ok: boolean; error?: string }> {
  if (!auth.currentUser) return { ok: false, error: "Not authenticated" };
  try {
    await updateDoc(doc(db, "students", studentUid, "transactions", txId), {
      status: decision === "POSTED" ? "Successful" : "Rejected",
      reviewedBy: auth.currentUser.uid,
      reviewedAt: new Date().toISOString(),
    });
    return { ok: true };
  } catch (err: unknown) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Firestore rejected update.",
    };
  }
}

export async function persistStudentOverrideToFirestore(
  studentUid: string,
  override: StudentAccount["clearanceOverride"]
): Promise<{ synced: boolean; error?: string }> {
  if (!auth.currentUser) return { synced: false };
  try {
    await updateDoc(doc(db, "students", studentUid), {
      clearanceOverride: override,
    });
    return { synced: true };
  } catch (err: unknown) {
    return {
      synced: false,
      error: err instanceof Error ? err.message : "Permission denied",
    };
  }
}

export async function persistLedgerEntryToFirestore(
  entry: LedgerEntry
): Promise<{ synced: boolean; error?: string }> {
  if (!auth.currentUser) {
    return { synced: false, error: "Sandbox session active (local state)" };
  }
  try {
    await setDoc(doc(db, "ledger_entries", entry.id), {
      ...entry,
      serverSyncedAt: serverTimestamp(),
    });
    if (entry.mpesaReceiptNumber) {
      await setDoc(doc(db, "mpesa_receipts", entry.mpesaReceiptNumber), {
        receiptNumber: entry.mpesaReceiptNumber,
        checkoutRequestID: entry.checkoutRequestID || "",
        ledgerEntryId: entry.id,
        studentId: entry.studentId,
        amount: entry.amount,
        recordedAt: serverTimestamp(),
      });
    }
    return { synced: true };
  } catch (err: unknown) {
    return {
      synced: false,
      error: err instanceof Error ? err.message : "Firestore write skipped",
    };
  }
}

export async function persistAuditLogToFirestore(
  logEntry: AuditLogEntry
): Promise<{ synced: boolean }> {
  if (!auth.currentUser) return { synced: false };
  try {
    await setDoc(doc(db, "audit_logs", logEntry.id), {
      ...logEntry,
      serverSyncedAt: serverTimestamp(),
    });
    return { synced: true };
  } catch {
    return { synced: false };
  }
}

export async function persistFeeStructureToFirestore(
  structure: FeeStructure
): Promise<{ synced: boolean; error?: string }> {
  if (!auth.currentUser) return { synced: false };
  try {
    await setDoc(doc(db, "fee_structures", structure.id), {
      ...structure,
      serverSyncedAt: serverTimestamp(),
    });
    return { synced: true };
  } catch (err: unknown) {
    return {
      synced: false,
      error: err instanceof Error ? err.message : "Permission denied",
    };
  }
}
