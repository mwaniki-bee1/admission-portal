import React, { useMemo, useState } from "react";
import { Award, Lock, Printer } from "lucide-react";
import { usePortalData } from "../../context/PortalDataContext";
import { formatKsh } from "../../data/seedData";

export const ExamCardsAdminPage: React.FC = () => {
  const {
    students,
    examCards,
    canAccessCenter,
    getStudentBalance,
    toggleExamCard,
  } = usePortalData();

  const [previewAdm, setPreviewAdm] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const rows = useMemo(() => {
    return students
      .filter((s) => canAccessCenter(s.centerId))
      .map((stu) => {
        const fin = getStudentBalance(stu.admissionNo);
        const card = examCards.find((e) => e.admissionNo === stu.admissionNo);
        const unitsOk = stu.registeredUnits.length > 0;
        const feeOk = fin.paidPct >= 75;
        return {
          stu,
          fin,
          unitsOk,
          feeOk,
          issued: card?.issued ?? false,
          overrideReason: card?.overrideReason,
        };
      });
  }, [students, examCards, canAccessCenter, getStudentBalance]);

  const previewRow = rows.find((r) => r.stu.admissionNo === previewAdm);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Academics &gt; Examination Cards
        </p>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
          KNEC / TVET CDACC / NITA Examination Cards
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Automatically verifies term unit registration and the 75% minimum fee clearance threshold before card issuance.
        </p>
      </div>

      {actionMsg && (
        <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
          {actionMsg}
        </div>
      )}

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <th className="py-3 px-4">Trainee</th>
                <th className="py-3 px-3">Registered Units</th>
                <th className="py-3 px-3 text-right">Fee Paid %</th>
                <th className="py-3 px-3 text-right">Balance</th>
                <th className="py-3 px-3">Eligibility</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const eligible = r.unitsOk && r.feeOk;
                return (
                  <tr
                    key={r.stu.docId}
                    className="border-b border-slate-100 dark:border-slate-800 last:border-b-0"
                  >
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {r.stu.fullName}
                      </p>
                      <p className="font-mono-code text-[11px] text-indigo-600 dark:text-indigo-400">
                        {r.stu.admissionNo} · {r.stu.examBody}
                      </p>
                    </td>
                    <td className="py-3 px-3 tabular-kes">
                      {r.stu.registeredUnits.length} unit(s)
                    </td>
                    <td className="py-3 px-3 text-right font-bold tabular-kes">
                      {r.fin.paidPct}%
                    </td>
                    <td className="py-3 px-3 text-right tabular-kes">
                      {formatKsh(r.fin.currentBalance)}
                    </td>
                    <td className="py-3 px-3 text-xs font-semibold">
                      {r.issued ? (
                        <span className="text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                          <Award className="w-3.5 h-3.5" />
                          Issued
                        </span>
                      ) : eligible ? (
                        <span className="text-indigo-600 dark:text-indigo-400">
                          Ready to Issue
                        </span>
                      ) : (
                        <span className="text-rose-600 dark:text-rose-400 inline-flex items-center gap-1">
                          <Lock className="w-3.5 h-3.5" />
                          {!r.feeOk ? "Fee Hold (<75%)" : "No Units"}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                      {r.issued ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setPreviewAdm(r.stu.admissionNo)}
                            className="px-2.5 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 rounded-lg cursor-pointer"
                          >
                            View Card
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              toggleExamCard(r.stu.admissionNo, false);
                              if (previewAdm === r.stu.admissionNo) setPreviewAdm(null);
                              setActionMsg(`Revoked examination card for ${r.stu.admissionNo}.`);
                            }}
                            className="px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                          >
                            Revoke
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            toggleExamCard(
                              r.stu.admissionNo,
                              true,
                              !eligible ? "Special Academic Override" : undefined
                            );
                            setActionMsg(
                              eligible
                                ? `Issued examination card for ${r.stu.admissionNo}.`
                                : `Issued override examination card for ${r.stu.admissionNo}.`
                            );
                          }}
                          className="px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
                        >
                          {eligible ? "Issue Exam Card" : "Override & Issue"}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 text-center text-xs text-slate-500 dark:text-slate-400"
                  >
                    No trainees found in your live Firebase database for this branch filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {previewRow && (
        <section className="print-only-sheet bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                KANGARU VOCATIONAL TRAINING CENTRE · OFFICIAL EXAMINATION CARD
              </p>
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">
                {previewRow.stu.fullName}
              </h2>
              <p className="text-xs font-mono-code text-slate-600 dark:text-slate-300">
                Admission No: {previewRow.stu.admissionNo} · {previewRow.stu.examBody}
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print px-3.5 py-2 text-xs font-bold text-white bg-indigo-600 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print Card</span>
            </button>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Cleared Units: <strong>{previewRow.stu.registeredUnits.join(", ")}</strong>
          </p>
        </section>
      )}
    </div>
  );
};
