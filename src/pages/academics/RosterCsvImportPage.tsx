import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock3,
  Download,
  MailCheck,
  Pencil,
  Plus,
  ReceiptText,
  ShieldAlert,
  Upload,
  UserCheck,
  X,
  XCircle,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import {
  PreRegisterStudentInput,
  usePortalData,
} from "../../context/PortalDataContext";
import { formatKsh } from "../../data/seedData";
import { ProgramType, StudentRecord } from "../../types/portal";
import {
  isValidStructuredAdmissionNo,
  parseStructuredAdmissionNo,
} from "../../utils/admissionClaim";
import { resolveCourseFeeAssessment } from "../../utils/feeCalculator";

interface ParsedCsvRow {
  rowNum: number;
  valid: boolean;
  error?: string;
  data?: PreRegisterStudentInput;
}

const PHONE_REGEX = /^254(7|1)\d{8}$/;

export const RosterCsvImportPage: React.FC = () => {
  const { staff } = useAuth();
  const {
    centers,
    courses,
    feeStructures,
    students,
    admissionClaims,
    activeCenterFilter,
    canAccessCenter,
    canWriteCenter,
    searchQuery,
    createStudentProfile,
    updateStudentCourse,
    importStudentsBatch,
    resolveAdmissionClaim,
    billStudentTermFee,
    getStudentBalance,
  } = usePortalData();

  const [csvText, setCsvText] = useState("");
  const [importFeedback, setImportFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [rosterFeedback, setRosterFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [billingAdm, setBillingAdm] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  // Inline course assignment on existing roster rows
  const [editingAdm, setEditingAdm] = useState<string | null>(null);
  const [draftCourse, setDraftCourse] = useState("");
  const [savingCourse, setSavingCourse] = useState(false);

  const canSelectAnyCenter =
    staff.department === "super_admin" || staff.centerId === "all";

  // Single Pre-Registered Student Form
  const [admNo, setAdmNo] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("2547");
  const [nationalId, setNationalId] = useState("");
  const [email, setEmail] = useState("");
  const [expectedGmail, setExpectedGmail] = useState("");
  const [centerId, setCenterId] = useState(() => {
    if (!canSelectAnyCenter) return staff.centerId;
    return activeCenterFilter === "all"
      ? centers[0]?.id || "main_tvet"
      : activeCenterFilter;
  });
  const [courseName, setCourseName] = useState(courses[0]?.name || "");
  const [formMsg, setFormMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Pending claim verification feedback & notes
  const [claimNotes, setClaimNotes] = useState<Record<string, string>>({});
  const [claimActionFeedback, setClaimActionFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!canSelectAnyCenter) {
      setCenterId(staff.centerId);
      return;
    }
    if (activeCenterFilter !== "all" && centers.some((c) => c.id === activeCenterFilter)) {
      setCenterId(activeCenterFilter);
    } else if (centers.length > 0) {
      setCenterId((prev) => (centers.some((c) => c.id === prev) ? prev : centers[0].id));
    }
  }, [activeCenterFilter, centers, canSelectAnyCenter, staff.centerId]);

  useEffect(() => {
    if (courses.length === 0) return;
    setCourseName((prev) =>
      courses.some((c) => c.name === prev) ? prev : courses[0].name
    );
  }, [courses]);

  const canCreate =
    staff.department === "academics" || staff.department === "super_admin";

  const selectedCenterObj = useMemo(
    () => centers.find((c) => c.id === centerId) || centers[0],
    [centers, centerId]
  );

  const selectedProgramType: ProgramType =
    selectedCenterObj?.type === "empowerment" ? "empowerment_center" : "tvet_regular";

  const groupedCourses = useMemo(() => {
    const matching = courses.filter((c) => c.programType === selectedProgramType);
    const others = courses.filter((c) => c.programType !== selectedProgramType);
    return { matching, others };
  }, [courses, selectedProgramType]);

  const selectedCourseObj = useMemo(
    () => courses.find((c) => c.name === courseName) || courses[0],
    [courses, courseName]
  );

  const feePreview = useMemo(() => {
    if (!selectedCourseObj) return null;
    return resolveCourseFeeAssessment(
      selectedCourseObj.name,
      centerId,
      selectedCourseObj.level,
      feeStructures
    );
  }, [selectedCourseObj, centerId, feeStructures]);

  const admPreview = useMemo(() => {
    const clean = admNo.trim().toUpperCase();
    if (!clean) return null;
    return {
      valid: isValidStructuredAdmissionNo(clean),
      parsed: parseStructuredAdmissionNo(clean),
    };
  }, [admNo]);

  const pendingClaims = useMemo(
    () =>
      admissionClaims.filter(
        (c) =>
          c.claimStatus === "pending_verification" &&
          canAccessCenter(c.centerId)
      ),
    [admissionClaims, canAccessCenter]
  );

  const parsedRows = useMemo<ParsedCsvRow[]>(() => {
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return [];

    const existingAdms = new Set(students.map((s) => s.admissionNo.toUpperCase()));
    const dataLines = lines[0].toLowerCase().startsWith("admissionno")
      ? lines.slice(1)
      : lines;

    return dataLines.map((line, i) => {
      const cols = line.split(",").map((c) => c.trim());
      if (cols.length < 10) {
        return {
          rowNum: i + 1,
          valid: false,
          error: "Expected 10 or 11 comma-separated columns",
        };
      }
      const [
        admissionNo,
        name,
        rawPhone,
        natId,
        stuEmail,
        rowCenterId,
        progType,
        crs,
        lvl,
        term,
        optExpectedGmail = "",
      ] = cols;

      const admUpper = admissionNo.toUpperCase();
      if (!isValidStructuredAdmissionNo(admUpper)) {
        return {
          rowNum: i + 1,
          valid: false,
          error: `Invalid structured admissionNo (${admUpper})`,
        };
      }
      if (existingAdms.has(admUpper)) {
        return {
          rowNum: i + 1,
          valid: false,
          error: `Duplicate admissionNo (${admUpper})`,
        };
      }
      if (!PHONE_REGEX.test(rawPhone)) {
        return {
          rowNum: i + 1,
          valid: false,
          error: `Phone must match 2547XXXXXXXX (got ${rawPhone})`,
        };
      }
      if (!canAccessCenter(rowCenterId)) {
        return {
          rowNum: i + 1,
          valid: false,
          error: `Center ${rowCenterId} outside branch scope`,
        };
      }

      const parsedAdm = parseStructuredAdmissionNo(admUpper);
      const programType: ProgramType =
        progType === "empowerment_center" ? "empowerment_center" : "tvet_regular";

      return {
        rowNum: i + 1,
        valid: true,
        data: {
          admissionNo: parsedAdm.admissionNo,
          departmentCode: parsedAdm.departmentCode,
          admissionYear: parsedAdm.admissionYear,
          fullName: name,
          phone: rawPhone,
          nationalId: natId,
          email: stuEmail,
          expectedGmail: optExpectedGmail.trim().toLowerCase(),
          centerId: rowCenterId,
          programType,
          course: crs,
          level: (lvl as StudentRecord["level"]) || "KNEC Artisan",
          term: term || "Term 2 2026",
          examBody: crs.toLowerCase().includes("nita")
            ? "NITA"
            : crs.toLowerCase().includes("cdacc")
            ? "TVET CDACC"
            : "KNEC",
          studyMode: programType === "empowerment_center" ? "Day-Only" : "Full-Time",
          registeredUnits: [],
        },
      };
    });
  }, [csvText, students, canAccessCenter]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCsvText(String(reader.result || ""));
      setImportFeedback(null);
    };
    reader.readAsText(file);
  };

  const downloadSampleCsv = () => {
    const sample = [
      "admissionNo,fullName,phone,nationalId,email,centerId,programType,course,level,term,expectedGmail",
      "B144/36019/2025,Esther Muthoni Njenga,254711902345,40219833,b144.36019.2025@gmail.com,main_tvet,tvet_regular,Masonry (KNEC Artisan),KNEC Artisan,Term 2 2026,b144.36019.2025@gmail.com",
      "CEC/MNY/2026/045,Joseph Kinyua Mutiso,254722883901,41550298,cec.mny.2026.045@gmail.com,cec_manyatta,empowerment_center,Plumbing/PPF (NITA Grades III II I),NITA Grade III,Term 2 2026,",
    ].join("\n");
    const blob = new Blob([sample], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "kvtc-roster-import-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCommitBatch = async () => {
    const validItems = parsedRows
      .filter((r): r is ParsedCsvRow & { data: NonNullable<ParsedCsvRow["data"]> } =>
        r.valid && Boolean(r.data)
      )
      .map((r) => r.data);

    const res = await importStudentsBatch(validItems);
    if (res.ok) {
      setImportFeedback({
        ok: true,
        text: `Pre-registered ${res.count} trainee admission record(s) with automatic term fee billing.`,
      });
      setCsvText("");
    } else {
      setImportFeedback({ ok: false, text: res.error || "Import failed." });
    }
  };

  const handleCreateSingle = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormMsg(null);
    const cleanAdm = admNo.trim().toUpperCase();
    if (!isValidStructuredAdmissionNo(cleanAdm)) {
      setFormMsg({
        ok: false,
        text: "Admission No must follow DEPT/NUMBER/YEAR or KVTC/DEPT/YEAR/NUM (e.g. ICT/109/2025).",
      });
      return;
    }
    if (!PHONE_REGEX.test(phone.trim())) {
      setFormMsg({
        ok: false,
        text: "Phone number must follow 2547XXXXXXXX format.",
      });
      return;
    }
    const cleanExpected = expectedGmail.trim().toLowerCase();
    if (cleanExpected && !cleanExpected.endsWith("@gmail.com")) {
      setFormMsg({
        ok: false,
        text: "Expected student Gmail must end with @gmail.com (or leave blank).",
      });
      return;
    }

    const parsedAdm = parseStructuredAdmissionNo(cleanAdm);
    const matchedCourse = courses.find((c) => c.name === courseName) || courses[0];
    if (!matchedCourse) {
      setFormMsg({ ok: false, text: "No courses configured in catalog." });
      return;
    }
    const centerObj = centers.find((c) => c.id === centerId);
    const programType: ProgramType =
      centerObj?.type === "empowerment" ? "empowerment_center" : "tvet_regular";

    const res = await createStudentProfile({
      admissionNo: parsedAdm.admissionNo,
      departmentCode: parsedAdm.departmentCode,
      admissionYear: parsedAdm.admissionYear,
      fullName: fullName.trim(),
      phone: phone.trim(),
      nationalId: nationalId.trim(),
      email: email.trim().toLowerCase() || cleanExpected,
      expectedGmail: cleanExpected,
      centerId,
      programType,
      course: matchedCourse.name,
      level: matchedCourse.level,
      term: "Term 2 2026",
      examBody: matchedCourse.examBody,
      studyMode: programType === "empowerment_center" ? "Day-Only" : "Full-Time",
      registeredUnits: matchedCourse.units.map((u) => u.code),
    });

    if (res.ok) {
      const billedNote = res.billedAmount
        ? ` and auto-billed ${formatKsh(res.billedAmount)}`
        : "";
      setRosterFeedback({
        ok: true,
        text: `Pre-registered ${parsedAdm.admissionNo}${billedNote}.`,
      });
      setFormMsg(null);
      setAdmNo("");
      setFullName("");
      setNationalId("");
      setEmail("");
      setExpectedGmail("");
      setShowAddForm(false);
    } else {
      setFormMsg({
        ok: false,
        text: res.error || "Could not create pre-registered profile.",
      });
    }
  };

  const handleBillStudentFee = async (admissionNo: string) => {
    setRosterFeedback(null);
    setBillingAdm(admissionNo);
    const res = await billStudentTermFee(admissionNo);
    setBillingAdm(null);
    if (res.ok) {
      setRosterFeedback({
        ok: true,
        text: `Allocated and billed ${formatKsh(res.amount || 0)} term fee to ${admissionNo}.`,
      });
    } else {
      setRosterFeedback({
        ok: false,
        text: res.error || `Could not bill fee for ${admissionNo}.`,
      });
    }
  };

  const handleStartEditCourse = (stu: StudentRecord) => {
    setRosterFeedback(null);
    setEditingAdm(stu.admissionNo);
    setDraftCourse(
      courses.some((c) => c.name === stu.course)
        ? stu.course
        : courses[0]?.name || stu.course
    );
  };

  const handleSaveCourse = async (stu: StudentRecord) => {
    if (!draftCourse) return;
    setSavingCourse(true);
    setRosterFeedback(null);
    const res = await updateStudentCourse(stu.admissionNo, draftCourse);
    setSavingCourse(false);
    if (res.ok) {
      const feeMsg = res.feeUpdated && res.billedAmount
        ? ` Term fee updated to ${formatKsh(res.billedAmount)} and synced to Student Portal.`
        : " Course updated (existing payment ledger preserved).";
      setRosterFeedback({
        ok: true,
        text: `Assigned "${draftCourse}" to ${stu.admissionNo}.${feeMsg}`,
      });
      setEditingAdm(null);
    } else {
      setRosterFeedback({
        ok: false,
        text: res.error || `Could not update course for ${stu.admissionNo}.`,
      });
    }
  };

  const handleResolveClaim = async (
    uid: string,
    decision: "Approved" | "Rejected"
  ) => {
    setClaimActionFeedback(null);
    const note = claimNotes[uid]?.trim();
    const res = await resolveAdmissionClaim(uid, decision, note);
    if (res.ok) {
      setClaimActionFeedback({
        ok: true,
        text:
          decision === "Approved"
            ? "Claim approved and Gmail linked to the student's admission record."
            : "Claim rejected and admission reset to unclaimed.",
      });
    } else {
      setClaimActionFeedback({
        ok: false,
        text: res.error || "Could not update claim status.",
      });
    }
  };

  const visibleStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students
      .filter((s) => canAccessCenter(s.centerId))
      .filter(
        (s) =>
          !q ||
          s.admissionNo.toLowerCase().includes(q) ||
          s.fullName.toLowerCase().includes(q) ||
          s.course.toLowerCase().includes(q) ||
          (s.expectedGmail || "").toLowerCase().includes(q)
      );
  }, [students, canAccessCenter, searchQuery]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Academics &gt; Student Roster &amp; Pre-Approved Admissions
          </p>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
            Pre-Approved Admission Roster &amp; Claim Verification
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Guardrail 1: Only Academics/Super Admin pre-register admission numbers before a verified student Gmail can claim them.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={downloadSampleCsv}
            className="px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV Template</span>
          </button>
          {canCreate && (
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Pre-Register Admission</span>
            </button>
          )}
        </div>
      </div>

      {/* Registrar Pending Gmail Verification Queue (Anti-Squatting) */}
      {canCreate && (
        <section className="bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/60 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                <span>Pending Gmail Claim Verifications ({pendingClaims.length})</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Students whose verified Gmail did not match their admission-letter convention are held here before accessing balances, exam cards, or results.
              </p>
            </div>
          </div>

          {claimActionFeedback && (
            <div
              className={`p-3 rounded-lg border text-xs font-semibold ${
                claimActionFeedback.ok
                  ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300"
                  : "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300"
              }`}
            >
              {claimActionFeedback.text}
            </div>
          )}

          {pendingClaims.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No mismatched Gmail claims awaiting Registrar verification.
            </p>
          ) : (
            <div className="space-y-3">
              {pendingClaims.map((claim) => {
                const rosterStu = students.find(
                  (s) =>
                    s.docId === claim.admissionDocId ||
                    s.admissionNo === claim.admissionNo
                );
                return (
                  <div
                    key={claim.uid}
                    className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-code font-bold text-indigo-700 dark:text-indigo-400">
                          {claim.admissionNo}
                        </span>
                        <span className="font-bold text-slate-900 dark:text-white">
                          {rosterStu?.fullName || claim.fullName}
                        </span>
                        <span className="text-slate-500">
                          · ID {rosterStu?.nationalId || "—"}
                        </span>
                      </div>
                      <p className="text-slate-700 dark:text-slate-300">
                        Applicant Gmail:{" "}
                        <span className="font-mono-code font-semibold">
                          {claim.email}
                        </span>
                        {rosterStu?.expectedGmail ? (
                          <span className="text-slate-500">
                            {" "}
                            (Expected:{" "}
                            <span className="font-mono-code">
                              {rosterStu.expectedGmail}
                            </span>
                            )
                          </span>
                        ) : null}
                      </p>
                      <p className="text-amber-800 dark:text-amber-300 inline-flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>{claim.mismatchReason}</span>
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <input
                        type="text"
                        value={claimNotes[claim.uid] || ""}
                        onChange={(e) =>
                          setClaimNotes((prev) => ({
                            ...prev,
                            [claim.uid]: e.target.value,
                          }))
                        }
                        placeholder="Verification note (e.g. Verified National ID)"
                        className="px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg min-w-[210px]"
                      />
                      <button
                        type="button"
                        onClick={() => void handleResolveClaim(claim.uid, "Approved")}
                        className="px-3 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Approve &amp; Link Gmail</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleResolveClaim(claim.uid, "Rejected")}
                        className="px-3 py-2 text-xs font-bold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Pre-Register Single Student Form */}
      {showAddForm && canCreate && (
        <form
          onSubmit={handleCreateSingle}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Pre-Register New Trainee Admission
            </h2>
            {admPreview && (
              <span
                className={`text-[11px] font-mono-code font-semibold px-2.5 py-1 rounded-md ${
                  admPreview.valid
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                    : "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
                }`}
              >
                {admPreview.valid
                  ? `Dept: ${admPreview.parsed.departmentCode} · Year: ${admPreview.parsed.admissionYear} · Doc: ${admPreview.parsed.docId}`
                  : "Format: DEPT/NUMBER/YEAR or KVTC/DEPT/YEAR/NUM"}
              </span>
            )}
          </div>
          {formMsg && (
            <p
              className={`text-xs font-semibold ${
                formMsg.ok
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-rose-600 dark:text-rose-400"
              }`}
            >
              {formMsg.text}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Admission No *
              </span>
              <input
                type="text"
                required
                value={admNo}
                onChange={(e) => setAdmNo(e.target.value)}
                placeholder="e.g. ICT/109/2025"
                className="w-full px-3 py-2 text-xs font-mono-code bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Full Name *
              </span>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Mary Wanjiku"
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Phone (M-Pesa) *
              </span>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="2547XXXXXXXX"
                className="w-full px-3 py-2 text-xs font-mono-code bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                National ID / Birth Cert *
              </span>
              <input
                type="text"
                required
                value={nationalId}
                onChange={(e) => setNationalId(e.target.value)}
                placeholder="e.g. 39845120"
                className="w-full px-3 py-2 text-xs font-mono-code bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Expected Student Gmail
              </span>
              <input
                type="email"
                value={expectedGmail}
                onChange={(e) => setExpectedGmail(e.target.value)}
                placeholder="optional @gmail.com"
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Contact Email
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="optional contact email"
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Campus / Center *
              </span>
              <select
                value={centerId}
                onChange={(e) => setCenterId(e.target.value)}
                disabled={!canSelectAnyCenter}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {centers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {!canSelectAnyCenter && (
                <span className="block text-[10px] text-amber-700 dark:text-amber-400">
                  Locked to your assigned campus: {selectedCenterObj?.shortName || staff.centerId}
                </span>
              )}
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Course / Programme *
              </span>
              <select
                value={courseName}
                onChange={(e) => setCourseName(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              >
                {groupedCourses.matching.length > 0 && (
                  <optgroup
                    label={
                      selectedProgramType === "empowerment_center"
                        ? "MCA Empowerment Center Programmes"
                        : "Main TVET Programmes"
                    }
                  >
                    {groupedCourses.matching.map((crs) => (
                      <option key={crs.id} value={crs.name}>
                        {crs.name}
                      </option>
                    ))}
                  </optgroup>
                )}
                {groupedCourses.others.length > 0 && (
                  <optgroup label="All Other Programmes">
                    {groupedCourses.others.map((crs) => (
                      <option key={crs.id} value={crs.name}>
                        {crs.name}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </label>
          </div>
          {feePreview && selectedCourseObj && (
            <div className="rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/60 overflow-hidden">
              <div className="px-4 py-2.5 border-b border-indigo-200/80 dark:border-indigo-900/60 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <ReceiptText className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span className="font-bold text-indigo-950 dark:text-indigo-100">
                    Term Fee Breakdown — {selectedCourseObj.name}
                  </span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300">
                    {feePreview.source === "fee_structure"
                      ? "Official Fee Structure"
                      : feePreview.source === "catalog"
                        ? "Standard Course Fee"
                        : "Level Default"}
                  </span>
                </div>
                <span className="text-[11px] text-indigo-800/80 dark:text-indigo-300">
                  {selectedCenterObj?.shortName || centerId} · {selectedCourseObj.level} · {selectedCourseObj.examBody}
                </span>
              </div>
              <div className="px-4 py-2.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-1.5 text-xs">
                {feePreview.items.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between gap-2 py-0.5 border-b border-indigo-200/40 dark:border-indigo-900/40 last:border-b-0"
                  >
                    <span className="text-slate-700 dark:text-slate-200 truncate">
                      {item.name}
                    </span>
                    <span className="font-mono-code font-semibold text-slate-900 dark:text-white tabular-kes whitespace-nowrap">
                      {formatKsh(item.amount)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="px-4 py-2.5 bg-indigo-100/60 dark:bg-indigo-950/60 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-indigo-900 dark:text-indigo-200">
                  Automatically billed to the student ledger and visible in the Student Portal upon saving.
                </span>
                <span className="font-mono-code text-sm font-extrabold text-indigo-800 dark:text-indigo-200 tabular-kes">
                  Total Term Fee: {formatKsh(feePreview.total)}
                </span>
              </div>
            </div>
          )}
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Note: If Expected Gmail is left blank, the student must verify a personal <span className="font-mono-code">@gmail.com</span> incorporating their admission number (e.g.{" "}
            <span className="font-mono-code">
              {admPreview ? `${admPreview.parsed.admissionNo.toLowerCase().replace(/\//g, ".")}@gmail.com` : "ict.109.2025@gmail.com"}
            </span>
            ) for instant claiming. Mismatched emails are held for Registrar review.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
            >
              Save Pre-Approved Record
            </button>
          </div>
        </form>
      )}

      {/* CSV Bulk Roster Import Box */}
      {canCreate && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
                <Upload className="w-4 h-4 text-indigo-600" />
                <span>CSV Bulk Roster Import</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Columns: admissionNo, fullName, phone (2547XXXXXXXX), nationalId, email, centerId, programType, course, level, term, expectedGmail (optional)
              </p>
            </div>
            <label className="px-3.5 py-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 rounded-lg cursor-pointer">
              Choose CSV File
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>

          <textarea
            rows={4}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder="Paste CSV rows here or upload a .csv file above..."
            className="w-full p-3 text-xs font-mono-code bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
          />

          {importFeedback && (
            <div
              className={`p-3 rounded-lg border text-xs font-semibold ${
                importFeedback.ok
                  ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300"
                  : "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300"
              }`}
            >
              {importFeedback.text}
            </div>
          )}

          {parsedRows.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-200 tabular-kes">
                  Validation Preview: {parsedRows.filter((r) => r.valid).length} valid /{" "}
                  {parsedRows.length} row(s)
                </span>
                <button
                  type="button"
                  disabled={parsedRows.filter((r) => r.valid).length === 0}
                  onClick={() => void handleCommitBatch()}
                  className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-50 cursor-pointer"
                >
                  Commit Pre-Registered Rows to Firestore
                </button>
              </div>
              <div className="max-h-48 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {parsedRows.map((row) => (
                  <div
                    key={row.rowNum}
                    className="px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <span className="font-mono-code">
                      Row {row.rowNum}:{" "}
                      {row.data ? `${row.data.admissionNo} — ${row.data.fullName}` : "Invalid"}
                    </span>
                    <span
                      className={
                        row.valid
                          ? "font-semibold text-emerald-600"
                          : "font-semibold text-rose-600"
                      }
                    >
                      {row.valid ? "Valid" : row.error}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Active Student Roster Table */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Pre-Approved Trainee Roster ({visibleStudents.length})
          </h2>
          {rosterFeedback && (
            <span
              className={`text-xs font-semibold ${
                rosterFeedback.ok
                  ? "text-emerald-700 dark:text-emerald-400"
                  : "text-rose-600 dark:text-rose-400"
              }`}
            >
              {rosterFeedback.text}
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <th className="py-3 px-4">Admission No</th>
                <th className="py-3 px-3">Trainee &amp; Gmail</th>
                <th className="py-3 px-3">Phone</th>
                <th className="py-3 px-3">Center</th>
                <th className="py-3 px-3">Course &amp; Year</th>
                <th className="py-3 px-3 text-right">Term Fee / Bal</th>
                <th className="py-3 px-4">Claim Status</th>
              </tr>
            </thead>
            <tbody>
              {visibleStudents.map((stu) => {
                const fin = getStudentBalance(stu.admissionNo);
                const needsBilling = fin.totalBilled === 0;
                return (
                  <tr
                    key={stu.docId}
                    className="border-b border-slate-100 dark:border-slate-800 last:border-b-0"
                  >
                    <td className="py-3 px-4 font-mono-code font-bold text-indigo-700 dark:text-indigo-400 whitespace-nowrap">
                      {stu.admissionNo}
                      <p className="text-[11px] font-normal text-slate-500">
                        Dept {stu.departmentCode} · {stu.admissionYear}
                      </p>
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white">
                      {stu.fullName}
                      <p className="text-[11px] font-normal text-slate-500">
                        ID: {stu.nationalId || "—"}
                        {stu.expectedGmail ? ` · Expected: ${stu.expectedGmail}` : ""}
                      </p>
                    </td>
                    <td className="py-3 px-3 font-mono-code text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {stu.phone || "—"}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {centers.find((c) => c.id === stu.centerId)?.shortName ||
                        stu.centerId}
                    </td>
                    <td className="py-3 px-3 text-xs min-w-[230px]">
                      {editingAdm === stu.admissionNo ? (
                        (() => {
                          const draftCourseObj = courses.find((c) => c.name === draftCourse);
                          const draftFee = draftCourseObj
                            ? resolveCourseFeeAssessment(
                                draftCourseObj.name,
                                stu.centerId,
                                draftCourseObj.level,
                                feeStructures
                              )
                            : null;
                          return (
                            <div className="space-y-1.5">
                              <select
                                value={draftCourse}
                                onChange={(e) => setDraftCourse(e.target.value)}
                                className="w-full px-2 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-indigo-300 dark:border-indigo-700 rounded-md"
                              >
                                {courses.map((crs) => (
                                  <option key={crs.id} value={crs.name}>
                                    {crs.name}
                                  </option>
                                ))}
                              </select>
                              {draftFee && (
                                <p className="text-[11px] font-mono-code text-indigo-700 dark:text-indigo-300 tabular-kes">
                                  Term Fee: {formatKsh(draftFee.total)} ({draftFee.items.length} voteheads)
                                </p>
                              )}
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={savingCourse}
                                  onClick={() => void handleSaveCourse(stu)}
                                  className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                >
                                  <Check className="w-3 h-3" />
                                  {savingCourse ? "Saving..." : "Save"}
                                </button>
                                <button
                                  type="button"
                                  disabled={savingCourse}
                                  onClick={() => setEditingAdm(null)}
                                  className="px-2 py-1 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <X className="w-3 h-3" />
                                  Cancel
                                </button>
                              </div>
                            </div>
                          );
                        })()
                      ) : (
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-medium text-slate-800 dark:text-slate-200">
                              {stu.course}
                            </p>
                            <p className="text-slate-500">
                              {stu.level} · {stu.term}
                            </p>
                          </div>
                          {canCreate && canWriteCenter(stu.centerId) && (
                            <button
                              type="button"
                              onClick={() => handleStartEditCourse(stu)}
                              title="Assign or change course"
                              className="p-1.5 rounded-md text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 transition-colors cursor-pointer shrink-0"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right text-xs whitespace-nowrap">
                      {needsBilling ? (
                        canCreate ? (
                          <button
                            type="button"
                            disabled={billingAdm === stu.admissionNo}
                            onClick={() => void handleBillStudentFee(stu.admissionNo)}
                            className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            <ReceiptText className="w-3.5 h-3.5" />
                            <span>
                              {billingAdm === stu.admissionNo ? "Billing..." : "Bill Fee"}
                            </span>
                          </button>
                        ) : (
                          <span className="text-amber-700 dark:text-amber-400 font-semibold">
                            Unbilled
                          </span>
                        )
                      ) : (
                        <div className="tabular-kes">
                          <p className="font-bold text-slate-900 dark:text-white">
                            {formatKsh(fin.totalBilled)}
                          </p>
                          <p
                            className={
                              fin.currentBalance > 0
                                ? "text-[11px] text-rose-600 dark:text-rose-400"
                                : "text-[11px] text-emerald-600 dark:text-emerald-400"
                            }
                          >
                            Bal: {formatKsh(fin.currentBalance)}
                          </p>
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold whitespace-nowrap">
                      {stu.accountClaimed && stu.claimStatus === "claimed" ? (
                        <span className="text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                          <UserCheck className="w-3.5 h-3.5" />
                          Claimed
                        </span>
                      ) : stu.claimStatus === "pending_verification" ? (
                        <span className="text-amber-700 dark:text-amber-400 inline-flex items-center gap-1">
                          <Clock3 className="w-3.5 h-3.5" />
                          Pending Review
                        </span>
                      ) : (
                        <span className="text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                          <MailCheck className="w-3.5 h-3.5" />
                          Unclaimed
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {visibleStudents.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="py-10 text-center text-xs text-slate-500 dark:text-slate-400"
                  >
                    No trainees found in your live Firebase database for this branch/search filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
