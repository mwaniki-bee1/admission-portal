import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  User,
} from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { auth, db, testFirestoreConnection } from "../config/firebase";
import { DEMO_STAFF_ROLES } from "../data/seedData";
import { DepartmentRole, StaffUser } from "../types/portal";

/**
 * Production Lock: Demo Role Switcher is strictly compiled out unless BOTH
 * Vite dev mode AND explicit VITE_ENABLE_DEMO_SWITCHER='true' are active.
 */
export const IS_DEMO_SWITCHER_ENABLED =
  import.meta.env.DEV === true &&
  import.meta.env.VITE_ENABLE_DEMO_SWITCHER === "true";

const IDLE_WARN_MS = 12 * 60 * 1000; // 12 minutes
const IDLE_LOGOUT_MS = 15 * 60 * 1000; // 15 minutes

const UNAUTHENTICATED_FALLBACK_STAFF: StaffUser = {
  uid: "unauthenticated",
  name: "Unverified Session",
  email: "",
  pfNumber: "NONE",
  title: "Restricted Access",
  department: "academics",
  centerId: "main_tvet",
  isDemo: false,
};

interface AuthContextValue {
  staff: StaffUser;
  firebaseUser: User | null;
  authReady: boolean;
  isLiveAuth: boolean;
  claimsVerified: boolean;
  claimsError: string | null;
  tokenClaimsRaw: Record<string, unknown> | null;
  lastTokenRefreshAt: string | null;
  idleWarningSecondsLeft: number | null;
  staySignedIn: () => void;
  refreshStaffClaims: () => Promise<boolean>;
  theme: "light" | "dark";
  toggleTheme: () => void;
  selectDemoRole: (uid: string) => void;
  signInLiveEmail: (email: string, password: string) => Promise<void>;
  signInLiveGoogle: () => Promise<void>;
  signOutSession: (reason?: "idle" | "revoked" | "manual") => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function parseVerifiedDepartmentClaim(raw: unknown): DepartmentRole | null {
  const val = String(raw || "").trim().toLowerCase();
  if (val === "super_admin" || val === "executive") return "super_admin";
  if (val === "academics") return "academics";
  if (val === "finance") return "finance";
  if (val === "welfare" || val === "services") return "welfare";
  return null;
}

export function clearCachedClientSessionState(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem("kvtc_admin_theme");
    sessionStorage.clear();
  } catch {
    // Ignore storage access errors in restricted contexts
  }
}

