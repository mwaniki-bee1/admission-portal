import React from "react";
import { Clock, LogOut, ShieldAlert } from "lucide-react";

interface IdleTimeoutModalProps {
  secondsLeft: number | null;
  onStaySignedIn: () => void;
  onSignOutNow: () => void;
}

export const IdleTimeoutModal: React.FC<IdleTimeoutModalProps> = ({
  secondsLeft,
  onStaySignedIn,
  onSignOutNow,
}) => {
  if (secondsLeft === null) return null;

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formatted = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="idle-timeout-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 rounded-xl w-full max-w-md overflow-hidden shadow-2xl">
        <div className="px-6 py-4 bg-amber-600 text-white flex items-center gap-2.5">
          <ShieldAlert className="w-5 h-5 shrink-0" />
          <div>
            <h2 id="idle-timeout-title" className="text-sm font-bold">
              Shared-Computer Inactivity Warning
            </h2>
            <p className="text-[11px] text-amber-100">
              Kangaru VTC Staff Session Protection
            </p>
          </div>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            No keyboard or mouse activity has been detected for 12 minutes. To
            protect student and financial records on shared campus computers,
            your session will automatically sign out and clear cached state in:
          </p>

          <div className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
            <Clock className="w-5 h-5 text-amber-700 dark:text-amber-400" />
            <span className="text-2xl font-extrabold font-mono-code tabular-kes text-amber-800 dark:text-amber-300">
              {formatted}
            </span>
          </div>

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onSignOutNow}
              className="px-4 py-2.5 rounded-lg text-xs font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out Now</span>
            </button>
            <button
              type="button"
              onClick={onStaySignedIn}
              className="px-4 py-2.5 rounded-lg text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 cursor-pointer"
            >
              Stay Signed In
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
