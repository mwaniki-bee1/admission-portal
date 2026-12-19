import React, { useMemo } from "react";
import { AuditLogEntry, LedgerEntry, StudentAccount } from "../../../types/finance";
import { computeStudentLedgerSummary, formatKes } from "../../../data/mockTvetData";
import { FinancialReportsView } from "../../../components/admin/FinancialReportsView";

interface FinanceConsolidatedReportViewProps {
  students: StudentAccount[];
  ledgerEntries: LedgerEntry[];
  auditLogs: AuditLogEntry[];
  clearanceThreshold: number;
}

export const FinanceConsolidatedReportView: React.FC<
  FinanceConsolidatedReportViewProps
> = ({ students, ledgerEntries, auditLogs, clearanceThreshold }) => {
  const levelBreakdown = useMemo(() => {
    const map = new Map<string, { billed: number; collected: number; count: number }>();
    for (const s of students) {
      const summary = computeStudentLedgerSummary(s, ledgerEntries, clearanceThreshold);
      const prev = map.get(s.knqfLevel) || { billed: 0, collected: 0, count: 0 };
      prev.billed += summary.totalDebits;
      prev.collected += summary.totalCredits;
      prev.count += 1;
      map.set(s.knqfLevel, prev);
    }
    return Array.from(map.entries()).map(([level, stats]) => ({
      level,
      ...stats,
      rate: stats.billed > 0 ? Math.min(100, (stats.collected / stats.billed) * 100) : 100,
    }));
  }, [students, ledgerEntries, clearanceThreshold]);

  return (
    <div className="space-y-6">
      {/* KNQF Level Collection Comparison */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {levelBreakdown.map((lvl) => (
          <div key={lvl.level} className="bg-white border border-[#E2E8F0] rounded-xl p-4">
            <p className="text-xs font-bold text-[#0F294A]">{lvl.level}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">{lvl.count} enrolled trainee(s)</p>
            <div className="mt-3 flex items-baseline justify-between text-xs">
              <span className="text-slate-500">Collected / Billed:</span>
              <span className="font-bold tabular-kes text-[#15803D]">
                {lvl.rate.toFixed(1)}%
              </span>
            </div>
            <p className="text-xs font-mono-code text-slate-700 mt-1 tabular-kes">
              KES {formatKes(lvl.collected)} / {formatKes(lvl.billed)}
            </p>
          </div>
        ))}
      </div>

      <FinancialReportsView
        students={students}
        ledgerEntries={ledgerEntries}
        auditLogs={auditLogs}
        clearanceThreshold={clearanceThreshold}
      />
    </div>
  );
};