export const AuthProvider: React.FC<{
  children: React.ReactNode;
  onAutoSignedOut?: (reason: "idle" | "revoked") => void;
}> = ({ children, onAutoSignedOut }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [staff, setStaff] = useState<StaffUser>(() =>
    IS_DEMO_SWITCHER_ENABLED ? DEMO_STAFF_ROLES[0] : UNAUTHENTICATED_FALLBACK_STAFF
  );
  const [authReady, setAuthReady] = useState(false);
  const [claimsVerified, setClaimsVerified] = useState<boolean>(
    IS_DEMO_SWITCHER_ENABLED
  );
  const [claimsError, setClaimsError] = useState<string | null>(null);
  const [tokenClaimsRaw, setTokenClaimsRaw] = useState<Record<string, unknown> | null>(
    null
  );
  const [lastTokenRefreshAt, setLastTokenRefreshAt] = useState<string | null>(null);

  const [theme, setTheme] = useState<"light" | "dark">(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("kvtc_admin_theme") === "dark" ? "dark" : "light";
    }
    return "light";
  });

  // Idle session monitoring state
  const lastActivityRef = useRef<number>(Date.now());
  const [idleWarningSecondsLeft, setIdleWarningSecondsLeft] = useState<number | null>(
    null
  );
  const knownClaimsVersionRef = useRef<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("kvtc_admin_theme", theme);
    }
  }, [theme]);

  const applyVerifiedClaimsFromUser = useCallback(
    async (user: User): Promise<boolean> => {
      try {
        // Force token refresh so newly assigned or revoked custom claims apply immediately
        const tokenRes = await user.getIdTokenResult(true);
        const claims = (tokenRes.claims || {}) as Record<string, unknown>;
        setTokenClaimsRaw(claims);
        setLastTokenRefreshAt(new Date().toISOString());

        const dept = parseVerifiedDepartmentClaim(claims.department);
        const centerId =
          typeof claims.centerId === "string" ? claims.centerId.trim() : "";

        if (!dept || !centerId) {
          setClaimsVerified(false);
          setClaimsError(
            "Verified Firebase Auth custom claims (department & centerId) are missing or have been revoked for this account."
          );
          setStaff({
            ...UNAUTHENTICATED_FALLBACK_STAFF,
            uid: user.uid,
            name: user.displayName || user.email?.split("@")[0] || "Staff User",
            email: user.email || "",
          });
          return false;
        }

        const safeCenterId = dept === "super_admin" ? centerId || "all" : centerId;
        const claimTitle =
          typeof claims.title === "string" && claims.title.trim()
            ? claims.title.trim()
            : dept === "super_admin"
            ? "Chief Principal (Super Admin)"
            : `${dept.charAt(0).toUpperCase() + dept.slice(1)} Officer`;
        const claimPf =
          typeof claims.pfNumber === "string" && claims.pfNumber.trim()
            ? claims.pfNumber.trim()
            : `PF-${user.uid.slice(0, 6).toUpperCase()}`;

        setClaimsVerified(true);
        setClaimsError(null);
        setStaff({
          uid: user.uid,
          name: user.displayName || user.email?.split("@")[0] || "KVTC Staff",
          email: user.email || "",
          pfNumber: claimPf,
          title: claimTitle,
          department: dept,
          centerId: safeCenterId,
          isDemo: false,
        });
        return true;
      } catch (err: unknown) {
        setClaimsVerified(false);
        setClaimsError(
          err instanceof Error
            ? err.message
            : "Unable to verify Firebase Auth ID token claims."
        );
        return false;
      }
    },
    []
  );

  const refreshStaffClaims = useCallback(async (): Promise<boolean> => {
    const current = auth.currentUser;
    if (!current) return false;
    return applyVerifiedClaimsFromUser(current);
  }, [applyVerifiedClaimsFromUser]);

  const signOutSession = useCallback(
    async (reason: "idle" | "revoked" | "manual" = "manual") => {
      clearCachedClientSessionState();
      setIdleWarningSecondsLeft(null);
      knownClaimsVersionRef.current = null;
      if (auth.currentUser) {
        await signOut(auth);
      }
      setFirebaseUser(null);
      setTokenClaimsRaw(null);
      setClaimsVerified(IS_DEMO_SWITCHER_ENABLED);
      setClaimsError(null);
      setStaff(
        IS_DEMO_SWITCHER_ENABLED
          ? DEMO_STAFF_ROLES[0]
          : UNAUTHENTICATED_FALLBACK_STAFF
      );
      if (reason === "idle" || reason === "revoked") {
        onAutoSignedOut?.(reason);
      }
    },
    [onAutoSignedOut]
  );

  // Primary Firebase Auth listener: exclusively trusts verified ID token claims
  useEffect(() => {
    void testFirestoreConnection();

    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setTokenClaimsRaw(null);
        setClaimsError(null);
        setClaimsVerified(IS_DEMO_SWITCHER_ENABLED);
        setStaff(
          IS_DEMO_SWITCHER_ENABLED
            ? DEMO_STAFF_ROLES[0]
            : UNAUTHENTICATED_FALLBACK_STAFF
        );
        setAuthReady(true);
        return;
      }

      try {
        await applyVerifiedClaimsFromUser(user);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, [applyVerifiedClaimsFromUser]);

  // Listen to `users/{uid}.claimsUpdatedAt` solely as a signal to force-refresh ID token
  // when an administrator updates or revokes staff roles via scripts/setStaffClaims.ts.
  useEffect(() => {
    if (!firebaseUser) return;

    const unsub = onSnapshot(
      doc(db, "users", firebaseUser.uid),
      async (snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        const version = data?.claimsUpdatedAt ? String(data.claimsUpdatedAt) : null;
        if (!version) return;

        if (knownClaimsVersionRef.current === null) {
          knownClaimsVersionRef.current = version;
          return;
        }

        if (knownClaimsVersionRef.current !== version) {
          knownClaimsVersionRef.current = version;
          const ok = await applyVerifiedClaimsFromUser(firebaseUser);
          if (!ok) {
            await signOutSession("revoked");
          }
        }
      },
      () => {
        // Silently ignore if user doc doesn't exist or rules restrict read
      }
    );

    return () => unsub();
  }, [firebaseUser, applyVerifiedClaimsFromUser, signOutSession]);

  // Shared-computer Idle Session Monitor:
  // Warns at 12 minutes; forces sign-out + cache clearing at 15 minutes.
  useEffect(() => {
    const isSessionActive = Boolean(firebaseUser) || IS_DEMO_SWITCHER_ENABLED;
    if (!isSessionActive) return;

    lastActivityRef.current = Date.now();
    const recordActivity = () => {
      // Only auto-reset idle timer if the warning countdown hasn't opened yet
      if (Date.now() - lastActivityRef.current < IDLE_WARN_MS) {
        lastActivityRef.current = Date.now();
      }
    };

    const events: Array<keyof WindowEventMap> = [
      "mousemove",
      "keydown",
      "mousedown",
      "touchstart",
      "scroll",
    ];
    events.forEach((evt) =>
      window.addEventListener(evt, recordActivity, { passive: true })
    );

    const interval = window.setInterval(() => {
      const elapsed = Date.now() - lastActivityRef.current;
      if (elapsed >= IDLE_LOGOUT_MS) {
        void signOutSession("idle");
      } else if (elapsed >= IDLE_WARN_MS) {
        const remainingSec = Math.max(
          0,
          Math.ceil((IDLE_LOGOUT_MS - elapsed) / 1000)
        );
        setIdleWarningSecondsLeft(remainingSec);
      } else {
        setIdleWarningSecondsLeft((prev) => (prev !== null ? null : prev));
      }
    }, 1000);

    return () => {
      window.clearInterval(interval);
      events.forEach((evt) => window.removeEventListener(evt, recordActivity));
    };
  }, [firebaseUser, signOutSession]);

  const staySignedIn = useCallback(() => {
    lastActivityRef.current = Date.now();
    setIdleWarningSecondsLeft(null);
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  };

  const selectDemoRole = (uid: string) => {
    if (!IS_DEMO_SWITCHER_ENABLED || firebaseUser) return;
    const matched = DEMO_STAFF_ROLES.find((r) => r.uid === uid);
    if (matched) {
      setClaimsVerified(true);
      setClaimsError(null);
      setStaff(matched);
    }
  };

  const signInLiveEmail = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  };

  const signInLiveGoogle = async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  };

  return (
    <AuthContext.Provider
      value={{
        staff,
        firebaseUser,
        authReady,
        isLiveAuth: Boolean(firebaseUser),
        claimsVerified,
        claimsError,
        tokenClaimsRaw,
        lastTokenRefreshAt,
        idleWarningSecondsLeft,
        staySignedIn,
        refreshStaffClaims,
        theme,
        toggleTheme,
        selectDemoRole,
        signInLiveEmail,
        signInLiveGoogle,
        signOutSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
