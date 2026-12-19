import React, { useState } from "react";
import {
  BarChart3,
  BookOpenCheck,
  CreditCard,
  FileCheck2,
  FileSpreadsheet,
  ShieldCheck,
} from "lucide-react";
import {
  AuditLogEntry,
  FeeStructure,
  LedgerEntry,
  ManualPaymentSubmission,
  StudentAccount,
  SuspenseTransaction,
} from "../../../types/finance";
import {
  FinanceAdminTab,
  ProformaRequest,
  StaffAccount,
} from "../../../types/admin";
import { STAFF_DESIGNATION_LABELS } from "../../../data/mockAdminOversightData";
import { BursarySource } from "../../../components/admin/BursaryBatchPostingView";
import { FinancePaymentsView } from "./FinancePaymentsView";
import { FinanceProformaManagerView } from "./FinanceProformaManagerView";
import { FinanceLedgerStatementsView } from "./FinanceLedgerStatementsView";
import { FinanceConsolidatedReportView } from "./FinanceConsolidatedReportView";
import { FinanceFeeStructuresView } from "./FinanceFeeStructuresView";

interface FinanceOversightWorkspaceProps {
  staff: StaffAccount;
  students: StudentAccount[];
  feeStructures: FeeStructure[];
  ledgerEntries: LedgerEntry[];
  suspenseItems: SuspenseTransaction[];
  manualSubmissions: ManualPaymentSubmission[];
  proformas: ProformaRequest[];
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
  onIssueCreditNoteOrReversal: (params: {
    entryId: string;
    mode: "CREDIT_NOTE" | "REVERSAL";
    reasonCode: string;
    supervisorName: string;
  }) => { ok: boolean; error?: string };
  onCreateProforma: (
    req: Omit<ProformaRequest, "id" | "proformaRef" | "requestedAt" | "status">
  ) => void;
  onUpdateProformaStatus: (
    id: string,
    decision: "APPROVED" | "ISSUED" | "REJECTED"
  ) => void;
  onViewReceipt: (entry: LedgerEntry, student: StudentAccount, balanceAfter: number) => void;
}

export const FinanceOversightWorkspace: React.FC<FinanceOversightWorkspaceProps> = ({
  staff,
  students,
  feeStructures,
  ledgerEntries,
  suspenseItems,
  manualSubmissions,
  proformas,
  auditLogs,
  clearanceThreshold,
  onSaveFeeStructure,
  onUpdateClearanceThreshold,
  onMatchSuspense,
  onReviewManualSubmission,
  onPostBursaryBatch,
  onIssueCreditNoteOrReversal,
  onCreateProforma,
  onUpdateProformaStatus,
  onViewReceipt,
}) => {
  const [activeTab, setActiveTab] = useState<FinanceAdminTab>("payments");

  const pendingReconcile =
    suspenseItems.filter((s) => s.status === "UNALLOCATED").length +
    manualSubmissions.filter((m) => m.status === "PENDING_VERIFICATION").length;
  const pendingProforma = proformas.filter(
    (p) => p.status === "PENDING_APPROVAL"
  ).length;

  const canApproveProforma = staff.permissions.includes("APPROVE_PROFORMA");

  const navItems: Array<{
    id: FinanceAdminTab;
    label: string;
    icon: React.ReactNode;
    count?: number;
  }> = [
    {
      id: "payments",
      label: "Payments & Suspense",
      icon: <CreditCard className="w-4 h-4 shrink-0" />,
      count: pendingReconcile > 0 ? pendingReconcile : undefined,
    },
    {
      id: "proforma",
      label: "Proforma Invoices",
      icon: <FileCheck2 className="w-4 h-4 shrink-0" />,
      count: pendingProforma > 0 ? pendingProforma : undefined,
    },
    {
      id: "ledger",
      label: "Ledgers & Bursaries",
      icon: <BookOpenCheck className="w-4 h-4 shrink-0" />,
    },
    {
      id: "consolidated",
      label: "Consolidated Reports",
      icon: <BarChart3 className="w-4 h-4 shrink-0" />,
    },
    {
      id: "fee-structures",
      label: "Fee Structures",
      icon: <FileSpreadsheet className="w-4 h-4 shrink-0" />,
    },
  ];

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-6 flex flex-col lg:flex-row gap-6 items-start">
      <aside className="no-print w-full lg:w-[240px] shrink-0 bg-[#0F294A] text-white rounded-xl overflow-hidden border border-[#1E3A5F]">
        <div className="p-4 border-b border-[#1E3A5F] space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
            Finance Department
          </p>
          <p className="text-sm font-bold leading-snug">{staff.fullName}</p>
          <p className="text-[11px] text-slate-300">
            {STAFF_DESIGNATION_LABELS[staff.designation]} ·{" "}
            <span className="font-mono-code">{staff.pfNumber}</span>
          </p>
        </div>

        <nav className="p-2 space-y-1" aria-label="Finance department navigation">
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
            <span>Double-Entry Ledger Active</span>
          </div>
          <p>Threshold: {clearanceThreshold}% paid for Exam Card clearance.</p>
        </div>
      </aside>

      <main className="flex-1 min-w-0 w-full">
        {activeTab === "payments" && (
          <FinancePaymentsView
            role={staff.legacyFinanceRole}
            students={students}
            ledgerEntries={ledgerEntries}
            suspenseItems={suspenseItems}
            manualSubmissions={manualSubmissions}
            clearanceThreshold={clearanceThreshold}
            onMatchSuspense={onMatchSuspense}
            onReviewManualSubmission={onReviewManualSubmission}
            onViewReceipt={onViewReceipt}
          />
        )}

        {activeTab === "proforma" && (
          <FinanceProformaManagerView
            canApprove={canApproveProforma}
            students={students}
            proformas={proformas}
            onCreateProforma={onCreateProforma}
            onUpdateProformaStatus={onUpdateProformaStatus}
          />
        )}

        {activeTab === "ledger" && (
          <FinanceLedgerStatementsView
            role={staff.legacyFinanceRole}
            students={students}
            ledgerEntries={ledgerEntries}
            clearanceThreshold={clearanceThreshold}
            onPostBursaryBatch={onPostBursaryBatch}
            onIssueCreditNoteOrReversal={onIssueCreditNoteOrReversal}
          />
        )}

        {activeTab === "consolidated" && (
          <FinanceConsolidatedReportView
            students={students}
            ledgerEntries={ledgerEntries}
            auditLogs={auditLogs}
            clearanceThreshold={clearanceThreshold}
          />
        )}

        {activeTab === "fee-structures" && (
          <FinanceFeeStructuresView
            role={staff.legacyFinanceRole}
            feeStructures={feeStructures}
            clearanceThreshold={clearanceThreshold}
            onSaveFeeStructure={onSaveFeeStructure}
            onUpdateClearanceThreshold={onUpdateClearanceThreshold}
          />
        )}
      </main>
    </div>
  );
};
