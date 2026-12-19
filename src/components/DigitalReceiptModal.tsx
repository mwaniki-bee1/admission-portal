import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Printer, X, CheckCircle2 } from "lucide-react";
import { LedgerEntry, StudentAccount } from "../types/finance";
import { ALL_VOTEHEADS, formatKes } from "../data/mockTvetData";

interface DigitalReceiptModalProps {
  entry: LedgerEntry;
  student: StudentAccount;
  netBalanceAfter: number;
  onClose: () => void;
}

export const DigitalReceiptModal: React.FC<DigitalReceiptModalProps> = ({
  entry,
  student,
  netBalanceAfter,
  onClose,
}) => {
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null);

  useEffect(() => {
    const verificationPayload = JSON.stringify({
      inst: "KVTC-EMBU",
      serial: entry.serialNo,
      adm: student.admissionNumber,
      ref: entry.mpesaReceiptNumber || entry.externalReference || entry.serialNo,
      amtKes: entry.amount,
      date: entry.createdAt,
    });

    QRCode.toDataURL(verificationPayload, { width: 120, margin: 1 })
      .then((url) => setQrCodeUrl(url))
      .catch(() => setQrCodeUrl(null));
  }, [entry, student.admissionNumber]);

  const allocatedRows = ALL_VOTEHEADS.map((vh) => ({
    votehead: vh,
    amount: Number(entry.voteheadAllocations?.[vh] || 0),
  })).filter((r) => r.amount > 0);

  const refCode =
    entry.mpesaReceiptNumber || entry.externalReference || entry.serialNo;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-modal-title"
    >
      <div className="bg-white border border-[#E2E8F0] rounded-xl w-full max-w-2xl overflow-hidden shadow-xl print-only-sheet">
        {/* Modal Action Toolbar */}
        <div className="no-print flex items-center justify-between px-6 py-4 bg-[#F8FAFC] border-b border-[#E2E8F0]">
          <h2 id="receipt-modal-title" className="text-sm font-bold text-[#0F294A]">
            Official Digital Payment Receipt
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-[#0F294A] hover:bg-[#173B6B] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print A4 Receipt</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close receipt"
              className="p-2 text-slate-500 hover:text-slate-900 rounded-lg border border-[#E2E8F0] bg-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable A4 Receipt Body */}
        <div className="p-6 sm:p-8 space-y-6 bg-white">
          <div className="flex flex-col sm:flex-row justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
            <div>
              <p className="text-xs font-semibold text-[#15803D]">
                TVETA Reg: TVETA/PUBLIC/VTC/0085/2021
              </p>
              <h3 className="text-xl font-extrabold text-[#0F294A] mt-0.5">
                Kangaru Vocational Training Centre
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                Office of the Finance Officer · P.O. Box 1220–60100, Embu, Kenya
              </p>
            </div>

            <div className="sm:text-right">
              <p className="text-xs font-semibold text-slate-500">OFFICIAL RECEIPT</p>
              <p className="font-mono-code text-base font-bold text-[#0F294A] mt-0.5">
                {entry.serialNo}
              </p>
              <p className="text-xs text-slate-600 font-mono-code mt-1">
                {new Date(entry.createdAt).toLocaleString("en-KE", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </p>
            </div>
          </div>

          {/* Student & Transaction Metadata Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4">
            <div>
              <p className="text-xs text-slate-500">Received From (Student)</p>
              <p className="font-bold text-[#0F172A]">{student.fullName}</p>
              <p className="font-mono-code text-xs text-[#0F294A] mt-0.5">
                {student.admissionNumber}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Programme &amp; Cohort</p>
              <p className="font-semibold text-[#0F172A]">{student.courseTitle}</p>
              <p className="text-xs text-slate-600 mt-0.5">
                {student.knqfLevel} · {student.termLabel}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Payment Channel</p>
              <p className="font-semibold text-[#0F172A]">{entry.channel}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Transaction / M-Pesa Ref</p>
              <p className="font-mono-code font-bold text-[#15803D]">{refCode}</p>
            </div>
          </div>

          {/* Votehead Allocation Breakdown */}
          <div>
            <h4 className="text-xs font-bold text-slate-600 mb-2">
              Votehead Allocation Breakdown
            </h4>
            <table className="w-full text-left border-collapse text-sm border border-[#E2E8F0]">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-3">Votehead Account</th>
                  <th className="py-2.5 px-3 text-right">Amount Credited (KES)</th>
                </tr>
              </thead>
              <tbody>
                {allocatedRows.length > 0 ? (
                  allocatedRows.map((row) => (
                    <tr key={row.votehead} className="border-b border-[#E2E8F0] last:border-b-0">
                      <td className="py-2.5 px-3 text-[#0F172A]">{row.votehead}</td>
                      <td className="py-2.5 px-3 text-right font-semibold tabular-kes text-[#0F172A]">
                        KES {formatKes(row.amount)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td className="py-2.5 px-3 text-[#0F172A]">{entry.description}</td>
                    <td className="py-2.5 px-3 text-right font-semibold tabular-kes text-[#0F172A]">
                      KES {formatKes(entry.amount)}
                    </td>
                  </tr>
                )}
              </tbody>
              <tfoot>
                <tr className="bg-[#F8FAFC] border-t border-[#E2E8F0]">
                  <td className="py-3 px-3 font-bold text-[#0F294A]">Total Receipt Amount</td>
                  <td className="py-3 px-3 text-right font-extrabold tabular-kes text-[#15803D]">
                    KES {formatKes(entry.amount)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* QR Verification & Balance Summary */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-4 border-t border-[#E2E8F0]">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#15803D]">
                <CheckCircle2 className="w-4 h-4" />
                <span>Verified Immutable Ledger Entry</span>
              </div>
              <p className="text-xs text-slate-600">
                Current Fee Balance After Posting:{" "}
                <strong className="tabular-kes text-[#0F294A]">
                  KES {formatKes(netBalanceAfter)}
                </strong>
              </p>
              <p className="text-[11px] text-slate-500">
                Posted by {entry.createdByRole.replace("_", " ")} · Serial {entry.serialNo}
              </p>
            </div>

            <div className="flex items-center gap-3 self-end sm:self-auto">
              {qrCodeUrl && (
                <img
                  src={qrCodeUrl}
                  alt={`QR verification for ${entry.serialNo}`}
                  className="w-24 h-24 border border-[#E2E8F0] rounded p-1 bg-white"
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
