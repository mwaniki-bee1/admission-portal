import React, { useState, useEffect, useRef } from "react";
import { collection, addDoc, query, orderBy, onSnapshot } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import {
  CheckCircle2,
  FileText,
  Paperclip,
  X,
  AlertCircle,
  Download,
  Image as ImageIcon,
} from "lucide-react";
import { db, storage } from "../firebase";
import { StudentProfile } from "../data/catalog";
import { INITIAL_COURSES } from "../data/seedData";
import { getEffectiveStudentBilling } from "../utils/feeCalculator";

interface RequestsAndClearancePageProps {
  uid: string;
  student: StudentProfile;
  mode: "student-requests" | "clearance";
}

interface RequestHistoryItem {
  id: string;
  category: string;
  requestType: string;
  effectiveTerm: string;
  reason: string;
  status: string;
  staffReply?: string;
  createdAt: string;
  attachmentUrl?: string;
  attachmentDataUrl?: string;
  attachmentName?: string;
  attachmentType?: string;
  attachmentSize?: number;
}

const REQUEST_TYPES = [
  "Call Off Studies",
  "Academic Deferment",
  "Retake / Supplementary / Special Exam",
  "Resumption of Studies",
  "Withdrawal from Institution",
];

const CLEARANCE_TYPES = [
  "Graduation Clearance (KNEC / NITA)",
  "Withdrawal Clearance",
];

const CLEARANCE_DEPARTMENTS = [
  { dept: "Academic Department / HoD", note: "Workshop tools & project clearance" },
  { dept: "Library & Resource Centre", note: "Textbooks & technical manuals returned" },
  { dept: "Hostels & Accommodation", note: "Room key & inventory handover" },
  { dept: "Office of Finance", note: "Zero fee balance verification" },
  { dept: "Registrar (Academic Affairs)", note: "Final certificate / transcript sign-off" },
];

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
const INLINE_FALLBACK_MAX_BYTES = 350 * 1024; // 350 KB fallback if Storage rules not yet deployed

function isSafeAttachmentUrl(url?: string): url is string {
  if (!url) return false;
  return (
    url.startsWith("https://") ||
    /^data:(image\/(jpeg|png|webp)|application\/pdf);base64,[A-Za-z0-9+/=]+$/.test(url)
  );
}

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function displayStatusLabel(status: string): string {
  if (status === "Pending") return "Pending Registrar Review";
  return status || "Pending Registrar Review";
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Could not read file."));
    };
    reader.onerror = () => reject(new Error("Failed to read selected file."));
    reader.readAsDataURL(file);
  });
}

