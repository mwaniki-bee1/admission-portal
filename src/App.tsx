import React, { Component, ErrorInfo, lazy, ReactNode, Suspense, useCallback, useEffect, useState } from "react";
import { onAuthStateChanged, signOut, User } from "firebase/auth";
import { collection, doc, limit, onSnapshot, query, where } from "firebase/firestore";
import { auth, db } from "./firebase";
import { StudentProfile } from "./data/catalog";
import { PortalRoute } from "./types/routes";

// Student Portal Auth, Layout & Pages
import { AuthPage } from "./pages/AuthPage";
import { AdminLoginPage } from "./pages/AdminLoginPage";
import { StudentClaimGatePage } from "./pages/StudentClaimGatePage";
import { PortalLayout } from "./components/PortalLayout";
import { DashboardPage } from "./pages/DashboardPage";
import { FeePaymentPage } from "./pages/FeePaymentPage";
import { ProformaPage } from "./pages/ProformaPage";
import { FeeStatementPage } from "./pages/FeeStatementPage";
import { ConsolidatedReportPage } from "./pages/ConsolidatedReportPage";
import { FeeStructurePage } from "./pages/FeeStructurePage";
import { RegistrationPage } from "./pages/RegistrationPage";
import { ResultSlipPage } from "./pages/ResultSlipPage";
import { ExamCardPage } from "./pages/ExamCardPage";
import { AccommodationPage } from "./pages/AccommodationPage";
import { RequestsAndClearancePage } from "./pages/RequestsAndClearancePage";
import { AdmissionLetterPage } from "./pages/AdmissionLetterPage";

// Unified Admin Portal Contexts, Shell & Pages
import {
  AuthProvider,
  IS_DEMO_SWITCHER_ENABLED,
  parseVerifiedDepartmentClaim,
  useAuth,
} from "./context/AuthContext";
import { PortalDataProvider, usePortalData } from "./context/PortalDataContext";
import { AdminRoute, AdmissionClaimRecord } from "./types/portal";
const AdminShell = lazy(() =>
  import("./components/layout/AdminShell").then((m) => ({ default: m.AdminShell }))
);
const OverviewDashboard = lazy(() =>
  import("./pages/dashboard/OverviewDashboard").then((m) => ({ default: m.OverviewDashboard }))
);
const AnalyticsReportsPage = lazy(() =>
  import("./pages/dashboard/AnalyticsReportsPage").then((m) => ({ default: m.AnalyticsReportsPage }))
);
const EmpowermentCentersPage = lazy(() =>
  import("./pages/dashboard/EmpowermentCentersPage").then((m) => ({ default: m.EmpowermentCentersPage }))
);
const SecurityAuditLogsPage = lazy(() =>
  import("./pages/dashboard/SecurityAuditLogsPage").then((m) => ({ default: m.SecurityAuditLogsPage }))
);
const AcademicCalendarPage = lazy(() =>
  import("./pages/dashboard/AcademicCalendarPage").then((m) => ({ default: m.AcademicCalendarPage }))
);
const EventsIntakesPage = lazy(() =>
  import("./pages/dashboard/EventsIntakesPage").then((m) => ({ default: m.EventsIntakesPage }))
);
const WorkflowKanbanPage = lazy(() =>
  import("./pages/dashboard/WorkflowKanbanPage").then((m) => ({ default: m.WorkflowKanbanPage }))
);
const RosterCsvImportPage = lazy(() =>
  import("./pages/academics/RosterCsvImportPage").then((m) => ({ default: m.RosterCsvImportPage }))
);
const CoursesUnitsPage = lazy(() =>
  import("./pages/academics/CoursesUnitsPage").then((m) => ({ default: m.CoursesUnitsPage }))
);
const TermUnitRegistrationPage = lazy(() =>
  import("./pages/academics/TermUnitRegistrationPage").then((m) => ({ default: m.TermUnitRegistrationPage }))
);
const ResultSlipsMigrationPage = lazy(() =>
  import("./pages/academics/ResultSlipsMigrationPage").then((m) => ({ default: m.ResultSlipsMigrationPage }))
);
const ExamCardsAdminPage = lazy(() =>
  import("./pages/academics/ExamCardsAdminPage").then((m) => ({ default: m.ExamCardsAdminPage }))
);
const MpesaDarajaLedgerPage = lazy(() =>
  import("./pages/finance/MpesaDarajaLedgerPage").then((m) => ({ default: m.MpesaDarajaLedgerPage }))
);
const OpeningBalancesPage = lazy(() =>
  import("./pages/finance/OpeningBalancesPage").then((m) => ({ default: m.OpeningBalancesPage }))
);
const ReceiptDisputeQueuePage = lazy(() =>
  import("./pages/finance/ReceiptDisputeQueuePage").then((m) => ({ default: m.ReceiptDisputeQueuePage }))
);
const FeeStructuresAdminPage = lazy(() =>
  import("./pages/finance/FeeStructuresAdminPage").then((m) => ({ default: m.FeeStructuresAdminPage }))
);
const ProformaStatementsPage = lazy(() =>
  import("./pages/finance/ProformaStatementsPage").then((m) => ({ default: m.ProformaStatementsPage }))
);
const AccountActivationsPage = lazy(() =>
  import("./pages/welfare/AccountActivationsPage").then((m) => ({ default: m.AccountActivationsPage }))
);
const AdmissionLettersAdminPage = lazy(() =>
  import("./pages/welfare/AdmissionLettersAdminPage").then((m) => ({ default: m.AdmissionLettersAdminPage }))
);
const RoomBookingAdminPage = lazy(() =>
  import("./pages/welfare/RoomBookingAdminPage").then((m) => ({ default: m.RoomBookingAdminPage }))
);
const RepairRequestsAdminPage = lazy(() =>
  import("./pages/welfare/RepairRequestsAdminPage").then((m) => ({ default: m.RepairRequestsAdminPage }))
);
const ClearanceWorkflowAdminPage = lazy(() =>
  import("./pages/welfare/ClearanceWorkflowAdminPage").then((m) => ({ default: m.ClearanceWorkflowAdminPage }))
);

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class PortalErrorBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || "An unexpected portal error occurred.",
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Kangaru VTC Portal ErrorBoundary:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#e0e5ec] flex items-center justify-center p-6">
          <div className="max-w-md w-full neu-card p-6 space-y-3">
            <h1 className="text-lg font-extrabold text-[#c81e1e]">
              Portal View Error
            </h1>
            <p className="text-xs text-[#565d7b]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: "" })}
              className="neu-btn px-4 py-2 text-xs font-bold text-[#1e3a8a] cursor-pointer"
            >
              Recover View
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

