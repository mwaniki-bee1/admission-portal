import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  Building2,
  LogIn,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Sun,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { usePortalData } from "../../context/PortalDataContext";
import { formatKsh } from "../../data/seedData";
import { AdminRoute } from "../../types/portal";

interface TopHeaderBarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  onOpenMobileSidebar: () => void;
  onNavigate: (route: AdminRoute) => void;
  onOpenAuthModal: () => void;
  onExitToLogin?: () => void;
}

export const TopHeaderBar: React.FC<TopHeaderBarProps> = ({
  collapsed,
  onToggleCollapse,
  onOpenMobileSidebar,
  onNavigate,
  onOpenAuthModal,
  onExitToLogin,
}) => {
  const { staff, isLiveAuth, theme, toggleTheme, signOutSession } = useAuth();
  const {
    centers,
    activeCenterFilter,
    setActiveCenterFilter,
    searchQuery,
    setSearchQuery,
    students,
    transactions,
    disputes,
    activations,
    canAccessCenter,
  } = usePortalData();

  const searchRef = useRef<HTMLInputElement>(null);
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const isSuperAdmin = staff.department === "super_admin";

  // Ctrl + K keyboard shortcut to focus global search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const pendingDisputes = useMemo(() => {
    if (staff.department !== "finance" && staff.department !== "super_admin") {
      return [];
    }
    return disputes.filter(
      (d) => d.status === "Pending" && canAccessCenter(d.centerId)
    );
  }, [disputes, canAccessCenter, staff.department]);

  const pendingActivations = useMemo(() => {
    if (staff.department !== "welfare" && staff.department !== "super_admin") {
      return [];
    }
    return activations.filter(
      (a) => a.status === "Pending" && canAccessCenter(a.centerId)
    );
  }, [activations, canAccessCenter, staff.department]);

  const alertCount = pendingDisputes.length + pendingActivations.length;

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { matchedStudents: [], matchedTxs: [] };

    const matchedStudents = students
      .filter((s) => canAccessCenter(s.centerId))
      .filter(
        (s) =>
          s.admissionNo.toLowerCase().includes(q) ||
          s.fullName.toLowerCase().includes(q) ||
          s.course.toLowerCase().includes(q)
      )
      .slice(0, 5);

    const matchedTxs = transactions
      .filter((t) => canAccessCenter(t.centerId))
      .filter(
        (t) =>
          t.receiptRef.toLowerCase().includes(q) ||
          t.accountReference.toLowerCase().includes(q) ||
          t.admissionNo.toLowerCase().includes(q)
      )
      .slice(0, 4);

    return { matchedStudents, matchedTxs };
  }, [searchQuery, students, transactions, canAccessCenter]);

  const activeCenterLabel = useMemo(() => {
    if (activeCenterFilter === "all") return "All Centers";
    return centers.find((c) => c.id === activeCenterFilter)?.shortName || activeCenterFilter;
  }, [activeCenterFilter, centers]);

  const deptDisplay =
    staff.department === "super_admin"
      ? "Super Admin"
      : staff.department.charAt(0).toUpperCase() + staff.department.slice(1);

  return (
    <header className="no-print sticky top-0 z-30 h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 lg:px-6 flex items-center justify-between gap-4">
      {/* Left: Collapse Toggle & Global Search */}
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Open menu"
          className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="hidden lg:flex p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          {collapsed ? (
            <PanelLeftOpen className="w-4 h-4" />
          ) : (
            <PanelLeftClose className="w-4 h-4" />
          )}
        </button>

        {/* Global Search Input with Ctrl+K */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={searchRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
            placeholder="Search students, admission no., M-Pesa refs..."
            className="w-full pl-9 pr-16 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <span className="hidden sm:inline-block absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono-code text-slate-400 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 rounded">
            Ctrl K
          </span>

          {/* Quick Search Popover */}
          {searchFocused && searchQuery.trim().length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg p-2 z-50 space-y-2 max-h-80 overflow-y-auto">
              {searchResults.matchedStudents.length === 0 &&
              searchResults.matchedTxs.length === 0 ? (
                <p className="text-xs text-slate-500 px-3 py-2">
                  No matching trainees or M-Pesa references in {activeCenterLabel}.
                </p>
              ) : (
                <>
                  {searchResults.matchedStudents.map((stu) => (
                    <button
                      key={stu.docId}
                      type="button"
                      onMouseDown={() => {
                        onNavigate(
                          staff.department === "finance"
                            ? "finance-proforma"
                            : staff.department === "welfare"
                            ? "welfare-activations"
                            : "academics-roster"
                        );
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {stu.fullName}
                        </p>
                        <p className="text-[11px] font-mono-code text-indigo-600 dark:text-indigo-400 truncate">
                          {stu.admissionNo} · {stu.course}
                        </p>
                      </div>
                      <span className="text-[11px] text-slate-500 shrink-0">Trainee</span>
                    </button>
                  ))}
                  {searchResults.matchedTxs.map((tx) => (
                    <button
                      key={tx.id}
                      type="button"
                      onMouseDown={() => onNavigate("finance-ledger")}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-mono-code font-semibold text-emerald-700 dark:text-emerald-400 truncate">
                          {tx.receiptRef} · {tx.accountReference}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">{tx.description}</p>
                      </div>
                      <span className="text-xs font-bold tabular-kes text-slate-900 dark:text-white shrink-0">
                        {formatKsh(tx.amount)}
                      </span>
                    </button>
                  ))}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right: Branch Switcher, Theme Toggle, Notifications, Staff Profile */}
      <div className="flex items-center gap-2.5 shrink-0">
        {/* Center / Branch Switcher */}
        <div className="hidden md:flex items-center gap-1.5">
          <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
          {isSuperAdmin ? (
            <select
              aria-label="Center branch filter"
              value={activeCenterFilter}
              onChange={(e) => setActiveCenterFilter(e.target.value)}
              className="text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              <option value="all">All Centers</option>
              {centers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.shortName}
                </option>
              ))}
            </select>
          ) : (
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 px-2 py-1">
              {activeCenterLabel}
            </span>
          )}
        </div>

        {/* Light / Dark Theme Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle light or dark theme"
          className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
        >
          {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Notification Bell */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Pending receipt disputes and activation notifications"
            className="relative p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            {alertCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center tabular-kes">
                {alertCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-full mt-2 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl p-3 z-50 space-y-2">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                <span className="text-xs font-bold text-slate-900 dark:text-white">
                  Action Required ({alertCount})
                </span>
                <button
                  type="button"
                  onClick={() => setNotifOpen(false)}
                  className="text-[11px] text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  Close
                </button>
              </div>
              {alertCount === 0 ? (
                <p className="text-xs text-slate-500 py-2">
                  No pending receipt disputes or ID activations.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-64 overflow-y-auto">
                  {pendingDisputes.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        if (
                          staff.department === "finance" ||
                          staff.department === "super_admin"
                        ) {
                          onNavigate("finance-disputes");
                        }
                      }}
                      className="w-full text-left p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                        Receipt Dispute · {d.disputeRef}
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300">
                        {d.studentName} ({d.admissionNo}) · {formatKsh(d.claimedAmount)}
                      </p>
                    </button>
                  ))}
                  {pendingActivations.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        if (
                          staff.department === "welfare" ||
                          staff.department === "super_admin"
                        ) {
                          onNavigate("welfare-activations");
                        }
                      }}
                      className="w-full text-left p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-400">
                        ID Activation · {a.admissionNo}
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300">
                        {a.studentName} uploaded {a.documentType}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Staff Profile Badge + Live Firebase Auth Control */}
        <div className="hidden sm:flex items-center gap-2.5 pl-2 border-l border-slate-200 dark:border-slate-800">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
            {staff.name
              .split(" ")
              .slice(0, 2)
              .map((p) => p[0])
              .join("")}
          </div>
          <div className="text-left leading-tight">
            <p className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-[140px]">
              {staff.name}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[160px]">
              {deptDisplay} · {activeCenterLabel}
            </p>
          </div>
          {isLiveAuth ? (
            <button
              type="button"
              onClick={async () => {
                await signOutSession();
                onExitToLogin?.();
              }}
              title="Sign out Firebase session"
              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenAuthModal}
                title="Connect live Firebase Auth staff account"
                className="px-2.5 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 rounded-lg inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Staff Login</span>
              </button>
              {onExitToLogin && (
                <button
                  type="button"
                  onClick={onExitToLogin}
                  title="Return to Portal Login"
                  className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
