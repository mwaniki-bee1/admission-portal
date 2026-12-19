import React, { useState } from "react";
import { CheckCircle2, Lock, MessageSquareText, XCircle } from "lucide-react";
import { StaffAccount, StudentInquiryRecord } from "../../../types/admin";

interface ServicesStudentInquiriesViewProps {
  staff: StaffAccount;
  inquiries: StudentInquiryRecord[];
  onResolveInquiry: (
    inquiryId: string,
    decision: "In Progress" | "Approved" | "Rejected",
    responseNote: string
  ) => void;
}

export const ServicesStudentInquiriesView: React.FC<
  ServicesStudentInquiriesViewProps
> = ({ staff, inquiries, onResolveInquiry }) => {
  const canResolve = staff.permissions.includes("RESOLVE_INQUIRIES");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [responseMap, setResponseMap] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const filtered = inquiries.filter((inq) =>
    statusFilter === "ALL" ? true : inq.status === statusFilter
  );

  const handleUpdate = (
    inq: StudentInquiryRecord,
    decision: "In Progress" | "Approved" | "Rejected"
  ) => {
    if (!canResolve) return;
    const note =
      responseMap[inq.id]?.trim() ||
      inq.staffResponse ||
      `Processed by ${staff.fullName}`;
    onResolveInquiry(inq.id, decision, note);
    setFeedback(`Inquiry ${inq.requestNo} updated to ${decision}.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0F294A]">
            Student Requests &amp; Official Letters Inbox
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Process academic deferments, ID replacements, recommendation letters, attachment letters, and call-off requests.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {!canResolve && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 bg-slate-100 border border-[#E2E8F0] rounded-lg px-3 py-2">
              <Lock className="w-3.5 h-3.5" />
              <span>Read-Only</span>
            </span>
          )}
          <select
            aria-label="Filter inquiry status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-[#E2E8F0] rounded-lg font-medium"
          >
            <option value="ALL">All Requests ({inquiries.length})</option>
            <option value="Pending Review">Pending Review</option>
            <option value="In Progress">In Progress</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>
      </div>

      {feedback && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2.5 text-xs font-medium text-emerald-900">
          {feedback}
        </div>
      )}

      <div className="space-y-4">
        {filtered.map((inq) => (
          <section
            key={inq.id}
            className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono-code font-bold text-[#0F294A] inline-flex items-center gap-1">
                    <MessageSquareText className="w-3.5 h-3.5" />
                    <span>{inq.requestNo}</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-bold text-[#0F172A]">{inq.requestType}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-500">{inq.effectiveTerm}</span>
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  <strong>{inq.studentName}</strong> ({inq.admissionNumber}) · {inq.programme}
                </p>
                <p className="text-xs text-slate-800 mt-2 leading-relaxed">{inq.reason}</p>
              </div>

              <div className="text-right text-xs shrink-0">
                <p
                  className={`font-bold ${
                    inq.status === "Approved"
                      ? "text-[#15803D]"
                      : inq.status === "Rejected"
                      ? "text-[#DC2626]"
                      : "text-[#D97706]"
                  }`}
                >
                  {inq.status}
                </p>
                {inq.handledBy && (
                  <p className="text-[11px] text-slate-500 mt-0.5">By {inq.handledBy}</p>
                )}
              </div>
            </div>

            {inq.staffResponse && (
              <p className="text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3 py-2 text-slate-700">
                <strong>Official Staff Response:</strong> {inq.staffResponse}
              </p>
            )}

            {canResolve && (
              <div className="pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center gap-2.5 text-xs">
                <input
                  type="text"
                  value={responseMap[inq.id] || ""}
                  onChange={(e) =>
                    setResponseMap((prev) => ({ ...prev, [inq.id]: e.target.value }))
                  }
                  placeholder="Write official response or collection desk instructions..."
                  className="flex-1 min-w-[220px] px-3 py-1.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-md"
                />
                <button
                  type="button"
                  onClick={() => handleUpdate(inq, "In Progress")}
                  className="px-3 py-1.5 font-semibold text-[#0F294A] border border-[#E2E8F0] hover:bg-slate-100 rounded-md cursor-pointer"
                >
                  In Progress
                </button>
                <button
                  type="button"
                  onClick={() => handleUpdate(inq, "Approved")}
                  className="px-3 py-1.5 font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-md inline-flex items-center gap-1 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Approve</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleUpdate(inq, "Rejected")}
                  className="px-3 py-1.5 font-semibold text-[#DC2626] border border-red-200 hover:bg-red-50 rounded-md inline-flex items-center gap-1 cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Reject</span>
                </button>
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
};