async function checkIsStaffUser(user: User): Promise<boolean> {
  try {
    const tokenRes = await user.getIdTokenResult(true);
    const dept = parseVerifiedDepartmentClaim(tokenRes.claims?.department);
    const centerId =
      typeof tokenRes.claims?.centerId === "string"
        ? tokenRes.claims.centerId.trim()
        : "";
    return Boolean(dept && centerId);
  } catch {
    return false;
  }
}

const AdminPortalRouter: React.FC<{ onExitToLogin: () => void }> = ({
  onExitToLogin,
}) => {
  const { staff } = useAuth();
  const { activeCenterObj } = usePortalData();
  const [activeRoute, setActiveRoute] = useState<AdminRoute>("overview");

  // Enforce department & center service route restrictions
  useEffect(() => {
    const dept = staff.department;
    if (activeRoute.startsWith("academics-") && dept !== "super_admin" && dept !== "academics") {
      setActiveRoute("overview");
      return;
    }
    if (activeRoute.startsWith("finance-") && dept !== "super_admin" && dept !== "finance") {
      setActiveRoute("overview");
      return;
    }
    if (activeRoute.startsWith("welfare-") && dept !== "super_admin" && dept !== "welfare") {
      setActiveRoute("overview");
      return;
    }
    if ((activeRoute === "centers" || activeRoute === "security-audit") && dept !== "super_admin") {
      setActiveRoute("overview");
      return;
    }
    if (
      activeRoute === "welfare-rooms" &&
      activeCenterObj &&
      !activeCenterObj.allowedServices.includes("room_booking")
    ) {
      setActiveRoute("welfare-activations");
    }
  }, [activeRoute, staff.department, activeCenterObj]);

  const renderPage = () => {
    switch (activeRoute) {
      case "overview":
        return <OverviewDashboard onNavigate={setActiveRoute} />;
      case "analytics":
        return <AnalyticsReportsPage />;
      case "centers":
        return <EmpowermentCentersPage />;
      case "security-audit":
        return <SecurityAuditLogsPage />;
      case "calendar":
        return <AcademicCalendarPage />;
      case "events":
        return <EventsIntakesPage />;
      case "kanban":
        return <WorkflowKanbanPage />;

      case "academics-roster":
        return <RosterCsvImportPage />;
      case "academics-courses":
        return <CoursesUnitsPage />;
      case "academics-registration":
        return <TermUnitRegistrationPage />;
      case "academics-results":
        return <ResultSlipsMigrationPage />;
      case "academics-exam-cards":
        return <ExamCardsAdminPage />;

      case "finance-ledger":
        return <MpesaDarajaLedgerPage />;
      case "finance-opening-balances":
        return <OpeningBalancesPage />;
      case "finance-disputes":
        return <ReceiptDisputeQueuePage />;
      case "finance-structures":
        return <FeeStructuresAdminPage />;
      case "finance-proforma":
        return <ProformaStatementsPage />;

      case "welfare-activations":
        return <AccountActivationsPage />;
      case "welfare-admissions":
        return <AdmissionLettersAdminPage />;
      case "welfare-rooms":
        return <RoomBookingAdminPage />;
      case "welfare-repairs":
        return <RepairRequestsAdminPage />;
      case "welfare-clearance":
        return <ClearanceWorkflowAdminPage />;

      default:
        return <OverviewDashboard onNavigate={setActiveRoute} />;
    }
  };

  return (
    <Suspense
      fallback={
        <div className="student-portal-root flex items-center justify-center p-6">
          <div className="neu-card px-8 py-6 text-center space-y-2">
            <div className="w-8 h-8 border-4 border-[#1e3a8a]/20 border-t-[#1e3a8a] rounded-full animate-spin mx-auto" />
            <p className="text-sm font-semibold text-[#565d7b]">
              Loading Admin Portal...
            </p>
          </div>
        </div>
      }
    >
      <AdminShell
        activeRoute={activeRoute}
        onNavigate={setActiveRoute}
        onExitToLogin={onExitToLogin}
      >
        <Suspense
          fallback={
            <div className="py-12 text-center text-sm font-medium text-gray-500">
              Loading module...
            </div>
          }
        >
          {renderPage()}
        </Suspense>
      </AdminShell>
    </Suspense>
  );
};

