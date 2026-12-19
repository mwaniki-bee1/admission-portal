import React, { useState } from "react";
import { Building2, Plus } from "lucide-react";
import { usePortalData } from "../../context/PortalDataContext";
import { CenterServiceKey } from "../../types/portal";

const SERVICE_LABELS: Array<{ key: CenterServiceKey; label: string }> = [
  { key: "nita_short_courses", label: "NITA Short Courses" },
  { key: "knec_diploma", label: "KNEC / CDACC Full-Time" },
  { key: "mpesa_stk", label: "M-Pesa Daraja STK" },
  { key: "room_booking", label: "Hostel Room Booking" },
  { key: "hostel_catering", label: "Boarding & Catering" },
];

export const EmpowermentCentersPage: React.FC = () => {
  const { centers, students, toggleCenterService, addCenter } = usePortalData();
  const [name, setName] = useState("");
  const [ward, setWard] = useState("");
  const [coordName, setCoordName] = useState("");
  const [coordPhone, setCoordPhone] = useState("2547");

  const handleAddCenter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !ward.trim()) return;
    const slug = `cec_${name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .slice(0, 14)}`;

    addCenter({
      id: slug,
      name: name.trim(),
      shortName: `${name.trim().split(" ")[0]} CEC`,
      type: "empowerment",
      location: ward.trim(),
      wardOrSubCounty: ward.trim(),
      coordinatorName: coordName.trim() || "Assigned Coordinator",
      coordinatorPhone: coordPhone.trim(),
      allowedServices: ["nita_short_courses", "mpesa_stk"],
    });
    setName("");
    setWard("");
    setCoordName("");
    setCoordPhone("2547");
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Home &gt; Empowerment Centers
        </p>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
          Main TVET &amp; MCA Empowerment Centers
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Configure branch service scopes. Disabling Hostel Room Booking hides boarding menus for day-only empowerment centers.
        </p>
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {centers.map((center) => {
          const enrolled = students.filter((s) => s.centerId === center.id).length;
          return (
            <div
              key={center.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-mono-code text-indigo-600 dark:text-indigo-400 font-semibold">
                    {center.id} · {center.type === "main" ? "MAIN CAMPUS" : "MCA EMPOWERMENT"}
                  </p>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                    {center.name}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {center.location} · {center.wardOrSubCounty}
                  </p>
                </div>
                <Building2 className="w-5 h-5 text-slate-400 shrink-0" />
              </div>

              <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1 border-t border-b border-slate-100 dark:border-slate-800 py-3">
                <p>
                  Coordinator: <strong>{center.coordinatorName}</strong>
                </p>
                <p className="font-mono-code">Phone: {center.coordinatorPhone}</p>
                <p className="tabular-kes">
                  Enrolled Trainees: <strong>{enrolled}</strong>
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Enabled Portal Services
                </p>
                <div className="space-y-1.5">
                  {SERVICE_LABELS.map((svc) => {
                    const enabled = center.allowedServices.includes(svc.key);
                    return (
                      <label
                        key={svc.key}
                        className="flex items-center justify-between text-xs cursor-pointer py-1"
                      >
                        <span className="text-slate-700 dark:text-slate-300">
                          {svc.label}
                        </span>
                        <input
                          type="checkbox"
                          checked={enabled}
                          onChange={() => toggleCenterService(center.id, svc.key)}
                          className="w-4 h-4 accent-indigo-600 cursor-pointer"
                        />
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Register New MCA Empowerment Center */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4 inline-flex items-center gap-1.5">
          <Plus className="w-4 h-4 text-indigo-600" />
          <span>Register New MCA Empowerment Center</span>
        </h2>
        <form
          onSubmit={handleAddCenter}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
        >
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Center Name (e.g. Kirimari MCA Center)"
            className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
          />
          <input
            type="text"
            required
            value={ward}
            onChange={(e) => setWard(e.target.value)}
            placeholder="Ward / Location"
            className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
          />
          <input
            type="text"
            value={coordName}
            onChange={(e) => setCoordName(e.target.value)}
            placeholder="Coordinator Full Name"
            className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
          />
          <input
            type="text"
            value={coordPhone}
            onChange={(e) => setCoordPhone(e.target.value)}
            placeholder="2547XXXXXXXX"
            className="px-3 py-2 text-xs font-mono-code bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
          />
          <button
            type="submit"
            className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer"
          >
            Add Branch Center
          </button>
        </form>
      </section>
    </div>
  );
};
