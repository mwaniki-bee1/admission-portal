import React, { useState, useEffect, useRef } from "react";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup,
} from "firebase/auth";
import {
  User,
  UserPlus,
  KeyRound,
  Mail,
  Lock,
  Eye,
  EyeOff,
  GraduationCap,
  Hash,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { auth } from "../firebase";
import {
  INSTITUTION_INFO,
  validateStrongPassword,
  isValidAdmissionNumber,
} from "../data/catalog";
import { PortalRoute } from "../types/routes";

interface AuthPageProps {
  mode: "login" | "signup" | "reset-password";
  onNavigate: (route: PortalRoute) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ mode, onNavigate }) => {
  const [fullName, setFullName] = useState("");
  const [admissionNo, setAdmissionNo] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [emailAlreadyRegistered, setEmailAlreadyRegistered] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setErrorMsg(null);
    setEmailAlreadyRegistered(false);
    setSuccessMsg(null);
  }, [mode]);

  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const handleMouseMove = (e: MouseEvent) => {
      const card = cardRef.current;
      if (!card) return;
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left - rect.width / 2) / (rect.width / 2);
      const y = (e.clientY - rect.top - rect.height / 2) / (rect.height / 2);
      const clampX = Math.max(-1.2, Math.min(1.2, x));
      const clampY = Math.max(-1.2, Math.min(1.2, y));
      card.style.boxShadow = `${clampX * 18}px ${clampY * 18}px 44px #bec3cf, ${-clampX * 18}px ${-clampY * 18}px 44px #ffffff`;
    };

    document.addEventListener("mousemove", handleMouseMove);
    return () => document.removeEventListener("mousemove", handleMouseMove);
  }, []);

  const handleAdmissionChange = (value: string) => {
    setAdmissionNo(value.toUpperCase().replace(/[^A-Z0-9/]/g, ""));
  };

  const handleGoogleAuth = async () => {
    setErrorMsg(null);
    setGoogleLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      // App.tsx routes authenticated users through email_verified + pre-registered admission claim check
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Google verification failed. Please try again.";
      setErrorMsg(msg);
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMsg("Please enter your email address.");
      return;
    }

    if (mode === "reset-password") {
      setLoading(true);
      try {
        await sendPasswordResetEmail(auth, trimmedEmail);
        setSuccessMsg(
          "If an account exists for that email address, password reset instructions have been sent."
        );
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code;
        if (code === "auth/invalid-email") {
          setErrorMsg("Please enter a valid email address.");
        } else if (code === "auth/too-many-requests") {
          setErrorMsg("Too many reset requests. Please wait a few minutes before trying again.");
        } else {
          setSuccessMsg(
            "If an account exists for that email address, password reset instructions have been sent."
          );
        }
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!password) {
      setErrorMsg("Please enter your password.");
      return;
    }

    if (mode === "login") {
      setLoading(true);
      try {
        await signInWithEmailAndPassword(auth, trimmedEmail, password);
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code;
        if (
          code === "auth/user-not-found" ||
          code === "auth/wrong-password" ||
          code === "auth/invalid-credential"
        ) {
          setErrorMsg("Invalid email or password.");
        } else {
          setErrorMsg("Sign in failed. Please check your credentials and try again.");
        }
      } finally {
        setLoading(false);
      }
      return;
    }

    // Sign-Up Flow: Creates verified-email Auth identity ONLY; student record must be pre-registered by Academics
    const cleanName = fullName.trim();
    const cleanAdm = admissionNo.trim().toUpperCase();
    if (!cleanName || !cleanAdm) {
      setErrorMsg("Please fill in your full name and official admission number.");
      return;
    }
    if (cleanName.length < 2 || cleanName.length > 100) {
      setErrorMsg("Full name must be between 2 and 100 characters.");
      return;
    }
    if (!isValidAdmissionNumber(cleanAdm)) {
      setErrorMsg("Please enter a valid admission number (e.g., B144/36000/2025 or ICT/109/2025).");
      return;
    }
    const pwdCheck = validateStrongPassword(password);
    if (!pwdCheck.valid) {
      setErrorMsg(pwdCheck.message || "Please choose a stronger password.");
      return;
    }

    setLoading(true);
    setEmailAlreadyRegistered(false);
    try {
      try {
        sessionStorage.setItem("kvtc_pending_claim_adm", cleanAdm);
      } catch {
        // ignore storage errors
      }
      const cred = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
      await updateProfile(cred.user, { displayName: cleanName });
      await sendEmailVerification(cred.user);
      setSuccessMsg(
        `Verification link sent to ${trimmedEmail}. Verify your email to claim pre-registered admission ${cleanAdm}.`
      );
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === "auth/email-already-in-use") {
        setEmailAlreadyRegistered(true);
        setErrorMsg(
          "An account for this Gmail already exists. Sign in instead to verify your email or open your dashboard — do not create a duplicate account."
        );
      } else if (code === "auth/weak-password") {
        setErrorMsg("Password must be at least 12 characters with mixed case and numbers/symbols.");
      } else if (code === "auth/invalid-email") {
        setErrorMsg("Please enter a valid Gmail address.");
      } else {
        setErrorMsg("Failed to create account. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-[440px]">
        <div ref={cardRef} className="neu-card p-8 sm:p-10 transition-transform duration-200">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-18 h-18 mx-auto mb-5 rounded-full neu-card-sm flex items-center justify-center text-[#1e3a8a]">
              {mode === "login" && <User className="w-8 h-8" />}
              {mode === "signup" && <UserPlus className="w-8 h-8" />}
              {mode === "reset-password" && <KeyRound className="w-8 h-8" />}
            </div>
            <p className="text-xs font-semibold tracking-wide text-[#007a3d] mb-0.5">
              {INSTITUTION_INFO.name}
            </p>
            <p className="text-[11px] font-medium italic text-[#d97706] mb-1.5">
              {INSTITUTION_INFO.tagline}
            </p>
            <h1 className="text-2xl font-bold text-[#2d3553]">
              {mode === "login" && "Welcome back"}
              {mode === "signup" && "Create student account"}
              {mode === "reset-password" && "Reset password"}
            </h1>
            <p className="text-sm text-[#565d7b] mt-1">
              {mode === "login" && "Sign in to access your fees, units, and exam records."}
              {mode === "signup" && "Register for the Kangaru VTC Student Portal."}
              {mode === "reset-password" && "Enter your email to receive reset instructions."}
            </p>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mb-5 flex flex-col gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-3 text-sm text-red-800"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{errorMsg}</span>
              </div>
              {emailAlreadyRegistered && mode === "signup" && (
                <button
                  type="button"
                  onClick={() => onNavigate("login")}
                  className="self-start ml-6 text-xs font-bold text-[#1e3a8a] underline hover:opacity-80 cursor-pointer"
                >
                  Switch to Sign In with this Gmail
                </button>
              )}
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="mb-5 flex items-start gap-2.5 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-3 text-sm text-emerald-800"
            >
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {mode === "signup" && (
              <>
                <div>
                  <label htmlFor="fullName" className="block text-xs font-semibold text-[#565d7b] mb-1.5 ml-1">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#565d7b] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="fullName"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g., Brian Wahome"
                      className="neu-input w-full py-3.5 pl-11 pr-4 text-sm font-medium"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="admissionNo" className="block text-xs font-semibold text-[#565d7b] mb-1.5 ml-1">
                    Pre-Registered Admission Number
                  </label>
                  <div className="relative">
                    <Hash className="w-4 h-4 text-[#565d7b] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="admissionNo"
                      type="text"
                      value={admissionNo}
                      onChange={(e) => handleAdmissionChange(e.target.value)}
                      placeholder="e.g., B144/36000/2025 or ICT/109/2025"
                      className="neu-input w-full py-3.5 pl-11 pr-4 text-sm font-medium uppercase font-tabular"
                      required
                    />
                  </div>
                  <p className="text-[11px] text-[#565d7b] mt-1.5 ml-1">
                    Use a Gmail matching your admission number (e.g.{" "}
                    <span className="font-mono-code">ict.109.2025@gmail.com</span>) for
                    instant activation.
                  </p>
                </div>
              </>
            )}

            <div>
              <label htmlFor="authEmail" className="block text-xs font-semibold text-[#565d7b] mb-1.5 ml-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#565d7b] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="authEmail"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@kangaruvtc.ac.ke"
                  className="neu-input w-full py-3.5 pl-11 pr-4 text-sm font-medium"
                  required
                />
              </div>
            </div>

            {mode !== "reset-password" && (
              <div>
                <label htmlFor="authPassword" className="block text-xs font-semibold text-[#565d7b] mb-1.5 ml-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#565d7b] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="authPassword"
                    type={showPassword ? "text" : "password"}
                    autoComplete={mode === "login" ? "current-password" : "new-password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="neu-input w-full py-3.5 pl-11 pr-12 text-sm font-medium"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="neu-btn w-9 h-9 flex items-center justify-center absolute right-2 top-1/2 -translate-y-1/2 text-[#565d7b]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {mode === "signup" && (
                  <div className="mt-2 ml-1 space-y-1.5">
                    {(() => {
                      const hasLen = password.length >= 12;
                      const hasUpperLower = /[A-Z]/.test(password) && /[a-z]/.test(password);
                      const hasDigitOrSymbol = /[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password);
                      const score = [hasLen, hasUpperLower, hasDigitOrSymbol].filter(Boolean).length;
                      return (
                        <>
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-1.5 rounded-full bg-[#bec3cf]/60 overflow-hidden flex gap-0.5">
                              <div
                                className={`h-full transition-all ${
                                  score >= 1 ? (score === 3 ? "bg-[#007a3d]" : score === 2 ? "bg-[#d97706]" : "bg-[#c81e1e]") : "bg-transparent"
                                }`}
                                style={{ width: `${(score / 3) * 100}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-bold text-[#565d7b]">
                              {password.length === 0 ? "Required" : score === 3 ? "Strong" : score === 2 ? "Fair" : "Weak"}
                            </span>
                          </div>
                          <ul className="grid grid-cols-1 gap-0.5 text-[11px] text-[#565d7b]">
                            <li className={hasLen ? "text-[#007a3d] font-semibold" : ""}>
                              {hasLen ? "✓" : "•"} At least 12 characters
                            </li>
                            <li className={hasUpperLower ? "text-[#007a3d] font-semibold" : ""}>
                              {hasUpperLower ? "✓" : "•"} Uppercase and lowercase letters
                            </li>
                            <li className={hasDigitOrSymbol ? "text-[#007a3d] font-semibold" : ""}>
                              {hasDigitOrSymbol ? "✓" : "•"} At least one number or symbol
                            </li>
                          </ul>
                        </>
                      );
                    })()}
                  </div>
                )}
              </div>
            )}

            {mode === "login" && (
              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-[#565d7b]">
                  {INSTITUTION_INFO.regNo}
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate("reset-password")}
                  className="text-xs font-semibold text-[#1e3a8a] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="neu-btn w-full py-3.5 px-6 font-bold text-sm text-[#1e3a8a] cursor-pointer disabled:opacity-60 mt-2"
            >
              {loading
                ? mode === "login"
                  ? "Signing In..."
                  : mode === "signup"
                  ? "Creating Account..."
                  : "Sending Reset Link..."
                : mode === "login"
                ? "Sign In"
                : mode === "signup"
                ? "Create Account"
                : "Send Reset Link"}
            </button>
          </form>

          {mode !== "reset-password" && (
            <>
              <div className="flex items-center gap-3 my-6">
                <div className="h-px flex-1 bg-[#bec3cf]" />
                <span className="text-xs font-semibold text-[#565d7b] uppercase tracking-wider">
                  or continue with
                </span>
                <div className="h-px flex-1 bg-[#bec3cf]" />
              </div>

              <button
                type="button"
                onClick={handleGoogleAuth}
                disabled={googleLoading}
                className="neu-btn w-full py-3 px-4 flex items-center justify-center gap-3 text-sm font-semibold text-[#2d3553] cursor-pointer disabled:opacity-60"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span>{googleLoading ? "Connecting..." : "Continue with Google"}</span>
              </button>
            </>
          )}

          <div className="mt-6 pt-5 border-t border-[#bec3cf]/60 text-center space-y-2.5 text-sm">
            {mode === "login" && (
              <p className="text-[#565d7b]">
                Don&apos;t have an account?{" "}
                <button
                  type="button"
                  onClick={() => onNavigate("signup")}
                  className="font-bold text-[#1e3a8a] hover:underline cursor-pointer"
                >
                  Sign up
                </button>
              </p>
            )}
            {mode === "signup" && (
              <p className="text-[#565d7b]">
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => onNavigate("login")}
                  className="font-bold text-[#1e3a8a] hover:underline cursor-pointer"
                >
                  Sign in
                </button>
              </p>
            )}
            {mode === "reset-password" && (
              <p className="text-[#565d7b]">
                Remembered your password?{" "}
                <button
                  type="button"
                  onClick={() => onNavigate("login")}
                  className="font-bold text-[#1e3a8a] hover:underline cursor-pointer"
                >
                  Back to sign in
                </button>
              </p>
            )}

            <div>
              <button
                type="button"
                onClick={() => onNavigate("admin-login")}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#565d7b] hover:text-[#1e3a8a] cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Kangaru VTC Staff &amp; Admin Portal</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
