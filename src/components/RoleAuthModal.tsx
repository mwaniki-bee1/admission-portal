import React, { useState } from "react";
import { X, Lock, LogOut, UserCheck } from "lucide-react";
import { PortalActor, StudentAccount } from "../types/finance";
import { StaffAccount } from "../types/admin";
import {
  DEMO_STAFF_ACCOUNTS,
  STAFF_DESIGNATION_LABELS,
} from "../data/mockAdminOversightData";

interface RoleAuthModalProps {
  currentActor: PortalActor;
  currentStaff: StaffAccount | null;
  isLiveSession: boolean;
  students: StudentAccount[];
  activeStudentId: string;
  onSelectSandboxStudent: (studentId: string) => void;
  onSelectSandboxStaff: (staff: StaffAccount) => void;
  onExitSandboxToSignIn: () => void;
  onSignOutLive: () => void;
  onClose: () => void;
}

export const RoleAuthModal: React.FC<RoleAuthModalProps> = ({
  currentActor,
  currentStaff,
  isLiveSession,
  students,
  activeStudentId,
  onSelectSandboxStudent,
  onSelectSandboxStaff,
  onExitSandboxToSignIn,
  onSignOutLive,
  onClose,
}) => {
  const [selectedStudentId, setSelectedStudentId] = useState(activeStudentId);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="role-modal-title"
    >
      <div className="bg-white border border-[#E2E8F0] rounded-xl w-full max-w-3xl overflow-hidden shadow-xl my-8">
        <div className="flex items-center justify-between px-6 py-4 bg-[#0F294A] text-white">
          <div>
            <h2 id="role-modal-title" className="text-base font-bold">
              {isLiveSession
                ? "Verified Session & Role Lock"
                : "Offline Sandbox Account Switcher"}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Active User: {currentActor.name} (
              {currentStaff
                ? `${STAFF_DESIGNATION_LABELS[currentStaff.designation]} · ${currentStaff.pfNumber}`
                : "STUDENT"}
              )
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-slate-300 hover:text-white rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {isLiveSession ? (
            <div className="space-y-4">
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-2 text-xs text-emerald-950">
                <div className="flex items-center gap-2 font-bold text-[#15803D]">
                  <Lock className="w-4 h-4" />
                  <span>Role Switching Disabled on Live Authenticated Session</span>
                </div>
                <p>
                  You are signed in as <strong>{currentActor.email}</strong> with Firestore-verified role{" "}
                  <strong className="uppercase">{currentActor.role.replace("_", " ")}</strong>.
                  Role elevation or switching is strictly enforced by Firestore Security Rules.
                </p>
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 border border-[#E2E8F0] rounded-lg cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSignOutLive();
                    onClose();
                  }}
                  className="px-4 py-2 text-xs font-bold text-white bg-[#DC2626] hover:bg-red-700 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-3">
                <span>
                  <strong>Offline Demo Sandbox:</strong> Previewing sample local records only.
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onExitSandboxToSignIn();
                    onClose();
                  }}
                  className="px-3 py-1.5 text-xs font-bold text-white bg-[#0F294A] rounded-md shrink-0 cursor-pointer"
                >
                  Sign In to Live Portal
                </button>
              </div>

              {/* Switch to Student Persona */}
              <div className="p-4 border border-[#E2E8F0] rounded-xl space-y-2.5 bg-[#F8FAFC]">
                <label
                  htmlFor="demoStudentSelect"
                  className="block text-xs font-bold text-[#0F294A]"
                >
                  Preview Student Portal Account
                </label>
                <div className="flex flex-wrap gap-2">
                  <select
                    id="demoStudentSelect"
                    value={selectedStudentId}
                    onChange={(e) => setSelectedStudentId(e.target.value)}
                    className="flex-1 min-w-[220px] px-3 py-2 text-xs bg-white border border-[#E2E8F0] rounded-lg font-medium"
                  >
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.admissionNumber} — {s.fullName} ({s.knqfLevel})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSandboxStudent(selectedStudentId);
                      onClose();
                    }}
                    className="px-4 py-2 text-xs font-bold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg cursor-pointer"
                  >
                    Enter Student Portal
                  </button>
                </div>
              </div>

              {/* Switch Across Departmental Staff Accounts */}
              <div className="space-y-2.5">
                <p className="text-xs font-bold text-[#0F294A]">
                  Preview Staff &amp; Admin Designations
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {DEMO_STAFF_ACCOUNTS.map((staff) => {
                    const isActive = currentStaff?.uid === staff.uid;
                    return (
                      <button
                        key={staff.uid}
                        type="button"
                        onClick={() => {
                          onSelectSandboxStaff(staff);
                          onClose();
                        }}
                        className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                          isActive
                            ? "bg-slate-50 border-[#0F294A] ring-1 ring-[#0F294A]"
                            : "bg-white border-[#E2E8F0] hover:border-slate-400"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-[11px] font-bold text-[#15803D]">
                            {staff.department}
                          </span>
                          {isActive && (
                            <span className="text-[10px] font-bold text-[#0F294A]">ACTIVE</span>
                          )}
                        </div>
                        <p className="text-xs font-bold text-[#0F294A] mt-0.5 inline-flex items-center gap-1">
                          <UserCheck className="w-3.5 h-3.5 shrink-0" />
                          <span>{STAFF_DESIGNATION_LABELS[staff.designation]}</span>
                        </p>
                        <p className="text-xs text-slate-700 mt-0.5 truncate">{staff.fullName}</p>
                        <p className="text-[10px] font-mono-code text-slate-500 mt-1">
                          {staff.pfNumber}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
