import React, { useState, useRef, useEffect } from "react";
import { Bell, BookOpen, ChevronDown, Menu, X, LogOut } from "lucide-react";
import { PortalRoute } from "../types/routes";
import {
  INSTITUTION_INFO,
  StudentProfile,
  formatKes,
  isSafeImageDataUrl,
} from "../data/catalog";
import { INITIAL_COURSES } from "../data/seedData";
import { getEffectiveStudentBilling } from "../utils/feeCalculator";
import { VTC_LOGO_IMAGE } from "../config/courseBanners";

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
  student?: StudentProfile | null;
  onNavigate: (route: PortalRoute) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

/**
 * Renders only the graduation-cap & gear crest portion of vtc_logo_24421208.png
 * using mix-blend-multiply so it integrates seamlessly on the #E6ECF2 neumorphic surface.
 */
const KvtcCrestMark: React.FC<{ className?: string }> = ({ className = "w-9 h-9" }) => (
  <span className={`relative overflow-hidden inline-flex items-center justify-center shrink-0 ${className}`}>
    <img
      src={VTC_LOGO_IMAGE}
      alt="Kangaru VTC crest"
      className="w-full h-full object-contain mix-blend-multiply scale-[1.55] translate-y-[15%] select-none pointer-events-none"
    />
  </span>
);

