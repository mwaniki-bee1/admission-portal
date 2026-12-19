import React, { useState } from "react";
import {
  BarChart3,
  BookOpen,
  Building2,
  Calendar,
  CalendarClock,
  ChevronDown,
  ChevronRight,
  CreditCard,
  GraduationCap,
  HeartHandshake,
  Kanban,
  LayoutDashboard,
  ShieldCheck,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { usePortalData } from "../../context/PortalDataContext";
import { AdminRoute } from "../../types/portal";

interface AdminSidebarProps {
  activeRoute: AdminRoute;
  onNavigate: (route: AdminRoute) => void;
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface SubItem {
  route: AdminRoute;
  label: string;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  activeRoute,
  onNavigate,
  collapsed,
  mobileOpen,
  onCloseMobile,
}) => {
  const { staff } = useAuth();
  const { activeCenterObj } = usePortalData();

  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({
    academics: true,
    finance: true,
    welfare: true,
  });

  const canViewAcademics =
    staff.department === "super_admin" || staff.department === "academics";
  const canViewFinance =
    staff.department === "super_admin" || staff.department === "finance";
  const canViewWelfare =
    staff.department === "super_admin" || staff.department === "welfare";
  const canViewCenters = staff.department === "super_admin";

  // Day-only MCA Empowerment Centers disable room_booking automatically
  const roomBookingAllowed =
    !activeCenterObj || activeCenterObj.allowedServices.includes("room_booking");

  const academicsItems: SubItem[] = [
    { route: "academics-roster", label: "Student Roster & CSV Import" },
    { route: "academics-courses", label: "Courses & Units" },
    { route: "academics-registration", label: "Term & Unit Registration" },
    { route: "academics-results", label: "Result Slips" },
    { route: "academics-exam-cards", label: "Examination Cards" },
  ];

  const financeItems: SubItem[] = [
    { route: "finance-ledger", label: "M-Pesa Daraja Ledger" },
    { route: "finance-opening-balances", label: "Opening Balances" },
    { route: "finance-disputes", label: "Receipt Dispute Queue" },
    { route: "finance-structures", label: "Fee Structures" },
    { route: "finance-proforma", label: "Proforma & Statements" },
  ];

  const welfareItems: SubItem[] = [
    { route: "welfare-activations", label: "Account Activations" },
    { route: "welfare-admissions", label: "Admission Letters" },
    ...(roomBookingAllowed
      ? [{ route: "welfare-rooms" as AdminRoute, label: "Room Booking" }]
      : []),
    { route: "welfare-repairs", label: "Repair & Student Requests" },
    { route: "welfare-clearance", label: "Clearance" },
  ];

  const toggleMenu = (key: string) => {
    setOpenMenus((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleGo = (route: AdminRoute) => {
    onNavigate(route);
    onCloseMobile();
  };

  const renderGroupDropdown = (
    key: "academics" | "finance" | "welfare",
    label: string,
    icon: React.ReactNode,
    items: SubItem[]
  ) => {
    const isGroupActive = items.some((i) => i.route === activeRoute);
    const isOpen = openMenus[key] ?? false;

    return (
      <div key={key} className="space-y-0.5">
        <button
          type="button"
          onClick={() => {
            if (collapsed) {
              handleGo(items[0].route);
            } else {
              toggleMenu(key);
            }
          }}
          title={collapsed ? label : undefined}
          className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
            isGroupActive
              ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 font-semibold"
              : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <span className="flex items-center gap-3 min-w-0">
            <span className="shrink-0">{icon}</span>
            {!collapsed && <span className="truncate">{label}</span>}
          </span>
          {!collapsed &&
            (isOpen ? (
              <ChevronDown className="w-4 h-4 shrink-0 text-slate-400" />
            ) : (
              <ChevronRight className="w-4 h-4 shrink-0 text-slate-400" />
            ))}
        </button>

        {!collapsed && isOpen && (
          <div className="pl-9 pr-2 py-1 space-y-0.5">
            {items.map((item) => {
              const active = activeRoute === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => handleGo(item.route)}
                  className={`w-full text-left px-2.5 py-2 rounded-md text-xs transition-colors cursor-pointer truncate ${
                    active
                      ? "bg-indigo-600 text-white font-semibold"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/60 font-medium"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const sidebarContent = (
    <div className="h-full flex flex-col bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 select-none">
      {/* Top Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
        <button
          type="button"
          onClick={() => handleGo("overview")}
          className="flex items-center gap-3 min-w-0 cursor-pointer text-left"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 text-white flex items-center justify-center font-extrabold text-sm shrink-0">
            K
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-slate-900 dark:text-white leading-tight truncate">
                Kangaru VTC
              </p>
              <p className="text-[10px] font-bold tracking-widest text-indigo-600 dark:text-indigo-400">
                ADMIN PORTAL
              </p>
            </div>
          )}
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close sidebar"
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Navigation Groups */}
      <nav
        className="flex-1 overflow-y-auto px-3 py-4 space-y-6"
        aria-label="Kangaru VTC Admin Navigation"
      >
        {/* DASHBOARD Group */}
        <div className="space-y-1">
          {!collapsed && (
            <p className="px-3 pb-1 text-[11px] font-bold tracking-wider text-slate-400 dark:text-slate-500">
              DASHBOARD
            </p>
          )}

          <button
            type="button"
            onClick={() => handleGo("overview")}
            title={collapsed ? "Overview" : undefined}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
              activeRoute === "overview"
                ? "bg-indigo-600 text-white font-semibold"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <LayoutDashboard className="w-4 h-4 shrink-0" />
            {!collapsed && <span className="truncate">Overview</span>}
          </button>

          <button
            type="button"
            onClick={() => handleGo("analytics")}
            title={collapsed ? "Analytics & Reports" : undefined}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
              activeRoute === "analytics"
                ? "bg-indigo-600 text-white font-semibold"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <BarChart3 className="w-4 h-4 shrink-0" />
            {!collapsed && <span className="truncate">Analytics &amp; Reports</span>}
          </button>

          {canViewAcademics &&
            renderGroupDropdown(
              "academics",
              "Academics",
              <GraduationCap className="w-4 h-4" />,
              academicsItems
            )}

          {canViewFinance &&
            renderGroupDropdown(
              "finance",
              "Finance",
              <CreditCard className="w-4 h-4" />,
              financeItems
            )}

          {canViewWelfare &&
            renderGroupDropdown(
              "welfare",
              "Student Welfare",
              <HeartHandshake className="w-4 h-4" />,
              welfareItems
            )}

          {canViewCenters && (
            <>
              <button
                type="button"
                onClick={() => handleGo("centers")}
                title={collapsed ? "Empowerment Centers" : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  activeRoute === "centers"
                    ? "bg-indigo-600 text-white font-semibold"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <Building2 className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">Empowerment Centers</span>}
              </button>

              <button
                type="button"
                onClick={() => handleGo("security-audit")}
                title={collapsed ? "Security & Audit Logs" : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  activeRoute === "security-audit"
                    ? "bg-indigo-600 text-white font-semibold"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                {!collapsed && (
                  <span className="truncate">Security &amp; Audit Logs</span>
                )}
              </button>
            </>
          )}
        </div>

        {/* OPERATIONS Group */}
        <div className="space-y-1">
          {!collapsed && (
            <p className="px-3 pb-1 text-[11px] font-bold tracking-wider text-slate-400 dark:text-slate-500">
              OPERATIONS
            </p>
          )}

          <button
            type="button"
            onClick={() => handleGo("calendar")}
            title={collapsed ? "Academic Calendar" : undefined}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
              activeRoute === "calendar"
                ? "bg-indigo-600 text-white font-semibold"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Calendar className="w-4 h-4 shrink-0" />
            {!collapsed && <span className="truncate">Academic Calendar</span>}
          </button>

          <button
            type="button"
            onClick={() => handleGo("events")}
            title={collapsed ? "Events & Intakes" : undefined}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
              activeRoute === "events"
                ? "bg-indigo-600 text-white font-semibold"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <CalendarClock className="w-4 h-4 shrink-0" />
            {!collapsed && <span className="truncate">Events &amp; Intakes</span>}
          </button>

          <button
            type="button"
            onClick={() => handleGo("kanban")}
            title={collapsed ? "Workflow Kanban" : undefined}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
              activeRoute === "kanban"
                ? "bg-indigo-600 text-white font-semibold"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Kanban className="w-4 h-4 shrink-0" />
            {!collapsed && <span className="truncate">Workflow Kanban</span>}
          </button>
        </div>
      </nav>

      {/* Quiet Bottom Portal Link */}
      {!collapsed && (
        <div className="p-3 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <BookOpen className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
            <span className="truncate">Student Portal: kvtc-student-portal.web.app</span>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`no-print hidden lg:block shrink-0 transition-[width] duration-200 ${
          collapsed ? "w-[72px]" : "w-64"
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
