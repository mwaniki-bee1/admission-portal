import React, { useState } from "react";
import { sendEmailVerification, User } from "firebase/auth";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Hash,
  LogOut,
  MailCheck,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { AdmissionClaimRecord } from "../types/portal";
import { submitAdmissionClaim } from "../services/studentClaimService";

interface StudentClaimGatePageProps {
  firebaseUser: User;
  emailVerified: boolean;
  pendingClaim: AdmissionClaimRecord | null;
  onClaimed: (docId: string) => void;
  onRefreshSession: () => Promise<boolean>;
  onSignOut: () => Promise<void>;
}

export const StudentClaimGatePage: React.FC<StudentClaimGatePageProps> = ({
  firebaseUser,
  emailVerified,
  pendingClaim,
  onClaimed,
  onRefreshSession,
  onSignOut,
}) => {
  const [admissionInput, setAdmissionInput] = useState(() => {
    try {
      return sessionStorage.getItem("kvtc_pending_claim_adm") || "";
    } catch {
      return "";
    }
  });
  const [loading, setLoading] = useState(false);
  const [resendMsg, setResendMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleResendVerification = async () => {
    setErrorMsg(null);
    setResendMsg(null);
    setLoading(true);
    try {
      await sendEmailVerification(firebaseUser);
      setResendMsg(
        `Verification link sent to ${firebaseUser.email}. Open your inbox, click the verification link, then press "I've Verified — Refresh Status".`
      );
    } catch {
      setErrorMsg("Unable to resend verification email right now. Please wait a minute and try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleCheckEmailVerified = async () => {
    setErrorMsg(null);
    setLoading(true);
    try {
      const isNowVerified = await onRefreshSession();
      if (!isNowVerified) {
        setErrorMsg("Email is still showing as unverified. Click the link in your inbox first.");
      }
    } catch {
      setErrorMsg("Could not refresh verification status. Please sign in again.");
    } finally {
      setLoading(false);
    }
  };

  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      const result = await submitAdmissionClaim({
        user: firebaseUser,
        rawAdmissionNo: admissionInput,
      });

      if (result.status === "claimed") {
        onClaimed(result.docId);
      } else if (result.status === "pending_verification") {
        await onRefreshSession();
      } else {
        setErrorMsg(result.message);
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to verify admission number."
      );
    } finally {
      setLoading(false);
    }
  };

  // Gate 1: Require email_verified == true
  if (!emailVerified) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-10">
        <div className="neu-card w-full max-w-[480px] p-8 sm:p-10 border-t-4 border-[#1e3a8a] space-y-5">
          <div className="flex items-center gap-2 text-xs font-bold text-[#1e3a8a]">
            <MailCheck className="w-4 h-4 text-[#007a3d]" />
            <span>Kangaru VTC · Email Verification Gate</span>
          </div>

          <div>
            <h1 className="text-2xl font-bold text-[#2d3553]">
              Verify Your Email Address
            </h1>
            <p className="text-sm text-[#565d7b] mt-1.5 leading-relaxed">
              Before you can claim an Academics-issued admission number, Firebase
              requires a verified email address (<span className="font-semibold text-[#1e3a8a]">{firebaseUser.email}</span>).
            </p>
          </div>

          {errorMsg && (
            <div role="alert" className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-3 text-xs text-red-800">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {resendMsg && (
            <div role="status" className="flex items-start gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-3 text-xs text-emerald-800">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{resendMsg}</span>
            </div>
          )}

          <div className="space-y-3 pt-1">
            <button
              type="button"
              disabled={loading}
              onClick={() => void handleCheckEmailVerified()}
              className="w-full py-3 px-4 rounded-xl font-bold text-sm text-white bg-[#007a3d] hover:bg-[#006633] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              <span>I&apos;ve Verified — Refresh Status</span>
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => void handleResendVerification()}
              className="neu-btn w-full py-3 px-4 text-xs font-bold text-[#1e3a8a] cursor-pointer disabled:opacity-60"
            >
              Resend Verification Email
            </button>

            <button
              type="button"
              onClick={() => void onSignOut()}
              className="w-full py-2.5 text-xs font-semibold text-[#565d7b] hover:text-[#c81e1e] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Gate 2: Account Pending Registrar Verification
  if (pendingClaim && pendingClaim.claimStatus === "pending_verification") {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-10">
        <div className="neu-card w-full max-w-[520px] p-8 sm:p-10 border-t-4 border-[#d97706] space-y-5">
          <div className="flex items-center gap-2 text-xs font-bold text-[#d97706]">
            <Clock className="w-4 h-4" />
            <span>Account Pending Registrar Verification</span>
          </div>

          <div>
            <h1 className="text-2xl font-bold text-[#2d3553]">
              Pending Academics Approval
            </h1>
            <p className="text-sm text-[#565d7b] mt-1.5 leading-relaxed">
              Your claim request for admission number{" "}
              <span className="font-mono-code font-bold text-[#1e3a8a]">
                {pendingClaim.admissionNo}
              </span>{" "}
              with Gmail{" "}
              <span className="font-semibold text-[#2d3553]">
                {pendingClaim.email}
              </span>{" "}
              requires manual verification by the Academic Registrar.
            </p>
          </div>

          <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 space-y-2 text-xs text-amber-900">
            <div className="flex items-center gap-2 font-bold">
              <ShieldAlert className="w-4 h-4 text-[#d97706] shrink-0" />
              <span>Why access is currently held</span>
            </div>
            <p className="leading-relaxed">{pendingClaim.mismatchReason}</p>
            <p className="text-[11px] text-amber-800 pt-1 border-t border-amber-200/80">
              Access to student records, fee statements, M-Pesa ledgers, exam cards,
              and result slips remains blocked until Academics or Super Admin links
              this Gmail account.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <button
              type="button"
              disabled={loading}
              onClick={async () => {
                setLoading(true);
                await onRefreshSession();
                setLoading(false);
              }}
              className="flex-1 py-3 px-4 rounded-xl font-bold text-xs text-white bg-[#1e3a8a] hover:bg-[#172e6e] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Check Registrar Status</span>
            </button>

            <button
              type="button"
              onClick={() => void onSignOut()}
              className="neu-btn py-3 px-4 text-xs font-bold text-[#c81e1e] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Gate 3: Claim Pre-Registered Admission Number
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10">
      <div className="neu-card w-full max-w-[480px] p-8 sm:p-10 border-t-4 border-[#007a3d] space-y-5">
        <div className="flex items-center gap-2 text-xs font-bold text-[#007a3d]">
          <ShieldCheck className="w-4 h-4" />
          <span>Kangaru VTC · Pre-Approved Admission Claim</span>
        </div>

        <div>
          <h1 className="text-2xl font-bold text-[#2d3553]">
            Link Your Admission Number
          </h1>
          <p className="text-sm text-[#565d7b] mt-1.5 leading-relaxed">
            Signed in as{" "}
            <span className="font-semibold text-[#1e3a8a]">
              {firebaseUser.email}
            </span>
            . Enter the admission number issued on your official Kangaru VTC
            admission letter to claim your profile.
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-[#565d7b] space-y-1">
          <p className="font-bold text-[#1e3a8a]">
            Admission-Letter Gmail Convention
          </p>
          <p>
            For instant activation, sign in with a Gmail incorporating your
            admission number (e.g.{" "}
            <span className="font-mono-code text-[#2d3553]">
              b144.36000.2025@gmail.com
            </span>{" "}
            or{" "}
            <span className="font-mono-code text-[#2d3553]">
              kvtc.ict.2026.0412@gmail.com
            </span>
            ) or the exact Gmail recorded by the Registrar. Other Gmail addresses
            are held for Registrar verification.
          </p>
        </div>

        {errorMsg && (
          <div role="alert" className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-3 text-xs text-red-800">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleClaimSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="claimAdmissionNo"
              className="block text-xs font-semibold text-[#565d7b] mb-1.5 ml-1"
            >
              Pre-Registered Admission Number
            </label>
            <div className="relative">
              <Hash className="w-4 h-4 text-[#565d7b] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="claimAdmissionNo"
                type="text"
                required
                value={admissionInput}
                onChange={(e) => setAdmissionInput(e.target.value.toUpperCase())}
                placeholder="e.g., B144/36000/2025 or ICT/109/2025"
                className="neu-input w-full py-3.5 pl-11 pr-4 text-sm font-mono-code font-bold uppercase"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 px-6 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-[#1e3a8a] to-[#007a3d] shadow-md hover:opacity-95 cursor-pointer disabled:opacity-60"
          >
            {loading ? "Verifying Roster Record..." : "Claim Admission Record"}
          </button>
        </form>

        <div className="pt-2 border-t border-[#bec3cf]/60 text-center">
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#565d7b] hover:text-[#c81e1e] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out &amp; Switch Account</span>
          </button>
        </div>
      </div>
    </div>
  );
};
