import React, { useState } from "react";
import { CheckCircle2, FileBadge, Lock, Printer, XCircle } from "lucide-react";
import { ApplicantAdmissionRecord, StaffAccount } from "../../../types/admin";
import { formatKes } from "../../../data/mockTvetData";

interface ServicesAdmissionLettersViewProps {
  staff: StaffAccount;
  admissions: ApplicantAdmissionRecord[];
  onUpdateAdmissionStatus: (
    admissionId: string,
    decision: "VERIFIED" | "ADMISSION_ISSUED" | "REJECTED"
  ) => void;
}

export const ServicesAdmissionLettersView: React.FC<
  ServicesAdmissionLettersViewProps
> = ({ staff, admissions, onUpdateAdmissionStatus }) => {
  const canIssue = staff.permissions.includes("ISSUE_ADMISSIONS");
  const [selectedId, setSelectedId] = useState(admissions[0]?.id || "");
  const active = admissions.find((a) => a.id === selectedId) || admissions[0];
  const [feedback, setFeedback] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0F294A]">
            Admission Letters &amp; Intake Onboarding
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Verify KCSE/KNQF entry qualifications, assign Admission Numbers, and generate official printable KVTC Admission Letters.
          </p>
        </div>

        {!canIssue && (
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
              Intake Applicants ({admissions.length})
            </h2>
          </div>
          <div className="divide-y divide-[#E2E8F0]">
            {admissions.map((adm) => (
              <div
                key={adm.id}
                onClick={() => setSelectedId(adm.id)}
                className={`p-4 cursor-pointer transition-colors ${
                  active?.id === adm.id ? "bg-slate-50" : "hover:bg-slate-50/70"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-code text-xs font-bold text-[#0F294A]">
                    {adm.applicationRef}
                  </span>
                  <span
                    className={`text-[11px] font-bold ${
                      adm.status === "ADMISSION_ISSUED"
                        ? "text-[#15803D]"
                        : adm.status === "REJECTED"
                        ? "text-[#DC2626]"
                        : "text-[#D97706]"
                    }`}
                  >
                    {adm.status.replace("_", " ")}
                  </span>
                </div>
                <p className="text-sm font-semibold text-[#0F172A] mt-0.5">
                  {adm.applicantName}
                </p>
                <p className="text-xs text-slate-500">
                  KCSE: {adm.kcseMeanGrade} · {adm.knqfLevel}
                </p>

                {canIssue && (
                  <div
                    className="mt-3 flex flex-wrap gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {adm.status === "PENDING_VERIFICATION" && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateAdmissionStatus(adm.id, "VERIFIED");
                            setFeedback(`Verified entry requirements for ${adm.applicantName}.`);
                          }}
                          className="px-2.5 py-1 text-xs font-semibold text-[#0F294A] border border-[#E2E8F0] hover:bg-slate-100 rounded cursor-pointer"
                        >
                          Verify KCSE / KNQF
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateAdmissionStatus(adm.id, "REJECTED")}
                          className="px-2.5 py-1 text-xs font-semibold text-[#DC2626] border border-red-200 hover:bg-red-50 rounded inline-flex items-center gap-1 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Decline</span>
                        </button>
                      </>
                    )}
                    {(adm.status === "VERIFIED" || adm.status === "PENDING_VERIFICATION") && (
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateAdmissionStatus(adm.id, "ADMISSION_ISSUED");
                          setFeedback(
                            `Issued official Admission Letter ${adm.serialNo} to ${adm.applicantName}.`
                          );
                        }}
                        className="px-2.5 py-1 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Issue Admission Letter</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </aside>

        {/* Official Printable Admission Letter */}
        <section className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-5 print-only-sheet text-xs leading-relaxed">
          {active ? (
            <>
              <div className="no-print flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
                <span className="font-bold text-[#0F294A] inline-flex items-center gap-1.5">
                  <FileBadge className="w-4 h-4" />
                  <span>Official Admission Letter Preview</span>
                </span>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 font-bold text-white bg-[#0F294A] hover:bg-[#173B6B] rounded-md inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print / Re-issue PDF</span>
                </button>
              </div>

              <div className="flex justify-between items-start gap-4 pb-4 border-b-2 border-[#0F294A]">
                <div>
                  <h2 className="text-base font-extrabold text-[#0F294A]">
                    KANGARU VOCATIONAL TRAINING CENTRE
                  </h2>
                  <p className="text-slate-600">
                    Office of the Principal &amp; Admissions Registrar · Embu, Kenya
                  </p>
                  <p className="font-mono-code text-slate-600">TVETA/PUBLIC/VTC/0085/2021</p>
                </div>
                <div className="text-right font-mono-code">
                  <p className="font-bold text-[#0F294A]">{active.serialNo}</p>
                  <p className="text-slate-500">{active.intakeTerm}</p>
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-sm font-bold text-[#0F172A]">{active.applicantName}</p>
                <p>
                  Assigned Admission No:{" "}
                  <strong className="font-mono-code text-[#0F294A]">
                    {active.assignedAdmissionNo}
                  </strong>
                </p>
                <p>
                  National ID: <span className="font-mono-code">{active.nationalId}</span> ·{" "}
                  {active.email}
                </p>
              </div>

              <h3 className="text-sm font-extrabold text-[#0F294A] uppercase underline underline-offset-4">
                RE: OFFER OF ADMISSION — {active.intakeTerm.toUpperCase()}
              </h3>

              <p className="text-slate-700">
                Following verification of your KCSE qualification (
                <strong>{active.kcseMeanGrade}</strong>), Kangaru Vocational Training Centre is pleased to offer you admission to:
              </p>

              <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] space-y-1">
                <p>
                  <strong>Programme:</strong> {active.programme}
                </p>
                <p>
                  <strong>Department &amp; KNQF Level:</strong> {active.department} ({active.knqfLevel})
                </p>
                <p>
                  <strong>Term 1 Fee Schedule:</strong>{" "}
                  <span className="font-bold tabular-kes text-[#0F294A]">
                    KES {formatKes(active.term1Fees)}
                  </span>
                </p>
              </div>

              <div className="space-y-1.5 text-slate-700">
                <p className="font-bold text-[#0F172A]">Mandatory Joining Instructions:</p>
                <ol className="list-decimal list-inside space-y-1">
                  <li>Present original &amp; copies of National ID / Birth Certificate and KCSE Certificate.</li>
                  <li>Report to the Academic Department for biometric registration and workshop PPE sizing.</li>
                  <li>Pay Term 1 fees via M-Pesa Express on the Student Portal using Admission No {active.assignedAdmissionNo}.</li>
                </ol>
              </div>

              <div className="pt-8 grid grid-cols-2 gap-10 text-center text-slate-600">
                <div>
                  <div className="border-b border-slate-400 mb-1" />
                  <p className="font-semibold">Admissions Officer</p>
                </div>
                <div>
                  <div className="border-b border-slate-400 mb-1" />
                  <p className="font-semibold">Chief Principal · KVTC</p>
                </div>
              </div>
            </>
          ) : (
            <p className="text-slate-500 text-center py-8">
              Select an applicant record to verify or print their admission letter.
            </p>
          )}
        </section>
      </div>
    </div>
  );
};
