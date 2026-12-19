import React, { useState } from "react";
import { Award, ClipboardCheck, FileSpreadsheet, ShieldCheck } from "lucide-react";
import {
  AcademicResultSlipRecord,
  AcademicsAdminTab,
  StaffAccount,
  TermRegistrationRecord,
} from "../../../types/admin";
import { LedgerEntry, StudentAccount } from "../../../types/finance";
import { STAFF_DESIGNATION_LABELS } from "../../../data/mockAdminOversightData";
import { AcademicsRegistrationsView } from "./AcademicsRegistrationsView";
import { AcademicsExamClearanceView } from "./AcademicsExamClearanceView";
import { AcademicsResultsManagerView } from "./AcademicsResultsManagerView";

interface AcademicsOversightWorkspaceProps {
  staff: StaffAccount;
  students: StudentAccount[];
  ledgerEntries: LedgerEntry[];
  registrations: TermRegistrationRecord[];
  results: AcademicResultSlipRecord[];
  clearanceThreshold: number;
  onReviewRegistration: (
    regId: string,
    decision: "APPROVED" | "FLAGGED_HOLD" | "REJECTED",
    note?: string
  ) => void;
  onManualExamOverride: (studentId: string, reason: string) => { ok: boolean; error?: string };
  onSaveMarksAndStatus: (
    recordId: string,
    units: AcademicResultSlipRecord["units"],
    nextStatus: AcademicResultSlipRecord["status"]
  ) => void;
}

export const AcademicsOversightWorkspace: React.FC<
  AcademicsOversightWorkspaceProps
> = ({
  staff,
  students,
  ledgerEntries,
  registrations,
  results,
  clearanceThreshold,
  onReviewRegistration,
  onManualExamOverride,
  onSaveMarksAndStatus,
}) => {
  const [activeTab, setActiveTab] = useState<AcademicsAdminTab>(
    staff.designation === "EXAM_OFFICER" || staff.designation === "LECTURER"
      ? "results"
      : "registrations"
  );

  const pendingRegCount = registrations.filter(
    (r) => r.status === "AWAITING_APPROVAL"
  ).length;

  const navItems: Array<{
    id: AcademicsAdminTab;
    label: string;
    icon: React.ReactNode;
    count?: number;
  }> = [
    {
      id: "registrations",
      label: "Term Registrations",
      icon: <ClipboardCheck className="w-4 h-4 shrink-0" />,
      count: pendingRegCount > 0 ? pendingRegCount : undefined,
    },
    {
      id: "exam-clearance",
      label: "Exam Card Clearance",
      icon: <Award className="w-4 h-4 shrink-0" />,
    },
    {
      id: "results",
      label: "Results & Transcripts",
      icon: <FileSpreadsheet className="w-4 h-4 shrink-0" />,
    },
  ];

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-6 flex flex-col lg:flex-row gap-6 items-start">
      <aside className="no-print w-full lg:w-[240px] shrink-0 bg-[#0F294A] text-white rounded-xl overflow-hidden border border-[#1E3A5F]">
        <div className="p-4 border-b border-[#1E3A5F] space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
            Academics &amp; Registry
          </p>
          <p className="text-sm font-bold leading-snug">{staff.fullName}</p>
          <p className="text-[11px] text-slate-300">
            {STAFF_DESIGNATION_LABELS[staff.designation]} ·{" "}
            <span className="font-mono-code">{staff.pfNumber}</span>
          </p>
        </div>

        <nav className="p-2 space-y-1" aria-label="Academics department navigation">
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
            <span>KNEC &amp; TVET CDACC</span>
          </div>
          {staff.assignedAcademicDept ? (
            <p>Dept Scope: {staff.assignedAcademicDept}</p>
          ) : (
            <p>Institution-wide academic oversight.</p>
          )}
        </div>
      </aside>

      <main className="flex-1 min-w-0 w-full">
        {activeTab === "registrations" && (
          <AcademicsRegistrationsView
            staff={staff}
            registrations={registrations}
            onReviewRegistration={onReviewRegistration}
          />
        )}

        {activeTab === "exam-clearance" && (
          <AcademicsExamClearanceView
            staff={staff}
            students={students}
            ledgerEntries={ledgerEntries}
            registrations={registrations}
            clearanceThreshold={clearanceThreshold}
            onManualExamOverride={onManualExamOverride}
          />
        )}

        {activeTab === "results" && (
          <AcademicsResultsManagerView
            staff={staff}
            students={students}
            results={results}
            onSaveMarksAndStatus={onSaveMarksAndStatus}
          />
        )}
      </main>
    </div>
  );
};
