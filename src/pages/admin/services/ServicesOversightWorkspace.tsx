import React, { useState } from "react";
import {
  BedDouble,
  CheckSquare,
  FileBadge,
  MessageSquareText,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import {
  ApplicantAdmissionRecord,
  DepartmentalClearanceRecord,
  HostelAllocationRequest,
  HostelRoomSlot,
  RepairTicketRecord,
  ServicesAdminTab,
  StaffAccount,
  StudentInquiryRecord,
} from "../../../types/admin";
import { STAFF_DESIGNATION_LABELS } from "../../../data/mockAdminOversightData";
import { ServicesHostelAllocationView } from "./ServicesHostelAllocationView";
import { ServicesRepairQueueView } from "./ServicesRepairQueueView";
import { ServicesStudentInquiriesView } from "./ServicesStudentInquiriesView";
import { ServicesClearanceWorkflowView } from "./ServicesClearanceWorkflowView";
import { ServicesAdmissionLettersView } from "./ServicesAdmissionLettersView";

interface ServicesOversightWorkspaceProps {
  staff: StaffAccount;
  rooms: HostelRoomSlot[];
  hostelRequests: HostelAllocationRequest[];
  repairTickets: RepairTicketRecord[];
  inquiries: StudentInquiryRecord[];
  clearances: DepartmentalClearanceRecord[];
  admissions: ApplicantAdmissionRecord[];
  onAllocateBed: (
    requestId: string,
    roomId: string,
    bedNo: string
  ) => { ok: boolean; error?: string };
  onUpdateAllocationStatus: (requestId: string, status: "CHECKED_OUT") => void;
  onUpdateRepairTicket: (
    ticketId: string,
    updates: {
      status: RepairTicketRecord["status"];
      assignedTechnician?: string;
      staffNote?: string;
    }
  ) => void;
  onResolveInquiry: (
    inquiryId: string,
    decision: "In Progress" | "Approved" | "Rejected",
    responseNote: string
  ) => void;
  onSignOffDepartment: (
    clearanceId: string,
    deptKey: keyof DepartmentalClearanceRecord["signOffs"],
    status: "CLEARED" | "HOLD"
  ) => void;
  onIssueClearanceCertificate: (clearanceId: string) => void;
  onUpdateAdmissionStatus: (
    admissionId: string,
    decision: "VERIFIED" | "ADMISSION_ISSUED" | "REJECTED"
  ) => void;
}

export const ServicesOversightWorkspace: React.FC<
  ServicesOversightWorkspaceProps
> = ({
  staff,
  rooms,
  hostelRequests,
  repairTickets,
  inquiries,
  clearances,
  admissions,
  onAllocateBed,
  onUpdateAllocationStatus,
  onUpdateRepairTicket,
  onResolveInquiry,
  onSignOffDepartment,
  onIssueClearanceCertificate,
  onUpdateAdmissionStatus,
}) => {
  const defaultTab: ServicesAdminTab =
    staff.designation === "ESTATES_OFFICER"
      ? "repairs"
      : staff.designation === "ADMISSIONS_OFFICER"
      ? "admissions"
      : "hostels";

  const [activeTab, setActiveTab] = useState<ServicesAdminTab>(defaultTab);

  const pendingHostels = hostelRequests.filter((h) => h.status === "PENDING").length;
  const openRepairs = repairTickets.filter((t) => t.status !== "Resolved").length;
  const pendingInquiries = inquiries.filter(
    (i) => i.status === "Pending Review" || i.status === "In Progress"
  ).length;
  const pendingAdmissions = admissions.filter(
    (a) => a.status === "PENDING_VERIFICATION" || a.status === "VERIFIED"
  ).length;

  const navItems: Array<{
    id: ServicesAdminTab;
    label: string;
    icon: React.ReactNode;
    count?: number;
  }> = [
    {
      id: "hostels",
      label: "Hostels & Rooms",
      icon: <BedDouble className="w-4 h-4 shrink-0" />,
      count: pendingHostels > 0 ? pendingHostels : undefined,
    },
    {
      id: "repairs",
      label: "Repairs & Estates",
      icon: <Wrench className="w-4 h-4 shrink-0" />,
      count: openRepairs > 0 ? openRepairs : undefined,
    },
    {
      id: "inquiries",
      label: "Student Requests",
      icon: <MessageSquareText className="w-4 h-4 shrink-0" />,
      count: pendingInquiries > 0 ? pendingInquiries : undefined,
    },
    {
      id: "clearance",
      label: "Clearance Workflow",
      icon: <CheckSquare className="w-4 h-4 shrink-0" />,
    },
    {
      id: "admissions",
      label: "Admission Letters",
      icon: <FileBadge className="w-4 h-4 shrink-0" />,
      count: pendingAdmissions > 0 ? pendingAdmissions : undefined,
    },
  ];

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-6 flex flex-col lg:flex-row gap-6 items-start">
      <aside className="no-print w-full lg:w-[240px] shrink-0 bg-[#0F294A] text-white rounded-xl overflow-hidden border border-[#1E3A5F]">
        <div className="p-4 border-b border-[#1E3A5F] space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
            Student Services
          </p>
          <p className="text-sm font-bold leading-snug">{staff.fullName}</p>
          <p className="text-[11px] text-slate-300">
            {STAFF_DESIGNATION_LABELS[staff.designation]} ·{" "}
            <span className="font-mono-code">{staff.pfNumber}</span>
          </p>
        </div>

        <nav className="p-2 space-y-1" aria-label="Student services navigation">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-xs font-semibold rounded-lg text-left transition-colors cursor-pointer ${
                  active
                    ? "bg-white text-[#0F294A]"
                    : "text-slate-200 hover:bg-[#173B6B] hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </span>
                {item.count !== undefined && (
                  <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-[#D97706] text-white tabular-kes">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#1E3A5F] text-[11px] text-slate-300 space-y-1">
          <div className="flex items-center gap-1.5 font-semibold text-emerald-300">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Welfare &amp; Boarding</span>
          </div>
          <p>Dean of Students, Hostels, Estates &amp; Admissions.</p>
        </div>
      </aside>

      <main className="flex-1 min-w-0 w-full">
        {activeTab === "hostels" && (
          <ServicesHostelAllocationView
            staff={staff}
            rooms={rooms}
            requests={hostelRequests}
            onAllocateBed={onAllocateBed}
            onUpdateAllocationStatus={onUpdateAllocationStatus}
          />
        )}

        {activeTab === "repairs" && (
          <ServicesRepairQueueView
            staff={staff}
            tickets={repairTickets}
            onUpdateTicket={onUpdateRepairTicket}
          />
        )}

        {activeTab === "inquiries" && (
          <ServicesStudentInquiriesView
            staff={staff}
            inquiries={inquiries}
            onResolveInquiry={onResolveInquiry}
          />
        )}

        {activeTab === "clearance" && (
          <ServicesClearanceWorkflowView
            staff={staff}
            clearances={clearances}
            onSignOffDepartment={onSignOffDepartment}
            onIssueClearanceCertificate={onIssueClearanceCertificate}
          />
        )}

        {activeTab === "admissions" && (
          <ServicesAdmissionLettersView
            staff={staff}
            admissions={admissions}
            onUpdateAdmissionStatus={onUpdateAdmissionStatus}
          />
        )}
      </main>
    </div>
  );
};
