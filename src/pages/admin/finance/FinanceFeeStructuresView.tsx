import React, { useState } from "react";
import { Copy } from "lucide-react";
import { FeeStructure, UserRole } from "../../../types/finance";
import { FeeStructureManager } from "../../../components/admin/FeeStructureManager";

interface FinanceFeeStructuresViewProps {
  role: UserRole;
  feeStructures: FeeStructure[];
  clearanceThreshold: number;
  onSaveFeeStructure: (structure: FeeStructure, isNew: boolean) => void;
  onUpdateClearanceThreshold: (newThreshold: number) => void;
}

export const FinanceFeeStructuresView: React.FC<FinanceFeeStructuresViewProps> = ({
  role,
  feeStructures,
  clearanceThreshold,
  onSaveFeeStructure,
  onUpdateClearanceThreshold,
}) => {
  const canEdit = role === "senior_bursar";
  const [cloneSourceId, setCloneSourceId] = useState(feeStructures[0]?.id || "");
  const [targetTerm, setTargetTerm] = useState("Term 3 2026");
  const [cloneBanner, setCloneBanner] = useState<string | null>(null);

  const handleCloneTermly = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    const source = feeStructures.find((f) => f.id === cloneSourceId);
    if (!source || !targetTerm.trim()) return;

    const cloned: FeeStructure = {
      ...source,
      id: `fs-clone-${Date.now()}`,
      termLabel: targetTerm.trim(),
      updatedAt: new Date().toISOString(),
      updatedBy: "Senior Bursar (Cloned)",
    };
    onSaveFeeStructure(cloned, true);
    setCloneBanner(
      `Cloned ${source.courseTitle} (${source.studentType}) into ${targetTerm.trim()} and logged to audit trail.`
    );
  };

  return (
    <div className="space-y-6">
      {canEdit && feeStructures.length > 0 && (
        <form
          onSubmit={handleCloneTermly}
          className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-wrap items-end justify-between gap-3"
        >
          <div className="flex-1 min-w-[220px]">
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Quick-Clone Existing Fee Schedule
            </label>
            <select
              value={cloneSourceId}
              onChange={(e) => setCloneSourceId(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
            >
              {feeStructures.map((fs) => (
                <option key={fs.id} value={fs.id}>
                  {fs.courseTitle} — {fs.termLabel} ({fs.studentType})
                </option>
              ))}
            </select>
          </div>
          <div className="w-44">
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              New Target Term
            </label>
            <input
              type="text"
              value={targetTerm}
              onChange={(e) => setTargetTerm(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg"
              required
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Clone Schedule</span>
          </button>
        </form>
      )}

      {cloneBanner && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2.5 text-xs font-medium text-emerald-900">
          {cloneBanner}
        </div>
      )}

      <FeeStructureManager
        role={role}
        feeStructures={feeStructures}
        clearanceThreshold={clearanceThreshold}
        onSaveFeeStructure={onSaveFeeStructure}
        onUpdateClearanceThreshold={onUpdateClearanceThreshold}
      />
    </div>
  );
};
