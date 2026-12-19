import React, { useState } from "react";
import { CheckCircle2, Lock, Printer } from "lucide-react";
import {
  DepartmentalClearanceRecord,
  StaffAccount,
} from "../../../types/admin";

interface ServicesClearanceWorkflowViewProps {
  staff: StaffAccount;
  clearances: DepartmentalClearanceRecord[];
  onSignOffDepartment: (
    clearanceId: string,
    deptKey: keyof DepartmentalClearanceRecord["signOffs"],
    status: "CLEARED" | "HOLD"
  ) => void;
  onIssueClearanceCertificate: (clearanceId: string) => void;
}

export const ServicesClearanceWorkflowView: React.FC<
  ServicesClearanceWorkflowViewProps
> = ({
  staff,
  clearances,
  onSignOffDepartment,
  onIssueClearanceCertificate,
}) => {
  const canSignOff = staff.permissions.includes("SIGNOFF_CLEARANCE");
  const [selectedId, setSelectedId] = useState(clearances[0]?.id || "");
  const active = clearances.find((c) => c.id === selectedId) || clearances[0];
  const [feedback, setFeedback] = useState<string | null>(null);

  const deptEntries: Array<{
    key: keyof DepartmentalClearanceRecord["signOffs"];
    label: string;
  }> = [
    { key: "finance", label: "Finance Office (Zero Balance)" },
    { key: "library", label: "Library & Resource Centre" },
    { key: "services", label: "Hostels & Student Services" },
    { key: "academics", label: "Academic Dept / Registrar" },
  ];

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0F294A]">
            Multi-Department Clearance Workflow
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Track departmental sign-offs across Finance, Library, Hostels/Services, and Academics, and generate final Clearance Certificates.
          </p>
        </div>

        {!canSignOff && (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 bg-slate-100 border border-[#E2E8F0] rounded-lg px-3 py-2">
            <Lock className="w-3.5 h-3.5" />
            <span>Read-Only</span>
          </span>
        )}
      </div>

      {feedback && (
        <div className="no-print bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2.5 text-xs font-medium text-emerald-900">
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="no-print lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E2E8F0]">
            <h2 className="text-xs font-bold text-[#0F294A]">
              Active Clearance Applications ({clearances.length})
            </h2>
          </div>
          <div className="divide-y divide-[#E2E8F0]">
            {clearances.map((clr) => {
              const allCleared = deptEntries.every(
                (d) => clr.signOffs[d.key].status === "CLEARED"
              );
              return (
                <button
                  key={clr.id}
                  type="button"
                  onClick={() => setSelectedId(clr.id)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer ${
                    active?.id === clr.id ? "bg-slate-50" : "hover:bg-slate-50/70"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-code text-xs font-bold text-[#0F294A]">
                      {clr.clearanceRef}
                    </span>
                    <span
                      className={`text-[11px] font-bold ${
                        clr.certificateIssued
                          ? "text-[#15803D]"
                          : allCleared
                          ? "text-[#0F294A]"
                          : "text-[#D97706]"
                      }`}
                    >
                      {clr.certificateIssued
                        ? "Certificate Issued"
                        : allCleared
                        ? "Ready to Issue"
                        : "In Progress"}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#0F172A] mt-0.5">
                    {clr.studentName}
                  </p>
                  <p className="text-xs text-slate-500">
                    {clr.admissionNumber} · {clr.clearanceCategory}
                  </p>
                </button>
              );
            })}
          </div>
        </aside>

        <section className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-5 print-only-sheet">
          {active ? (
            <>
              <div className="flex flex-wrap justify-between gap-4 pb-4 border-b-2 border-[#0F294A]">
                <div>
                  <h2 className="text-base font-extrabold text-[#0F294A]">
                    KANGARU VOCATIONAL TRAINING CENTRE
                  </h2>
                  <p className="text-xs text-slate-600">
                    Official Institutional Clearance Certificate · Embu, Kenya
                  </p>
                </div>
                <div className="text-right text-xs">
                  <p className="font-mono-code font-bold text-[#0F294A]">
                    {active.certificateSerial || active.clearanceRef}
                  </p>
                  <p className="text-slate-500">{active.clearanceCategory}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="text-slate-500">Trainee Name</p>
                  <p className="font-bold text-[#0F172A]">{active.studentName}</p>
                </div>
                <div>
                  <p className="text-slate-500">Admission Number</p>
                  <p className="font-mono-code font-bold text-[#0F294A]">
                    {active.admissionNumber}
                  </p>
                </div>
                <div className="col-span-2">
                  <p className="text-slate-500">Programme</p>
                  <p className="font-semibold text-[#0F172A]">{active.programme}</p>
                </div>
              </div>

              <div className="space-y-2.5">
                {deptEntries.map((d) => {
                  const sign = active.signOffs[d.key];
                  return (
                    <div
                      key={d.key}
                      className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-xs"
                    >
                      <div>
                        <p className="font-bold text-[#0F172A]">{d.label}</p>
                        {sign.signedBy ? (
                          <p className="text-[11px] text-slate-500">
                            Signed by {sign.signedBy}
                            {sign.note ? ` · ${sign.note}` : ""}
                          </p>
                        ) : (
                          <p className="text-[11px] text-slate-500">Awaiting department action</p>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`font-bold ${
                            sign.status === "CLEARED"
                              ? "text-[#15803D]"
                              : sign.status === "HOLD"
                              ? "text-[#DC2626]"
                              : "text-[#D97706]"
                          }`}
                        >
                          {sign.status}
                        </span>

                        {canSignOff && sign.status !== "CLEARED" && (
                          <button
                            type="button"
                            onClick={() => {
                              onSignOffDepartment(active.id, d.key, "CLEARED");
                              setFeedback(`Signed off ${d.label} for ${active.admissionNumber}.`);
                            }}
                            className="no-print px-2.5 py-1 text-[11px] font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded cursor-pointer"
                          >
                            Sign Off
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="no-print pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
                {deptEntries.every((d) => active.signOffs[d.key].status === "CLEARED") ? (
                  <>
                    {!active.certificateIssued && canSignOff ? (
                      <button
                        type="button"
                        onClick={() => {
                          onIssueClearanceCertificate(active.id);
                          setFeedback(`Issued Clearance Certificate for ${active.admissionNumber}.`);
                        }}
                        className="px-4 py-2 text-xs font-bold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Issue Official Clearance Certificate</span>
                      </button>
                    ) : (
                      <span className="text-xs font-bold text-[#15803D] inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Certificate Serial: {active.certificateSerial}</span>
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="px-4 py-2 text-xs font-semibold text-[#0F294A] border border-[#E2E8F0] hover:bg-slate-100 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-4 h-4" />
                      <span>Print Clearance Certificate</span>
                    </button>
                  </>
                ) : (
                  <p className="text-xs text-slate-500">
                    All four departments must sign off before generating the Clearance Certificate.
                  </p>
                )}
              </div>
            </>
          ) : (
            <p className="text-xs text-slate-500 text-center py-8">
              Select a clearance record to review departmental sign-offs.
            </p>
          )}
        </section>
      </div>
    </div>
  );
};
