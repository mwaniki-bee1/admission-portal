import React, { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Award,
  Building2,
  CreditCard,
  FileSpreadsheet,
  GraduationCap,
  HeartHandshake,
  Kanban,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { usePortalData } from "../../context/PortalDataContext";
import { formatKsh } from "../../data/seedData";
import { AdminRoute } from "../../types/portal";

interface OverviewDashboardProps {
  onNavigate: (route: AdminRoute) => void;
}

const COLLECTION_SERIES = [
  { month: "Jan", mainTvet: 410000, mcaCenters: 115000 },
  { month: "Feb", mainTvet: 520000, mcaCenters: 162000 },
  { month: "Mar", mainTvet: 485000, mcaCenters: 194000 },
  { month: "Apr", mainTvet: 615000, mcaCenters: 228000 },
  { month: "May", mainTvet: 740000, mcaCenters: 285000 },
  { month: "Jun", mainTvet: 695000, mcaCenters: 312000 },
];

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  onNavigate,
}) => {
  const { staff } = useAuth();
  const {
    activeCenterObj,
    students,
    transactions,
    disputes,
    courses,
    canAccessCenter,
    getStudentBalance,
  } = usePortalData();

  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);

  const scopedStudents = useMemo(
    () => students.filter((s) => canAccessCenter(s.centerId)),
    [students, canAccessCenter]
  );

  const metrics = useMemo(() => {
    const scopedTxs = transactions.filter((t) => canAccessCenter(t.centerId));
    const totalCollected = scopedTxs
      .filter((t) => t.type === "CREDIT")
      .reduce((sum, t) => sum + t.amount, 0);
    const totalBilled = scopedTxs
      .filter((t) => t.type === "DEBIT")
      .reduce((sum, t) => sum + t.amount, 0);
    const outstandingBalance = Math.max(0, totalBilled - totalCollected);

    let clearedCount = 0;
    for (const s of scopedStudents) {
      if (getStudentBalance(s.admissionNo).clearedForExams) clearedCount += 1;
    }

    const pendingDisputes = disputes.filter(
      (d) => d.status === "Pending" && canAccessCenter(d.centerId)
    ).length;

    return {
      totalCollected,
      activeTrainees: scopedStudents.length,
      clearedCount,
      outstandingBalance,
      pendingDisputes,
    };
  }, [transactions, scopedStudents, disputes, canAccessCenter, getStudentBalance]);

  const courseBars = useMemo(() => {
    return courses.map((crs) => {
      const count = scopedStudents.filter((s) => s.course === crs.name).length;
      return {
        label: crs.code,
        fullName: crs.name,
        count,
        examBody: crs.examBody,
      };
    });
  }, [courses, scopedStudents]);

  const maxBarCount = Math.max(2, ...courseBars.map((b) => b.count));

  // SVG Area / Line Chart Coordinates (width 520, height 190)
  const chartW = 520;
  const chartH = 175;
  const padX = 28;
  const padY = 18;
  const maxVal = 800000;

  const getPoint = (idx: number, val: number) => {
    const x =
      padX + (idx / (COLLECTION_SERIES.length - 1)) * (chartW - padX * 2);
    const y = chartH - padY - (val / maxVal) * (chartH - padY * 2);
    return { x, y };
  };

  const mainPath = COLLECTION_SERIES.map((d, i) => {
    const { x, y } = getPoint(i, d.mainTvet);
    return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");

  const mainArea = `${mainPath} L${getPoint(
    COLLECTION_SERIES.length - 1,
    0
  ).x.toFixed(1)},${chartH - padY} L${padX},${chartH - padY} Z`;

  const mcaPath = COLLECTION_SERIES.map((d, i) => {
    const { x, y } = getPoint(i, d.mcaCenters);
    return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");

  const quickModules: Array<{
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    accent: string;
    route: AdminRoute;
    allowed: boolean;
  }> = [
    {
      title: "Academics",
      subtitle: "Roster, units & result slips",
      icon: <GraduationCap className="w-5 h-5" />,
      accent: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400",
      route: "academics-roster",
      allowed:
        staff.department === "super_admin" || staff.department === "academics",
    },
    {
      title: "Finance",
      subtitle: "M-Pesa ledger & fee balances",
      icon: <CreditCard className="w-5 h-5" />,
      accent: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400",
      route: "finance-ledger",
      allowed:
        staff.department === "super_admin" || staff.department === "finance",
    },
    {
      title: "Student Welfare",
      subtitle: "Activations, rooms & clearance",
      icon: <HeartHandshake className="w-5 h-5" />,
      accent: "bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400",
      route: "welfare-activations",
      allowed:
        staff.department === "super_admin" || staff.department === "welfare",
    },
    {
      title: "MCA Centers",
      subtitle: "Sub-branch access & NITA courses",
      icon: <Building2 className="w-5 h-5" />,
      accent: "bg-purple-50 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400",
      route: "centers",
      allowed: staff.department === "super_admin",
    },
    {
      title: "Paper Migration",
      subtitle: "CSV import & opening balances",
      icon: <FileSpreadsheet className="w-5 h-5" />,
      accent: "bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400",
      route:
        staff.department === "finance"
          ? "finance-opening-balances"
          : "academics-roster",
      allowed:
        staff.department === "super_admin" ||
        staff.department === "academics" ||
        staff.department === "finance",
    },
    {
      title: "Workflow Kanban",
      subtitle: "Pending approvals & tickets",
      icon: <Kanban className="w-5 h-5" />,
      accent: "bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400",
      route: "kanban",
      allowed: true,
    },
  ];

  const branchSubtitle = activeCenterObj
    ? `Active Branch: ${activeCenterObj.name} · ${activeCenterObj.wardOrSubCounty}`
    : "Overview across Kangaru VTC Main Campus & MCA Empowerment Centers";

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Home &gt; Dashboard
          </p>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
            Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {branchSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate("analytics")}
          className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>Full Analytics</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Row 1 — Four Vibrant Gradient KPI Stat Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* 1. Purple Gradient Card */}
        <div className="rounded-xl p-5 text-white bg-gradient-to-br from-violet-600 to-purple-700 shadow-sm flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-purple-100">
                Total Fees Collected
              </p>
              <p className="text-2xl font-extrabold tabular-kes mt-1.5">
                {formatKsh(metrics.totalCollected)}
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <p className="text-xs text-purple-100 tabular-kes">
            +14.2% vs last term · M-Pesa &amp; Bank
          </p>
        </div>

        {/* 2. Emerald Green Gradient Card */}
        <div className="rounded-xl p-5 text-white bg-gradient-to-br from-emerald-500 to-teal-600 shadow-sm flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-emerald-50">
                Active Trainees
              </p>
              <p className="text-2xl font-extrabold tabular-kes mt-1.5">
                {metrics.activeTrainees}
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <p className="text-xs text-emerald-50 tabular-kes">
            +9.6% intake growth · KNEC &amp; NITA
          </p>
        </div>

        {/* 3. Cyan/Teal Gradient Card */}
        <div className="rounded-xl p-5 text-white bg-gradient-to-br from-cyan-500 to-sky-600 shadow-sm flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-cyan-50">
                Exam-Cleared Students
              </p>
              <p className="text-2xl font-extrabold tabular-kes mt-1.5">
                {metrics.clearedCount} / {metrics.activeTrainees}
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
          </div>
          <p className="text-xs text-cyan-50 tabular-kes">
            Meets 75% fee &amp; unit thresholds
          </p>
        </div>

        {/* 4. Warm Coral/Orange Gradient Card */}
        <div className="rounded-xl p-5 text-white bg-gradient-to-br from-orange-500 to-rose-500 shadow-sm flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-orange-50">
                Outstanding Balance
              </p>
              <p className="text-2xl font-extrabold tabular-kes mt-1.5">
                {formatKsh(metrics.outstandingBalance)}
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <p className="text-xs text-orange-50 tabular-kes">
            {metrics.pendingDisputes} pending receipt dispute(s)
          </p>
        </div>
      </section>

      {/* Row 2 — Six Quick-Access Module Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {quickModules.map((mod) => (
          <button
            key={mod.title}
            type="button"
            disabled={!mod.allowed}
            onClick={() => {
              if (mod.allowed) onNavigate(mod.route);
            }}
            className={`text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 transition-colors flex flex-col gap-3 ${
              mod.allowed
                ? "hover:border-indigo-400 dark:hover:border-indigo-500 cursor-pointer"
                : "opacity-50 cursor-not-allowed"
            }`}
          >
            <div
              className={`w-10 h-10 rounded-lg flex items-center justify-center ${mod.accent}`}
            >
              {mod.icon}
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {mod.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                {mod.allowed ? mod.subtitle : "Restricted to authorized dept"}
              </p>
            </div>
          </button>
        ))}
      </section>

      {/* Row 3 — Dual Analytics Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Chart: Fee Collections & M-Pesa Trends */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Fee Collections &amp; M-Pesa Trends
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Main TVET vs. MCA Empowerment Centers (Jan – Jun 2026)
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onNavigate(
                  staff.department === "finance" ? "finance-ledger" : "analytics"
                )
              }
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>View details</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-5 text-xs text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-1.5 rounded bg-indigo-600 inline-block" />
              Main TVET Campus
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-1.5 rounded bg-emerald-500 inline-block" />
              MCA Empowerment Centers
            </span>
          </div>

          <div className="relative">
            <svg
              viewBox={`0 0 ${chartW} ${chartH + 22}`}
              className="w-full h-52 overflow-visible"
              role="img"
              aria-label="Fee collections trend comparing Main TVET and MCA Empowerment Centers"
            >
              <defs>
                <linearGradient id="tvetGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* Horizontal Grid Lines */}
              {[0.25, 0.5, 0.75, 1].map((ratio) => {
                const y = chartH - padY - ratio * (chartH - padY * 2);
                return (
                  <line
                    key={ratio}
                    x1={padX}
                    x2={chartW - padX}
                    y1={y}
                    y2={y}
                    stroke="currentColor"
                    className="text-slate-200 dark:text-slate-800"
                    strokeDasharray="3 3"
                  />
                );
              })}

              <path d={mainArea} fill="url(#tvetGrad)" />
              <path
                d={mainPath}
                fill="none"
                stroke="#4f46e5"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={mcaPath}
                fill="none"
                stroke="#10b981"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {COLLECTION_SERIES.map((d, idx) => {
                const pMain = getPoint(idx, d.mainTvet);
                const pMca = getPoint(idx, d.mcaCenters);
                return (
                  <g
                    key={d.month}
                    onMouseEnter={() => setHoveredMonthIdx(idx)}
                    onMouseLeave={() => setHoveredMonthIdx(null)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={pMain.x}
                      cy={pMain.y}
                      r={hoveredMonthIdx === idx ? 5 : 3.5}
                      fill="#4f46e5"
                    />
                    <circle
                      cx={pMca.x}
                      cy={pMca.y}
                      r={hoveredMonthIdx === idx ? 5 : 3.5}
                      fill="#10b981"
                    />
                    <text
                      x={pMain.x}
                      y={chartH + 8}
                      textAnchor="middle"
                      className="fill-slate-500 dark:fill-slate-400 text-[11px]"
                    >
                      {d.month}
                    </text>
                  </g>
                );
              })}
            </svg>

            {hoveredMonthIdx !== null && (
              <div className="mt-1 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-800 dark:text-white">
                  {COLLECTION_SERIES[hoveredMonthIdx].month} 2026 Collections
                </span>
                <span className="tabular-kes text-indigo-600 dark:text-indigo-400 font-semibold">
                  Main TVET: {formatKsh(COLLECTION_SERIES[hoveredMonthIdx].mainTvet)}
                </span>
                <span className="tabular-kes text-emerald-600 dark:text-emerald-400 font-semibold">
                  MCA Centers: {formatKsh(COLLECTION_SERIES[hoveredMonthIdx].mcaCenters)}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Right Chart: Enrollment by Course / Center */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Enrollment by Course / Center
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Trainee distribution across KNEC, TVET CDACC &amp; NITA programs
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("analytics")}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Details</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3 pt-1">
            {courseBars.map((bar) => {
              const pct = Math.max(8, Math.round((bar.count / maxBarCount) * 100));
              return (
                <div key={bar.label} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-200 truncate">
                      {bar.fullName}
                    </span>
                    <span className="font-mono-code font-bold text-slate-900 dark:text-white shrink-0 tabular-kes">
                      {bar.count}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-md bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-md ${
                        bar.examBody === "NITA"
                          ? "bg-emerald-500"
                          : bar.examBody === "TVET CDACC"
                          ? "bg-cyan-500"
                          : "bg-indigo-600"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
