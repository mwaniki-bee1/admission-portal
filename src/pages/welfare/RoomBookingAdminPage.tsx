import React, { useEffect, useMemo, useState } from "react";
import { AlertCircle, BedDouble, CheckCircle2, Plus, Trash2 } from "lucide-react";
import { usePortalData } from "../../context/PortalDataContext";

export const RoomBookingAdminPage: React.FC = () => {
  const {
    students,
    hostelRooms,
    activeCenterObj,
    addHostelRoom,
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
  const [bedLabel, setBedLabel] = useState("Bed 1");
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  // Add Hostel Room state
  const [blockName, setBlockName] = useState("Nyayo Hostel Block A");
  const [roomNumber, setRoomNumber] = useState("");
  const [capacity, setCapacity] = useState("4");

  useEffect(() => {
    if (
      hostelRooms.length > 0 &&
      !hostelRooms.some((r) => r.id === selectedRoomId)
    ) {
      setSelectedRoomId(hostelRooms[0].id);
    } else if (hostelRooms.length === 0 && selectedRoomId !== "") {
      setSelectedRoomId("");
    }
  }, [hostelRooms, selectedRoomId]);

  useEffect(() => {
    if (
      mainStudents.length > 0 &&
      !mainStudents.some((s) => s.admissionNo === selectedAdm)
    ) {
      setSelectedAdm(mainStudents[0].admissionNo);
    } else if (mainStudents.length === 0 && selectedAdm !== "") {
      setSelectedAdm("");
    }
  }, [mainStudents, selectedAdm]);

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

  const handleAddRoom = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!blockName.trim() || !roomNumber.trim()) {
      setFeedback({
        ok: false,
        message: "Enter both hostel block name and room number.",
      });
      return;
    }
    const cap = Math.max(1, Math.min(20, Number(capacity) || 4));
    const res = addHostelRoom({
      blockName: blockName.trim(),
      roomNumber: roomNumber.trim().toUpperCase(),
      centerId: "main_tvet",
      capacity: cap,
    });
    if (!res.ok) {
      setFeedback({ ok: false, message: res.error || "Could not add room." });
      return;
    }
    setFeedback({
      ok: true,
      message: `Added ${blockName.trim()} Room ${roomNumber.trim().toUpperCase()} (${cap} beds).`,
    });
    setRoomNumber("");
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
              disabled={mainStudents.length === 0}
              value={selectedAdm}
              onChange={(e) => setSelectedAdm(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg disabled:opacity-60"
            >
              {mainStudents.length === 0 && (
                <option value="">No Main Campus trainees yet</option>
              )}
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
              disabled={hostelRooms.length === 0}
              value={selectedRoomId}
              onChange={(e) => setSelectedRoomId(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg disabled:opacity-60"
            >
              {hostelRooms.length === 0 && (
                <option value="">No hostel rooms added yet</option>
              )}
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
            disabled={mainStudents.length === 0 || hostelRooms.length === 0}
            className="py-2 px-4 text-xs sm:text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg cursor-pointer"
          >
            Assign Bed
          </button>
        </form>
      </section>

      {/* Add Hostel Room Form */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
          <Plus className="w-4 h-4 text-emerald-600" />
          <span>Add Hostel Room</span>
        </h2>
        <form
          onSubmit={handleAddRoom}
          className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Hostel Block
            </label>
            <input
              type="text"
              required
              value={blockName}
              onChange={(e) => setBlockName(e.target.value)}
              placeholder="Nyayo Hostel Block A"
              className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Room Number
            </label>
            <input
              type="text"
              required
              value={roomNumber}
              onChange={(e) => setRoomNumber(e.target.value)}
              placeholder="A-104"
              className="w-full px-3 py-2 text-xs sm:text-sm font-mono-code bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Bed Capacity
            </label>
            <input
              type="number"
              min="1"
              max="20"
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm tabular-kes bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
          </div>
          <button
            type="submit"
            className="py-2 px-4 text-xs sm:text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
          >
            Add Room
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
        {hostelRooms.length === 0 && (
          <div className="md:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-xs text-slate-500 dark:text-slate-400">
            No hostel rooms created yet. Use the "Add Hostel Room" form above to add boarding rooms.
          </div>
        )}
      </div>
    </div>
  );
};
