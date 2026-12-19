import React, { useState } from "react";
import { ChevronDown, ChevronUp, ShieldCheck, UserCog } from "lucide-react";
import { IS_DEMO_SWITCHER_ENABLED, useAuth } from "../../context/AuthContext";
import { DEMO_STAFF_ROLES } from "../../data/seedData";

interface DemoRoleBarProps {
  onOpenAuthModal: () => void;
  onExitToLogin?: () => void;
}

export const DemoRoleBar: React.FC<DemoRoleBarProps> = ({
  onOpenAuthModal,
  onExitToLogin,
}) => {
  const { staff, isLiveAuth, selectDemoRole, signOutSession } = useAuth();
  const [expanded, setExpanded] = useState(true);

  // Production Lock: Never render Demo Role Switcher in production builds
  if (!IS_DEMO_SWITCHER_ENABLED) {
    return null;
  }

  return (
    <div className="no-print sticky bottom-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 px-4 lg:px-6">
      <div className="max-w-[1440px] mx-auto">
        <div className="h-10 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            {isLiveAuth ? (
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <UserCog className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
            )}
            <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
              {isLiveAuth
                ? `Live Firebase Auth Session (${staff.department.toUpperCase()} · ${staff.centerId})`
                : `DEV Demo Role Switcher · Active: ${staff.title}`}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {isLiveAuth ? (
              <button
                type="button"
                onClick={async () => {
                  await signOutSession();
                  onExitToLogin?.();
                }}
                className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
              >
                Sign Out
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onOpenAuthModal}
                  className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  Connect Live Firebase Auth
                </button>
                {onExitToLogin && (
                  <button
                    type="button"
                    onClick={onExitToLogin}
                    className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                  >
                    Back to Login
                  </button>
                )}
              </>
            )}
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              <span>{expanded ? "Collapse" : "Switch Role"}</span>
              {expanded ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronUp className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {expanded && !isLiveAuth && (
          <div className="pb-3 pt-1 flex flex-wrap items-center gap-2">
            {DEMO_STAFF_ROLES.map((role) => {
              const active = staff.uid === role.uid;
              return (
                <button
                  key={role.uid}
                  type="button"
                  onClick={() => selectDemoRole(role.uid)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  {role.title}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
