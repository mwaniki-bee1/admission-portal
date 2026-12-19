import React, { useEffect, useState } from "react";
import { Lock, RefreshCw, ShieldAlert, X } from "lucide-react";
import { IS_DEMO_SWITCHER_ENABLED, useAuth } from "../../context/AuthContext";
import { AdminRoute } from "../../types/portal";
import { AdminSidebar } from "./AdminSidebar";
import { TopHeaderBar } from "./TopHeaderBar";
import { DemoRoleBar } from "./DemoRoleBar";
import { IdleTimeoutModal } from "./IdleTimeoutModal";

interface AdminShellProps {
  activeRoute: AdminRoute;
  onNavigate: (route: AdminRoute) => void;
  onExitToLogin?: () => void;
  children: React.ReactNode;
}

export const AdminShell: React.FC<AdminShellProps> = ({
  activeRoute,
  onNavigate,
  onExitToLogin,
  children,
}) => {
  const {
    theme,
    isLiveAuth,
    claimsVerified,
    claimsError,
    refreshStaffClaims,
    idleWarningSecondsLeft,
    staySignedIn,
    signInLiveEmail,
    signInLiveGoogle,
    signOutSession,
  } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [refreshingClaims, setRefreshingClaims] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    return () => {
      root.classList.remove("dark");
    };
  }, [theme]);

  const handleLiveEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);
    try {
      await signInLiveEmail(email, password);
      setAuthModalOpen(false);
    } catch (err: unknown) {
      setAuthError(
        err instanceof Error
          ? err.message
          : "Firebase Authentication failed. Verify your staff credentials."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setSubmitting(true);
    try {
      await signInLiveGoogle();
      setAuthModalOpen(false);
    } catch (err: unknown) {
      setAuthError(
        err instanceof Error ? err.message : "Google Sign-In failed."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Strict Claim Enforcement: Block rendering staff dashboard if live Firebase user lacks verified claims
  if (isLiveAuth && !claimsVerified) {
    return (
      <div className="min-h-screen bg-[#F5F6FA] dark:bg-slate-950 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900 rounded-xl shadow-xl p-6 space-y-4">
          <div className="flex items-center gap-3 text-rose-700 dark:text-rose-400">
            <ShieldAlert className="w-6 h-6 shrink-0" />
            <div>
              <h1 className="text-base font-extrabold">
                Verified Staff Claims Required
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Kangaru VTC Identity &amp; Access Guardrail
              </p>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {claimsError ||
              "Your Firebase Auth ID token does not carry verified department and centerId claims, or your permissions were recently revoked."}
          </p>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={refreshingClaims}
              onClick={async () => {
                setRefreshingClaims(true);
                await refreshStaffClaims();
                setRefreshingClaims(false);
              }}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshingClaims ? "animate-spin" : ""}`} />
              <span>Force Refresh ID Token</span>
            </button>

            <button
              type="button"
              onClick={async () => {
                await signOutSession("manual");
                onExitToLogin?.();
              }}
              className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-[#F5F6FA] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <AdminSidebar
        activeRoute={activeRoute}
        onNavigate={onNavigate}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopHeaderBar
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((prev) => !prev)}
          onOpenMobileSidebar={() => setMobileOpen(true)}
          onNavigate={onNavigate}
          onOpenAuthModal={() => setAuthModalOpen(true)}
          onExitToLogin={onExitToLogin}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>

        {IS_DEMO_SWITCHER_ENABLED && (
          <DemoRoleBar
            onOpenAuthModal={() => setAuthModalOpen(true)}
            onExitToLogin={onExitToLogin}
          />
        )}
      </div>

      {/* Shared-Computer Idle Timeout Warning Modal (12m warn / 15m sign-out) */}
      <IdleTimeoutModal
        secondsLeft={idleWarningSecondsLeft}
        onStaySignedIn={staySignedIn}
        onSignOutNow={() => {
          void signOutSession("manual").then(() => onExitToLogin?.());
        }}
      />

      {/* Live Firebase Auth Staff Login Modal */}
      {authModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl w-full max-w-md overflow-hidden shadow-xl">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-400" />
                <h2 className="text-sm font-bold">
                  Kangaru VTC Staff Firebase Sign-In
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="p-1 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleLiveEmailSubmit} className="p-6 space-y-4">
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Sign in with your institutional Firebase Auth account. Your{" "}
                <code className="font-mono-code text-indigo-600 dark:text-indigo-400">
                  department
                </code>{" "}
                and{" "}
                <code className="font-mono-code text-indigo-600 dark:text-indigo-400">
                  centerId
                </code>{" "}
                claims are verified exclusively from your signed Firebase ID token.
              </p>

              {authError && (
                <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                  {authError}
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Institutional Staff Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="bursar@kangaruvtc.ac.ke"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter staff password"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer disabled:opacity-60"
              >
                {submitting ? "Authenticating..." : "Sign In with Email"}
              </button>

              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-slate-200 dark:border-slate-700" />
                <span className="shrink mx-3 text-[11px] text-slate-400">or</span>
                <div className="flex-grow border-t border-slate-200 dark:border-slate-700" />
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleGoogleLogin()}
                className="w-full py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg cursor-pointer"
              >
                Sign In with Google Workspace
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
