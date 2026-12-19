import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  Award,
  BedDouble,
  Building2,
  Landmark,
  Search,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import {
  AdminDepartment,
  HostelRoomSlot,
  OversightAuditEntry,
  RepairTicketRecord,
  StaffAccount,
  StudentInquiryRecord,
  TermRegistrationRecord,
} from "../../types/admin";
import { LedgerEntry, StudentAccount } from "../../types/finance";
import { computeStudentLedgerSummary, formatKes } from "../../data/mockTvetData";
import { STAFF_DESIGNATION_LABELS } from "../../data/mockAdminOversightData";

interface ExecutiveOversightViewProps {
  staff: StaffAccount;
  students: StudentAccount[];
  ledgerEntries: LedgerEntry[];
  registrations: TermRegistrationRecord[];
  rooms: HostelRoomSlot[];
  repairTickets: RepairTicketRecord[];
  inquiries: StudentInquiryRecord[];
  auditLogs: OversightAuditEntry[];
  clearanceThreshold: number;
  onSwitchWorkspace: (dept: AdminDepartment) => void;
}

export const ExecutiveOversightView: React.FC<ExecutiveOversightViewProps> = ({
  staff,
  students,
  ledgerEntries,
  registrations,
  rooms,
  repairTickets,
  inquiries,
  auditLogs,
  clearanceThreshold,
  onSwitchWorkspace,
}) => {
  const [deptFilter, setDeptFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const metrics = useMemo(() => {
    let totalBilled = 0;
    let totalCollected = 0;
    let clearedExamCount = 0;

    for (const s of students) {
      const fin = computeStudentLedgerSummary(s, ledgerEntries, clearanceThreshold);
      const reg = registrations.find((r) => r.studentId === s.id);
      const acadOk = reg ? reg.status === "APPROVED" : s.registeredUnits.length > 0;
      totalBilled += fin.totalDebits;
      totalCollected += fin.totalCredits;
      if (fin.isExamCardUnlocked && acadOk) clearedExamCount += 1;
    }

    const totalBeds = rooms.reduce((sum, r) => sum + r.capacity, 0);
    const occupiedBeds = rooms.reduce((sum, r) => sum + r.occupants.length, 0);
    const urgentRepairs = repairTickets.filter(
      (t) => t.priority === "Urgent" && t.status !== "Resolved"
    ).length;
    const pendingInquiries = inquiries.filter(
      (i) => i.status === "Pending Review" || i.status === "In Progress"
    ).length;

    return {
      totalBilled,
      totalCollected,
      collectionPct:
        totalBilled > 0 ? Math.min(100, (totalCollected / totalBilled) * 100) : 100,
      clearedExamCount,
      examClearancePct:
        students.length > 0 ? Math.round((clearedExamCount / students.length) * 100) : 0,
      totalBeds,
      occupiedBeds,
      hostelPct: totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0,
      urgentRepairs,
      pendingInquiries,
    };
  }, [students, ledgerEntries, registrations, rooms, repairTickets, inquiries, clearanceThreshold]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...auditLogs]
      .filter((log) => (deptFilter === "ALL" ? true : log.department === deptFilter))
      .filter((log) => {
        if (!q) return true;
        return (
          log.actorName.toLowerCase().includes(q) ||
          log.action.toLowerCase().includes(q) ||
          log.summary.toLowerCase().includes(q) ||
          log.targetId.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [auditLogs, deptFilter, searchQuery]);

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#15803D]">
            Institutional Executive Command · {STAFF_DESIGNATION_LABELS[staff.designation]}
          </p>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#0F294A] mt-0.5">
            Kangaru VTC Cross-Departmental Oversight
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Signed in as {staff.fullName} (<span className="font-mono-code">{staff.pfNumber}</span>). Inspect institution-wide KPIs or enter any departmental workspace.
          </p>
        </div>
      </div>

      {/* Cross-Departmental KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Fee Collection vs Billed</span>
            <Landmark className="w-4 h-4 text-[#15803D]" />
          </div>
          <p className="text-xl font-bold tabular-kes text-[#15803D]">
            KES {formatKes(metrics.totalCollected)}
          </p>
          <p className="text-xs text-slate-500 tabular-kes">
            {metrics.collectionPct.toFixed(1)}% of KES {formatKes(metrics.totalBilled)} target
          </p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Exam Card Clearance Rate</span>
            <Award className="w-4 h-4 text-[#0F294A]" />
          </div>
          <p className="text-xl font-bold tabular-kes text-[#0F294A]">
            {metrics.examClearancePct}%
          </p>
          <p className="text-xs text-slate-500 tabular-kes">
            {metrics.clearedExamCount} of {students.length} trainees cleared
          </p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Hostel Occupancy Rate</span>
            <BedDouble className="w-4 h-4 text-[#0F294A]" />
          </div>
          <p className="text-xl font-bold tabular-kes text-[#0F294A]">
            {metrics.hostelPct}%
          </p>
          <p className="text-xs text-slate-500 tabular-kes">
            {metrics.occupiedBeds} / {metrics.totalBeds} campus beds occupied
          </p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Open Urgent Repairs &amp; Requests</span>
            <Wrench className="w-4 h-4 text-[#DC2626]" />
          </div>
          <p className="text-xl font-bold tabular-kes text-[#DC2626]">
            {metrics.urgentRepairs} Urgent · {metrics.pendingInquiries} Inbox
          </p>
          <p className="text-xs text-slate-500">Estates &amp; Dean of Students queue</p>
        </div>
      </section>

      {/* Departmental Workspace Jump Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {(
          [
            {
              dept: "FINANCE" as AdminDepartment,
              title: "Finance Department",
              desc: "M-Pesa receipts, Suspense matching, Proforma invoices, Double-Entry Ledgers, HELB batches & Fee Structures.",
            },
            {
              dept: "ACADEMICS" as AdminDepartment,
              title: "Academics & Registry",
              desc: "Term/Unit registration approvals, combined Exam Card clearance matrix, marks moderation & Result Slips.",
            },
            {
              dept: "SERVICES" as AdminDepartment,
              title: "Student Services",
              desc: "Hostel room allocation grid, Estates repair tickets, Student requests, multi-dept Clearance & Admissions.",
            },
          ]
        ).map((card) => (
          <button
            key={card.dept}
            type="button"
            onClick={() => onSwitchWorkspace(card.dept)}
            className="text-left bg-white border border-[#E2E8F0] hover:border-[#0F294A] rounded-xl p-5 transition-colors cursor-pointer flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-[#0F294A] inline-flex items-center gap-1.5">
                  <Building2 className="w-4 h-4" />
                  <span>{card.title}</span>
                </span>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </div>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">{card.desc}</p>
            </div>
            <span className="text-xs font-bold text-[#15803D]">Open Workspace</span>
          </button>
        ))}
      </section>

      {/* Unified Immutable Institutional Audit Trail */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="p-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-[#0F294A] inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#15803D]" />
              <span>Unified Immutable Audit Trail</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Captures Finance, Academics, and Student Services staff actions with PF numbers and before/after states.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search actor, action, target..."
                className="pl-8 pr-3 py-1.5 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
              />
            </div>

            <select
              aria-label="Filter audit department"
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="px-3 py-1.5 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg font-medium"
            >
              <option value="ALL">All Departments</option>
              <option value="FINANCE">Finance</option>
              <option value="ACADEMICS">Academics</option>
              <option value="SERVICES">Student Services</option>
              <option value="EXECUTIVE">Executive</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] font-semibold text-slate-600">
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-3">Department</th>
                <th className="py-3 px-3">Actor</th>
                <th className="py-3 px-3">Action</th>
                <th className="py-3 px-3">Summary</th>
                <th className="py-3 px-4">State Change</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.map((log) => (
                <tr key={log.id} className="border-b border-[#E2E8F0] last:border-b-0">
                  <td className="py-3 px-4 whitespace-nowrap font-mono-code text-slate-600">
                    {new Date(log.timestamp).toLocaleString("en-KE", {
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
                  </td>
                  <td className="py-3 px-3 font-semibold text-[#0F294A] whitespace-nowrap">
                    {log.department}
                  </td>
                  <td className="py-3 px-3">
                    <p className="font-semibold text-[#0F172A]">{log.actorName}</p>
                    <p className="font-mono-code text-[11px] text-slate-500">
                      {log.pfNumber || log.designation || log.actorId}
                    </p>
                  </td>
                  <td className="py-3 px-3 font-mono-code font-bold text-[#0F294A] whitespace-nowrap">
                    {log.action}
                  </td>
                  <td className="py-3 px-3 text-slate-700">{log.summary}</td>
                  <td className="py-3 px-4 font-mono-code text-slate-600">
                    {log.beforeValue
                      ? `${log.beforeValue} → ${log.afterValue || ""}`
                      : log.afterValue || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
