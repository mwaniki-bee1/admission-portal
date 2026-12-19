import React, { useState, useRef, useEffect } from "react";
import { doc, updateDoc } from "firebase/firestore";
import { Camera, Check, Pencil, ArrowUpRight } from "lucide-react";
import { db } from "../firebase";
import {
  StudentProfile,
  formatKes,
  isSafeImageDataUrl,
  normalizeKenyanPhone,
} from "../data/catalog";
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

  const billed = Number(student.totalBilled) || 0;
  const paid = Number(student.totalPaid) || 0;
  const balance = billed - paid;

  const fallbackAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(
    student.fullName || "Student"
  )}&background=bec3cf&color=2d3553`;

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
    <div className="space-y-7">

      {/* 1. Profile Header Card */}
      <section className="neu-card p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6">
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Click to update profile photo"
            className="w-24 h-24 rounded-full p-1.5 neu-inset overflow-hidden block cursor-pointer group"
          >
            <img
              src={
                isSafeImageDataUrl(student.profilePicBase64)
                  ? student.profilePicBase64
                  : fallbackAvatar
              }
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
            className="neu-btn w-8 h-8 flex items-center justify-center absolute -bottom-1 -right-1 text-[#1e3a8a] cursor-pointer"
          >
            <Camera className="w-4 h-4" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/jpg"
            onChange={handleAvatarUpload}
            className="hidden"
          />
        </div>

        <div className="text-center sm:text-left flex-1 min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#2d3553] truncate">
            {student.fullName || "Student"}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center justify-center sm:justify-start gap-x-2.5 gap-y-1 text-sm text-[#565d7b] font-medium">
            <span className="font-tabular font-semibold text-[#1e3a8a]">
              {student.admissionNumber || "--"}
            </span>
            <span aria-hidden="true">·</span>
            <span>{student.programme || "Programme Not Set"}</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#007a3d] font-semibold">
              {student.currentStage || "Term 1"}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate("registration")}
            className="neu-btn px-4 py-2.5 text-sm font-semibold text-[#1e3a8a] whitespace-nowrap cursor-pointer"
          >
            Term Registration
          </button>
          <button
            type="button"
            onClick={() => onNavigate("exam-cards")}
            className="neu-btn px-4 py-2.5 text-sm font-semibold text-[#007a3d] whitespace-nowrap cursor-pointer"
          >
            Exam Card
          </button>
        </div>
      </section>

      {/* 2. Financial Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="neu-card p-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#565d7b] mb-2">
            Total Billed
          </p>
          <p className="text-2xl font-bold text-[#2d3553] font-tabular">
            Ksh. {formatKes(billed)}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate("fee-payment")}
          className="neu-card p-6 text-center cursor-pointer transition-transform hover:-translate-y-0.5 group"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-[#565d7b] mb-2 inline-flex items-center gap-1">
            <span>Total Paid (Pay via M-Pesa)</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#007a3d] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </p>
          <p className="text-2xl font-bold text-[#007a3d] font-tabular">
            Ksh. {formatKes(paid)}
          </p>
        </button>

        <div className="neu-card p-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#565d7b] mb-2">
            Current Balance
          </p>
          <p
            className={`text-2xl font-bold font-tabular ${
              balance <= 0 ? "text-[#007a3d]" : "text-[#c81e1e]"
            }`}
          >
            Ksh. {formatKes(balance)}
          </p>
        </div>
      </section>

      {/* 3. Personal Information */}
      <section className="neu-card p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 mb-6 border-b border-[#bec3cf]/60">
          <div>
            <h2 className="text-xl font-bold text-[#2d3553]">Personal Information</h2>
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
              isEditing ? "text-[#007a3d]" : "text-[#1e3a8a]"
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#565d7b] mb-1">
              Admission No
            </label>
            <input
              type="text"
              value={student.admissionNumber || "--"}
              disabled
              readOnly
              className="neu-input w-full py-2 px-3 text-sm font-semibold font-tabular opacity-80 cursor-not-allowed"
            />
          </div>

          <div>
            <label htmlFor="profileIdNo" className="block text-xs font-semibold uppercase tracking-wider text-[#565d7b] mb-1">
              National ID / Birth Cert No
            </label>
            <input
              id="profileIdNo"
              type="text"
              value={isEditing ? idNumber : idNumber || "--"}
              onChange={(e) => setIdNumber(e.target.value)}
              disabled={!isEditing}
              placeholder="Enter ID or Birth Cert No"
              className="neu-input w-full py-2 px-3 text-sm font-medium font-tabular"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#565d7b] mb-1">
              Full Name
            </label>
            <input
              type="text"
              value={student.fullName || "--"}
              disabled
              readOnly
              className="neu-input w-full py-2 px-3 text-sm font-semibold opacity-80 cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#565d7b] mb-1">
              Email Address
            </label>
            <input
              type="email"
              value={student.email || "--"}
              disabled
              readOnly
              className="neu-input w-full py-2 px-3 text-sm font-medium opacity-80 cursor-not-allowed"
            />
          </div>

          <div>
            <label htmlFor="profilePhone" className="block text-xs font-semibold uppercase tracking-wider text-[#565d7b] mb-1">
              Phone Number
            </label>
            <input
              id="profilePhone"
              type="tel"
              value={isEditing ? phone : phone || "--"}
              onChange={(e) => setPhone(e.target.value)}
              disabled={!isEditing}
              placeholder="07XX XXX XXX"
              className="neu-input w-full py-2 px-3 text-sm font-medium font-tabular"
            />
          </div>

          <div>
            <label htmlFor="profileGender" className="block text-xs font-semibold uppercase tracking-wider text-[#565d7b] mb-1">
              Gender
            </label>
            <select
              id="profileGender"
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              disabled={!isEditing}
              className="neu-input w-full py-2 px-3 text-sm font-medium"
            >
              <option value="--">--</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div>
            <label htmlFor="profileDob" className="block text-xs font-semibold uppercase tracking-wider text-[#565d7b] mb-1">
              Date of Birth
            </label>
            <input
              id="profileDob"
              type="date"
              value={dob}
              onChange={(e) => setDob(e.target.value)}
              disabled={!isEditing}
              className="neu-input w-full py-2 px-3 text-sm font-medium font-tabular"
            />
          </div>
        </div>
      </section>
    </div>
  );
};
