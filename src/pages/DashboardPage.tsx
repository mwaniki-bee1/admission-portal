import React, { useState, useRef, useEffect } from "react";
import { doc, updateDoc } from "firebase/firestore";
import {
  ArrowUpRight,
  Briefcase,
  CalendarCheck,
  Camera,
  Check,
  CreditCard,
  Pencil,
  Receipt,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { db } from "../firebase";
import {
  INSTITUTION_INFO,
  StudentProfile,
  formatExamBodyLabel,
  formatKes,
  isSafeImageDataUrl,
  normalizeKenyanPhone,
} from "../data/catalog";
import { INITIAL_COURSES } from "../data/seedData";
import { getEffectiveStudentBilling } from "../utils/feeCalculator";
import { VTC_ENTRANCE_IMAGE, resolveCourseBanner } from "../config/courseBanners";
import { PortalRoute } from "../types/routes";

interface DashboardPageProps {
  uid: string;
  student: StudentProfile;
  onNavigate: (route: PortalRoute) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ uid, student, onNavigate }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [idNumber, setIdNumber] = useState(student.idNumber || "");
  const [phone, setPhone] = useState(student.phone || "");
  const [gender, setGender] = useState(student.gender || "--");
  const [dob, setDob] = useState(student.dob || "");

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isEditing) {
      setIdNumber(student.idNumber && student.idNumber !== "--" ? student.idNumber : "");
      setPhone(student.phone && student.phone !== "--" ? student.phone : "");
      setGender(student.gender || "--");
      setDob(student.dob || "");
    }
  }, [student, isEditing]);

  const billing = getEffectiveStudentBilling(student, INITIAL_COURSES);
  const { billed, paid, balance } = billing;
  const courseBanner = resolveCourseBanner(student.programme);
  const examBodyLabel = formatExamBodyLabel(student.programme || "");
  const nextIntake = INSTITUTION_INFO.intakes.split(",")[0]?.trim() || "January";

  const fallbackAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(
    student.fullName || "Student"
  )}&background=cbd5e1&color=0f294a`;

  const avatarSrc = isSafeImageDataUrl(student.profilePicBase64)
    ? student.profilePicBase64
    : fallbackAvatar;

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setSaveFeedback(null);
    setSaveError(null);

    if (file.type !== "image/jpeg" && file.type !== "image/png") {
      setSaveError("Only JPEG and PNG images are allowed for profile photos.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setSaveError("Profile photo must be 5 MB or smaller.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => {
        setSaveError("The selected file could not be decoded as a valid image.");
      };
      img.onload = async () => {
        const canvas = document.createElement("canvas");
        const MAX_SIZE = 250;
        let width = img.width;
        let height = img.height;

        if (width > height && width > MAX_SIZE) {
          height *= MAX_SIZE / width;
          width = MAX_SIZE;
        } else if (height > MAX_SIZE) {
          width *= MAX_SIZE / height;
          height = MAX_SIZE;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, width, height);
        const compressedBase64 = canvas.toDataURL("image/jpeg", 0.8);

        if (!isSafeImageDataUrl(compressedBase64)) {
          setSaveError("Processed image exceeded safe size limits. Please choose a smaller photo.");
          return;
        }

        try {
          await updateDoc(doc(db, "students", uid), {
            profilePicBase64: compressedBase64,
          });
          setSaveFeedback("Profile photo updated.");
          setTimeout(() => setSaveFeedback(null), 3000);
        } catch {
          setSaveError("Failed to upload profile photo.");
        }
      };
      if (typeof event.target?.result === "string") {
        img.src = event.target.result;
      }
    };
    reader.readAsDataURL(file);
  };

  const handleToggleEdit = async () => {
    setSaveError(null);
    if (!isEditing) {
      setIsEditing(true);
      setSaveFeedback(null);
      return;
    }

    const cleanId = idNumber.trim();
    const cleanPhone = phone.trim();
    const allowedGenders = ["--", "Male", "Female", "Other"];

    if (cleanId && !/^[A-Za-z0-9-]{4,20}$/.test(cleanId)) {
      setSaveError("National ID / Birth Cert No must be 4–20 alphanumeric characters.");
      return;
    }
    if (cleanPhone && !normalizeKenyanPhone(cleanPhone)) {
      setSaveError("Enter a valid Kenyan phone number (e.g., 0712345678).");
      return;
    }
    if (!allowedGenders.includes(gender)) {
      setSaveError("Select a valid gender option.");
      return;
    }

    setSaving(true);
    try {
      await updateDoc(doc(db, "students", uid), {
        idNumber: cleanId || "--",
        phone: cleanPhone ? normalizeKenyanPhone(cleanPhone) || cleanPhone : "--",
        gender: gender || "--",
        dob: dob || "",
      });
      setIsEditing(false);
      setSaveFeedback("Personal details saved.");
      setTimeout(() => setSaveFeedback(null), 3000);
    } catch {
      setSaveError("Failed to save profile changes.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 sm:space-y-7">
      {/* 1. Hero Welcome Banner (3-Part Horizontal Neumorphic Card) */}
      <section className="neu-card p-5 sm:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-[200px_1fr_256px] gap-5 sm:gap-6 items-center">
          {/* Left: Kangaru VTC Entrance Photo */}
          <div className="neu-photo-frame overflow-hidden">
            <img
              src={VTC_ENTRANCE_IMAGE}
              alt="Kangaru Vocational Training Centre entrance"
              className="w-full h-44 sm:h-40 lg:h-[152px] object-cover rounded-[13px] block"
            />
          </div>

          {/* Center: Greeting, Student Identity, Avatar Upload & Quick Actions */}
          <div className="flex flex-col items-center lg:items-start text-center lg:text-left min-w-0">
            <div className="flex flex-col sm:flex-row items-center gap-4 min-w-0 w-full justify-center lg:justify-start">
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Click to update profile photo"
                  className="w-16 h-16 rounded-full p-1 neu-inset overflow-hidden block cursor-pointer"
                >
                  <img
                    src={avatarSrc}
                    alt={student.fullName || "Student"}
                    referrerPolicy="no-referrer"
                    className="w-full h-full rounded-full object-cover"
                  />
                  <span className="sr-only">Upload profile picture</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Change profile photo"
                  className="neu-btn w-7 h-7 flex items-center justify-center absolute -bottom-1 -right-1 text-[#0f294a] cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/jpg"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </div>

              <div className="min-w-0 flex-1">
                <h1 className="text-xl sm:text-2xl font-extrabold text-[#0f294a] tracking-tight leading-snug break-words">
                  Welcome back, {student.fullName || "Student"}!
                </h1>
                <p className="mt-1 text-sm text-[#475569] font-medium leading-relaxed">
                  <span>{student.programme || "Programme Not Set"}</span>
                  <span className="mx-2 text-[#94a3b8]" aria-hidden="true">
                    |
                  </span>
                  <span className="whitespace-nowrap">
                    Admission:{" "}
                    <strong className="font-tabular text-[#0f294a] font-bold">
                      {student.admissionNumber || "--"}
                    </strong>
                  </span>
                </p>
                <p className="mt-1 text-xs font-semibold text-[#15803d]">
                  {student.currentStage || "Term 1"}
                  {student.studyMode ? ` · ${student.studyMode}` : ""}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center lg:justify-start gap-3">
              <button
                type="button"
                onClick={() => onNavigate("registration")}
                className="neu-btn px-4 py-2.5 text-sm font-semibold text-[#0f294a] inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <CalendarCheck className="w-4 h-4 text-[#1e3a8a]" />
                <span>Term Registration</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate("exam-cards")}
                className="neu-btn px-4 py-2.5 text-sm font-semibold text-[#15803d] inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Receipt className="w-4 h-4 text-[#15803d]" />
                <span>Exam Card</span>
              </button>
            </div>
          </div>

          {/* Right: Dynamic Course-Specific Workshop Image Card */}
          <div className="neu-photo-frame overflow-hidden">
            <div className="relative rounded-[13px] overflow-hidden">
              <img
                src={courseBanner.image}
                alt={courseBanner.alt}
                className="w-full h-44 sm:h-40 lg:h-[152px] object-cover block"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0f294a]/85 via-[#0f294a]/25 to-transparent" />
              <div className="absolute bottom-2.5 left-3 right-3 text-left">
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/90 text-[#0f294a] text-[10px] font-bold uppercase tracking-wider shadow-sm">
                  {courseBanner.badge}
                </span>
                <p className="mt-1 text-xs font-semibold text-white leading-tight line-clamp-2 drop-shadow-sm">
                  {courseBanner.department}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Financial Summary Cards (3-Column Grid) */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        {/* Card 1: Total Billed */}
        <div className="neu-card p-6 flex flex-col justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#56637a]">
              Total Billed
            </p>
            <p className="mt-2 text-2xl sm:text-[26px] font-extrabold text-[#0f294a] font-tabular">
              Ksh. {formatKes(billed)}
            </p>
          </div>
          <div className="pt-1">
            <button
              type="button"
              onClick={() => onNavigate("fee-structure")}
              className="text-xs font-semibold text-[#1e3a8a] hover:text-[#0f294a] inline-flex items-center gap-1 cursor-pointer group"
            >
              <span>
                {billing.isEstimated ? "Course fee · View breakdown" : "View fee breakdown"}
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </button>
          </div>
        </div>

        {/* Card 2: Total Paid (Pay via M-Pesa) */}
        <div className="neu-card p-6 flex flex-col justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#56637a]">
              Total Paid (Pay via M-Pesa)
            </p>
            <p className="mt-2 text-2xl sm:text-[26px] font-extrabold text-[#007a3d] font-tabular">
              Ksh. {formatKes(paid)}
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={() => onNavigate("fee-payment")}
              className="neu-btn px-4 py-2 text-xs font-bold text-[#007a3d] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Pay via M-Pesa</span>
            </button>
          </div>
        </div>

        {/* Card 3: Current Balance */}
        <div className="neu-card p-6 flex flex-col justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#56637a]">
              Current Balance
            </p>
            <p
              className={`mt-2 text-2xl sm:text-[26px] font-extrabold font-tabular ${
                balance <= 0 ? "text-[#007a3d]" : "text-[#c81e1e]"
              }`}
            >
              Ksh. {formatKes(balance)}
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={() => onNavigate("fee-payment")}
              className="neu-btn px-4 py-2 text-xs font-bold text-[#0f294a] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowUpRight className="w-3.5 h-3.5 text-[#1e3a8a]" />
              <span>Make Payment</span>
            </button>
          </div>
        </div>
      </section>

      {/* 3. Lower Grid (Asymmetric 2-Column Layout: ~65% / ~35%) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Personal Information Card */}
        <div className="lg:col-span-8 neu-card p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 mb-6 border-b border-[#cbd5e1]/80">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-[#0f294a]">
                Personal Information
              </h2>
              {saveFeedback && (
                <p className="text-xs font-semibold text-[#007a3d] mt-1">{saveFeedback}</p>
              )}
              {saveError && (
                <p className="text-xs font-semibold text-[#c81e1e] mt-1">{saveError}</p>
              )}
            </div>

            <button
              type="button"
              onClick={handleToggleEdit}
              disabled={saving}
              className={`neu-btn px-4 py-2.5 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer ${
                isEditing ? "text-[#007a3d]" : "text-[#0f294a]"
              }`}
            >
              {isEditing ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>{saving ? "Saving..." : "Save Changes"}</span>
                </>
              ) : (
                <>
                  <Pencil className="w-4 h-4" />
                  <span>Update Profile</span>
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#56637a] mb-1.5">
                Admission No
              </label>
              <input
                type="text"
                value={student.admissionNumber || "--"}
                disabled
                readOnly
                className="neu-input w-full py-2.5 px-3.5 text-sm font-semibold font-tabular opacity-80 cursor-not-allowed"
              />
            </div>

            <div>
              <label
                htmlFor="profileIdNo"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#56637a] mb-1.5"
              >
                National ID / Birth Cert No
              </label>
              <input
                id="profileIdNo"
                type="text"
                value={isEditing ? idNumber : idNumber || "--"}
                onChange={(e) => setIdNumber(e.target.value)}
                disabled={!isEditing}
                placeholder="Enter ID or Birth Cert No"
                className="neu-input w-full py-2.5 px-3.5 text-sm font-medium font-tabular"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#56637a] mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                value={student.fullName || "--"}
                disabled
                readOnly
                className="neu-input w-full py-2.5 px-3.5 text-sm font-semibold opacity-80 cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#56637a] mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                value={student.email || "--"}
                disabled
                readOnly
                className="neu-input w-full py-2.5 px-3.5 text-sm font-medium opacity-80 cursor-not-allowed"
              />
            </div>

            <div>
              <label
                htmlFor="profilePhone"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#56637a] mb-1.5"
              >
                Phone Number
              </label>
              <input
                id="profilePhone"
                type="tel"
                value={isEditing ? phone : phone || "--"}
                onChange={(e) => setPhone(e.target.value)}
                disabled={!isEditing}
                placeholder="07XX XXX XXX"
                className="neu-input w-full py-2.5 px-3.5 text-sm font-medium font-tabular"
              />
            </div>

            <div>
              <label
                htmlFor="profileGender"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#56637a] mb-1.5"
              >
                Gender
              </label>
              <select
                id="profileGender"
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                disabled={!isEditing}
                className="neu-input w-full py-2.5 px-3.5 text-sm font-medium"
              >
                <option value="--">--</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="profileDob"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#56637a] mb-1.5"
              >
                Date of Birth
              </label>
              <input
                id="profileDob"
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                disabled={!isEditing}
                className="neu-input w-full py-2.5 px-3.5 text-sm font-medium font-tabular"
              />
            </div>
          </div>
        </div>

        {/* Right: My Program & Practical Training Card */}
        <aside className="lg:col-span-4 neu-card p-6 space-y-5">
          <div className="pb-3 border-b border-[#cbd5e1]/80">
            <h2 className="text-lg font-bold text-[#0f294a]">
              My Program &amp; Practical Training
            </h2>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="neu-photo-frame shrink-0 p-1 rounded-[14px]">
              <img
                src={courseBanner.image}
                alt={courseBanner.alt}
                className="w-20 h-20 rounded-[10px] object-cover block"
              />
            </div>
            <div className="min-w-0 flex-1">
              <span className="inline-block px-2.5 py-0.5 rounded-full neu-inset text-[10px] font-bold uppercase tracking-wider text-[#1e3a8a]">
                {courseBanner.badge}
              </span>
              <h3 className="mt-1.5 text-sm font-bold text-[#0f294a] leading-snug">
                {student.programme || "Programme Not Set"}
              </h3>
              <p className="mt-1 text-xs font-medium text-[#56637a]">
                {examBodyLabel}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <div className="neu-inset p-3.5 flex items-start gap-3">
              <div className="neu-card-sm w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-[#1e3a8a]">
                <CalendarCheck className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#0f294a]">
                  Upcoming Practical Exam
                </p>
                <p className="text-xs text-[#475569] mt-0.5 leading-relaxed">
                  {student.currentStage || "Term 1"} Assessment · Next intake {nextIntake}
                </p>
              </div>
            </div>

            <div className="neu-inset p-3.5 flex items-start gap-3">
              <div className="neu-card-sm w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-[#0f294a]">
                <Wrench className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#0f294a]">
                  Workshop Lab Access
                </p>
                <p className="text-xs text-[#475569] mt-0.5 leading-relaxed">
                  {courseBanner.workshopLab}
                </p>
              </div>
            </div>

            <div className="neu-inset p-3.5 flex items-start gap-3">
              <div className="neu-card-sm w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-[#15803d]">
                <Briefcase className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#0f294a]">
                  Attachment Placement
                </p>
                <p className="text-xs text-[#475569] mt-0.5 leading-relaxed">
                  {courseBanner.attachmentTrack}
                </p>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[#cbd5e1]/80 flex items-center gap-2 text-[11px] font-semibold text-[#475569]">
            <ShieldCheck className="w-4 h-4 text-[#15803d] shrink-0" />
            <span>
              {INSTITUTION_INFO.accreditation} &bull; {INSTITUTION_INFO.shortName}
            </span>
          </div>
        </aside>
      </section>
    </div>
  );
};
