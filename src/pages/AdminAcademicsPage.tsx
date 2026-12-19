import React, { useState, useEffect } from "react";
import { collection, doc, getDoc, getDocs, setDoc } from "firebase/firestore";
import {
  multiFactor,
  TotpMultiFactorGenerator,
  TotpSecret,
  MultiFactorInfo,
  sendEmailVerification,
  reauthenticateWithCredential,
  EmailAuthProvider,
} from "firebase/auth";
import QRCode from "qrcode";
import {
  LogOut,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  KeyRound,
  Copy,
  Check,
  MailCheck,
} from "lucide-react";
import { auth, db } from "../firebase";
import {
  StudentProfile,
  CourseUnit,
  COURSE_FEES,
  DEFAULT_CURRICULUM,
  gradeFromScore,
  formatKes,
} from "../data/catalog";

interface AdminAcademicsPageProps {
  adminName: string;
  onLogout: () => void;
}

const ADMIN_TERMS = [
  { id: "2026-2027-Term1", label: "2026/2027 - Term 1" },
  { id: "2026-2027-Term2", label: "2026/2027 - Term 2" },
  { id: "2026-2027-Term3", label: "2026/2027 - Term 3" },
];

export const AdminAcademicsPage: React.FC<AdminAcademicsPageProps> = ({
  adminName,
  onLogout,
}) => {
  const [activeTab, setActiveTab] = useState<"results" | "curriculum" | "security">("results");

  // Part 1: Marks Entry
  const [students, setStudents] = useState<Array<{ uid: string; data: StudentProfile }>>([]);
  const [selectedUid, setSelectedUid] = useState("");
  const [termId, setTermId] = useState(ADMIN_TERMS[0].id);
  const [resultStatus, setResultStatus] = useState("No Marks Entered");
  const [overallRemark, setOverallRemark] = useState("COMPETENT — PASS");
  const [activeUnits, setActiveUnits] = useState<Array<{ code: string; title: string }>>([]);
  const [scores, setScores] = useState<Record<string, string>>({});
  const [savingResults, setSavingResults] = useState(false);
  const [resultsFeedback, setResultsFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Part 2: Course Curriculum Moderator
  const courses = Object.keys(COURSE_FEES);
  const [selectedCourse, setSelectedCourse] = useState(courses[0]);
  const [editableUnits, setEditableUnits] = useState<CourseUnit[]>([]);
  const [savingCurriculum, setSavingCurriculum] = useState(false);
  const [curriculumFeedback, setCurriculumFeedback] = useState<string | null>(null);

  // Part 3: Staff TOTP MFA Security
  const [enrolledFactors, setEnrolledFactors] = useState<MultiFactorInfo[]>([]);
  const [emailVerified, setEmailVerified] = useState<boolean>(Boolean(auth.currentUser?.emailVerified));
  const [totpSecret, setTotpSecret] = useState<TotpSecret | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [factorLabel, setFactorLabel] = useState("Registrar Authenticator");
  const [enrollOtp, setEnrollOtp] = useState("");
  const [mfaLoading, setMfaLoading] = useState(false);
  const [mfaFeedback, setMfaFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [needsReauth, setNeedsReauth] = useState(false);
  const [reauthPassword, setReauthPassword] = useState("");
  const [confirmUnenrollUid, setConfirmUnenrollUid] = useState<string | null>(null);

  useEffect(() => {
    const loadStudents = async () => {
      try {
        const snap = await getDocs(collection(db, "students"));
        const list: Array<{ uid: string; data: StudentProfile }> = [];
        snap.forEach((d) => {
          list.push({ uid: d.id, data: d.data() as StudentProfile });
        });
        setStudents(list);
      } catch {
        setResultsFeedback({
          type: "error",
          text: "Could not load trainees list due to Firestore permissions.",
        });
      }
    };
    loadStudents();
    const user = auth.currentUser;
    if (user) {
      setEmailVerified(user.emailVerified);
      setEnrolledFactors([...multiFactor(user).enrolledFactors]);
    }
  }, []);

  const refreshMfaUserState = async () => {
    const user = auth.currentUser;
    if (!user) return;
    await user.reload();
    setEmailVerified(user.emailVerified);
    setEnrolledFactors([...multiFactor(user).enrolledFactors]);
  };

  const handleSendVerification = async () => {
    const user = auth.currentUser;
    if (!user) return;
    setMfaFeedback(null);
    setMfaLoading(true);
    try {
      await sendEmailVerification(user);
      setMfaFeedback({
        type: "success",
        text: `Verification email sent to ${user.email}. Click the link in your inbox, then click Refresh Status.`,
      });
    } catch {
      setMfaFeedback({
        type: "error",
        text: "Could not send verification email right now. Please wait a moment and try again.",
      });
    } finally {
      setMfaLoading(false);
    }
  };

  const handleReauthenticate = async (e: React.FormEvent) => {
    e.preventDefault();
    const user = auth.currentUser;
    if (!user || !user.email || !reauthPassword) return;
    setMfaFeedback(null);
    setMfaLoading(true);
    try {
      const cred = EmailAuthProvider.credential(user.email, reauthPassword);
      await reauthenticateWithCredential(user, cred);
      setNeedsReauth(false);
      setReauthPassword("");
      setMfaFeedback({
        type: "success",
        text: "Identity confirmed. You can now continue setting up or managing your authenticator.",
      });
    } catch {
      setMfaFeedback({
        type: "error",
        text: "Incorrect staff password. Please try again.",
      });
    } finally {
      setMfaLoading(false);
    }
  };

  const handleStartTotpEnrollment = async () => {
    const user = auth.currentUser;
    if (!user) return;
    setMfaFeedback(null);
    setNeedsReauth(false);
    setMfaLoading(true);
    try {
      const session = await multiFactor(user).getSession();
      const secret = await TotpMultiFactorGenerator.generateSecret(session);
      const otpAuthUrl = secret.generateQrCodeUrl(
        user.email || "staff@kangaruvtc.ac.ke",
        "Kangaru VTC Portal"
      );
      const dataUrl = await QRCode.toDataURL(otpAuthUrl, { width: 220, margin: 2 });
      setTotpSecret(secret);
      setQrDataUrl(dataUrl);
      setEnrollOtp("");
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === "auth/requires-recent-login") {
        setNeedsReauth(true);
        setMfaFeedback({
          type: "error",
          text: "For security, confirm your staff password below before adding an authenticator.",
        });
      } else if (code === "auth/unverified-email") {
        setEmailVerified(false);
        setMfaFeedback({
          type: "error",
          text: "Your staff email must be verified before enrolling in TOTP 2FA.",
        });
      } else if (code === "auth/operation-not-allowed") {
        setMfaFeedback({
          type: "error",
          text: "TOTP Multi-Factor Authentication is not enabled yet in Firebase Console (kvtc-student-portal → Authentication → Multi-factor authentication).",
        });
      } else {
        setMfaFeedback({
          type: "error",
          text: err instanceof Error ? err.message : "Could not start TOTP enrollment.",
        });
      }
    } finally {
      setMfaLoading(false);
    }
  };

  const handleConfirmTotpEnrollment = async (e: React.FormEvent) => {
    e.preventDefault();
    const user = auth.currentUser;
    if (!user || !totpSecret) return;

    const cleanCode = enrollOtp.replace(/\s+/g, "");
    if (!/^\d{6}$/.test(cleanCode)) {
      setMfaFeedback({
        type: "error",
        text: "Enter the 6-digit code displayed by your authenticator app.",
      });
      return;
    }

    const cleanLabel = factorLabel.trim().slice(0, 40) || "Registrar Authenticator";
    setMfaFeedback(null);
    setMfaLoading(true);
    try {
      const assertion = TotpMultiFactorGenerator.assertionForEnrollment(totpSecret, cleanCode);
      await multiFactor(user).enroll(assertion, cleanLabel);
      setTotpSecret(null);
      setQrDataUrl(null);
      setEnrollOtp("");
      await refreshMfaUserState();
      setMfaFeedback({
        type: "success",
        text: `Authenticator "${cleanLabel}" is now active. Two-factor verification will be required on future staff logins.`,
      });
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === "auth/invalid-verification-code") {
        setMfaFeedback({
          type: "error",
          text: "Invalid 6-digit code. Make sure your device clock is accurate and enter the latest code.",
        });
      } else if (code === "auth/requires-recent-login") {
        setNeedsReauth(true);
        setMfaFeedback({
          type: "error",
          text: "Session expired for sensitive changes. Confirm your staff password below.",
        });
      } else {
        setMfaFeedback({
          type: "error",
          text: err instanceof Error ? err.message : "Failed to enroll TOTP authenticator.",
        });
      }
    } finally {
      setMfaLoading(false);
    }
  };

  const handleUnenrollFactor = async (factor: MultiFactorInfo) => {
    const user = auth.currentUser;
    if (!user) return;
    setMfaFeedback(null);
    setMfaLoading(true);
    try {
      await multiFactor(user).unenroll(factor);
      setConfirmUnenrollUid(null);
      await refreshMfaUserState();
      setMfaFeedback({
        type: "success",
        text: "Authenticator factor removed from this staff account.",
      });
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === "auth/requires-recent-login") {
        setNeedsReauth(true);
        setMfaFeedback({
          type: "error",
          text: "Please confirm your staff password below before removing a security factor.",
        });
      } else {
        setMfaFeedback({
          type: "error",
          text: "Failed to remove authenticator factor.",
        });
      }
    } finally {
      setMfaLoading(false);
    }
  };

  const handleCopySecret = async () => {
    if (!totpSecret?.secretKey) return;
    try {
      await navigator.clipboard.writeText(totpSecret.secretKey);
      setCopiedSecret(true);
      setTimeout(() => setCopiedSecret(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  useEffect(() => {
    const loadStudentMarks = async () => {
      setResultsFeedback(null);
      if (!selectedUid) {
        setActiveUnits([]);
        setScores({});
        setResultStatus("No Marks Entered");
        return;
      }

      const studentEntry = students.find((s) => s.uid === selectedUid)?.data;
      if (!studentEntry) return;
      const programme = studentEntry.programme || "";

      try {
        const resSnap = await getDoc(doc(db, "students", selectedUid, "results", termId));
        const existingScores: Record<string, string> = {};
        if (resSnap.exists()) {
          const resData = resSnap.data();
          setResultStatus(
            resData.status === "Published" ? "Published (Live)" : "Draft (Hidden from Student)"
          );
          setOverallRemark(resData.overallRemark || "COMPETENT — PASS");
          (resData.units || []).forEach((u: { code: string; score: number }) => {
            existingScores[u.code] = String(u.score);
          });
        } else {
          setResultStatus("Unpublished / No Marks");
          setOverallRemark("COMPETENT — PASS");
        }

        let unitList: Array<{ code: string; title: string }> = [];
        if (Array.isArray(studentEntry.registeredUnits) && studentEntry.registeredUnits.length > 0) {
          unitList = studentEntry.registeredUnits;
        } else {
          const cSnap = await getDoc(doc(db, "courses", programme));
          unitList = cSnap.exists()
            ? cSnap.data().units || []
            : DEFAULT_CURRICULUM[programme] || [];
        }

        setActiveUnits(unitList);
        setScores(existingScores);
      } catch {
        setActiveUnits(DEFAULT_CURRICULUM[programme] || []);
        setScores({});
      }
    };

    loadStudentMarks();
  }, [selectedUid, termId, students]);

  useEffect(() => {
    const loadCourse = async () => {
      setCurriculumFeedback(null);
      try {
        const snap = await getDoc(doc(db, "courses", selectedCourse));
        if (snap.exists() && Array.isArray(snap.data().units)) {
          setEditableUnits(snap.data().units as CourseUnit[]);
        } else {
          setEditableUnits(
            JSON.parse(JSON.stringify(DEFAULT_CURRICULUM[selectedCourse] || []))
          );
        }
      } catch {
        setEditableUnits(
          JSON.parse(JSON.stringify(DEFAULT_CURRICULUM[selectedCourse] || []))
        );
      }
    };
    loadCourse();
  }, [selectedCourse]);

  const handleSaveResults = async (statusMode: "Draft" | "Published") => {
    setResultsFeedback(null);
    if (!selectedUid) {
      setResultsFeedback({ type: "error", text: "Please select a trainee first." });
      return;
    }

    const compiledUnits = [];
    for (const u of activeUnits) {
      const raw = (scores[u.code] ?? "").trim();
      const num = Number(raw);
      if (raw === "" || Number.isNaN(num) || num < 0 || num > 100) {
        setResultsFeedback({
          type: "error",
          text: `Enter a valid score (0–100) for ${u.code} - ${u.title}.`,
        });
        return;
      }
      const g = gradeFromScore(num);
      compiledUnits.push({
        code: u.code,
        title: u.title,
        score: num,
        grade: g.grade,
        remarks: g.remark,
      });
    }

    setSavingResults(true);
    try {
      await setDoc(doc(db, "students", selectedUid, "results", termId), {
        termId,
        status: statusMode,
        units: compiledUnits,
        overallRemark: overallRemark.trim() || "COMPETENT — PASS",
        publishedAt: new Date().toISOString(),
      });

      setResultStatus(
        statusMode === "Published" ? "Published (Live)" : "Draft (Hidden from Student)"
      );
      setResultsFeedback({
        type: "success",
        text:
          statusMode === "Published"
            ? "Results published. The trainee can now view and download their Result Slip (if fees are cleared)."
            : "Draft saved safely. Students cannot view draft marks until published.",
      });
    } catch {
      setResultsFeedback({ type: "error", text: "Failed to save results." });
    } finally {
      setSavingResults(false);
    }
  };

  const handleSaveCurriculum = async () => {
    setCurriculumFeedback(null);
    const cleaned = editableUnits.filter((u) => u.code.trim() && u.title.trim());
    setSavingCurriculum(true);
    try {
      await setDoc(doc(db, "courses", selectedCourse), {
        programme: selectedCourse,
        examBody: selectedCourse.includes("(NITA)") ? "NITA" : "KNEC",
        units: cleaned,
        updatedAt: new Date().toISOString(),
      });
      setEditableUnits(cleaned);
      setCurriculumFeedback(
        `Curriculum updated for ${selectedCourse} (${cleaned.length} modules).`
      );
    } catch {
      setCurriculumFeedback("Failed to save curriculum.");
    } finally {
      setSavingCurriculum(false);
    }
  };

  const selectedStudent = students.find((s) => s.uid === selectedUid)?.data;
  const studentBalance = selectedStudent
    ? (Number(selectedStudent.totalBilled) || 0) - (Number(selectedStudent.totalPaid) || 0)
    : 0;

  return (
    <div className="min-h-screen pb-14">
      <header className="bg-[#e0e5ec] shadow-[0_6px_18px_#bec3cf] px-5 lg:px-10 py-4 sticky top-0 z-50">
        <div className="max-w-[1140px] mx-auto flex items-center justify-between gap-6">
          <span className="text-lg font-extrabold text-[#1e3a8a] whitespace-nowrap">
            KVTC Academics Registrar
          </span>
          <div className="flex items-center gap-4">
            <span className="hidden sm:inline text-sm font-semibold text-[#007a3d]">
              {adminName}
            </span>
            <button
              type="button"
              onClick={onLogout}
              className="neu-btn px-4 py-2 text-sm font-semibold text-[#b91c1c] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Log Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1140px] mx-auto px-4 sm:px-6 mt-8 space-y-6">
        <section className="neu-card p-6 sm:p-7 border-t-4 border-[#1e3a8a] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#1e3a8a]">
              Office of the Registrar (Academic Affairs)
            </h1>
            <p className="text-sm text-[#565d7b] mt-1">
              Enter and publish trainee assessment results or moderate KNEC / NITA course modules.
            </p>
          </div>
          <span className="text-xs font-bold font-tabular text-[#d97706]">
            TVETA/PUBLIC/VTC/0085/2021
          </span>
        </section>

        {/* Tab Bar */}
        <div className="flex flex-wrap gap-4">
          <button
            type="button"
            onClick={() => setActiveTab("results")}
            className={`px-5 py-3 text-sm font-bold cursor-pointer ${
              activeTab === "results"
                ? "neu-btn-pressed text-[#1e3a8a] border-b-2 border-[#007a3d]"
                : "neu-btn text-[#565d7b]"
            }`}
          >
            01. Marks Entry &amp; Publish Results
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("curriculum")}
            className={`px-5 py-3 text-sm font-bold cursor-pointer ${
              activeTab === "curriculum"
                ? "neu-btn-pressed text-[#1e3a8a] border-b-2 border-[#007a3d]"
                : "neu-btn text-[#565d7b]"
            }`}
          >
            02. Moderate Course Units
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("security")}
            className={`px-5 py-3 text-sm font-bold cursor-pointer inline-flex items-center gap-2 ${
              activeTab === "security"
                ? "neu-btn-pressed text-[#1e3a8a] border-b-2 border-[#007a3d]"
                : "neu-btn text-[#565d7b]"
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>03. Staff Security (2FA)</span>
          </button>
        </div>

        {activeTab === "results" ? (
          <section className="neu-card p-6 sm:p-8 space-y-6">
            <h2 className="text-lg font-bold text-[#1e3a8a]">Enter &amp; Publish Trainee Results</h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label htmlFor="adminStudentSelect" className="block text-xs font-semibold text-[#565d7b] mb-1.5">
                  Select Trainee
                </label>
                <select
                  id="adminStudentSelect"
                  value={selectedUid}
                  onChange={(e) => setSelectedUid(e.target.value)}
                  className="neu-input w-full px-3.5 py-2.5 text-sm font-medium"
                >
                  <option value="">-- Choose Registered Trainee --</option>
                  {students.map((s) => (
                    <option key={s.uid} value={s.uid}>
                      {s.data.admissionNumber || "NO-ADM"} — {s.data.fullName} (
                      {s.data.programme || "No Course"})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="adminTermSelect" className="block text-xs font-semibold text-[#565d7b] mb-1.5">
                  Academic Period
                </label>
                <select
                  id="adminTermSelect"
                  value={termId}
                  onChange={(e) => setTermId(e.target.value)}
                  className="neu-input w-full px-3.5 py-2.5 text-sm font-medium"
                >
                  {ADMIN_TERMS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#565d7b] mb-1.5">
                  Current Publication Status
                </span>
                <p
                  className={`py-2 text-sm font-bold ${
                    resultStatus.includes("Published") ? "text-[#007a3d]" : "text-[#d97706]"
                  }`}
                >
                  {resultStatus}
                </p>
              </div>
            </div>

            {selectedStudent && (
              <div className="text-sm text-[#565d7b] flex flex-wrap gap-x-3 gap-y-1">
                <span>
                  <strong>Programme:</strong> {selectedStudent.programme}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <strong>Stage:</strong> {selectedStudent.currentStage || "Term 1"}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <strong>Fee Balance:</strong>{" "}
                  <strong
                    className={`font-tabular ${
                      studentBalance <= 0 ? "text-[#007a3d]" : "text-[#c81e1e]"
                    }`}
                  >
                    Ksh. {formatKes(studentBalance)}
                  </strong>
                </span>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#bec3cf] text-xs uppercase tracking-wider text-[#565d7b]">
                    <th className="py-3 pr-4">Unit Code</th>
                    <th className="py-3 pr-4">Module Title</th>
                    <th className="py-3 pr-4 w-36">Score (0–100)</th>
                    <th className="py-3 pr-4">Auto Grade</th>
                    <th className="py-3">Remark</th>
                  </tr>
                </thead>
                <tbody>
                  {!selectedUid ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-[#565d7b]">
                        Select a trainee above to load registered units.
                      </td>
                    </tr>
                  ) : activeUnits.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-[#565d7b]">
                        No units found for this trainee.
                      </td>
                    </tr>
                  ) : (
                    activeUnits.map((u) => {
                      const val = scores[u.code] ?? "";
                      const g = gradeFromScore(val);
                      return (
                        <tr key={u.code} className="border-b border-[#bec3cf]/50">
                          <td className="py-3 pr-4 font-bold font-tabular">{u.code}</td>
                          <td className="py-3 pr-4">{u.title}</td>
                          <td className="py-3 pr-4">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              step="0.5"
                              value={val}
                              onChange={(e) =>
                                setScores((prev) => ({ ...prev, [u.code]: e.target.value }))
                              }
                              placeholder="0 - 100"
                              className="neu-input w-28 px-3 py-2 text-sm font-tabular"
                            />
                          </td>
                          <td className="py-3 pr-4 font-bold">{g.grade}</td>
                          <td className="py-3 text-[#565d7b]">{g.remark}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {resultsFeedback && (
              <div
                className={`flex items-start gap-2 rounded-xl px-4 py-3 text-sm border ${
                  resultsFeedback.type === "error"
                    ? "bg-red-50 border-red-200 text-red-800"
                    : "bg-emerald-50 border-emerald-200 text-emerald-800"
                }`}
              >
                {resultsFeedback.type === "error" ? (
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                )}
                <span>{resultsFeedback.text}</span>
              </div>
            )}

            <div className="flex flex-wrap items-end justify-between gap-4 pt-2">
              <div className="flex-1 min-w-[240px]">
                <label htmlFor="overallRemark" className="block text-xs font-semibold text-[#565d7b] mb-1.5">
                  Board Recommendation
                </label>
                <input
                  id="overallRemark"
                  type="text"
                  value={overallRemark}
                  onChange={(e) => setOverallRemark(e.target.value)}
                  className="neu-input w-full px-4 py-2.5 text-sm font-medium"
                />
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={savingResults}
                  onClick={() => handleSaveResults("Draft")}
                  className="px-5 py-3 rounded-xl font-bold text-sm text-white bg-[#1e3a8a] hover:bg-[#172554] shadow-md cursor-pointer disabled:opacity-60"
                >
                  Save Draft (Hidden)
                </button>
                <button
                  type="button"
                  disabled={savingResults}
                  onClick={() => handleSaveResults("Published")}
                  className="px-5 py-3 rounded-xl font-bold text-sm text-white bg-[#007a3d] hover:bg-[#006633] shadow-md cursor-pointer disabled:opacity-60"
                >
                  Publish Results to Student
                </button>
              </div>
            </div>
          </section>
        ) : activeTab === "curriculum" ? (
          <section className="neu-card p-6 sm:p-8 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-[#1e3a8a]">Course Curriculum Moderator</h2>
              <p className="text-sm text-[#565d7b]">
                Add, edit, or remove trade modules. Changes apply immediately on student registration and exam cards.
              </p>
            </div>

            <div className="max-w-md">
              <label htmlFor="adminCourseSelect" className="block text-xs font-semibold text-[#565d7b] mb-1.5">
                Select KNEC / NITA Programme
              </label>
              <select
                id="adminCourseSelect"
                value={selectedCourse}
                onChange={(e) => setSelectedCourse(e.target.value)}
                className="neu-input w-full px-4 py-2.5 text-sm font-medium"
              >
                {courses.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#bec3cf] text-xs uppercase tracking-wider text-[#565d7b]">
                    <th className="py-3 pr-3 w-36">Unit Code</th>
                    <th className="py-3 pr-3">Module Title</th>
                    <th className="py-3 pr-3 w-44">Assessment Type</th>
                    <th className="py-3 pr-3 w-24 text-center">Core?</th>
                    <th className="py-3 w-24">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {editableUnits.map((u, idx) => (
                    <tr key={`${u.code}-${idx}`} className="border-b border-[#bec3cf]/50">
                      <td className="py-2.5 pr-3">
                        <input
                          type="text"
                          value={u.code}
                          onChange={(e) =>
                            setEditableUnits((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, code: e.target.value } : item
                              )
                            )
                          }
                          className="neu-input w-full px-3 py-2 text-sm font-tabular"
                        />
                      </td>
                      <td className="py-2.5 pr-3">
                        <input
                          type="text"
                          value={u.title}
                          onChange={(e) =>
                            setEditableUnits((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, title: e.target.value } : item
                              )
                            )
                          }
                          className="neu-input w-full px-3 py-2 text-sm"
                        />
                      </td>
                      <td className="py-2.5 pr-3">
                        <select
                          value={u.type}
                          onChange={(e) =>
                            setEditableUnits((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, type: e.target.value as CourseUnit["type"] }
                                  : item
                              )
                            )
                          }
                          className="neu-input w-full px-3 py-2 text-sm"
                        >
                          <option value="Practical">Practical</option>
                          <option value="Theory">Theory</option>
                          <option value="Trade Practical">Trade Practical</option>
                          <option value="Trade Theory">Trade Theory</option>
                        </select>
                      </td>
                      <td className="py-2.5 pr-3 text-center">
                        <input
                          type="checkbox"
                          checked={u.core}
                          onChange={(e) =>
                            setEditableUnits((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, core: e.target.checked } : item
                              )
                            )
                          }
                          className="w-4 h-4 accent-[#007a3d]"
                        />
                      </td>
                      <td className="py-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            setEditableUnits((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="neu-btn px-3 py-2 text-xs font-bold text-[#c81e1e] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {curriculumFeedback && (
              <p className="text-sm font-semibold text-[#007a3d]">{curriculumFeedback}</p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() =>
                  setEditableUnits((prev) => [
                    ...prev,
                    {
                      code: "NEW-101",
                      title: "New Trade Module",
                      type: "Practical",
                      core: true,
                    },
                  ])
                }
                className="neu-btn px-4 py-2.5 text-sm font-bold text-[#1e3a8a] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add New Module</span>
              </button>

              <button
                type="button"
                disabled={savingCurriculum}
                onClick={handleSaveCurriculum}
                className="px-6 py-3 rounded-xl font-bold text-sm text-white bg-[#007a3d] hover:bg-[#006633] shadow-md cursor-pointer disabled:opacity-60"
              >
                {savingCurriculum ? "Saving..." : "Save Course Curriculum"}
              </button>
            </div>
          </section>
        ) : (
          <section className="neu-card p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-[#1e3a8a]">
                  Staff Two-Factor Authentication (Authenticator App)
                </h2>
                <p className="text-sm text-[#565d7b] mt-1">
                  Protect Academic Registrar access with a TOTP authenticator app (Google Authenticator, Microsoft Authenticator, or Authy).
                </p>
              </div>
              <span
                className={`text-xs font-bold px-3 py-1.5 rounded-lg border ${
                  enrolledFactors.length > 0
                    ? "border-[#007a3d]/40 text-[#007a3d] bg-emerald-50"
                    : "border-[#d97706]/40 text-[#d97706] bg-amber-50"
                }`}
              >
                {enrolledFactors.length > 0 ? "2FA Enabled" : "2FA Not Enrolled"}
              </span>
            </div>

            {mfaFeedback && (
              <div
                role={mfaFeedback.type === "error" ? "alert" : "status"}
                className={`flex items-start gap-2 rounded-xl px-4 py-3 text-sm border ${
                  mfaFeedback.type === "error"
                    ? "bg-red-50 border-red-200 text-red-800"
                    : "bg-emerald-50 border-emerald-200 text-emerald-800"
                }`}
              >
                {mfaFeedback.type === "error" ? (
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                )}
                <span>{mfaFeedback.text}</span>
              </div>
            )}

            {!emailVerified && (
              <div className="neu-inset p-5 space-y-3 border border-[#d97706]/30">
                <div className="flex items-start gap-2.5 text-sm text-[#2d3553]">
                  <MailCheck className="w-5 h-5 text-[#d97706] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Verify Your Staff Email First</p>
                    <p className="text-xs text-[#565d7b] mt-0.5">
                      Firebase requires your staff email address ({auth.currentUser?.email}) to be verified before enrolling an authenticator app.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={mfaLoading}
                    onClick={handleSendVerification}
                    className="neu-btn px-4 py-2 text-xs font-bold text-[#1e3a8a] cursor-pointer"
                  >
                    Send Verification Email
                  </button>
                  <button
                    type="button"
                    disabled={mfaLoading}
                    onClick={refreshMfaUserState}
                    className="neu-btn px-4 py-2 text-xs font-semibold text-[#007a3d] cursor-pointer"
                  >
                    Refresh Status
                  </button>
                </div>
              </div>
            )}

            {needsReauth && (
              <form onSubmit={handleReauthenticate} className="neu-inset p-5 space-y-3">
                <p className="text-sm font-bold text-[#1e3a8a]">Confirm Staff Password</p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="password"
                    value={reauthPassword}
                    onChange={(e) => setReauthPassword(e.target.value)}
                    placeholder="Enter current staff password"
                    className="neu-input flex-1 px-4 py-2.5 text-sm"
                    required
                  />
                  <button
                    type="submit"
                    disabled={mfaLoading}
                    className="px-5 py-2.5 rounded-xl font-bold text-sm text-white bg-[#1e3a8a] cursor-pointer disabled:opacity-60"
                  >
                    Confirm Password
                  </button>
                </div>
              </form>
            )}

            {/* Enrolled Authenticators */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-[#2d3553]">Enrolled Second Factors</h3>
              {enrolledFactors.length === 0 ? (
                <p className="text-sm text-[#565d7b]">
                  No authenticator app is linked to this staff account yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {enrolledFactors.map((factor) => (
                    <div
                      key={factor.uid}
                      className="neu-inset p-4 flex flex-wrap items-center justify-between gap-4 text-sm"
                    >
                      <div>
                        <p className="font-bold text-[#1e3a8a]">
                          {factor.displayName || "TOTP Authenticator"}
                        </p>
                        <p className="text-xs text-[#565d7b]">
                          Enrolled:{" "}
                          {factor.enrollmentTime
                            ? new Date(factor.enrollmentTime).toLocaleDateString("en-GB", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })
                            : "Active"}
                        </p>
                      </div>

                      {confirmUnenrollUid === factor.uid ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={mfaLoading}
                            onClick={() => handleUnenrollFactor(factor)}
                            className="px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-[#c81e1e] cursor-pointer"
                          >
                            Confirm Remove
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmUnenrollUid(null)}
                            className="neu-btn px-3 py-1.5 text-xs font-semibold text-[#565d7b] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmUnenrollUid(factor.uid)}
                          className="neu-btn px-3.5 py-2 text-xs font-bold text-[#c81e1e] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* TOTP Enrollment Setup */}
            {!totpSecret ? (
              <div className="pt-2">
                <button
                  type="button"
                  disabled={mfaLoading || !emailVerified}
                  onClick={handleStartTotpEnrollment}
                  className="px-6 py-3 rounded-xl font-bold text-sm text-white bg-[#007a3d] hover:bg-[#006633] shadow-md inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>{mfaLoading ? "Generating Secret..." : "Set Up Authenticator App"}</span>
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleConfirmTotpEnrollment}
                className="neu-inset p-5 sm:p-6 space-y-5"
              >
                <div className="grid grid-cols-1 md:grid-cols-[220px_1fr] gap-6 items-center">
                  <div className="mx-auto bg-white p-3 rounded-xl shadow-sm">
                    {qrDataUrl && (
                      <img
                        src={qrDataUrl}
                        alt="TOTP Authenticator QR Code"
                        className="w-[196px] h-[196px]"
                      />
                    )}
                  </div>

                  <div className="space-y-4">
                    <div>
                      <p className="text-sm font-bold text-[#1e3a8a]">
                        1. Scan this QR Code in your Authenticator App
                      </p>
                      <p className="text-xs text-[#565d7b] mt-1">
                        Or enter the setup key manually:
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <code className="neu-input px-3 py-2 text-xs font-bold font-tabular text-[#2d3553] break-all flex-1">
                          {totpSecret.secretKey}
                        </code>
                        <button
                          type="button"
                          onClick={handleCopySecret}
                          className="neu-btn px-3 py-2 text-xs font-bold text-[#1e3a8a] inline-flex items-center gap-1 shrink-0 cursor-pointer"
                        >
                          {copiedSecret ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedSecret ? "Copied" : "Copy"}</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="mfaLabel" className="block text-xs font-semibold text-[#565d7b] mb-1">
                          Device / App Label
                        </label>
                        <input
                          id="mfaLabel"
                          type="text"
                          maxLength={40}
                          value={factorLabel}
                          onChange={(e) => setFactorLabel(e.target.value)}
                          className="neu-input w-full px-3 py-2.5 text-sm font-medium"
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor="mfaEnrollCode" className="block text-xs font-semibold text-[#565d7b] mb-1">
                          2. Enter 6-Digit Code
                        </label>
                        <input
                          id="mfaEnrollCode"
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={enrollOtp}
                          onChange={(e) => setEnrollOtp(e.target.value.replace(/\D/g, ""))}
                          placeholder="123456"
                          className="neu-input w-full px-3 py-2.5 text-sm font-bold tracking-[0.25em] font-tabular"
                          required
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <button
                        type="submit"
                        disabled={mfaLoading}
                        className="px-5 py-2.5 rounded-xl font-bold text-sm text-white bg-[#007a3d] hover:bg-[#006633] cursor-pointer disabled:opacity-60"
                      >
                        {mfaLoading ? "Enrolling..." : "Verify & Activate 2FA"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTotpSecret(null);
                          setQrDataUrl(null);
                          setEnrollOtp("");
                        }}
                        className="neu-btn px-4 py-2.5 text-xs font-semibold text-[#565d7b] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              </form>
            )}
          </section>
        )}
      </main>
    </div>
  );
};
