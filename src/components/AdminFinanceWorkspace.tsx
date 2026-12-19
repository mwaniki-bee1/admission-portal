import React from "react";
import {
  FileSpreadsheet,
  GitCompareArrows,
  Landmark,
  Award,
  BarChart3,
  ShieldCheck,
} from "lucide-react";
import { AdminTab } from "./PortalNavbar";
import {
  AuditLogEntry,
  FeeStructure,
  LedgerEntry,
  ManualPaymentSubmission,
  PortalActor,
  StudentAccount,
  SuspenseTransaction,
} from "../types/finance";
import { FeeStructureManager } from "./admin/FeeStructureManager";
import { SuspenseReconciliationView } from "./admin/SuspenseReconciliationView";
import { BursaryBatchPostingView, BursarySource } from "./admin/BursaryBatchPostingView";
import { ExamRemittanceView } from "./admin/ExamRemittanceView";
import { FinancialReportsView } from "./admin/FinancialReportsView";

interface AdminFinanceWorkspaceProps {
  actor: PortalActor;
  activeTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  students: StudentAccount[];
  feeStructures: FeeStructure[];
  ledgerEntries: LedgerEntry[];
  suspenseItems: SuspenseTransaction[];
  manualSubmissions: ManualPaymentSubmission[];
  auditLogs: AuditLogEntry[];
  clearanceThreshold: number;
  onSaveFeeStructure: (structure: FeeStructure, isNew: boolean) => void;
  onUpdateClearanceThreshold: (newThreshold: number) => void;
  onMatchSuspense: (suspenseId: string, studentId: string) => { ok: boolean; error?: string };
  onReviewManualSubmission: (
    submissionId: string,
    decision: "POSTED" | "REJECTED"
  ) => { ok: boolean; error?: string };
  onPostBursaryBatch: (params: {
    source: BursarySource;
    eftReference: string;
    descriptionNote: string;
    allocations: Array<{ studentId: string; amount: number }>;
  }) => { ok: boolean; count?: number; total?: number; error?: string };
  onManualExamOverride: (studentId: string, reason: string) => { ok: boolean; error?: string };
  onIssueCreditNoteOrReversal: (params: {
    entryId: string;
    mode: "CREDIT_NOTE" | "REVERSAL";
    reasonCode: string;
    supervisorName: string;
  }) => { ok: boolean; error?: string };
}

export const AdminFinanceWorkspace: React.FC<AdminFinanceWorkspaceProps> = ({
  actor,
  activeTab,
  onSelectTab,
  students,
  feeStructures,
  ledgerEntries,
  suspenseItems,
  manualSubmissions,
  auditLogs,
  clearanceThreshold,
  onSaveFeeStructure,
  onUpdateClearanceThreshold,
  onMatchSuspense,
  onReviewManualSubmission,
  onPostBursaryBatch,
  onManualExamOverride,
  onIssueCreditNoteOrReversal,
}) => {
  const pendingSuspenseCount =
    suspenseItems.filter((s) => s.status === "UNALLOCATED").length +
    manualSubmissions.filter((m) => m.status === "PENDING_VERIFICATION").length;

  const navItems: Array<{
    id: AdminTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    {
      id: "fee-structures",
      label: "Fee Structures & Cohorts",
      icon: <FileSpreadsheet className="w-4 h-4 shrink-0" />,
    },
    {
      id: "suspense",
      label: "Suspense & Deposits",
      icon: <GitCompareArrows className="w-4 h-4 shrink-0" />,
      badge: pendingSuspenseCount > 0 ? pendingSuspenseCount : undefined,
    },
    {
      id: "bursaries",
      label: "HELB & Bursary Batches",
      icon: <Landmark className="w-4 h-4 shrink-0" />,
    },
    {
      id: "remittance",
      label: "Exam Remittance & Holds",
      icon: <Award className="w-4 h-4 shrink-0" />,
    },
    {
      id: "reports",
      label: "Financial Reports & Audit",
      icon: <BarChart3 className="w-4 h-4 shrink-0" />,
    },
  ];

  const roleCapabilityLabel =
    actor.role === "senior_bursar"
      ? "Full Financial Control, Overrides & Reversals"
      : actor.role === "cashier"
      ? "Reconciliation, Deposits & Bursary Posting"
      : "Read-Only Audit & Financial Reports";

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-6 flex flex-col lg:flex-row gap-6 items-start">
      {/* Left Institutional Finance Sidebar (240px on desktop) */}
      <aside className="no-print w-full lg:w-[240px] shrink-0 bg-[#0F294A] text-white rounded-xl overflow-hidden border border-[#1E3A5F]">
        <div className="p-4 border-b border-[#1E3A5F] space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
            Finance Office
          </p>
          <p className="text-sm font-bold leading-snug">{actor.name}</p>
          <p className="text-[11px] text-slate-300">{roleCapabilityLabel}</p>
        </div>

        <nav className="p-2 space-y-1" aria-label="Finance administration navigation">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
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
                {item.badge !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 text-[10px] font-bold rounded tabular-kes ${
                      active ? "bg-[#D97706] text-white" : "bg-[#D97706] text-white"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#1E3A5F] text-[11px] text-slate-300 space-y-1">
          <div className="flex items-center gap-1.5 font-semibold text-emerald-300">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Double-Entry Ledger Active</span>
          </div>
          <p>Threshold: {clearanceThreshold}% paid for Exam Card clearance.</p>
        </div>
      </aside>

      {/* Main Finance Workspace Canvas */}
      <main className="flex-1 min-w-0 w-full">
        {activeTab === "fee-structures" && (
          <FeeStructureManager
            role={actor.role}
            feeStructures={feeStructures}
            clearanceThreshold={clearanceThreshold}
            onSaveFeeStructure={onSaveFeeStructure}
            onUpdateClearanceThreshold={onUpdateClearanceThreshold}
          />
        )}

        {activeTab === "suspense" && (
          <SuspenseReconciliationView
            role={actor.role}
            students={students}
            suspenseItems={suspenseItems}
            manualSubmissions={manualSubmissions}
            onMatchSuspense={onMatchSuspense}
            onReviewManualSubmission={onReviewManualSubmission}
          />
        )}

        {activeTab === "bursaries" && (
          <BursaryBatchPostingView
            role={actor.role}
            students={students}
            onPostBursaryBatch={onPostBursaryBatch}
          />
        )}

        {activeTab === "remittance" && (
          <ExamRemittanceView
            role={actor.role}
            students={students}
            ledgerEntries={ledgerEntries}
            clearanceThreshold={clearanceThreshold}
            onManualExamOverride={onManualExamOverride}
            onIssueCreditNoteOrReversal={onIssueCreditNoteOrReversal}
          />
        )}

        {activeTab === "reports" && (
          <FinancialReportsView
            students={students}
            ledgerEntries={ledgerEntries}
            auditLogs={auditLogs}
            clearanceThreshold={clearanceThreshold}
          />
        )}
      </main>
    </div>
  );
};
