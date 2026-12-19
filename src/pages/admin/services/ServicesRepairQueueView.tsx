import React, { useState } from "react";
import { Lock, Wrench } from "lucide-react";
import { RepairTicketRecord, StaffAccount } from "../../../types/admin";

interface ServicesRepairQueueViewProps {
  staff: StaffAccount;
  tickets: RepairTicketRecord[];
  onUpdateTicket: (
    ticketId: string,
    updates: {
      status: RepairTicketRecord["status"];
      assignedTechnician?: string;
      staffNote?: string;
    }
  ) => void;
}

const TECHNICIANS = [
  "J. Karanja (Plumber)",
  "P. Mwangi (Electrician)",
  "S. Njoroge (Carpenter)",
  "D. Mutua (ICT / Network Tech)",
];

export const ServicesRepairQueueView: React.FC<ServicesRepairQueueViewProps> = ({
  staff,
  tickets,
  onUpdateTicket,
}) => {
  const canManage = staff.permissions.includes("MANAGE_REPAIRS");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [techMap, setTechMap] = useState<Record<string, string>>({});
  const [noteMap, setNoteMap] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const filtered = tickets.filter((t) => {
    if (categoryFilter !== "ALL" && t.category !== categoryFilter) return false;
    if (statusFilter !== "ALL" && t.status !== statusFilter) return false;
    return true;
  });

  const urgentCount = tickets.filter(
    (t) => t.priority === "Urgent" && t.status !== "Resolved"
  ).length;
  const openCount = tickets.filter((t) => t.status === "Open").length;
  const resolvedCount = tickets.filter((t) => t.status === "Resolved").length;

  const handleTransition = (
    ticket: RepairTicketRecord,
    nextStatus: RepairTicketRecord["status"]
  ) => {
    if (!canManage) return;
    const assignedTechnician = techMap[ticket.id] ?? ticket.assignedTechnician ?? TECHNICIANS[0];
    const staffNote = noteMap[ticket.id]?.trim() || ticket.staffNote;
    onUpdateTicket(ticket.id, { status: nextStatus, assignedTechnician, staffNote });
    setFeedback(`Ticket ${ticket.ticketNo} updated to ${nextStatus}.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0F294A]">
            Repair &amp; Maintenance Ticket Queue
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Triage Plumbing, Electrical, Furniture, and ICT/Wi-Fi tickets, assign technicians, and log resolution progress.
          </p>
        </div>

        {!canManage && (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 bg-slate-100 border border-[#E2E8F0] rounded-lg px-3 py-2">
            <Lock className="w-3.5 h-3.5" />
            <span>Read-Only</span>
          </span>
        )}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-500">Open Urgent Tickets</p>
          <p className="text-2xl font-bold tabular-kes text-[#DC2626] mt-1">{urgentCount}</p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-500">Awaiting Dispatch (Open)</p>
          <p className="text-2xl font-bold tabular-kes text-[#D97706] mt-1">{openCount}</p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-500">Resolved Tickets</p>
          <p className="text-2xl font-bold tabular-kes text-[#15803D] mt-1">{resolvedCount}</p>
        </div>
      </div>

      {feedback && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2.5 text-xs font-medium text-emerald-900">
          {feedback}
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-wrap gap-3">
        <select
          aria-label="Filter repair category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg font-medium"
        >
          <option value="ALL">All Maintenance Categories</option>
          <option value="Plumbing">Plumbing</option>
          <option value="Electrical">Electrical</option>
          <option value="Furniture">Furniture</option>
          <option value="ICT / Wi-Fi">ICT / Wi-Fi</option>
        </select>

        <select
          aria-label="Filter ticket status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg font-medium"
        >
          <option value="ALL">All Statuses</option>
          <option value="Open">Open</option>
          <option value="In Progress">In Progress</option>
          <option value="Resolved">Resolved</option>
        </select>
      </div>

      <div className="space-y-4">
        {filtered.map((ticket) => (
          <section
            key={ticket.id}
            className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono-code font-bold text-[#0F294A] inline-flex items-center gap-1">
                    <Wrench className="w-3.5 h-3.5" />
                    <span>{ticket.ticketNo}</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-slate-800">{ticket.category}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={`font-bold ${
                      ticket.priority === "Urgent" ? "text-[#DC2626]" : "text-slate-500"
                    }`}
                  >
                    {ticket.priority} Priority
                  </span>
                </div>
                <p className="text-sm font-bold text-[#0F172A] mt-1">{ticket.location}</p>
                <p className="text-xs text-slate-600 mt-0.5">{ticket.issue}</p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Reported by {ticket.studentName} ({ticket.admissionNumber}) · {ticket.hostelBlock}
                </p>
              </div>

              <div className="text-right text-xs">
                <span
                  className={`font-bold ${
                    ticket.status === "Resolved"
                      ? "text-[#15803D]"
                      : ticket.status === "In Progress"
                      ? "text-[#0F294A]"
                      : "text-[#D97706]"
                  }`}
                >
                  {ticket.status}
                </span>
                {ticket.assignedTechnician && (
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Tech: {ticket.assignedTechnician}
                  </p>
                )}
              </div>
            </div>

            {ticket.staffNote && (
              <p className="text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3 py-2 text-slate-700">
                <strong>Estates Log:</strong> {ticket.staffNote}
              </p>
            )}

            {canManage && ticket.status !== "Resolved" && (
              <div className="pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center gap-2.5 text-xs">
                <select
                  value={techMap[ticket.id] || ticket.assignedTechnician || TECHNICIANS[0]}
                  onChange={(e) =>
                    setTechMap((prev) => ({ ...prev, [ticket.id]: e.target.value }))
                  }
                  className="px-2.5 py-1.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-md"
                >
                  {TECHNICIANS.map((tech) => (
                    <option key={tech} value={tech}>
                      {tech}
                    </option>
                  ))}
                </select>

                <input
                  type="text"
                  value={noteMap[ticket.id] || ""}
                  onChange={(e) =>
                    setNoteMap((prev) => ({ ...prev, [ticket.id]: e.target.value }))
                  }
                  placeholder="Parts issued or technician update..."
                  className="flex-1 min-w-[180px] px-3 py-1.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-md"
                />

                {ticket.status === "Open" && (
                  <button
                    type="button"
                    onClick={() => handleTransition(ticket, "In Progress")}
                    className="px-3 py-1.5 font-semibold text-white bg-[#0F294A] hover:bg-[#173B6B] rounded-md cursor-pointer"
                  >
                    Assign &amp; Start
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleTransition(ticket, "Resolved")}
                  className="px-3 py-1.5 font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-md cursor-pointer"
                >
                  Mark Resolved
                </button>
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
};
