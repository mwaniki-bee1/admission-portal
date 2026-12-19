import React, { useMemo, useState } from "react";
import { Download, Printer, ShieldCheck } from "lucide-react";
import {
  AuditLogEntry,
  LedgerEntry,
  StudentAccount,
  VoteheadName,
} from "../../types/finance";
import {
  ALL_VOTEHEADS,
  computeStudentLedgerSummary,
  formatKes,
} from "../../data/mockTvetData";

type ReportTab = "collections" | "voteheads" | "aging" | "audit";

interface FinancialReportsViewProps {
  students: StudentAccount[];
  ledgerEntries: LedgerEntry[];
  auditLogs: AuditLogEntry[];
  clearanceThreshold: number;
}

function escapeCsvCell(value: string | number): string {
  const s = String(value ?? "");
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export const FinancialReportsView: React.FC<FinancialReportsViewProps> = ({
  students,
  ledgerEntries,
  auditLogs,
  clearanceThreshold,
}) => {
  const [activeTab, setActiveTab] = useState<ReportTab>("collections");

  const studentSummaries = useMemo(
    () =>
      students.map((student) => ({
        student,
        summary: computeStudentLedgerSummary(student, ledgerEntries, clearanceThreshold),
      })),
    [students, ledgerEntries, clearanceThreshold]
  );

  // 1. Daily Collections (Credits only: PAYMENT & BURSARY)
  const collectionEntries = useMemo(
    () =>
      ledgerEntries
        .filter((e) => e.type === "PAYMENT" || e.type === "BURSARY")
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [ledgerEntries]
  );

  const channelTotals = useMemo(() => {
    const map = new Map<string, { channel: string; count: number; total: number }>();
    for (const e of collectionEntries) {
      const prev = map.get(e.channel) || { channel: e.channel, count: 0, total: 0 };
      prev.count += 1;
      prev.total += e.amount;
      map.set(e.channel, prev);
    }
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [collectionEntries]);

  const totalCollectionsKes = collectionEntries.reduce((s, e) => s + e.amount, 0);

  // 2. Votehead Summaries across all students
  const voteheadTotals = useMemo(() => {
    const map: Record<VoteheadName, { invoiced: number; credited: number; balance: number }> = {
      Tuition: { invoiced: 0, credited: 0, balance: 0 },
      "Caution Money": { invoiced: 0, credited: 0, balance: 0 },
      "Student Union": { invoiced: 0, credited: 0, balance: 0 },
      "Library & ICT": { invoiced: 0, credited: 0, balance: 0 },
      "Industrial Attachment": { invoiced: 0, credited: 0, balance: 0 },
      "Examination Fees (TVET CDACC / KNEC)": { invoiced: 0, credited: 0, balance: 0 },
    };
    for (const { summary } of studentSummaries) {
      for (const vh of summary.voteheadBreakdown) {
        map[vh.votehead].invoiced += vh.invoiced;
        map[vh.votehead].credited += vh.credited;
        map[vh.votehead].balance += vh.balance;
      }
    }
    return ALL_VOTEHEADS.map((vh) => ({
      votehead: vh,
      ...map[vh],
      collectionRate:
        map[vh].invoiced > 0 ? Math.min(100, (map[vh].credited / map[vh].invoiced) * 100) : 100,
    }));
  }, [studentSummaries]);

  // 3. Course Arrears & Aging (0-30, 31-60, 61-90+ days from earliest unpaid invoice)
  const agingRows = useMemo(() => {
    const nowMs = Date.now();
    return studentSummaries.map(({ student, summary }) => {
      const invoices = ledgerEntries
        .filter((e) => e.studentId === student.id && e.type === "INVOICE")
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      const oldestInvDate = invoices[0]?.createdAt ? new Date(invoices[0].createdAt).getTime() : nowMs;
      const ageDays = Math.max(0, Math.floor((nowMs - oldestInvDate) / (1000 * 60 * 60 * 24)));
      const arrears = Math.max(0, summary.netBalance);

      const bucket0_30 = arrears > 0 && ageDays <= 30 ? arrears : 0;
      const bucket31_60 = arrears > 0 && ageDays > 30 && ageDays <= 60 ? arrears : 0;
      const bucket61Plus = arrears > 0 && ageDays > 60 ? arrears : 0;

      return {
        student,
        summary,
        ageDays,
        arrears,
        bucket0_30,
        bucket31_60,
        bucket61Plus,
      };
    });
  }, [studentSummaries, ledgerEntries]);

  const sortedAuditLogs = useMemo(
    () =>
      [...auditLogs].sort(
        (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      ),
    [auditLogs]
  );

  const handleExportCsv = () => {
    let headers: string[] = [];
    let rows: Array<Array<string | number>> = [];

    if (activeTab === "collections") {
      headers = ["Date", "Serial No", "Admission No", "Channel", "Reference", "Amount (KES)"];
      rows = collectionEntries.map((e) => [
        new Date(e.createdAt).toISOString().slice(0, 10),
        e.serialNo,
        e.admissionNumber,
        e.channel,
        e.mpesaReceiptNumber || e.externalReference || e.serialNo,
        e.amount.toFixed(2),
      ]);
    } else if (activeTab === "voteheads") {
      headers = ["Votehead", "Total Billed (KES)", "Total Collected (KES)", "Outstanding (KES)", "Collection %"];
      rows = voteheadTotals.map((v) => [
        v.votehead,
        v.invoiced.toFixed(2),
        v.credited.toFixed(2),
        v.balance.toFixed(2),
        `${v.collectionRate.toFixed(1)}%`,
      ]);
    } else if (activeTab === "aging") {
      headers = [
        "Admission No",
        "Student Name",
        "Department",
        "Total Billed",
        "Total Paid",
        "0-30 Days",
        "31-60 Days",
        "61-90+ Days",
        "Net Arrears (KES)",
      ];
      rows = agingRows.map((r) => [
        r.student.admissionNumber,
        r.student.fullName,
        r.student.department,
        r.summary.totalDebits.toFixed(2),
        r.summary.totalCredits.toFixed(2),
        r.bucket0_30.toFixed(2),
        r.bucket31_60.toFixed(2),
        r.bucket61Plus.toFixed(2),
        r.arrears.toFixed(2),
      ]);
    } else {
      headers = ["Timestamp", "Actor", "Role", "Action", "Target", "Summary", "Change"];
      rows = sortedAuditLogs.map((a) => [
        a.timestamp,
        a.actorName,
        a.actorRole,
        a.action,
        a.targetId,
        a.summary,
        a.beforeValue ? `${a.beforeValue} -> ${a.afterValue || ""}` : a.afterValue || "",
      ]);
    }

    const csvString = [
      headers.map(escapeCsvCell).join(","),
      ...rows.map((r) => r.map(escapeCsvCell).join(",")),
    ].join("\n");

    const blob = new Blob([csvString], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `kvtc-finance-${activeTab}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0F294A]">
            Consolidated Financial Reports &amp; Audit Trail
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Real-time daily collections, Kenyan TVET votehead summaries, course arrears aging, and immutable audit logs.
          </p>
        </div>

        <div className="no-print flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3.5 py-2 text-xs font-semibold text-[#0F294A] bg-white border border-[#E2E8F0] hover:bg-slate-50 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV / Excel</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 text-xs font-semibold text-white bg-[#0F294A] hover:bg-[#173B6B] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print PDF</span>
          </button>
        </div>
      </div>

      {/* Report Sub-Tabs */}
      <div className="no-print flex flex-wrap gap-1 p-1 bg-white border border-[#E2E8F0] rounded-lg w-fit">
        {(
          [
            { id: "collections", label: "Daily Collections" },
            { id: "voteheads", label: "Votehead Summaries" },
            { id: "aging", label: "Course Arrears & Aging" },
            { id: "audit", label: "Immutable Audit Logs" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
              activeTab === t.id
                ? "bg-[#0F294A] text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === "collections" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
              <p className="text-xs font-semibold text-slate-500">Total Verified Collections</p>
              <p className="text-2xl font-bold tabular-kes text-[#15803D] mt-1">
                KES {formatKes(totalCollectionsKes)}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {collectionEntries.length} posted credit entries
              </p>
            </div>
            {channelTotals.slice(0, 3).map((ch) => (
              <div key={ch.channel} className="bg-white border border-[#E2E8F0] rounded-xl p-5">
                <p className="text-xs font-semibold text-slate-500">{ch.channel}</p>
                <p className="text-xl font-bold tabular-kes text-[#0F294A] mt-1">
                  KES {formatKes(ch.total)}
                </p>
                <p className="text-xs text-slate-500 mt-1">{ch.count} transaction(s)</p>
              </div>
            ))}
          </div>

          <section className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0]">
              <h2 className="text-sm font-bold text-[#0F294A]">Posted Fee &amp; Bursary Collections</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-3">Serial No</th>
                    <th className="py-3 px-3">Admission No</th>
                    <th className="py-3 px-3">Channel</th>
                    <th className="py-3 px-3">External / M-Pesa Ref</th>
                    <th className="py-3 px-4 text-right">Amount (KES)</th>
                  </tr>
                </thead>
                <tbody>
                  {collectionEntries.map((e) => (
                    <tr key={e.id} className="border-b border-[#E2E8F0] last:border-b-0">
                      <td className="py-3 px-4 whitespace-nowrap tabular-kes text-slate-600">
                        {new Date(e.createdAt).toLocaleDateString("en-KE", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="py-3 px-3 font-mono-code font-semibold text-[#0F294A]">
                        {e.serialNo}
                      </td>
                      <td className="py-3 px-3 font-mono-code text-slate-700">
                        {e.admissionNumber}
                      </td>
                      <td className="py-3 px-3 text-slate-700">{e.channel}</td>
                      <td className="py-3 px-3 font-mono-code text-slate-600">
                        {e.mpesaReceiptNumber || e.externalReference || "—"}
                      </td>
                      <td className="py-3 px-4 text-right font-bold tabular-kes text-[#15803D] whitespace-nowrap">
                        KES {formatKes(e.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {activeTab === "voteheads" && (
        <section className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2E8F0]">
            <h2 className="text-sm font-bold text-[#0F294A]">
              Institutional Votehead Performance Summary
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Votehead Account</th>
                  <th className="py-3 px-3 text-right">Total Billed (KES)</th>
                  <th className="py-3 px-3 text-right">Total Credited (KES)</th>
                  <th className="py-3 px-3 text-right">Outstanding Arrears (KES)</th>
                  <th className="py-3 px-4 text-right">Collection Rate</th>
                </tr>
              </thead>
              <tbody>
                {voteheadTotals.map((vh) => (
                  <tr key={vh.votehead} className="border-b border-[#E2E8F0] last:border-b-0">
                    <td className="py-3 px-4 font-semibold text-[#0F172A]">{vh.votehead}</td>
                    <td className="py-3 px-3 text-right tabular-kes text-slate-700">
                      KES {formatKes(vh.invoiced)}
                    </td>
                    <td className="py-3 px-3 text-right tabular-kes font-semibold text-[#15803D]">
                      KES {formatKes(vh.credited)}
                    </td>
                    <td
                      className={`py-3 px-3 text-right tabular-kes font-bold ${
                        vh.balance > 0 ? "text-[#DC2626]" : "text-[#15803D]"
                      }`}
                    >
                      KES {formatKes(vh.balance)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-kes font-semibold text-[#0F294A]">
                      {vh.collectionRate.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activeTab === "aging" && (
        <section className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2E8F0]">
            <h2 className="text-sm font-bold text-[#0F294A]">
              Course &amp; Trainee Fee Arrears Aging Schedule
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Trainee &amp; Admission No</th>
                  <th className="py-3 px-3">Department</th>
                  <th className="py-3 px-3 text-right">0–30 Days</th>
                  <th className="py-3 px-3 text-right">31–60 Days</th>
                  <th className="py-3 px-3 text-right">61–90+ Days</th>
                  <th className="py-3 px-4 text-right">Net Balance (KES)</th>
                </tr>
              </thead>
              <tbody>
                {agingRows.map((row) => (
                  <tr key={row.student.id} className="border-b border-[#E2E8F0] last:border-b-0">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#0F172A]">{row.student.fullName}</p>
                      <p className="font-mono-code text-[11px] text-[#0F294A]">
                        {row.student.admissionNumber}
                      </p>
                    </td>
                    <td className="py-3 px-3 text-slate-700">
                      <p>{row.student.department}</p>
                      <p className="text-[11px] text-slate-500">{row.student.knqfLevel}</p>
                    </td>
                    <td className="py-3 px-3 text-right tabular-kes text-slate-700">
                      {row.bucket0_30 > 0 ? formatKes(row.bucket0_30) : "—"}
                    </td>
                    <td className="py-3 px-3 text-right tabular-kes text-[#D97706] font-semibold">
                      {row.bucket31_60 > 0 ? formatKes(row.bucket31_60) : "—"}
                    </td>
                    <td className="py-3 px-3 text-right tabular-kes text-[#DC2626] font-semibold">
                      {row.bucket61Plus > 0 ? formatKes(row.bucket61Plus) : "—"}
                    </td>
                    <td
                      className={`py-3 px-4 text-right tabular-kes font-bold ${
                        row.arrears > 0 ? "text-[#DC2626]" : "text-[#15803D]"
                      }`}
                    >
                      KES {formatKes(row.summary.netBalance)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activeTab === "audit" && (
        <section className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#0F294A] inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#15803D]" />
                <span>Immutable Financial Audit Log</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Every fee structure update, reconciliation, bursary batch, credit note, and exam override is permanently recorded.
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-3">Actor &amp; Role</th>
                  <th className="py-3 px-3">Action</th>
                  <th className="py-3 px-3">Event Summary</th>
                  <th className="py-3 px-4">Before / After</th>
                </tr>
              </thead>
              <tbody>
                {sortedAuditLogs.map((log) => (
                  <tr key={log.id} className="border-b border-[#E2E8F0] last:border-b-0">
                    <td className="py-3 px-4 whitespace-nowrap font-mono-code text-xs text-slate-600">
                      {new Date(log.timestamp).toLocaleString("en-KE", {
                        dateStyle: "short",
                        timeStyle: "short",
                      })}
                    </td>
                    <td className="py-3 px-3">
                      <p className="font-semibold text-[#0F172A]">{log.actorName}</p>
                      <p className="text-[11px] text-slate-500 uppercase">
                        {log.actorRole.replace("_", " ")}
                      </p>
                    </td>
                    <td className="py-3 px-3 font-mono-code text-xs font-bold text-[#0F294A] whitespace-nowrap">
                      {log.action}
                    </td>
                    <td className="py-3 px-3 text-slate-700">{log.summary}</td>
                    <td className="py-3 px-4 text-xs font-mono-code text-slate-600">
                      {log.beforeValue ? `${log.beforeValue} → ${log.afterValue || ""}` : log.afterValue || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
