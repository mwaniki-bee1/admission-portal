import React, { useState } from "react";
import { CheckCircle2, FileText, Lock, Plus, Printer, XCircle } from "lucide-react";
import { ProformaRequest } from "../../../types/admin";
import { StudentAccount } from "../../../types/finance";
import { formatKes } from "../../../data/mockTvetData";

interface FinanceProformaManagerViewProps {
  canApprove: boolean;
  students: StudentAccount[];
  proformas: ProformaRequest[];
  onCreateProforma: (req: Omit<ProformaRequest, "id" | "proformaRef" | "requestedAt" | "status">) => void;
  onUpdateProformaStatus: (
    id: string,
    decision: "APPROVED" | "ISSUED" | "REJECTED"
  ) => void;
}

export const FinanceProformaManagerView: React.FC<FinanceProformaManagerViewProps> = ({
  canApprove,
  students,
  proformas,
  onCreateProforma,
  onUpdateProformaStatus,
}) => {
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [selectedProforma, setSelectedProforma] = useState<ProformaRequest | null>(
    proformas[0] || null
  );
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Create Proforma Form State
  const [stuId, setStuId] = useState(students[0]?.id || "");
  const [termLabel, setTermLabel] = useState("Term 2 2026");
  const [sponsorType, setSponsorType] =
    useState<ProformaRequest["sponsorType"]>("NG-CDF");
  const [sponsorName, setSponsorName] = useState("");
  const [includeHostel, setIncludeHostel] = useState(false);
  const [notes, setNotes] = useState("");

  const filtered = proformas.filter((p) =>
    statusFilter === "ALL" ? true : p.status === statusFilter
  );

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    const stu = students.find((s) => s.id === stuId);
    if (!stu) return;

    const lineItems = [
      { votehead: "Tuition", amount: 18000 },
      { votehead: "Library & ICT", amount: 2000 },
      { votehead: "Student Union", amount: 600 },
      { votehead: "Industrial Attachment", amount: 2800 },
      { votehead: "Examination Fees (TVET CDACC / KNEC)", amount: 4200 },
    ];
    if (includeHostel) {
      lineItems.push({ votehead: "Hostel Accommodation (Boarding)", amount: 6500 });
    }
    const totalAmount = lineItems.reduce((s, i) => s + i.amount, 0);

    onCreateProforma({
      studentId: stu.id,
      admissionNumber: stu.admissionNumber,
      studentName: stu.fullName,
      programme: stu.courseTitle,
      termLabel,
      sponsorType,
      sponsorName: sponsorName.trim() || `${sponsorType} Bursary Office`,
      includeHostel,
      lineItems,
      totalAmount,
      notes: notes.trim() || undefined,
    });
    setShowCreateForm(false);
    setSponsorName("");
    setNotes("");
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0F294A]">
            Proforma Invoice Manager
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Review, generate, approve, and print stamped Proforma Invoices for HELB, NG-CDF, County Bursaries, and Corporate Sponsors.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {canApprove ? (
            <button
              type="button"
              onClick={() => setShowCreateForm((v) => !v)}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0F294A] hover:bg-[#173B6B] rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Generate Proforma</span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 bg-slate-100 border border-[#E2E8F0] rounded-lg px-3 py-2">
              <Lock className="w-3.5 h-3.5" />
              <span>Read-Only Oversight</span>
            </span>
          )}
        </div>
      </div>

      {showCreateForm && canApprove && (
        <form
          onSubmit={handleGenerate}
          className="no-print bg-white border border-[#0F294A] rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
            <h2 className="text-sm font-bold text-[#0F294A]">
              Issue New Official Proforma Invoice
            </h2>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="text-xs font-semibold text-slate-500 cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Trainee</label>
              <select
                value={stuId}
                onChange={(e) => setStuId(e.target.value)}
                className="w-full px-3 py-2 border border-[#E2E8F0] rounded-lg"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.admissionNumber} — {s.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Academic Term</label>
              <input
                type="text"
                value={termLabel}
                onChange={(e) => setTermLabel(e.target.value)}
                className="w-full px-3 py-2 border border-[#E2E8F0] rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Sponsor Category</label>
              <select
                value={sponsorType}
                onChange={(e) =>
                  setSponsorType(e.target.value as ProformaRequest["sponsorType"])
                }
                className="w-full px-3 py-2 border border-[#E2E8F0] rounded-lg"
              >
                <option value="NG-CDF">NG-CDF</option>
                <option value="HELB">HELB</option>
                <option value="County Bursary">County Bursary</option>
                <option value="Corporate Sponsor">Corporate Sponsor</option>
                <option value="Self / Guardian">Self / Guardian</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                Sponsor Addressee
              </label>
              <input
                type="text"
                value={sponsorName}
                onChange={(e) => setSponsorName(e.target.value)}
                placeholder="e.g., Runyenjes NG-CDF Committee"
                className="w-full px-3 py-2 border border-[#E2E8F0] rounded-lg"
                required
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
            <label className="inline-flex items-center gap-2 font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={includeHostel}
                onChange={(e) => setIncludeHostel(e.target.checked)}
                className="w-4 h-4 accent-[#15803D]"
              />
              <span>Include Hostel Boarding Supplement (KES 6,500.00)</span>
            </label>

            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg cursor-pointer"
            >
              Generate &amp; Save Proforma
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Queue */}
        <section className="no-print lg:col-span-6 bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
          <div className="p-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#0F294A]">Proforma Requests Queue</h2>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-md"
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING_APPROVAL">Pending Approval</option>
              <option value="APPROVED">Approved</option>
              <option value="ISSUED">Issued</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>

          <div className="divide-y divide-[#E2E8F0]">
            {filtered.map((prf) => {
              const isSelected = selectedProforma?.id === prf.id;
              return (
                <div
                  key={prf.id}
                  onClick={() => setSelectedProforma(prf)}
                  className={`p-4 cursor-pointer transition-colors ${
                    isSelected ? "bg-slate-50" : "hover:bg-slate-50/70"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono-code text-xs font-bold text-[#0F294A]">
                        {prf.proformaRef} · {prf.sponsorType}
                      </p>
                      <p className="text-sm font-semibold text-[#0F172A] truncate mt-0.5">
                        {prf.studentName}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {prf.admissionNumber} · {prf.sponsorName}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold tabular-kes text-[#0F294A]">
                        KES {formatKes(prf.totalAmount)}
                      </p>
                      <p
                        className={`text-[11px] font-bold mt-0.5 ${
                          prf.status === "APPROVED" || prf.status === "ISSUED"
                            ? "text-[#15803D]"
                            : prf.status === "REJECTED"
                            ? "text-[#DC2626]"
                            : "text-[#D97706]"
                        }`}
                      >
                        {prf.status.replace("_", " ")}
                      </p>
                    </div>
                  </div>

                  {canApprove && (
                    <div
                      className="mt-3 flex flex-wrap items-center gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {prf.status === "PENDING_APPROVAL" && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateProformaStatus(prf.id, "APPROVED");
                              setSelectedProforma({ ...prf, status: "APPROVED" });
                            }}
                            className="px-3 py-1 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-md inline-flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Approve &amp; Stamp</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateProformaStatus(prf.id, "REJECTED")}
                            className="px-3 py-1 text-xs font-semibold text-[#DC2626] border border-red-200 hover:bg-red-50 rounded-md inline-flex items-center gap-1 cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </>
                      )}
                      {prf.status === "APPROVED" && (
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateProformaStatus(prf.id, "ISSUED");
                            setSelectedProforma({ ...prf, status: "ISSUED" });
                          }}
                          className="px-3 py-1 text-xs font-semibold text-[#0F294A] border border-[#E2E8F0] hover:bg-slate-100 rounded-md inline-flex items-center gap-1 cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Mark Issued to Sponsor</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Right Official Letterhead Preview & Print PDF */}
        <section className="lg:col-span-6 bg-white border border-[#E2E8F0] rounded-xl p-6 print-only-sheet">
          {selectedProforma ? (
            <div className="space-y-5">
              <div className="no-print flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
                <span className="text-xs font-bold text-[#0F294A]">
                  Official Proforma Document Preview
                </span>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 text-xs font-bold text-white bg-[#15803D] hover:bg-[#166534] rounded-md inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Official PDF</span>
                </button>
              </div>

              <div className="flex justify-between items-start gap-4 pb-4 border-b-2 border-[#0F294A]">
                <div>
                  <h2 className="text-base font-extrabold text-[#0F294A]">
                    KANGARU VOCATIONAL TRAINING CENTRE
                  </h2>
                  <p className="text-xs text-slate-600">
                    Office of Finance · P.O. Box 1200-60100, Embu
                  </p>
                  <p className="text-xs text-slate-600 font-mono-code">
                    TVETA/PUBLIC/VTC/0085/2021
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-extrabold text-[#0F294A]">PROFORMA INVOICE</p>
                  <p className="text-xs font-mono-code font-bold">
                    {selectedProforma.proformaRef}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="text-slate-500">Trainee Name</p>
                  <p className="font-bold text-[#0F172A]">{selectedProforma.studentName}</p>
                </div>
                <div>
                  <p className="text-slate-500">Admission Number</p>
                  <p className="font-mono-code font-bold text-[#0F294A]">
                    {selectedProforma.admissionNumber}
                  </p>
                </div>
                <div className="col-span-2">
                  <p className="text-slate-500">Programme &amp; Term</p>
                  <p className="font-semibold text-[#0F172A]">
                    {selectedProforma.programme} · {selectedProforma.termLabel}
                  </p>
                </div>
                <div className="col-span-2">
                  <p className="text-slate-500">Billed To / Sponsor</p>
                  <p className="font-semibold text-[#0F172A]">
                    {selectedProforma.sponsorName} ({selectedProforma.sponsorType})
                  </p>
                </div>
              </div>

              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] border-y border-[#E2E8F0] font-semibold text-slate-600">
                    <th className="py-2 px-3">Fee Votehead</th>
                    <th className="py-2 px-3 text-right">Amount (KES)</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedProforma.lineItems.map((item) => (
                    <tr key={item.votehead} className="border-b border-[#E2E8F0]">
                      <td className="py-2 px-3 text-slate-800">{item.votehead}</td>
                      <td className="py-2 px-3 text-right tabular-kes font-medium">
                        {formatKes(item.amount)}
                      </td>
                    </tr>
                  ))}
                  <tr className="border-t-2 border-[#0F294A] font-bold text-sm">
                    <td className="py-3 px-3 text-[#0F294A]">TOTAL PROFORMA AMOUNT</td>
                    <td className="py-3 px-3 text-right tabular-kes text-[#0F294A]">
                      KES {formatKes(selectedProforma.totalAmount)}
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="pt-4 flex items-center justify-between text-xs border-t border-[#E2E8F0]">
                <div>
                  <p className="text-slate-500">Status</p>
                  <p
                    className={`font-bold ${
                      selectedProforma.status === "APPROVED" ||
                      selectedProforma.status === "ISSUED"
                        ? "text-[#15803D]"
                        : "text-[#D97706]"
                    }`}
                  >
                    {selectedProforma.status === "APPROVED" ||
                    selectedProforma.status === "ISSUED"
                      ? `OFFICIAL KVTC FINANCE STAMP — ${selectedProforma.approvedBy || "Bursar"}`
                      : selectedProforma.status.replace("_", " ")}
                  </p>
                </div>
                <div className="text-right text-slate-500">
                  Paybill: <strong className="font-mono-code text-[#0F294A]">522533</strong> · Acct:{" "}
                  <strong className="font-mono-code text-[#0F294A]">
                    {selectedProforma.admissionNumber}
                  </strong>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500 py-10 text-center">
              Select a proforma request from the queue to inspect or print.
            </p>
          )}
        </section>
      </div>
    </div>
  );
};