export const PortalLayout: React.FC<PortalLayoutProps> = ({
  currentRoute,
  student,
  onNavigate,
  onLogout,
  children,
}) => {
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [elearningOpen, setElearningOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
        setNotificationsOpen(false);
        setElearningOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const go = (route: PortalRoute) => {
    setOpenDropdown(null);
    setNotificationsOpen(false);
    setElearningOpen(false);
    setMobileMenuOpen(false);
    onNavigate(route);
  };

  const billing = student
    ? getEffectiveStudentBilling(student, INITIAL_COURSES)
    : null;

  const avatarSrc =
    student && isSafeImageDataUrl(student.profilePicBase64)
      ? student.profilePicBase64
      : `https://ui-avatars.com/api/?name=${encodeURIComponent(
          student?.fullName || "Student"
        )}&background=cbd5e1&color=0f294a`;

  const notifications = [
    billing && billing.balance > 0
      ? {
          id: "fee-due",
          title: "Fee Balance Reminder",
          detail: `Outstanding balance: Ksh. ${formatKes(billing.balance)}. Pay via M-Pesa Express to unlock your Exam Card.`,
          action: () => go("fee-payment"),
        }
      : {
          id: "fee-clear",
          title: "Fees Cleared",
          detail: "Your account is cleared for Examination Card and Result Slip access.",
          action: () => go("exam-cards"),
        },
    {
      id: "unit-reg",
      title: "Unit Registration",
      detail:
        student?.registeredUnits && student.registeredUnits.length > 0
          ? `${student.registeredUnits.length} unit(s) registered for ${student.currentStage || "Term 1"}.`
          : `Confirm your trade modules for ${student?.currentStage || "this term"}.`,
      action: () => go("registration"),
    },
    {
      id: "intakes",
      title: "Campus Notice",
      detail: `${INSTITUTION_INFO.intakes} intakes open · Part-time classes at Ksh. 1,500/month.`,
      action: () => go("fee-structure"),
    },
  ];

  return (
    <div className="student-portal-shell relative overflow-x-clip pb-14">
      {/* Subtle low-opacity Kangaru VTC crest watermark behind main dashboard content */}
      <div
        aria-hidden="true"
        className="no-print pointer-events-none fixed inset-0 flex items-center justify-center z-0 overflow-hidden"
      >
        <div className="w-[460px] h-[460px] sm:w-[580px] sm:h-[580px] opacity-[0.045] flex items-center justify-center">
          <img
            src={VTC_LOGO_IMAGE}
            alt=""
            className="w-full h-full object-contain mix-blend-multiply scale-[1.35] translate-y-[10%] select-none"
          />
        </div>
      </div>

      {/* Top Navigation Bar */}
      <header
        ref={navRef}
        className="no-print sticky top-0 z-50 bg-[#e6ecf2]/95 backdrop-blur-sm shadow-[0_8px_20px_rgba(197,206,216,0.75)] px-4 sm:px-6 lg:px-8 py-3"
      >
        <div className="max-w-[1320px] mx-auto flex items-center justify-between gap-4">
          {/* Left: Logo + Brand Title + Tagline */}
          <button
            type="button"
            onClick={() => go("dashboard")}
            className="flex items-center gap-3 shrink-0 cursor-pointer text-left group"
          >
            <span className="neu-card-sm w-11 h-11 rounded-xl flex items-center justify-center overflow-hidden">
              <KvtcCrestMark className="w-9 h-9" />
            </span>
            <span className="leading-tight">
              <span className="block text-sm sm:text-base font-extrabold tracking-tight text-[#0f294a] whitespace-nowrap">
                KANGARU VTC
              </span>
              <span className="block text-[11px] font-medium text-[#5a6680] whitespace-nowrap">
                {INSTITUTION_INFO.tagline}
              </span>
            </span>
          </button>

          {/* Center: Raised Neumorphic Pill Nav Container */}
          <nav className="hidden lg:flex items-center gap-1 neu-pill px-2.5 py-1.5 text-sm font-semibold text-[#475569]">
            <button
              type="button"
              onClick={() => go("dashboard")}
              className={`px-4 py-1.5 rounded-full whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                currentRoute === "dashboard"
                  ? "neu-btn-pressed text-[#0f294a] font-bold"
                  : "hover:text-[#0f294a]"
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
                    onClick={() => {
                      setNotificationsOpen(false);
                      setElearningOpen(false);
                      setOpenDropdown(isOpen ? null : group.label);
                    }}
                    className={`inline-flex items-center gap-1 px-4 py-1.5 rounded-full whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                      isActive || isOpen
                        ? "neu-btn-pressed text-[#0f294a] font-bold"
                        : "hover:text-[#0f294a]"
                    }`}
                  >
                    <span>{group.label}</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="absolute left-0 top-full mt-3 w-60 neu-card-sm py-2 z-50 border border-white/60">
                      {group.items.map((item) => (
                        <button
                          key={item.route}
                          type="button"
                          onClick={() => go(item.route)}
                          className={`w-full text-left px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                            currentRoute === item.route
                              ? "text-[#0f294a] font-bold bg-white/50"
                              : "text-[#475569] hover:bg-white/40 hover:text-[#0f294a]"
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

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setOpenDropdown(null);
                  setNotificationsOpen(false);
                  setElearningOpen((prev) => !prev);
                }}
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  elearningOpen
                    ? "neu-btn-pressed text-[#0f294a] font-bold"
                    : "hover:text-[#0f294a]"
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>E-Learning</span>
              </button>

              {elearningOpen && (
                <div className="absolute right-0 top-full mt-3 w-64 neu-card-sm p-4 z-50 border border-white/60 text-xs text-[#475569] space-y-2">
                  <p className="font-bold text-[#0f294a]">KVTC E-Learning Hub</p>
                  <p className="leading-relaxed">
                    Digital lecture notes and past practical guides are shared by your department trainer. Full online LMS access is coming soon.
                  </p>
                  <button
                    type="button"
                    onClick={() => go("registration")}
                    className="neu-btn w-full py-2 text-xs font-semibold text-[#15803d] cursor-pointer"
                  >
                    View My Registered Units
                  </button>
                </div>
              )}
            </div>
          </nav>

          {/* Right: Student Profile Pill + Notification Bell + Log Out */}
          <div className="flex items-center gap-2.5 shrink-0">
            {student && (
              <button
                type="button"
                onClick={() => go("dashboard")}
                className="hidden xl:flex items-center gap-2.5 neu-pill pl-1.5 pr-4 py-1.5 cursor-pointer hover:-translate-y-0.5 transition-transform"
              >
                <img
                  src={avatarSrc}
                  alt={student.fullName || "Student"}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full object-cover shadow-inner"
                />
                <span className="text-left leading-tight max-w-[140px]">
                  <span className="block text-xs font-bold text-[#0f294a] truncate">
                    {student.fullName || "Student"}
                  </span>
                  <span className="block text-[10px] font-semibold text-[#5a6680] font-tabular truncate">
                    {student.admissionNumber || "--"}
                  </span>
                </span>
              </button>
            )}

            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setOpenDropdown(null);
                  setElearningOpen(false);
                  setNotificationsOpen((prev) => !prev);
                }}
                aria-label="Student notifications"
                className="neu-btn w-10 h-10 rounded-full flex items-center justify-center text-[#0f294a] relative cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {billing && billing.balance > 0 && (
                  <span className="w-2 h-2 rounded-full bg-[#dc2626] absolute top-2 right-2.5" />
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 top-full mt-3 w-72 sm:w-80 neu-card-sm p-3 z-50 border border-white/60 space-y-2">
                  <p className="px-2 pt-1 text-xs font-extrabold uppercase tracking-wider text-[#0f294a]">
                    Notifications
                  </p>
                  {notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={n.action}
                      className="w-full text-left p-2.5 rounded-xl hover:bg-white/50 transition-colors cursor-pointer"
                    >
                      <p className="text-xs font-bold text-[#0f294a]">{n.title}</p>
                      <p className="text-[11px] text-[#5a6680] mt-0.5 leading-snug">
                        {n.detail}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="hidden sm:inline-flex items-center gap-1.5 neu-btn px-3.5 py-2.5 rounded-full text-xs sm:text-sm font-bold text-[#b91c1c] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Log Out</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="lg:hidden neu-btn w-10 h-10 rounded-full flex items-center justify-center text-[#0f294a] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden mt-3 pt-3 border-t border-[#c5ced8]/70 space-y-3">
            {student && (
              <div className="flex items-center gap-3 px-3 py-2 neu-inset">
                <img
                  src={avatarSrc}
                  alt={student.fullName || "Student"}
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 rounded-full object-cover"
                />
                <div className="min-w-0 leading-tight">
                  <p className="text-xs font-bold text-[#0f294a] truncate">
                    {student.fullName}
                  </p>
                  <p className="text-[11px] font-tabular text-[#5a6680] truncate">
                    {student.admissionNumber}
                  </p>
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={() => go("dashboard")}
              className="w-full text-left px-3 py-2.5 rounded-xl font-bold text-[#0f294a] hover:bg-white/40"
            >
              Dashboard
            </button>
            {NAV_GROUPS.map((group) => (
              <div key={group.label} className="space-y-1">
                <p className="px-3 text-xs font-bold uppercase tracking-wider text-[#5a6680]">
                  {group.label}
                </p>
                {group.items.map((item) => (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => go(item.route)}
                    className={`w-full text-left px-4 py-2 rounded-xl text-sm font-medium ${
                      currentRoute === item.route
                        ? "text-[#0f294a] font-bold bg-white/50"
                        : "text-[#36415c]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            ))}
            <button
              type="button"
              onClick={() => go("registration")}
              className="w-full text-left px-3 py-2 rounded-xl text-sm font-semibold text-[#15803d] inline-flex items-center gap-2 hover:bg-white/40"
            >
              <BookOpen className="w-4 h-4" />
              <span>E-Learning (Coming Soon)</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="w-full neu-btn py-3 px-4 text-sm font-bold text-[#b91c1c] flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              <span>Log Out</span>
            </button>
          </div>
        )}
      </header>

      <main className="relative z-10 max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-8 mt-7 space-y-7">
        {children}
      </main>
    </div>
  );
};
