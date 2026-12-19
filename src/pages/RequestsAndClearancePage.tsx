import React, { useState, useEffect } from "react";
import { collection, addDoc, query, orderBy, onSnapshot } from "firebase/firestore";
import { CheckCircle2, FileText } from "lucide-react";
import { db } from "../firebase";
import { StudentProfile } from "../data/catalog";

interface RequestsAndClearancePageProps {
  uid: string;
  student: StudentProfile;
  mode: "student-requests" | "clearance";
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

export const RequestsAndClearancePage: React.FC<RequestsAndClearancePageProps> = ({
  uid,
  student,
  mode,
}) => {
  const options = mode === "student-requests" ? REQUEST_TYPES : CLEARANCE_TYPES;
  const [requestType, setRequestType] = useState(options[0]);
  const [effectiveTerm, setEffectiveTerm] = useState(student.currentStage || "Term 1");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [history, setHistory] = useState<
    Array<{ id: string; category: string; requestType: string; effectiveTerm: string; reason: string; status: string; createdAt: string }>
  >([]);

  useEffect(() => {
    setRequestType(mode === "student-requests" ? REQUEST_TYPES[0] : CLEARANCE_TYPES[0]);
    setFeedback(null);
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
        const list: typeof history = [];
        snap.forEach((d) => {
          const data = d.data();
          list.push({
            id: d.id,
            category: data.category || "student-requests",
            requestType: data.requestType || "",
            effectiveTerm: data.effectiveTerm || "",
            reason: data.reason || "",
            status: data.status || "Pending Review",
            createdAt: data.createdAt || "",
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanReason = reason.trim();
    if (cleanReason.length < 5 || cleanReason.length > 1000) {
      setFeedback("Please provide details between 5 and 1,000 characters.");
      return;
    }
    const allowedTerms = ["Term 1", "Term 2", "Term 3"];
    if (!options.includes(requestType) || !allowedTerms.includes(effectiveTerm)) {
      setFeedback("Please select a valid request type and academic term.");
      return;
    }

    setFeedback(null);
    setSubmitting(true);
    const nowIso = new Date().toISOString();
    const entry = {
      id: `local-${Date.now()}`,
      category: mode,
      requestType,
      effectiveTerm,
      reason: cleanReason,
      status: "Pending Registrar Review",
      createdAt: nowIso,
    };

    try {
      await addDoc(collection(db, "students", uid, "requests"), {
        category: mode,
        requestType,
        effectiveTerm,
        reason: reason.trim(),
        status: "Pending Registrar Review",
        createdAt: nowIso,
      });
      setReason("");
      setFeedback(`${requestType} application submitted to the Registrar's office.`);
    } catch {
      const updated = [entry, ...history];
      setHistory(updated);
      try {
        localStorage.setItem(`kvtc_requests_${uid}`, JSON.stringify(updated));
      } catch {
        // ignore storage quota errors
      }
      setReason("");
      setFeedback(`${requestType} application saved locally.`);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredHistory = history.filter((h) => h.category === mode);
  const balance = (Number(student.totalBilled) || 0) - (Number(student.totalPaid) || 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#2d3553]">
          {mode === "student-requests" ? "Student Academic Requests" : "Institutional Clearance"}
        </h1>
        <p className="text-sm text-[#565d7b] mt-1">
          {mode === "student-requests"
            ? "Apply for call-off, deferment, supplementary exams, resumption of studies, or withdrawal."
            : "Initiate graduation or withdrawal clearance across Kangaru VTC departments."}
        </p>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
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
                  const financeReady = balance <= 0;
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
                {filteredHistory.map((item) => (
                  <div key={item.id} className="neu-inset p-4 text-sm space-y-1">
                    <div className="flex justify-between gap-2 font-bold text-[#1e3a8a]">
                      <span>{item.requestType}</span>
                      <span className="text-[#d97706] whitespace-nowrap">{item.status}</span>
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
                    <p className="text-[#3d4468] pt-1">{item.reason}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
