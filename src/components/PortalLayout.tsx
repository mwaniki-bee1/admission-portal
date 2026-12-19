import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, Menu, X, LogOut } from "lucide-react";
import { PortalRoute } from "../types/routes";

interface NavGroup {
  label: string;
  items: Array<{ label: string; route: PortalRoute }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: "Finance",
    items: [
      { label: "Fee Payment", route: "fee-payment" },
      { label: "Proforma Invoice", route: "proforma" },
      { label: "Fee Statement", route: "fee-statement" },
      { label: "Consolidated Fee Report", route: "consolidated-report" },
      { label: "Fee Structure", route: "fee-structure" },
    ],
  },
  {
    label: "Academics",
    items: [
      { label: "Term & Unit Registration", route: "registration" },
      { label: "Academic Result Slip", route: "result-slip" },
      { label: "Examination Card", route: "exam-cards" },
    ],
  },
  {
    label: "Services",
    items: [
      { label: "Room Booking", route: "room-booking" },
      { label: "Repair Requests", route: "repair-requests" },
      { label: "Student Requests", route: "student-requests" },
      { label: "Clearance", route: "clearance" },
      { label: "Admission Letter", route: "admission-letter" },
    ],
  },
];

interface PortalLayoutProps {
  currentRoute: PortalRoute;
  onNavigate: (route: PortalRoute) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

export const PortalLayout: React.FC<PortalLayoutProps> = ({
  currentRoute,
  onNavigate,
  onLogout,
  children,
}) => {
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const go = (route: PortalRoute) => {
    setOpenDropdown(null);
    setMobileMenuOpen(false);
    onNavigate(route);
  };

  return (
    <div className="student-portal-shell pb-14">
      <header
        ref={navRef}
        className="no-print sticky top-0 z-50 bg-[#e0e5ec] shadow-[0_6px_18px_#bec3cf] px-5 lg:px-10 py-3.5"
      >
        <div className="max-w-[1200px] mx-auto flex items-center justify-between gap-8">
          {/* Zone 1: Brand Title */}
          <button
            type="button"
            onClick={() => go("dashboard")}
            className="text-lg font-extrabold tracking-tight text-[#2d3553] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Kangaru VTC
          </button>

          {/* Zone 2: Primary Nav Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#565d7b]">
            <button
              type="button"
              onClick={() => go("dashboard")}
              className={`whitespace-nowrap shrink-0 py-1.5 transition-colors cursor-pointer ${
                currentRoute === "dashboard"
                  ? "text-[#1e3a8a] underline underline-offset-4"
                  : "hover:text-[#2d3553]"
              }`}
            >
              Dashboard
            </button>

            {NAV_GROUPS.map((group) => {
              const isActive = group.items.some((i) => i.route === currentRoute);
              const isOpen = openDropdown === group.label;
              return (
                <div key={group.label} className="relative">
                  <button
                    type="button"
                    onClick={() => setOpenDropdown(isOpen ? null : group.label)}
                    className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 py-1.5 transition-colors cursor-pointer ${
                      isActive ? "text-[#1e3a8a]" : "hover:text-[#2d3553]"
                    }`}
                  >
                    <span>{group.label}</span>
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>

                  {isOpen && (
                    <div className="absolute left-0 top-full mt-2 w-56 neu-card-sm py-2 z-50 border border-white/50">
                      {group.items.map((item) => (
                        <button
                          key={item.route}
                          type="button"
                          onClick={() => go(item.route)}
                          className={`w-full text-left px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                            currentRoute === item.route
                              ? "text-[#1e3a8a] font-bold bg-white/40"
                              : "text-[#4a5270] hover:bg-white/30 hover:text-[#2d3553]"
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onLogout}
              className="hidden md:inline-flex items-center gap-2 neu-btn px-4 py-2.5 text-sm font-semibold text-[#b91c1c] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Log Out</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="md:hidden neu-btn w-11 h-11 flex items-center justify-center text-[#2d3553] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden mt-3 pt-3 border-t border-[#bec3cf]/60 space-y-3">
            <button
              type="button"
              onClick={() => go("dashboard")}
              className="w-full text-left px-3 py-2.5 rounded-xl font-semibold text-[#1e3a8a] hover:bg-white/30"
            >
              Dashboard
            </button>
            {NAV_GROUPS.map((group) => (
              <div key={group.label} className="space-y-1">
                <p className="px-3 text-xs font-bold uppercase tracking-wider text-[#565d7b]">
                  {group.label}
                </p>
                {group.items.map((item) => (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => go(item.route)}
                    className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium ${
                      currentRoute === item.route
                        ? "text-[#1e3a8a] font-bold bg-white/40"
                        : "text-[#3d4468]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            ))}
            <button
              type="button"
              onClick={onLogout}
              className="w-full neu-btn py-3 px-4 text-sm font-semibold text-[#b91c1c] flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              <span>Log Out</span>
            </button>
          </div>
        )}
      </header>

      <main className="max-w-[1140px] mx-auto px-4 sm:px-6 mt-8 space-y-7">{children}</main>
    </div>
  );
};
