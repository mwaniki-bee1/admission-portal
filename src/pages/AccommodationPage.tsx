import React, { useState, useEffect } from "react";
import {
  collection,
  addDoc,
  query,
  orderBy,
  onSnapshot,
  doc,
  updateDoc,
  increment,
} from "firebase/firestore";
import { BedDouble, Wrench, CheckCircle2 } from "lucide-react";
import { db } from "../firebase";
import { StudentProfile, EXTRA_CHARGES, formatKes } from "../data/catalog";
import { PortalRoute } from "../types/routes";

interface AccommodationPageProps {
  uid: string;
  student: StudentProfile;
  mode: "room-booking" | "repair-requests";
  onNavigate: (route: PortalRoute) => void;
}

const HOSTEL_BLOCKS = [
  { id: "Nyayo Block A", label: "Nyayo Block A (Male Wing)", fee: 6500 },
  { id: "Kirinyaga Hall B", label: "Kirinyaga Hall B (Female Wing)", fee: 6500 },
  { id: "Mt. Kenya Annex", label: "Mt. Kenya Annex (Shared Twin)", fee: 6500 },
];

export const AccommodationPage: React.FC<AccommodationPageProps> = ({
  uid,
  student,
  mode,
  onNavigate,
}) => {
  const [hostelBlock, setHostelBlock] = useState(HOSTEL_BLOCKS[0].id);
  const [roomPreference, setRoomPreference] = useState("Ground Floor - Standard Bed");
  const [billHostelNow, setBillHostelNow] = useState(true);
  const [submittingBooking, setSubmittingBooking] = useState(false);

  const [repairLocation, setRepairLocation] = useState("");
  const [repairIssue, setRepairIssue] = useState("");
  const [repairUrgency, setRepairUrgency] = useState("Normal");
  const [submittingRepair, setSubmittingRepair] = useState(false);

  const [bookings, setBookings] = useState<
    Array<{ id: string; hostelBlock: string; roomPreference: string; term: string; status: string; createdAt: string }>
  >([]);
  const [repairs, setRepairs] = useState<
    Array<{ id: string; location: string; issue: string; urgency: string; status: string; createdAt: string }>
  >([]);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const bookingStorageKey = `kvtc_accommodation_${uid}`;
    const repairStorageKey = `kvtc_repairs_${uid}`;

    const qBookings = query(
      collection(db, "students", uid, "accommodation"),
      orderBy("createdAt", "desc")
    );
    const unsubBookings = onSnapshot(
      qBookings,
      (snap) => {
        const list: typeof bookings = [];
        snap.forEach((d) => {
          const data = d.data();
          list.push({
            id: d.id,
            hostelBlock: data.hostelBlock || "",
            roomPreference: data.roomPreference || "",
            term: data.term || "Term 1",
            status: data.status || "Booked",
            createdAt: data.createdAt || "",
          });
        });
        setBookings(list);
      },
      () => {
        try {
          const cached = localStorage.getItem(bookingStorageKey);
          if (cached) setBookings(JSON.parse(cached));
        } catch {
          setBookings([]);
        }
      }
    );

    const qRepairs = query(
      collection(db, "students", uid, "repairs"),
      orderBy("createdAt", "desc")
    );
    const unsubRepairs = onSnapshot(
      qRepairs,
      (snap) => {
        const list: typeof repairs = [];
        snap.forEach((d) => {
          const data = d.data();
          list.push({
            id: d.id,
            location: data.location || "",
            issue: data.issue || "",
            urgency: data.urgency || "Normal",
            status: data.status || "Submitted",
            createdAt: data.createdAt || "",
          });
        });
        setRepairs(list);
      },
      () => {
        try {
          const cached = localStorage.getItem(repairStorageKey);
          if (cached) setRepairs(JSON.parse(cached));
        } catch {
          setRepairs([]);
        }
      }
    );

    return () => {
      unsubBookings();
      unsubRepairs();
    };
  }, [uid]);

  const handleBookRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const selectedBlock = HOSTEL_BLOCKS.find((b) => b.id === hostelBlock);
    const allowedPrefs = [
      "Ground Floor - Standard Bed",
      "Upper Floor - Quiet Study Wing",
      "Accessible Ground Room",
    ];
    if (!selectedBlock || !allowedPrefs.includes(roomPreference)) {
      setFeedback("Please select a valid hostel wing and room preference.");
      return;
    }

    setSubmittingBooking(true);
    const nowIso = new Date().toISOString();
    const hostelFee = EXTRA_CHARGES["Hostel Accommodation (Per Term)"] || 6500;
    const entry = {
      id: `local-${Date.now()}`,
      hostelBlock: selectedBlock.id,
      roomPreference,
      term: student.currentStage || "Term 1",
      status: "Allocated",
      createdAt: nowIso,
    };

    try {
      await addDoc(collection(db, "students", uid, "accommodation"), {
        hostelBlock,
        roomPreference,
        term: student.currentStage || "Term 1",
        feeAmount: hostelFee,
        status: "Allocated",
        createdAt: nowIso,
      });

      if (billHostelNow) {
        await addDoc(collection(db, "students", uid, "transactions"), {
          date: nowIso,
          reference: `HST-${Date.now().toString().slice(-6)}`,
          description: `Hostel Booking - ${hostelBlock} (${student.currentStage || "Term 1"})`,
          category: "Hostel",
          type: "DEBIT",
          amount: hostelFee,
          status: "Billed",
        });
        await updateDoc(doc(db, "students", uid), {
          totalBilled: increment(hostelFee),
        });
      }

      setFeedback(`Room booked in ${hostelBlock}.`);
    } catch {
      const updated = [entry, ...bookings];
      setBookings(updated);
      try {
        localStorage.setItem(`kvtc_accommodation_${uid}`, JSON.stringify(updated));
      } catch {
        // ignore storage quota errors
      }
      setFeedback(`Room reservation saved locally for ${hostelBlock}.`);
    } finally {
      setSubmittingBooking(false);
    }
  };

  const handleSubmitRepair = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanLoc = repairLocation.trim();
    const cleanIssue = repairIssue.trim();
    if (cleanLoc.length < 2 || cleanLoc.length > 100) {
      setFeedback("Room location must be between 2 and 100 characters.");
      return;
    }
    if (cleanIssue.length < 5 || cleanIssue.length > 500) {
      setFeedback("Issue description must be between 5 and 500 characters.");
      return;
    }
    const urgency = repairUrgency === "Urgent" ? "Urgent" : "Normal";

    setFeedback(null);
    setSubmittingRepair(true);
    const nowIso = new Date().toISOString();
    const entry = {
      id: `local-${Date.now()}`,
      location: cleanLoc,
      issue: cleanIssue,
      urgency,
      status: "Submitted",
      createdAt: nowIso,
    };

    try {
      await addDoc(collection(db, "students", uid, "repairs"), {
        location: entry.location,
        issue: entry.issue,
        urgency: entry.urgency,
        status: "Submitted",
        createdAt: nowIso,
      });
      setRepairLocation("");
      setRepairIssue("");
      setFeedback("Maintenance ticket logged with Estate & Hostels Office.");
    } catch {
      const updated = [entry, ...repairs];
      setRepairs(updated);
      try {
        localStorage.setItem(`kvtc_repairs_${uid}`, JSON.stringify(updated));
      } catch {
        // ignore storage quota errors
      }
      setRepairLocation("");
      setRepairIssue("");
      setFeedback("Maintenance ticket saved locally.");
    } finally {
      setSubmittingRepair(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#2d3553]">
            {mode === "room-booking" ? "Hostel Room Booking" : "Hostel Repair Requests"}
          </h1>
          <p className="text-sm text-[#565d7b] mt-1">
            Reserve boarding accommodation or report maintenance issues in campus hostels.
          </p>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => onNavigate("room-booking")}
            className={`px-4 py-2.5 text-sm font-bold inline-flex items-center gap-2 cursor-pointer ${
              mode === "room-booking" ? "neu-btn-pressed text-[#1e3a8a]" : "neu-btn text-[#565d7b]"
            }`}
          >
            <BedDouble className="w-4 h-4" />
            <span>Room Booking</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate("repair-requests")}
            className={`px-4 py-2.5 text-sm font-bold inline-flex items-center gap-2 cursor-pointer ${
              mode === "repair-requests" ? "neu-btn-pressed text-[#1e3a8a]" : "neu-btn text-[#565d7b]"
            }`}
          >
            <Wrench className="w-4 h-4" />
            <span>Repair Requests</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {mode === "room-booking" ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-7">
          <section className="neu-card p-6 sm:p-8">
            <h2 className="text-lg font-bold text-[#1e3a8a] mb-4">Book a Hostel Bed Space</h2>
            <form onSubmit={handleBookRoom} className="space-y-4">
              <div>
                <label htmlFor="hostelBlock" className="block text-xs font-semibold text-[#565d7b] mb-1.5">
                  Select Hostel Wing
                </label>
                <select
                  id="hostelBlock"
                  value={hostelBlock}
                  onChange={(e) => setHostelBlock(e.target.value)}
                  className="neu-input w-full px-4 py-3 text-sm font-medium"
                >
                  {HOSTEL_BLOCKS.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.label} — Ksh. {formatKes(b.fee)}/Term
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="roomPref" className="block text-xs font-semibold text-[#565d7b] mb-1.5">
                  Room Preference
                </label>
                <select
                  id="roomPref"
                  value={roomPreference}
                  onChange={(e) => setRoomPreference(e.target.value)}
                  className="neu-input w-full px-4 py-3 text-sm font-medium"
                >
                  <option value="Ground Floor - Standard Bed">Ground Floor - Standard Bed</option>
                  <option value="Upper Floor - Quiet Study Wing">Upper Floor - Quiet Study Wing</option>
                  <option value="Accessible Ground Room">Accessible Ground Room</option>
                </select>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#2d3553] cursor-pointer">
                <input
                  type="checkbox"
                  checked={billHostelNow}
                  onChange={(e) => setBillHostelNow(e.target.checked)}
                  className="w-4 h-4 accent-[#007a3d]"
                />
                <span>Add Ksh. 6,500.00 hostel charge to my fee ledger</span>
              </label>

              <button
                type="submit"
                disabled={submittingBooking}
                className="w-full py-3.5 px-6 rounded-xl font-bold text-sm text-white bg-[#007a3d] hover:bg-[#006633] shadow-md cursor-pointer disabled:opacity-60"
              >
                {submittingBooking ? "Reserving Bed..." : "Confirm Room Reservation"}
              </button>
            </form>
          </section>

          <section className="neu-card p-6 sm:p-8">
            <h2 className="text-lg font-bold text-[#2d3553] mb-4">My Room Allocations</h2>
            {bookings.length === 0 ? (
              <p className="text-sm text-[#565d7b]">No hostel room reservations recorded yet.</p>
            ) : (
              <div className="space-y-3">
                {bookings.map((b) => (
                  <div key={b.id} className="neu-inset p-4 text-sm space-y-1">
                    <div className="flex justify-between font-bold text-[#1e3a8a]">
                      <span>{b.hostelBlock}</span>
                      <span className="text-[#007a3d]">{b.status}</span>
                    </div>
                    <p className="text-[#565d7b]">
                      {b.roomPreference} · {b.term}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-7">
          <section className="neu-card p-6 sm:p-8">
            <h2 className="text-lg font-bold text-[#1e3a8a] mb-4">Log Maintenance / Repair Request</h2>
            <form onSubmit={handleSubmitRepair} className="space-y-4">
              <div>
                <label htmlFor="repairLoc" className="block text-xs font-semibold text-[#565d7b] mb-1.5">
                  Hostel Block &amp; Room Number
                </label>
                <input
                  id="repairLoc"
                  type="text"
                  maxLength={100}
                  value={repairLocation}
                  onChange={(e) => setRepairLocation(e.target.value)}
                  placeholder="e.g., Nyayo Block A, Room 12"
                  className="neu-input w-full px-4 py-3 text-sm"
                  required
                />
              </div>

              <div>
                <label htmlFor="repairUrgency" className="block text-xs font-semibold text-[#565d7b] mb-1.5">
                  Urgency
                </label>
                <select
                  id="repairUrgency"
                  value={repairUrgency}
                  onChange={(e) => setRepairUrgency(e.target.value)}
                  className="neu-input w-full px-4 py-3 text-sm font-medium"
                >
                  <option value="Normal">Normal (3–5 Days)</option>
                  <option value="Urgent">Urgent (Electrical / Plumbing Leak)</option>
                </select>
              </div>

              <div>
                <label htmlFor="repairIssue" className="block text-xs font-semibold text-[#565d7b] mb-1.5">
                  Issue Description
                </label>
                <textarea
                  id="repairIssue"
                  rows={3}
                  maxLength={500}
                  value={repairIssue}
                  onChange={(e) => setRepairIssue(e.target.value)}
                  placeholder="Describe the faulty socket, lock, tap, or bed frame..."
                  className="neu-input w-full px-4 py-3 text-sm"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={submittingRepair}
                className="w-full py-3.5 px-6 rounded-xl font-bold text-sm text-white bg-[#1e3a8a] hover:bg-[#172554] shadow-md cursor-pointer disabled:opacity-60"
              >
                {submittingRepair ? "Submitting..." : "Submit Repair Ticket"}
              </button>
            </form>
          </section>

          <section className="neu-card p-6 sm:p-8">
            <h2 className="text-lg font-bold text-[#2d3553] mb-4">Submitted Repair Tickets</h2>
            {repairs.length === 0 ? (
              <p className="text-sm text-[#565d7b]">No repair requests submitted yet.</p>
            ) : (
              <div className="space-y-3">
                {repairs.map((r) => (
                  <div key={r.id} className="neu-inset p-4 text-sm space-y-1">
                    <div className="flex justify-between font-bold text-[#2d3553]">
                      <span>{r.location}</span>
                      <span className="text-[#d97706]">{r.status}</span>
                    </div>
                    <p className="text-[#565d7b]">{r.issue}</p>
                    <p className="text-xs text-[#565d7b]">Priority: {r.urgency}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