export function App() {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [sessionRole, setSessionRole] = useState<"student" | "admin" | null>(null);
  const [adminDemoMode, setAdminDemoMode] = useState(false);

  const [authRoute, setAuthRoute] = useState<PortalRoute>("login");
  const [studentRoute, setStudentRoute] = useState<PortalRoute>("dashboard");
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(null);
  const [studentDocId, setStudentDocId] = useState<string | null>(null);
  const [claimedDocIdHint, setClaimedDocIdHint] = useState<string | null>(null);
  const [emailVerifiedState, setEmailVerifiedState] = useState(false);
  const [pendingClaim, setPendingClaim] = useState<AdmissionClaimRecord | null>(null);
  const [studentLookupDone, setStudentLookupDone] = useState(false);
  const [claimRefreshTick, setClaimRefreshTick] = useState(0);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setSessionRole(null);
        setStudentProfile(null);
        setStudentDocId(null);
        setClaimedDocIdHint(null);
        setEmailVerifiedState(false);
        setPendingClaim(null);
        setStudentLookupDone(false);
        setAuthReady(true);
        return;
      }

      setEmailVerifiedState(Boolean(user.emailVerified));
      const isStaff = await checkIsStaffUser(user);
      setSessionRole(isStaff ? "admin" : "student");
      if (isStaff) {
        setAdminDemoMode(false);
        setAuthRoute("login");
      }
      setAuthReady(true);
    });

    return () => unsub();
  }, []);

  const refreshStudentClaimState = useCallback(async (): Promise<boolean> => {
    let verified = false;
    if (auth.currentUser) {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      verified = Boolean(auth.currentUser.emailVerified);
      setEmailVerifiedState(verified);
      setFirebaseUser(auth.currentUser);
    }
    setClaimRefreshTick((t) => t + 1);
    return verified;
  }, []);

  // Subscribe ONLY to verified + claimed student record and pending claim status
  useEffect(() => {
    if (!firebaseUser || sessionRole !== "student") {
      setStudentProfile(null);
      setStudentDocId(null);
      setPendingClaim(null);
      setStudentLookupDone(false);
      return;
    }

    if (!emailVerifiedState) {
      setStudentProfile(null);
      setStudentDocId(null);
      setPendingClaim(null);
      setStudentLookupDone(true);
      return;
    }

    setStudentLookupDone(false);

    const mapDocToProfile = (d: Record<string, unknown>): StudentProfile => ({
      fullName: String(d.fullName || firebaseUser.displayName || "Student"),
      admissionNumber: String(d.admissionNumber || d.admissionNo || ""),
      programme: String(d.programme || d.course || ""),
      currentStage: String(d.currentStage || d.term || "Term 1"),
      studyMode: (d.studyMode as "Full-Time" | "Part-Time") || "Full-Time",
      email: String(d.email || firebaseUser.email || ""),
      phone: d.phone ? String(d.phone) : undefined,
      idNumber: d.idNumber ? String(d.idNumber) : d.nationalId ? String(d.nationalId) : undefined,
      gender: d.gender ? String(d.gender) : undefined,
      dob: d.dob ? String(d.dob) : undefined,
      profilePicBase64: d.profilePicBase64 ? String(d.profilePicBase64) : undefined,
      totalBilled: Number(d.totalBilled) || 0,
      totalPaid: Number(d.totalPaid) || 0,
      registeredUnits: Array.isArray(d.registeredUnits) ? d.registeredUnits : undefined,
      createdAt: d.createdAt ? String(d.createdAt) : undefined,
    });

    const handleClaimedDocData = (docId: string, data: Record<string, unknown>) => {
      if (
        data.claimedUid === firebaseUser.uid &&
        (data.accountClaimed === true || data.claimStatus === "claimed")
      ) {
        setStudentDocId(docId);
        setStudentProfile(mapDocToProfile(data));
        setStudentLookupDone(true);
        return true;
      }
      return false;
    };

    let unsubClaimed: () => void;
    if (claimedDocIdHint) {
      unsubClaimed = onSnapshot(
        doc(db, "students", claimedDocIdHint),
        (docSnap) => {
          if (
            docSnap.exists() &&
            handleClaimedDocData(docSnap.id, docSnap.data() as Record<string, unknown>)
          ) {
            return;
          }
          setClaimedDocIdHint(null);
        },
        () => {
          setClaimedDocIdHint(null);
        }
      );
    } else {
      // Must include all three equality constraints to satisfy firestore.rules `allow list`
      const claimedQ = query(
        collection(db, "students"),
        where("claimedUid", "==", firebaseUser.uid),
        where("accountClaimed", "==", true),
        where("claimStatus", "==", "claimed"),
        limit(1)
      );

      unsubClaimed = onSnapshot(
        claimedQ,
        (snap) => {
          if (!snap.empty) {
            const docSnap = snap.docs[0];
            if (
              handleClaimedDocData(
                docSnap.id,
                docSnap.data() as Record<string, unknown>
              )
            ) {
              return;
            }
          }
          setStudentDocId(null);
          setStudentProfile(null);
          setStudentLookupDone(true);
        },
        () => {
          setStudentDocId(null);
          setStudentProfile(null);
          setStudentLookupDone(true);
        }
      );
    }

    const unsubPending = onSnapshot(
      doc(db, "admission_claims", firebaseUser.uid),
      (snap) => {
        if (snap.exists()) {
          setPendingClaim(snap.data() as AdmissionClaimRecord);
        } else {
          setPendingClaim(null);
        }
      },
      () => {
        setPendingClaim(null);
      }
    );

    return () => {
      unsubClaimed();
      unsubPending();
    };
  }, [firebaseUser, sessionRole, emailVerifiedState, claimedDocIdHint, claimRefreshTick]);

  const handleStudentNavigate = (route: PortalRoute) => {
    if (route === "login" || route === "signup" || route === "reset-password" || route === "admin-login") {
      setAuthRoute(route);
      return;
    }
    setStudentRoute(route);
  };

  const handleStudentLogout = async () => {
    try {
      sessionStorage.removeItem("kvtc_pending_claim_adm");
    } catch {
      // ignore storage errors
    }
    setClaimedDocIdHint(null);
    await signOut(auth);
    setStudentRoute("dashboard");
    setAuthRoute("login");
  };

  const handleExitAdminToLogin = async () => {
    setAdminDemoMode(false);
    if (auth.currentUser) {
      await signOut(auth);
    }
    setSessionRole(null);
    setAuthRoute("login");
  };

  const renderStudentPage = (uid: string, student: StudentProfile) => {
    switch (studentRoute) {
      case "dashboard":
        return <DashboardPage uid={uid} student={student} onNavigate={handleStudentNavigate} />;
      case "fee-payment":
        return <FeePaymentPage uid={uid} student={student} />;
      case "proforma":
        return <ProformaPage student={student} />;
      case "fee-statement":
        return <FeeStatementPage uid={uid} student={student} />;
      case "consolidated-report":
        return <ConsolidatedReportPage uid={uid} student={student} />;
      case "fee-structure":
        return <FeeStructurePage student={student} />;
      case "registration":
        return <RegistrationPage uid={uid} student={student} onNavigate={handleStudentNavigate} />;
      case "result-slip":
        return <ResultSlipPage uid={uid} student={student} onNavigate={handleStudentNavigate} />;
      case "exam-cards":
        return <ExamCardPage student={student} onNavigate={handleStudentNavigate} />;
      case "room-booking":
        return (
          <AccommodationPage
            uid={uid}
            student={student}
            mode="room-booking"
            onNavigate={handleStudentNavigate}
          />
        );
      case "repair-requests":
        return (
          <AccommodationPage
            uid={uid}
            student={student}
            mode="repair-requests"
            onNavigate={handleStudentNavigate}
          />
        );
      case "student-requests":
        return (
          <RequestsAndClearancePage uid={uid} student={student} mode="student-requests" />
        );
      case "clearance":
        return <RequestsAndClearancePage uid={uid} student={student} mode="clearance" />;
      case "admission-letter":
        return <AdmissionLetterPage student={student} />;
      default:
        return <DashboardPage uid={uid} student={student} onNavigate={handleStudentNavigate} />;
    }
  };

  if (!authReady) {
    return (
      <div className="student-portal-root flex items-center justify-center p-6">
        <div className="neu-card px-8 py-6 text-center space-y-2">
          <div className="w-8 h-8 border-4 border-[#1e3a8a]/20 border-t-[#1e3a8a] rounded-full animate-spin mx-auto" />
          <p className="text-sm font-semibold text-[#565d7b]">
            Loading Kangaru VTC Portal...
          </p>
        </div>
      </div>
    );
  }

  // Unified Kangaru VTC Admin Portal (authenticated staff or DEV-only demo sandbox)
  if (
    (firebaseUser && sessionRole === "admin") ||
    (IS_DEMO_SWITCHER_ENABLED && adminDemoMode)
  ) {
    return (
      <PortalErrorBoundary>
        <AuthProvider
          onAutoSignedOut={() => {
            setAdminDemoMode(false);
            setSessionRole(null);
            setAuthRoute("admin-login");
          }}
        >
          <PortalDataProvider>
            <AdminPortalRouter onExitToLogin={handleExitAdminToLogin} />
          </PortalDataProvider>
        </AuthProvider>
      </PortalErrorBoundary>
    );
  }

  // Authenticated Student Portal: strictly gated by email_verified + claimed pre-registered admission
  if (firebaseUser && sessionRole === "student" && authRoute !== "admin-login") {
    if (!studentLookupDone) {
      return (
        <div className="student-portal-root flex items-center justify-center p-6">
          <div className="neu-card px-8 py-6 text-center space-y-2">
            <div className="w-8 h-8 border-4 border-[#007a3d]/20 border-t-[#007a3d] rounded-full animate-spin mx-auto" />
            <p className="text-sm font-semibold text-[#565d7b]">
              Verifying Student Admission Claim...
            </p>
          </div>
        </div>
      );
    }

    // Block all student records, balances, ledgers, exam cards & results until verified & claimed
    if (!emailVerifiedState || !studentProfile || !studentDocId) {
      return (
        <PortalErrorBoundary>
          <div className="student-portal-root">
            <StudentClaimGatePage
              firebaseUser={firebaseUser}
              emailVerified={emailVerifiedState}
              pendingClaim={pendingClaim}
              onClaimed={(docId) => setClaimedDocIdHint(docId)}
              onRefreshSession={refreshStudentClaimState}
              onSignOut={handleStudentLogout}
            />
          </div>
        </PortalErrorBoundary>
      );
    }

    return (
      <PortalErrorBoundary>
        <div className="student-portal-root">
          <PortalLayout
            currentRoute={studentRoute}
            student={studentProfile}
            onNavigate={handleStudentNavigate}
            onLogout={handleStudentLogout}
          >
            {renderStudentPage(studentDocId, studentProfile)}
          </PortalLayout>
        </div>
      </PortalErrorBoundary>
    );
  }

  // Unauthenticated Login / Signup / Reset / Admin Login Screens
  return (
    <PortalErrorBoundary>
      <div className="student-portal-root">
        {authRoute === "admin-login" ? (
          <AdminLoginPage
            onNavigate={(r) => setAuthRoute(r)}
            onAdminAuthenticated={() => {
              setSessionRole("admin");
              setAuthRoute("login");
            }}
            onEnterDemoAdmin={
              IS_DEMO_SWITCHER_ENABLED
                ? () => {
                    setAdminDemoMode(true);
                    setAuthRoute("login");
                  }
                : undefined
            }
          />
        ) : authRoute === "signup" ? (
          <AuthPage mode="signup" onNavigate={(r) => setAuthRoute(r)} />
        ) : authRoute === "reset-password" ? (
          <AuthPage mode="reset-password" onNavigate={(r) => setAuthRoute(r)} />
        ) : (
          <AuthPage mode="login" onNavigate={(r) => setAuthRoute(r)} />
        )}
      </div>
    </PortalErrorBoundary>
  );
}

export default App;
