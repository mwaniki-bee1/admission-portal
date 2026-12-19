import React, { useState } from "react";
import {
  signInWithEmailAndPassword,
  signOut,
  getMultiFactorResolver,
  TotpMultiFactorGenerator,
  MultiFactorResolver,
  MultiFactorError,
  User,
} from "firebase/auth";
import { ShieldCheck, Mail, Lock, ArrowLeft, AlertCircle, Smartphone, LayoutDashboard } from "lucide-react";
import { auth } from "../firebase";
import { IS_DEMO_SWITCHER_ENABLED, parseVerifiedDepartmentClaim } from "../context/AuthContext";
import { PortalRoute } from "../types/routes";

interface AdminLoginPageProps {
  onNavigate: (route: PortalRoute) => void;
  onAdminAuthenticated: () => void;
  onEnterDemoAdmin?: () => void;
}

export const AdminLoginPage: React.FC<AdminLoginPageProps> = ({
  onNavigate,
  onAdminAuthenticated,
  onEnterDemoAdmin,
}) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // TOTP Multi-Factor Challenge State
  const [mfaResolver, setMfaResolver] = useState<MultiFactorResolver | null>(null);
  const [mfaHintUid, setMfaHintUid] = useState<string | null>(null);
  const [mfaHintLabel, setMfaHintLabel] = useState<string>("Authenticator App");
  const [otpCode, setOtpCode] = useState("");

  const verifyAdminRecord = async (user: User) => {
    const tokenRes = await user.getIdTokenResult(true);
    const dept = parseVerifiedDepartmentClaim(tokenRes.claims?.department);
    const centerId =
      typeof tokenRes.claims?.centerId === "string"
        ? tokenRes.claims.centerId.trim()
        : "";

    if (dept && centerId) {
      onAdminAuthenticated();
      return;
    }

    await signOut(auth);
    throw new Error(
      "Access Denied: This account lacks verified Firebase Auth staff claims (department & centerId)."
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      await verifyAdminRecord(cred.user);
    } catch (err: unknown) {
      const authErr = err as { code?: string; message?: string };
      if (authErr.code === "auth/multi-factor-auth-required") {
        try {
          const resolver = getMultiFactorResolver(auth, err as MultiFactorError);
          const totpHint = resolver.hints.find(
            (h) => h.factorId === TotpMultiFactorGenerator.FACTOR_ID
          );
          if (!totpHint) {
            setErrorMsg(
              "This account requires a second factor that is not a TOTP authenticator app."
            );
          } else {
            setMfaResolver(resolver);
            setMfaHintUid(totpHint.uid);
            setMfaHintLabel(totpHint.displayName || "Authenticator App");
            setOtpCode("");
          }
        } catch {
          setErrorMsg("Unable to initialize two-factor verification. Please try again.");
        }
      } else if (
        authErr.code === "auth/user-not-found" ||
        authErr.code === "auth/wrong-password" ||
        authErr.code === "auth/invalid-credential"
      ) {
        setErrorMsg("Invalid staff email or password.");
      } else {
        setErrorMsg(authErr.message || "Authentication failed.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaResolver || !mfaHintUid) return;
    const cleanOtp = otpCode.replace(/\s+/g, "");
    if (!/^\d{6}$/.test(cleanOtp)) {
      setErrorMsg("Enter the 6-digit code from your authenticator app.");
      return;
    }

    setErrorMsg(null);
    setLoading(true);
    try {
      const assertion = TotpMultiFactorGenerator.assertionForSignIn(mfaHintUid, cleanOtp);
      const cred = await mfaResolver.resolveSignIn(assertion);
      await verifyAdminRecord(cred.user);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === "auth/invalid-verification-code") {
        setErrorMsg("Invalid authenticator code. Wait for the next code and try again.");
      } else if (code === "auth/code-expired") {
        setErrorMsg("Verification session expired. Please sign in with your password again.");
        setMfaResolver(null);
        setMfaHintUid(null);
      } else {
        setErrorMsg(
          err instanceof Error ? err.message : "Two-factor verification failed."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10">
      <div className="neu-card w-full max-w-[440px] p-8 sm:p-10 border-t-4 border-[#1e3a8a]">
        <div className="flex items-center gap-2 text-xs font-bold text-[#007a3d] mb-3">
          <ShieldCheck className="w-4 h-4" />
          <span>Kangaru VTC · Unified Administration</span>
        </div>

        <h1 className="text-2xl font-bold text-[#1e3a8a]">
          {mfaResolver ? "Verify Authenticator Code" : "Kangaru VTC Admin Portal"}
        </h1>
        <p className="text-sm text-[#565d7b] mt-1 mb-6">
          {mfaResolver
            ? `Enter the 6-digit TOTP code from "${mfaHintLabel}" to complete staff sign-in.`
            : "Sign in with your authorized institutional credentials to access Academics, Finance, Student Welfare, and Center oversight."}
        </p>

        {errorMsg && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 px-3.5 py-3 text-sm text-red-800"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {!mfaResolver ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="adminEmail" className="block text-xs font-semibold text-[#565d7b] mb-1.5 ml-1">
                Institutional Staff Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#565d7b] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="adminEmail"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="staff@kangaruvtc.ac.ke"
                  className="neu-input w-full py-3.5 pl-11 pr-4 text-sm font-medium"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="adminPassword" className="block text-xs font-semibold text-[#565d7b] mb-1.5 ml-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#565d7b] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="adminPassword"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="neu-input w-full py-3.5 pl-11 pr-4 text-sm font-medium"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-6 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-[#1e3a8a] to-[#007a3d] shadow-md hover:opacity-95 transition-opacity cursor-pointer disabled:opacity-60"
            >
              {loading ? "Verifying Staff Access..." : "Sign In to Admin Portal"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyMfa} className="space-y-4">
            <div>
              <label htmlFor="adminMfaOtp" className="block text-xs font-semibold text-[#565d7b] mb-1.5 ml-1">
                6-Digit Authenticator Code
              </label>
              <div className="relative">
                <Smartphone className="w-4 h-4 text-[#565d7b] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="adminMfaOtp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="123456"
                  className="neu-input w-full py-3.5 pl-11 pr-4 text-base font-bold tracking-[0.35em] font-tabular"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-6 rounded-xl font-bold text-sm text-white bg-[#007a3d] hover:bg-[#006633] shadow-md transition-colors cursor-pointer disabled:opacity-60"
            >
              {loading ? "Verifying Code..." : "Verify & Continue"}
            </button>

            <button
              type="button"
              onClick={() => {
                setMfaResolver(null);
                setMfaHintUid(null);
                setOtpCode("");
                setErrorMsg(null);
              }}
              className="neu-btn w-full py-2.5 text-xs font-semibold text-[#565d7b] cursor-pointer"
            >
              Use a Different Account
            </button>
          </form>
        )}

        {IS_DEMO_SWITCHER_ENABLED && onEnterDemoAdmin && !mfaResolver && (
          <div className="mt-5 pt-5 border-t border-[#bec3cf]/60">
            <button
              type="button"
              onClick={onEnterDemoAdmin}
              className="neu-btn w-full py-3 px-4 text-xs font-bold text-[#1e3a8a] inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <LayoutDashboard className="w-4 h-4 text-[#007a3d]" />
              <span>Open Unified Admin Portal (Demo Sandbox)</span>
            </button>
          </div>
        )}

        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={() => onNavigate("login")}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#565d7b] hover:text-[#1e3a8a] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Student Login</span>
          </button>
        </div>
      </div>
    </div>
  );
};
