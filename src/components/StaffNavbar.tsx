import React from "react";
import { LogOut, RefreshCw } from "lucide-react";
import { AdminDepartment, StaffAccount } from "../types/admin";
import { STAFF_DESIGNATION_LABELS } from "../data/mockAdminOversightData";

interface StaffNavbarProps {
  staff: StaffAccount;
  activeDepartment: AdminDepartment;
  isLiveSession: boolean;
  onSelectDepartment: (dept: AdminDepartment) => void;
  onOpenRoleModal: () => void;
  onSignOut: () => void;
}

export const StaffNavbar: React.FC<StaffNavbarProps> = ({
  staff,
  activeDepartment,
  isLiveSession,
  onSelectDepartment,
  onOpenRoleModal,
  onSignOut,
}) => {
  const isExecutive =
    staff.designation === "PRINCIPAL" || staff.designation === "AUDITOR";

  const workspaces: Array<{ id: AdminDepartment; label: string }> = [
    { id: "EXECUTIVE", label: "Executive Overview" },
    { id: "FINANCE", label: "Finance" },
    { id: "ACADEMICS", label: "Academics" },
    { id: "SERVICES", label: "Student Services" },
  ];

  return (
    <header className="no-print sticky top-0 z-40 bg-[#0F294A] text-white border-b border-[#1E3A5F]">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Brand Title */}
        <span className="text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
          KVTC Staff &amp; Admin Portal
        </span>

        {/* Zone 2: Executive Workspace Switcher OR Locked Departmental Identity */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-200">
          {isExecutive ? (
            workspaces.map((ws) => (
              <button
                key={ws.id}
                type="button"
                onClick={() => onSelectDepartment(ws.id)}
                className={`py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  activeDepartment === ws.id
                    ? "text-white font-bold underline underline-offset-8 decoration-2"
                    : "hover:text-white"
                }`}
              >
                {ws.label}
              </button>
            ))
          ) : (
            <span className="text-xs text-slate-200 whitespace-nowrap shrink-0">
              {STAFF_DESIGNATION_LABELS[staff.designation]} ·{" "}
              <strong className="font-mono-code text-emerald-300">{staff.pfNumber}</strong> ·{" "}
              {staff.department} Office
            </span>
          )}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-2 shrink-0">
          {isLiveSession ? (
            <button
              type="button"
              onClick={onSignOut}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-[#0F294A] bg-white hover:bg-slate-100 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenRoleModal}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-[#0F294A] bg-white hover:bg-slate-100 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Switch Sandbox User</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile Executive Workspace Bar */}
      {isExecutive && (
        <div className="md:hidden border-t border-[#1E3A5F] px-4 py-2 flex items-center gap-4 overflow-x-auto text-xs font-medium text-slate-200">
          {workspaces.map((ws) => (
            <button
              key={ws.id}
              type="button"
              onClick={() => onSelectDepartment(ws.id)}
              className={`whitespace-nowrap shrink-0 ${
                activeDepartment === ws.id ? "text-white font-bold underline" : ""
              }`}
            >
              {ws.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
};
