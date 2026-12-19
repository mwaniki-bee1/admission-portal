import React, { useState } from "react";
import { BedDouble, CheckCircle2, Lock } from "lucide-react";
import {
  HostelAllocationRequest,
  HostelRoomSlot,
  StaffAccount,
} from "../../../types/admin";

interface ServicesHostelAllocationViewProps {
  staff: StaffAccount;
  rooms: HostelRoomSlot[];
  requests: HostelAllocationRequest[];
  onAllocateBed: (
    requestId: string,
    roomId: string,
    bedNo: string
  ) => { ok: boolean; error?: string };
  onUpdateAllocationStatus: (
    requestId: string,
    status: "CHECKED_OUT"
  ) => void;
}

export const ServicesHostelAllocationView: React.FC<
  ServicesHostelAllocationViewProps
> = ({ staff, rooms, requests, onAllocateBed, onUpdateAllocationStatus }) => {
  const canAllocate = staff.permissions.includes("ALLOCATE_HOSTELS");
  const [blockFilter, setBlockFilter] = useState<string>("ALL");
  const [selectedRoomMap, setSelectedRoomMap] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const totalBeds = rooms.reduce((s, r) => s + r.capacity, 0);
  const occupiedBeds = rooms.reduce((s, r) => s + r.occupants.length, 0);
  const occupancyRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

  const visibleRooms = rooms.filter((r) =>
    blockFilter === "ALL" ? true : r.blockName === blockFilter
  );

  const handleAssign = (req: HostelAllocationRequest) => {
    setFeedback(null);
    const matchingRooms = rooms.filter(
      (r) => r.blockName === req.requestedBlock && r.occupants.length < r.capacity
    );
    const roomId = selectedRoomMap[req.id] || matchingRooms[0]?.id;
    const targetRoom = rooms.find((r) => r.id === roomId);
    if (!targetRoom) {
      setFeedback({ type: "error", text: "No available room bed in selected wing." });
      return;
    }
    const nextBedNo = `Bed ${targetRoom.occupants.length + 1}`;
    const res = onAllocateBed(req.id, targetRoom.id, nextBedNo);
    if (!res.ok) {
      setFeedback({ type: "error", text: res.error || "Bed allocation failed." });
      return;
    }
    setFeedback({
      type: "success",
      text: `Assigned ${req.admissionNumber} to ${targetRoom.roomCode} (${nextBedNo}).`,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0F294A]">
            Hostel &amp; Room Allocation Grid
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Monitor wing occupancy across Nyayo Block A, Kirinyaga Hall B, and Mt. Kenya Annex, verify boarding fees, and assign bed spaces.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {!canAllocate && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 bg-slate-100 border border-[#E2E8F0] rounded-lg px-3 py-2">
              <Lock className="w-3.5 h-3.5" />
              <span>Read-Only</span>
            </span>
          )}
          <select
            aria-label="Filter hostel block"
            value={blockFilter}
            onChange={(e) => setBlockFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-[#E2E8F0] rounded-lg font-medium"
          >
            <option value="ALL">All Hostel Blocks</option>
            <option value="Nyayo Block A (Male)">Nyayo Block A (Male)</option>
            <option value="Kirinyaga Hall B (Female)">Kirinyaga Hall B (Female)</option>
            <option value="Mt. Kenya Annex">Mt. Kenya Annex</option>
          </select>
        </div>
      </div>

      {/* Occupancy KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-500">Total Bed Capacity</p>
          <p className="text-2xl font-bold tabular-kes text-[#0F294A] mt-1">{totalBeds}</p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-500">Beds Occupied</p>
          <p className="text-2xl font-bold tabular-kes text-[#15803D] mt-1">
            {occupiedBeds} ({occupancyRate}%)
          </p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-500">Available Vacancies</p>
          <p className="text-2xl font-bold tabular-kes text-[#D97706] mt-1">
            {totalBeds - occupiedBeds}
          </p>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-lg px-4 py-3 text-xs font-medium border ${
            feedback.type === "error"
              ? "bg-red-50 border-red-200 text-red-900"
              : "bg-emerald-50 border-emerald-200 text-emerald-900"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Visual Room Occupancy Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {visibleRooms.map((room) => {
          const isFull = room.occupants.length >= room.capacity;
          return (
            <div
              key={room.id}
              className="bg-white border border-[#E2E8F0] rounded-xl p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono-code text-sm font-bold text-[#0F294A] inline-flex items-center gap-1.5">
                    <BedDouble className="w-4 h-4" />
                    <span>{room.roomCode}</span>
                  </p>
                  <p className="text-xs text-slate-500">
                    {room.blockName} · {room.floor}
                  </p>
                </div>
                <span
                  className={`text-xs font-bold tabular-kes ${
                    isFull ? "text-[#DC2626]" : "text-[#15803D]"
                  }`}
                >
                  {room.occupants.length}/{room.capacity} Beds
                </span>
              </div>

              <div className="space-y-1.5 text-xs border-t border-[#E2E8F0] pt-2.5">
                {Array.from({ length: room.capacity }).map((_, idx) => {
                  const occ = room.occupants[idx];
                  return (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 py-1 px-2 rounded bg-[#F8FAFC]"
                    >
                      <span className="font-mono-code text-[11px] text-slate-500">
                        Bed {idx + 1}
                      </span>
                      {occ ? (
                        <span className="font-medium text-[#0F172A] truncate">
                          {occ.studentName} ({occ.admissionNumber})
                        </span>
                      ) : (
                        <span className="text-[#15803D] font-semibold">Vacant</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </section>

      {/* Pending & Active Allocation Queue */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0]">
          <h2 className="text-sm font-bold text-[#0F294A]">
            Room Allocation &amp; Transfer Requests
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Trainee</th>
                <th className="py-3 px-3">Wing &amp; Preference</th>
                <th className="py-3 px-3">Boarding Fee</th>
                <th className="py-3 px-3">Room / Status</th>
                <th className="py-3 px-4 text-right">Allocation Action</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((req) => {
                const candidateRooms = rooms.filter(
                  (r) => r.blockName === req.requestedBlock && r.occupants.length < r.capacity
                );
                const selectedRoomId =
                  selectedRoomMap[req.id] || candidateRooms[0]?.id || "";
                return (
                  <tr key={req.id} className="border-b border-[#E2E8F0] last:border-b-0">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#0F172A]">{req.studentName}</p>
                      <p className="font-mono-code text-[11px] text-[#0F294A]">
                        {req.admissionNumber}
                      </p>
                    </td>
                    <td className="py-3 px-3 text-xs">
                      <p className="font-medium text-slate-800">{req.requestedBlock}</p>
                      <p className="text-slate-500">{req.roomPreference}</p>
                    </td>
                    <td className="py-3 px-3 text-xs font-semibold">
                      {req.boardingFeePaid ? (
                        <span className="text-[#15803D]">Paid / Verified</span>
                      ) : (
                        <span className="text-[#DC2626]">Fee Unpaid</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-xs">
                      {req.status === "ALLOCATED" ? (
                        <span className="inline-flex items-center gap-1 font-bold text-[#15803D]">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>
                            {req.assignedRoomCode} · {req.assignedBedNo}
                          </span>
                        </span>
                      ) : (
                        <span className="font-bold text-[#D97706]">{req.status}</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {canAllocate && req.status === "PENDING" ? (
                        <div className="inline-flex items-center gap-2">
                          <select
                            value={selectedRoomId}
                            onChange={(e) =>
                              setSelectedRoomMap((prev) => ({
                                ...prev,
                                [req.id]: e.target.value,
                              }))
                            }
                            className="px-2 py-1.5 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded"
                          >
                            {candidateRooms.length === 0 ? (
                              <option value="">No Vacancy</option>
                            ) : (
                              candidateRooms.map((rm) => (
                                <option key={rm.id} value={rm.id}>
                                  {rm.roomCode} ({rm.capacity - rm.occupants.length} free)
                                </option>
                              ))
                            )}
                          </select>
                          <button
                            type="button"
                            disabled={!selectedRoomId || !req.boardingFeePaid}
                            onClick={() => handleAssign(req)}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-md cursor-pointer disabled:opacity-40"
                          >
                            Assign Bed
                          </button>
                        </div>
                      ) : canAllocate && req.status === "ALLOCATED" ? (
                        <button
                          type="button"
                          onClick={() => onUpdateAllocationStatus(req.id, "CHECKED_OUT")}
                          className="px-3 py-1.5 text-xs font-semibold text-slate-600 border border-[#E2E8F0] hover:bg-slate-100 rounded-md cursor-pointer"
                        >
                          Check Out
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
