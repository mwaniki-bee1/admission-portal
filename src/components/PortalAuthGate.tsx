import React, { useState } from "react";
import {
  getMultiFactorResolver,
  MultiFactorResolver,
  TotpMultiFactorGenerator,
} from "firebase/auth";
import {
  AlertCircle,
  BadgeCheck,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Lock,
  ShieldCheck,
} from "lucide-react";
import {
  COURSE_FEES,
  isValidAdmissionNumber,
  validateStrongPassword,
} from "../data/catalog";
import {
  DEMO_STAFF_ACCOUNTS,
  STAFF_DESIGNATION_LABELS,
} from "../data/mockAdminOversightData";
import {
  auth,
  fetchUserRoleProfile,
  resolveStaffLoginEmail,
  sendFirebasePasswordReset,
  signInWithFirebaseEmail,
  signInWithFirebaseGoogle,
  signUpStudentWithFirebase,
} from "../services/firebase";
import { PortalActor } from "../types/finance";
import { AdminDepartment, StaffAccount } from "../types/admin";

interface PortalAuthGateProps {
  onAuthenticated: (actor: PortalActor, staffAccount?: StaffAccount) => void;
  onEnterOfflineSandbox: (staffAccount?: StaffAccount) => void;
}

export const PortalAuthGate: React.FC<PortalAuthGateProps> = ({
  onAuthenticated,
  onEnterOfflineSandbox,
}) => {
  const [loginTab, setLoginTab] = useState<"student" | "staff">("student");
  const [studentMode, setStudentMode] = useState<"login" | "signup" | "reset">("login");

  // Shared credentials
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Student Sign-up fields
  const [fullName, setFullName] = useState("");
  const [admissionNumber, setAdmissionNumber] = useState("");
  const [programme, setProgramme] = useState("");
  const [phone, setPhone] = useState("");

  // Staff demo department filter
  const [demoDeptFilter, setDemoDeptFilter] = useState<AdminDepartment>("FINANCE");

  // MFA Challenge State
  const [mfaResolver, setMfaResolver] = useState<MultiFactorResolver | null>(null);
  const [totpCode, setTotpCode] = useState("");

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleAdmissionChange = (value: string) => {
    const raw = value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
    let formatted = raw.substring(0, 4);
    if (raw.length > 4) formatted += "/" + raw.substring(4, 9);
    if (raw.length > 9) formatted += "/" + raw.substring(9, 13);
    setAdmissionNumber(formatted);
  };

  const resolveAndEnter = async (
    uid: string,
    fallbackEmail: string,
    fallbackName: string,
    expectedStaffTab: boolean
  ) => {
    const profile = await fetchUserRoleProfile(uid);
    if (profile && profile.role !== "student") {
      onAuthenticated(
        {
          uid: profile.uid,
          name: profile.displayName,
          email: profile.email || fallbackEmail,
          role: profile.role,
          studentId: profile.studentId,
        },
        profile.staffAccount
      );
      return;
    }

    if (expectedStaffTab && (!profile || profile.role === "student")) {
      setErrorMsg(
        "This account does not have Staff / Admin clearance in Firestore. Use Student Login or preview a Demo Staff Sandbox role."
      );
      return;
    }

    onAuthenticated({
      uid,
      name: profile?.displayName || fallbackName || "KVTC Student",
      email: profile?.email || fallbackEmail,
      role: "student",
      studentId: uid,
    });
  };

  const handleStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanEmail = identifier.trim();
    if (!cleanEmail) {
      setErrorMsg("Enter your student email address.");
      return;
    }

    if (studentMode === "reset") {
      setLoading(true);
      try {
        await sendFirebasePasswordReset(cleanEmail);
        setSuccessMsg("Password reset instructions sent if an account exists for that email.");
      } catch {
        setSuccessMsg("Password reset instructions sent if an account exists for that email.");
      } finally {
        setLoading(false);
      }
      return;
    }

    if (studentMode === "login") {
      setLoading(true);
      try {
        const user = await signInWithFirebaseEmail(cleanEmail, password);
        await resolveAndEnter(
          user.uid,
          user.email || cleanEmail,
          user.displayName || "KVTC Student",
          false
        );
      } catch (err: unknown) {
        const fbErr = err as { code?: string };
        if (fbErr?.code === "auth/multi-factor-auth-required") {
          try {
            const resolver = getMultiFactorResolver(auth, err as never);
            setMfaResolver(resolver);
            setErrorMsg("Enter your 6-digit authenticator code.");
          } catch {
            setErrorMsg("Multi-factor verification required.");
          }
        } else {
          setErrorMsg("Invalid student email or password.");
        }
      } finally {
        setLoading(false);
      }
      return;
    }

    // Student Sign-up
    const cleanName = fullName.trim();
    const cleanAdm = admissionNumber.trim().toUpperCase();
    if (!cleanName || cleanName.length < 2) {
      setErrorMsg("Enter your full legal name.");
      return;
    }
    if (!isValidAdmissionNumber(cleanAdm)) {
      setErrorMsg("Enter a valid Admission Number (e.g., E222/34231/2025).");
      return;
    }
    if (!programme || !COURSE_FEES[programme]) {
      setErrorMsg("Select your KNEC or NITA programme.");
      return;
    }
    const pwdCheck = validateStrongPassword(password);
    if (!pwdCheck.valid) {
      setErrorMsg(pwdCheck.message || "Choose a stronger password.");
      return;
    }

    setLoading(true);
    try {
      const user = await signUpStudentWithFirebase({
        fullName: cleanName,
        admissionNumber: cleanAdm,
        programme,
        email: cleanEmail,
        password,
        phone: phone.trim(),
      });
      await resolveAndEnter(user.uid, cleanEmail, cleanName, false);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      setErrorMsg(
        code === "auth/email-already-in-use"
          ? "This email is already registered. Sign in instead."
          : err instanceof Error
          ? err.message
          : "Could not create student account."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleStaffSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!identifier.trim() || !password) {
      setErrorMsg("Enter your Staff PF Number or institutional email and password.");
      return;
    }

    setLoading(true);
    try {
      const resolvedEmail = await resolveStaffLoginEmail(identifier);
      const user = await signInWithFirebaseEmail(resolvedEmail, password);
      await resolveAndEnter(
        user.uid,
        user.email || resolvedEmail,
        user.displayName || "Staff Officer",
        true
      );
    } catch (err: unknown) {
      const fbErr = err as { code?: string };
      if (fbErr?.code === "auth/multi-factor-auth-required") {
        try {
          const resolver = getMultiFactorResolver(auth, err as never);
          setMfaResolver(resolver);
          setErrorMsg("Enter the 6-digit TOTP authenticator code for your staff account.");
        } catch {
          setErrorMsg("Multi-factor verification required.");
        }
      } else {
        setErrorMsg(
          "Invalid Staff PF Number / Email or password. For offline testing without live credentials, select a Demo Staff Account on the right."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyTotp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaResolver) return;
    setErrorMsg(null);
    setLoading(true);
    try {
      const hint = mfaResolver.hints.find(
        (h) => h.factorId === TotpMultiFactorGenerator.FACTOR_ID
      );
      if (!hint) {
        setErrorMsg("No TOTP authenticator enrolled on this account.");
        setLoading(false);
        return;
      }
      const assertion = TotpMultiFactorGenerator.assertionForSignIn(
        hint.uid,
        totpCode.trim()
      );
      const cred = await mfaResolver.resolveSignIn(assertion);
      await resolveAndEnter(
        cred.user.uid,
        cred.user.email || identifier,
        cred.user.displayName || "Staff User",
        loginTab === "staff"
      );
    } catch {
      setErrorMsg("Invalid 6-digit authenticator code.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setErrorMsg(null);
    setLoading(true);
    try {
      const user = await signInWithFirebaseGoogle();
      await resolveAndEnter(user.uid, user.email || "", user.displayName || "KVTC User", false);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Google Sign-In failed.");
    } finally {
      setLoading(false);
    }
  };

  const courses = Object.keys(COURSE_FEES);
  const filteredStaffDemos = DEMO_STAFF_ACCOUNTS.filter(
    (s) => s.department === demoDeptFilter
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center items-center px-4 py-10">
      <div
        className={`w-full ${
          loginTab === "staff" ? "max-w-4xl" : "max-w-md"
        } bg-white border border-[#E2E8F0] rounded-xl overflow-hidden shadow-sm transition-all`}
      >
        {/* Top Institutional Banner */}
        <div className="bg-[#0F294A] text-white px-6 py-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold text-emerald-300">
              TVETA &amp; NITA Accredited · TVETA/PUBLIC/VTC/0085/2021 · Technical Training for Life
            </p>
            <h1 className="text-lg sm:text-xl font-extrabold mt-0.5">
              KVTC Unified Student &amp; Staff Oversight Portal
            </h1>
          </div>
          <span className="text-xs font-mono-code text-slate-300">
            0712 177 293 · kangaruvtc@gmail.com
          </span>
        </div>

        {/* Two-Tab Login Switcher */}
        <div className="grid grid-cols-2 border-b border-[#E2E8F0] bg-[#F8FAFC]">
          <button
            type="button"
            onClick={() => {
              setLoginTab("student");
              setMfaResolver(null);
              setErrorMsg(null);
              setSuccessMsg(null);
            }}
            className={`py-3.5 px-4 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 border-b-2 transition-colors cursor-pointer ${
              loginTab === "student"
                ? "border-[#0F294A] bg-white text-[#0F294A]"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            <span>Student Login</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setLoginTab("staff");
              setMfaResolver(null);
              setErrorMsg(null);
              setSuccessMsg(null);
            }}
            className={`py-3.5 px-4 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 border-b-2 transition-colors cursor-pointer ${
              loginTab === "staff"
                ? "border-[#0F294A] bg-white text-[#0F294A]"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>Staff &amp; Admin Login</span>
          </button>
        </div>

        <div className="p-6 space-y-5">
          {errorMsg && (
            <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-900">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="flex items-start gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-900">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#15803D]" />
              <span>{successMsg}</span>
            </div>
          )}

          {mfaResolver ? (
            <form onSubmit={handleVerifyTotp} className="space-y-4 max-w-md mx-auto">
              <div>
                <label htmlFor="gateTotp" className="block text-xs font-semibold text-slate-600 mb-1">
                  Staff 6-Digit Authenticator Code (TOTP)
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="gateTotp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={totpCode}
                    onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ""))}
                    placeholder="123456"
                    className="w-full pl-9 pr-3 py-2.5 text-sm font-mono-code border border-[#E2E8F0] rounded-lg"
                    required
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 text-xs font-bold text-white bg-[#0F294A] hover:bg-[#173B6B] rounded-lg cursor-pointer"
              >
                {loading ? "Verifying..." : "Verify Staff Authenticator"}
              </button>
            </form>
          ) : loginTab === "student" ? (
            /* TAB 1: STUDENT LOGIN (Existing Flow Intact) */
            <div className="space-y-5">
              <form onSubmit={handleStudentSubmit} className="space-y-3.5">
                {studentMode === "signup" && (
                  <>
                    <div>
                      <label htmlFor="sgName" className="block text-xs font-semibold text-slate-600 mb-1">
                        Full Name
                      </label>
                      <input
                        id="sgName"
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g., Brian Wahome"
                        className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-lg"
                        required
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="sgAdm" className="block text-xs font-semibold text-slate-600 mb-1">
                          Admission No
                        </label>
                        <input
                          id="sgAdm"
                          type="text"
                          value={admissionNumber}
                          onChange={(e) => handleAdmissionChange(e.target.value)}
                          placeholder="E222/34231/2025"
                          className="w-full px-3 py-2 text-sm font-mono-code uppercase border border-[#E2E8F0] rounded-lg"
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor="sgPhone" className="block text-xs font-semibold text-slate-600 mb-1">
                          M-Pesa Phone
                        </label>
                        <input
                          id="sgPhone"
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="0712345678"
                          className="w-full px-3 py-2 text-sm font-mono-code border border-[#E2E8F0] rounded-lg"
                        />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="sgProg" className="block text-xs font-semibold text-slate-600 mb-1">
                        Programme
                      </label>
                      <select
                        id="sgProg"
                        value={programme}
                        onChange={(e) => setProgramme(e.target.value)}
                        className="w-full px-3 py-2 text-xs border border-[#E2E8F0] rounded-lg"
                        required
                      >
                        <option value="">Select KNEC / NITA Programme</option>
                        {courses.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                )}

                <div>
                  <label htmlFor="stuEmail" className="block text-xs font-semibold text-slate-600 mb-1">
                    Student Email
                  </label>
                  <input
                    id="stuEmail"
                    type="email"
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="student@kangaruvtc.ac.ke"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E2E8F0] rounded-lg"
                    required
                  />
                </div>

                {studentMode !== "reset" && (
                  <div>
                    <label htmlFor="stuPwd" className="block text-xs font-semibold text-slate-600 mb-1">
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="stuPwd"
                        type={showPassword ? "text" : "password"}
                        autoComplete={studentMode === "login" ? "current-password" : "new-password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="w-full px-3.5 py-2.5 pr-10 text-sm border border-[#E2E8F0] rounded-lg"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((p) => !p)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {studentMode === "signup" && (
                      <p className="text-[11px] text-slate-500 mt-1">
                        Minimum 12 characters with uppercase, lowercase, and a number or symbol.
                      </p>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 text-sm font-bold text-white bg-[#0F294A] hover:bg-[#173B6B] rounded-lg cursor-pointer disabled:opacity-50"
                >
                  {loading
                    ? "Authenticating..."
                    : studentMode === "login"
                    ? "Sign In to Student Portal"
                    : studentMode === "signup"
                    ? "Create Student Account"
                    : "Send Reset Link"}
                </button>
              </form>

              {studentMode !== "reset" && (
                <>
                  <div className="flex items-center gap-3 text-[11px] text-slate-400">
                    <div className="h-px flex-1 bg-[#E2E8F0]" />
                    <span>OR</span>
                    <div className="h-px flex-1 bg-[#E2E8F0]" />
                  </div>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleGoogle}
                    className="w-full py-2.5 text-xs font-semibold text-[#0F294A] bg-white border border-[#E2E8F0] hover:bg-slate-50 rounded-lg cursor-pointer disabled:opacity-50"
                  >
                    Continue with Google
                  </button>
                </>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 pt-2 border-t border-[#E2E8F0]">
                {studentMode === "login" ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setStudentMode("signup")}
                      className="font-semibold text-[#0F294A] hover:underline cursor-pointer"
                    >
                      New Student Sign-Up
                    </button>
                    <button
                      type="button"
                      onClick={() => setStudentMode("reset")}
                      className="text-slate-500 hover:underline cursor-pointer"
                    >
                      Forgot Password?
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setStudentMode("login");
                      setErrorMsg(null);
                    }}
                    className="font-semibold text-[#0F294A] hover:underline cursor-pointer"
                  >
                    Back to Student Sign In
                  </button>
                )}
              </div>

              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3 space-y-2 text-[11px] text-slate-600">
                <div className="flex items-center gap-1.5 font-semibold text-[#0F294A]">
                  <Lock className="w-3.5 h-3.5 text-[#15803D]" />
                  <span>Full Student Portal Access</span>
                </div>
                <p>
                  Includes Fee Payment (M-Pesa STK), Proforma, Fee Statement, Fee Structure, Unit Registration, Result Slip, Exam Card, Hostel Booking, Repairs &amp; Clearance.
                </p>
                <button
                  type="button"
                  onClick={() => onEnterOfflineSandbox()}
                  className="w-full py-2 text-xs font-semibold text-slate-700 bg-white border border-[#E2E8F0] hover:bg-slate-100 rounded-md inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#D97706]" />
                  <span>Preview Student Portal (Offline Demo Sandbox)</span>
                </button>
              </div>
            </div>
          ) : (
            /* TAB 2: STAFF & ADMIN LOGIN */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left: Live Staff Firebase Auth Form */}
              <div className="lg:col-span-5 space-y-4">
                <div>
                  <h2 className="text-sm font-bold text-[#0F294A]">
                    Staff PF Number / Institutional Email Sign-In
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Your department, designation, and permissions are verified automatically from Firestore upon login.
                  </p>
                </div>

                <form onSubmit={handleStaffSubmit} className="space-y-3.5">
                  <div>
                    <label htmlFor="staffIdentifier" className="block text-xs font-semibold text-slate-600 mb-1">
                      Staff PF Number or Institutional Email
                    </label>
                    <input
                      id="staffIdentifier"
                      type="text"
                      autoComplete="username"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="PF-KVTC-0102 or bursar@kangaruvtc.ac.ke"
                      className="w-full px-3.5 py-2.5 text-sm font-mono-code border border-[#E2E8F0] rounded-lg"
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="staffPwd" className="block text-xs font-semibold text-slate-600 mb-1">
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="staffPwd"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="w-full px-3.5 py-2.5 pr-10 text-sm border border-[#E2E8F0] rounded-lg"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((p) => !p)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 text-sm font-bold text-white bg-[#0F294A] hover:bg-[#173B6B] rounded-lg cursor-pointer disabled:opacity-50"
                  >
                    {loading ? "Verifying Credentials..." : "Sign In to Staff Workspace"}
                  </button>
                </form>

                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3 text-[11px] text-slate-600 space-y-1">
                  <div className="flex items-center gap-1.5 font-semibold text-[#0F294A]">
                    <Lock className="w-3.5 h-3.5 text-[#15803D]" />
                    <span>Zero Self-Elevation Policy</span>
                  </div>
                  <p>
                    Signed-in staff are locked to their Firestore designation. Only Chief Principal &amp; Internal Auditor accounts unlock the cross-department Workspace Switcher.
                  </p>
                </div>
              </div>

              {/* Right: Quick-Select Demo Staff Accounts (Sandbox) */}
              <div className="lg:col-span-7 border border-[#E2E8F0] rounded-xl p-4 bg-[#F8FAFC] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#0F294A]">
                      Demo Staff Sandbox Accounts (Instant Preview)
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Select any department &amp; designation to test role-scoped oversight tools offline.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {(
                    [
                      { id: "FINANCE", label: "Finance" },
                      { id: "ACADEMICS", label: "Academics" },
                      { id: "SERVICES", label: "Services" },
                      { id: "EXECUTIVE", label: "Principal / Audit" },
                    ] as Array<{ id: AdminDepartment; label: string }>
                  ).map((dept) => (
                    <button
                      key={dept.id}
                      type="button"
                      onClick={() => setDemoDeptFilter(dept.id)}
                      className={`py-2 px-2.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                        demoDeptFilter === dept.id
                          ? "bg-[#0F294A] text-white border-[#0F294A]"
                          : "bg-white text-slate-700 border-[#E2E8F0] hover:border-slate-400"
                      }`}
                    >
                      {dept.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {filteredStaffDemos.map((staff) => (
                    <button
                      key={staff.uid}
                      type="button"
                      onClick={() => onEnterOfflineSandbox(staff)}
                      className="text-left p-3 rounded-lg bg-white border border-[#E2E8F0] hover:border-[#0F294A] transition-colors cursor-pointer space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#0F294A] truncate">
                          {STAFF_DESIGNATION_LABELS[staff.designation]}
                        </span>
                        <BadgeCheck className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                      </div>
                      <p className="text-xs font-medium text-slate-800 truncate">
                        {staff.fullName}
                      </p>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono-code pt-1">
                        <span>{staff.pfNumber}</span>
                        <span>{staff.permissions.length} perms</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