export const RequestsAndClearancePage: React.FC<RequestsAndClearancePageProps> = ({
  uid,
  student,
  mode,
}) => {
  const options = mode === "student-requests" ? REQUEST_TYPES : CLEARANCE_TYPES;
  const [requestType, setRequestType] = useState(options[0]);
  const [effectiveTerm, setEffectiveTerm] = useState(
    ["Term 1", "Term 2", "Term 3"].includes(student.currentStage || "")
      ? student.currentStage || "Term 1"
      : "Term 2"
  );
  const [reason, setReason] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [history, setHistory] = useState<RequestHistoryItem[]>([]);

  useEffect(() => {
    setRequestType(mode === "student-requests" ? REQUEST_TYPES[0] : CLEARANCE_TYPES[0]);
    setFeedback(null);
    setFileError(null);
  }, [mode]);

  useEffect(() => {
    const storageKey = `kvtc_requests_${uid}`;
    const q = query(
      collection(db, "students", uid, "requests"),
      orderBy("createdAt", "desc")
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: RequestHistoryItem[] = [];
        snap.forEach((d) => {
          const data = d.data();
          list.push({
            id: d.id,
            category: data.category || "student-requests",
            requestType: data.requestType || "",
            effectiveTerm: data.effectiveTerm || "",
            reason: data.reason || "",
            status: data.status || "Pending",
            staffReply: data.staffReply ? String(data.staffReply) : undefined,
            createdAt: data.createdAt || "",
            attachmentUrl: data.attachmentUrl ? String(data.attachmentUrl) : undefined,
            attachmentDataUrl: data.attachmentDataUrl
              ? String(data.attachmentDataUrl)
              : undefined,
            attachmentName: data.attachmentName ? String(data.attachmentName) : undefined,
            attachmentType: data.attachmentType ? String(data.attachmentType) : undefined,
            attachmentSize:
              typeof data.attachmentSize === "number" ? data.attachmentSize : undefined,
          });
        });
        setHistory(list);
      },
      () => {
        try {
          const cached = localStorage.getItem(storageKey);
          if (cached) setHistory(JSON.parse(cached));
        } catch {
          setHistory([]);
        }
      }
    );
    return () => unsub();
  }, [uid]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError(null);
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      setFileError("Only JPEG, PNG, WebP images or PDF documents are accepted.");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setFileError("Supporting document must be 5 MB or smaller.");
      return;
    }
    setSelectedFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanReason = reason.trim();
    if (cleanReason.length < 5 || cleanReason.length > 1000) {
      setFeedback({
        type: "error",
        text: "Please provide details between 5 and 1,000 characters.",
      });
      return;
    }
    const allowedTerms = ["Term 1", "Term 2", "Term 3"];
    if (!options.includes(requestType) || !allowedTerms.includes(effectiveTerm)) {
      setFeedback({
        type: "error",
        text: "Please select a valid request type and academic term.",
      });
      return;
    }

    setFeedback(null);
    setFileError(null);
    setSubmitting(true);
    const nowIso = new Date().toISOString();

    let attachmentUrl: string | undefined;
    let attachmentDataUrl: string | undefined;
    let attachmentName: string | undefined;
    let attachmentType: string | undefined;
    let attachmentSize: number | undefined;

    if (selectedFile) {
      const safeName = selectedFile.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
      attachmentName = safeName;
      attachmentType = selectedFile.type;
      attachmentSize = selectedFile.size;

      try {
        const storageRef = ref(
          storage,
          `student_requests/${uid}/${Date.now()}_${safeName}`
        );
        await uploadBytes(storageRef, selectedFile, {
          contentType: selectedFile.type,
        });
        attachmentUrl = await getDownloadURL(storageRef);
      } catch {
        // Fallback: store compact base64 data URL directly if Storage rules aren't deployed yet
        if (selectedFile.size <= INLINE_FALLBACK_MAX_BYTES) {
          try {
            const dataUrl = await readFileAsDataUrl(selectedFile);
            if (isSafeAttachmentUrl(dataUrl)) {
              attachmentDataUrl = dataUrl;
            }
          } catch {
            setFeedback({
              type: "error",
              text: "Could not process the attached file. Please try again.",
            });
            setSubmitting(false);
            return;
          }
        } else {
          setFeedback({
            type: "error",
            text: "Cloud file upload requires deployed Firebase Storage rules. Please attach a file under 350 KB or submit after deploying storage.rules.",
          });
          setSubmitting(false);
          return;
        }
      }
    }

    // IMPORTANT: firestore.rules enforces incoming().status == 'Pending'
    const payload: Record<string, unknown> = {
      category: mode,
      requestType,
      effectiveTerm,
      reason: cleanReason,
      status: "Pending",
      createdAt: nowIso,
      ...(attachmentUrl ? { attachmentUrl } : {}),
      ...(attachmentDataUrl ? { attachmentDataUrl } : {}),
      ...(attachmentName ? { attachmentName, attachmentType, attachmentSize } : {}),
    };

    try {
      await addDoc(collection(db, "students", uid, "requests"), payload);
      setReason("");
      setSelectedFile(null);
      setFeedback({
        type: "success",
        text: `${requestType} application${
          attachmentName ? ` (with ${attachmentName})` : ""
        } submitted to the Registrar & Welfare desk.`,
      });
    } catch {
      const localEntry: RequestHistoryItem = {
        id: `local-${Date.now()}`,
        category: mode,
        requestType,
        effectiveTerm,
        reason: cleanReason,
        status: "Pending",
        createdAt: nowIso,
        attachmentUrl,
        attachmentDataUrl,
        attachmentName,
        attachmentType,
        attachmentSize,
      };
      const updated = [localEntry, ...history];
      setHistory(updated);
      try {
        localStorage.setItem(`kvtc_requests_${uid}`, JSON.stringify(updated));
      } catch {
        // ignore storage quota errors
      }
      setFeedback({
        type: "error",
        text: "Could not sync request to Firebase right now. Please check your connection or permissions.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const filteredHistory = history.filter((h) => h.category === mode);
  const { billed: effectiveBilled, balance } = getEffectiveStudentBilling(
    student,
    INITIAL_COURSES
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#2d3553]">
          {mode === "student-requests" ? "Student Academic Requests" : "Institutional Clearance"}
        </h1>
        <p className="text-sm text-[#565d7b] mt-1">
          {mode === "student-requests"
            ? "Apply for call-off, deferment, supplementary exams, resumption of studies, or withdrawal with optional supporting documents."
            : "Initiate graduation or withdrawal clearance across Kangaru VTC departments."}
        </p>
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === "error"
              ? "bg-red-50 border-red-200 text-red-800"
              : "bg-emerald-50 border-emerald-200 text-emerald-800"
          }`}
        >
          {feedback.type === "error" ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-7">
        <section className="neu-card p-6 sm:p-8">
          <h2 className="text-lg font-bold text-[#1e3a8a] mb-4">
            {mode === "student-requests" ? "Submit Academic Request" : "Initiate Clearance Form"}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="reqType" className="block text-xs font-semibold text-[#565d7b] mb-1.5">
                {mode === "student-requests" ? "Request Type" : "Clearance Category"}
              </label>
              <select
                id="reqType"
                value={requestType}
                onChange={(e) => setRequestType(e.target.value)}
                className="neu-input w-full px-4 py-3 text-sm font-medium"
              >
                {options.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="reqTerm" className="block text-xs font-semibold text-[#565d7b] mb-1.5">
                Effective Academic Term
              </label>
              <select
                id="reqTerm"
                value={effectiveTerm}
                onChange={(e) => setEffectiveTerm(e.target.value)}
                className="neu-input w-full px-4 py-3 text-sm font-medium"
              >
                <option value="Term 1">2026/2027 - Term 1</option>
                <option value="Term 2">2026/2027 - Term 2</option>
                <option value="Term 3">2026/2027 - Term 3</option>
              </select>
            </div>

            <div>
              <label htmlFor="reqReason" className="block text-xs font-semibold text-[#565d7b] mb-1.5">
                {mode === "student-requests" ? "Reason & Supporting Details" : "Clearance Notes / Forwarding Contact"}
              </label>
              <textarea
                id="reqReason"
                rows={4}
                maxLength={1000}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={
                  mode === "student-requests"
                    ? "State your reason, unit codes (if retake/supp), or expected resumption term..."
                    : "Confirm forwarding address/phone and completion cohort..."
                }
                className="neu-input w-full px-4 py-3 text-sm"
                required
              />
            </div>

            {/* Optional Image or PDF Attachment */}
            <div>
              <label className="block text-xs font-semibold text-[#565d7b] mb-1.5">
                Supporting Document (Optional — Image or PDF, max 5 MB)
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={handleFileChange}
                className="hidden"
              />

              {selectedFile ? (
                <div className="neu-inset px-4 py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    {selectedFile.type.startsWith("image/") ? (
                      <ImageIcon className="w-4 h-4 text-[#1e3a8a] shrink-0" />
                    ) : (
                      <FileText className="w-4 h-4 text-[#c81e1e] shrink-0" />
                    )}
                    <span className="font-semibold text-[#2d3553] truncate">
                      {selectedFile.name}
                    </span>
                    <span className="text-[#565d7b] shrink-0">
                      ({formatBytes(selectedFile.size)})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedFile(null)}
                    aria-label="Remove attachment"
                    className="p-1 text-[#c81e1e] hover:bg-red-50 rounded-md cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="neu-btn w-full py-3 px-4 text-xs font-semibold text-[#1e3a8a] inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Paperclip className="w-4 h-4" />
                  <span>Attach Image (JPG/PNG/WebP) or PDF Document</span>
                </button>
              )}

              {fileError && (
                <p className="text-xs font-semibold text-[#c81e1e] mt-1.5">{fileError}</p>
              )}
              <p className="text-[11px] text-[#565d7b] mt-1">
                Examples: medical note, police abstract, bank slip, or signed HOD letter.
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 px-6 rounded-xl font-bold text-sm text-white bg-[#1e3a8a] hover:bg-[#172554] shadow-md cursor-pointer disabled:opacity-60"
            >
              {submitting ? "Submitting..." : "Submit Application"}
            </button>
          </form>
        </section>

        <div className="space-y-6">
          {mode === "clearance" && (
            <section className="neu-card p-6 sm:p-8">
              <h2 className="text-lg font-bold text-[#2d3553] mb-4">
                Departmental Clearance Checklist
              </h2>
              <div className="space-y-3 text-sm">
                {CLEARANCE_DEPARTMENTS.map((d) => {
                  const isFinance = d.dept.includes("Finance");
                  const financeReady = effectiveBilled > 0 && balance <= 0;
                  return (
                    <div
                      key={d.dept}
                      className="flex items-center justify-between gap-4 py-2 border-b border-[#bec3cf]/50 last:border-b-0"
                    >
                      <div>
                        <p className="font-semibold text-[#2d3553]">{d.dept}</p>
                        <p className="text-xs text-[#565d7b]">{d.note}</p>
                      </div>
                      <span
                        className={`text-xs font-bold whitespace-nowrap ${
                          isFinance
                            ? financeReady
                              ? "text-[#007a3d]"
                              : "text-[#c81e1e]"
                            : "text-[#565d7b]"
                        }`}
                      >
                        {isFinance
                          ? financeReady
                            ? "Fee Cleared"
                            : "Balance Pending"
                          : "Department Sign-off"}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <section className="neu-card p-6 sm:p-8">
            <h2 className="text-lg font-bold text-[#2d3553] mb-4 inline-flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#1e3a8a]" />
              <span>Submitted Applications</span>
            </h2>
            {filteredHistory.length === 0 ? (
              <p className="text-sm text-[#565d7b]">No applications submitted yet.</p>
            ) : (
              <div className="space-y-3">
                {filteredHistory.map((item) => {
                  const safeUrl = isSafeAttachmentUrl(item.attachmentUrl)
                    ? item.attachmentUrl
                    : isSafeAttachmentUrl(item.attachmentDataUrl)
                    ? item.attachmentDataUrl
                    : undefined;
                  const isImage =
                    Boolean(item.attachmentType?.startsWith("image/")) ||
                    Boolean(safeUrl?.startsWith("data:image/"));

                  return (
                    <div key={item.id} className="neu-inset p-4 text-sm space-y-2">
                      <div className="flex justify-between gap-2 font-bold text-[#1e3a8a]">
                        <span>{item.requestType}</span>
                        <span
                          className={`whitespace-nowrap text-xs ${
                            item.status === "Approved"
                              ? "text-[#007a3d]"
                              : item.status === "Rejected"
                              ? "text-[#c81e1e]"
                              : "text-[#d97706]"
                          }`}
                        >
                          {displayStatusLabel(item.status)}
                        </span>
                      </div>
                      <p className="text-xs text-[#565d7b]">
                        {item.effectiveTerm} ·{" "}
                        {item.createdAt
                          ? new Date(item.createdAt).toLocaleDateString("en-GB", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })
                          : "--"}
                      </p>
                      <p className="text-[#3d4468]">{item.reason}</p>

                      {safeUrl && (
                        <div className="pt-1 space-y-2">
                          {isImage && (
                            <img
                              src={safeUrl}
                              alt={item.attachmentName || "Supporting attachment"}
                              className="max-h-40 rounded-lg border border-[#bec3cf] object-contain bg-white"
                            />
                          )}
                          <a
                            href={safeUrl}
                            download={item.attachmentName || "supporting-document"}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1e3a8a] hover:underline"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>
                              {item.attachmentName || "View Attached Document"}
                              {item.attachmentSize ? ` (${formatBytes(item.attachmentSize)})` : ""}
                            </span>
                          </a>
                        </div>
                      )}

                      {item.staffReply && (
                        <div className="pt-1.5 border-t border-[#bec3cf]/60 text-xs text-[#2d3553]">
                          <strong>Office Response:</strong> {item.staffReply}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
