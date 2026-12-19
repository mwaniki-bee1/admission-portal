import React, { useMemo, useState } from "react";
import { AlertCircle, BedDouble, CheckCircle2, Trash2 } from "lucide-react";
import { usePortalData } from "../../context/PortalDataContext";

export const RoomBookingAdminPage: React.FC = () => {
  const {
    students,
    hostelRooms,
    activeCenterObj,
    assignHostelBed,
    removeHostelOccupant,
  } = usePortalData();

  const roomBookingDisabled =
    Boolean(activeCenterObj) &&
    !activeCenterObj!.allowedServices.includes("room_booking");

  const mainStudents = useMemo(
    () => students.filter((s) => s.centerId === "main_tvet"),
    [students]
  );

  const [selectedRoomId, setSelectedRoomId] = useState(hostelRooms[0]?.id || "");
  const [selectedAdm, setSelectedAdm] = useState(
    mainStudents[0]?.admissionNo || ""
  );
  const [bedLabel, setBedLabel] = useState("Bed 3");
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  if (roomBookingDisabled) {
    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Student Welfare &gt; Room Booking
          </p>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
            Hostel &amp; Room Booking
          </h1>
        </div>
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl p-6 text-sm text-amber-900 dark:text-amber-200">
          Hostel room allocation is disabled for{" "}
          <strong>{activeCenterObj?.name}</strong> because MCA Empowerment Centers operate as day-only satellite branches. Switch to{" "}
          <strong>Kangaru VTC Main Campus</strong> or <strong>All Centers</strong> to manage boarding hostels.
        </div>
      </div>
    );
  }

  const handleAssign = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const res = assignHostelBed(
      selectedRoomId,
      selectedAdm,
      bedLabel.trim() || "Bed 1"
    );
    if (!res.ok) {
      setFeedback({ ok: false, message: res.error || "Could not allocate bed." });
      return;
    }
    setFeedback({
      ok: true,
      message: `Allocated ${bedLabel} to ${selectedAdm}.`,
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Student Welfare &gt; Room Booking
        </p>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
          Main Campus Hostel &amp; Bed Allocation
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Manage boarding bed assignments across Main TVET hostels (day-only MCA Empowerment Centers are excluded automatically).
        </p>
      </div>

      {/* Assign Bed Form */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <BedDouble className="w-4 h-4 text-indigo-600" />
          <span>Allocate Hostel Bed</span>
        </h2>

        {feedback && (
          <div
            className={`p-3 rounded-lg border text-xs font-medium flex items-center gap-2 ${
              feedback.ok
                ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300"
                : "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300"
            }`}
          >
            {feedback.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        <form
          onSubmit={handleAssign}
          className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Main Campus Trainee
            </label>
            <select
              value={selectedAdm}
              onChange={(e) => setSelectedAdm(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
            >
              {mainStudents.map((s) => (
                <option key={s.docId} value={s.admissionNo}>
                  {s.admissionNo} — {s.fullName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Hostel Room
            </label>
            <select
              value={selectedRoomId}
              onChange={(e) => setSelectedRoomId(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
            >
              {hostelRooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.blockName} · {r.roomNumber} ({r.occupants.length}/{r.capacity})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Bed Label
            </label>
            <input
              type="text"
              value={bedLabel}
              onChange={(e) => setBedLabel(e.target.value)}
              placeholder="Bed 3"
              className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
          </div>
          <button
            type="submit"
            className="py-2 px-4 text-xs sm:text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer"
          >
            Assign Bed
          </button>
        </form>
      </section>

      {/* Room Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {hostelRooms.map((room) => (
          <section
            key={room.id}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
          >
            <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                  {room.blockName}
                </p>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Room {room.roomNumber}
                </h3>
              </div>
              <span className="text-xs font-bold tabular-kes text-slate-600 dark:text-slate-300">
                {room.occupants.length} / {room.capacity} Occupied
              </span>
            </div>

            <div className="space-y-2">
              {room.occupants.map((occ) => (
                <div
                  key={occ.admissionNo}
                  className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {occ.studentName}
                    </p>
                    <p className="font-mono-code text-slate-500">
                      {occ.admissionNo} · {occ.bedLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeHostelOccupant(room.id, occ.admissionNo)}
                    className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer"
                    title="Vacate bed"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              {room.occupants.length === 0 && (
                <p className="text-xs text-slate-500 py-2">
                  No trainees currently assigned to this room.
                </p>
              )}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
};
