import React from "react";
import { PortalActor } from "../types/finance";

export type StudentTab = "statement" | "exam-card";
export type AdminTab =
  | "fee-structures"
  | "suspense"
  | "bursaries"
  | "remittance"
  | "reports";

interface PortalNavbarProps {
  actor: PortalActor;
  isLiveSession: boolean;
  studentTab: StudentTab;
  onSelectStudentTab: (tab: StudentTab) => void;
  adminTab: AdminTab;
  onSelectAdminTab: (tab: AdminTab) => void;
  onOpenPayMpesa: () => void;
  onOpenRoleModal: () => void;
  onSignOut: () => void;
}

export const PortalNavbar: React.FC<PortalNavbarProps> = ({
  actor,
  isLiveSession,
  studentTab,
  onSelectStudentTab,
  adminTab,
  onSelectAdminTab,
  onOpenPayMpesa,
  onOpenRoleModal,
  onSignOut,
}) => {
  const isStudent = actor.role === "student";

  return (
    <header className="no-print sticky top-0 z-40 bg-[#0F294A] text-white border-b border-[#1E3A5F]">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <span className="text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
          KVTC Student &amp; Finance Portal
        </span>

        {/* Zone 2: Concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-200">
          {isStudent ? (
            <>
              <button
                type="button"
                onClick={() => onSelectStudentTab("statement")}
                className={`py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  studentTab === "statement"
                    ? "text-white underline underline-offset-8 decoration-2"
                    : "hover:text-white"
                }`}
              >
                Fee Statement
              </button>
              <button
                type="button"
                onClick={() => onSelectStudentTab("exam-card")}
                className={`py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  studentTab === "exam-card"
                    ? "text-white underline underline-offset-8 decoration-2"
                    : "hover:text-white"
                }`}
              >
                Exam &amp; Attachment Card
              </button>
              {isLiveSession ? (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="py-1 whitespace-nowrap shrink-0 cursor-pointer hover:text-white transition-colors"
                >
                  Sign Out
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenRoleModal}
                  className="py-1 whitespace-nowrap shrink-0 cursor-pointer hover:text-white transition-colors"
                >
                  Sandbox Role / Sign In
                </button>
              )}
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onSelectAdminTab("fee-structures")}
                className={`py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  adminTab === "fee-structures"
                    ? "text-white underline underline-offset-8 decoration-2"
                    : "hover:text-white"
                }`}
              >
                Fee Structures
              </button>
              <button
                type="button"
                onClick={() => onSelectAdminTab("suspense")}
                className={`py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  adminTab === "suspense"
                    ? "text-white underline underline-offset-8 decoration-2"
                    : "hover:text-white"
                }`}
              >
                Suspense Queue
              </button>
              <button
                type="button"
                onClick={() => onSelectAdminTab("bursaries")}
                className={`py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  adminTab === "bursaries"
                    ? "text-white underline underline-offset-8 decoration-2"
                    : "hover:text-white"
                }`}
              >
                HELB &amp; Bursaries
              </button>
              <button
                type="button"
                onClick={() => onSelectAdminTab("remittance")}
                className={`py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  adminTab === "remittance"
                    ? "text-white underline underline-offset-8 decoration-2"
                    : "hover:text-white"
                }`}
              >
                Exam Remittance
              </button>
              <button
                type="button"
                onClick={() => onSelectAdminTab("reports")}
                className={`py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  adminTab === "reports"
                    ? "text-white underline underline-offset-8 decoration-2"
                    : "hover:text-white"
                }`}
              >
                Reports &amp; Audit
              </button>
            </>
          )}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {isStudent ? (
            <button
              type="button"
              onClick={onOpenPayMpesa}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Pay via M-Pesa
            </button>
          ) : isLiveSession ? (
            <button
              type="button"
              onClick={onSignOut}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-[#0F294A] bg-white hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenRoleModal}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-[#0F294A] bg-white hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sandbox Role
            </button>
          )}
        </div>
      </div>

      {/* Mobile navigation strip */}
      <div className="md:hidden border-t border-[#1E3A5F] px-4 py-2 flex items-center gap-4 overflow-x-auto text-xs font-medium text-slate-200">
        {isStudent ? (
          <>
            <button
              type="button"
              onClick={() => onSelectStudentTab("statement")}
              className={`whitespace-nowrap shrink-0 ${
                studentTab === "statement" ? "text-white font-semibold underline" : ""
              }`}
            >
              Fee Statement
            </button>
            <button
              type="button"
              onClick={() => onSelectStudentTab("exam-card")}
              className={`whitespace-nowrap shrink-0 ${
                studentTab === "exam-card" ? "text-white font-semibold underline" : ""
              }`}
            >
              Exam Card
            </button>
            {isLiveSession ? (
              <button type="button" onClick={onSignOut} className="whitespace-nowrap shrink-0">
                Sign Out
              </button>
            ) : (
              <button type="button" onClick={onOpenRoleModal} className="whitespace-nowrap shrink-0">
                Sandbox Role
              </button>
            )}
          </>
        ) : (
          <>
            <button type="button" onClick={() => onSelectAdminTab("fee-structures")} className="whitespace-nowrap shrink-0">
              Fee Structures
            </button>
            <button type="button" onClick={() => onSelectAdminTab("suspense")} className="whitespace-nowrap shrink-0">
              Suspense
            </button>
            <button type="button" onClick={() => onSelectAdminTab("bursaries")} className="whitespace-nowrap shrink-0">
              Bursaries
            </button>
            <button type="button" onClick={() => onSelectAdminTab("remittance")} className="whitespace-nowrap shrink-0">
              Exam Tracker
            </button>
            <button type="button" onClick={() => onSelectAdminTab("reports")} className="whitespace-nowrap shrink-0">
              Reports &amp; Audit
            </button>
          </>
        )}
      </div>
    </header>
  );
};
