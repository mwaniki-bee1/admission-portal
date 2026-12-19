import React, { useState } from "react";
import { CalendarClock, Plus } from "lucide-react";
import { usePortalData } from "../../context/PortalDataContext";
import { IntakeEventRecord } from "../../types/portal";

export const EventsIntakesPage: React.FC = () => {
  const { intakeEvents, centers, activeCenterFilter, addIntakeEvent } =
    usePortalData();

  const [title, setTitle] = useState("");
  const [eventDate, setEventDate] = useState("2026-09-07");
  const [type, setType] =
    useState<IntakeEventRecord["type"]>("Intake Reporting");
  const [targetCount, setTargetCount] = useState(100);

  const visible = intakeEvents.filter(
    (e) =>
      activeCenterFilter === "all" ||
      e.centerId === "all" ||
      e.centerId === activeCenterFilter
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addIntakeEvent({
      title: title.trim(),
      centerId: activeCenterFilter,
      eventDate,
      type,
      targetCount: Number(targetCount) || 50,
      registeredCount: 0,
      status: "Upcoming",
    });
    setTitle("");
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Operations &gt; Events &amp; Intakes
        </p>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
          Events, Graduations &amp; Intake Drives
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Track registration deadlines, graduation ceremonies, and MCA empowerment center intakes.
        </p>
      </div>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {visible.map((ev) => {
          const pct = Math.min(
            100,
            Math.round((ev.registeredCount / Math.max(1, ev.targetCount)) * 100)
          );
          const centerName =
            ev.centerId === "all"
              ? "All Centers"
              : centers.find((c) => c.id === ev.centerId)?.shortName ||
                ev.centerId;
          return (
            <div
              key={ev.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-emerald-700 dark:text-emerald-400">
                  {ev.type}
                </span>
                <span className="text-slate-500">{centerName}</span>
              </div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {ev.title}
              </h2>
              <p className="text-xs font-mono-code text-slate-500 inline-flex items-center gap-1.5">
                <CalendarClock className="w-3.5 h-3.5" />
                <span>{ev.eventDate}</span>
                <span>·</span>
                <span>{ev.status}</span>
              </p>
              <div className="space-y-1">
                <div className="flex justify-between text-xs tabular-kes">
                  <span className="text-slate-500">Registered Capacity</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {ev.registeredCount} / {ev.targetCount} ({pct}%)
                  </span>
                </div>
                <div className="h-2 rounded bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 rounded"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </section>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4 inline-flex items-center gap-1.5">
          <Plus className="w-4 h-4 text-indigo-600" />
          <span>Schedule Institutional Event or Intake</span>
        </h2>
        <form
          onSubmit={handleAdd}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
        >
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Event Title"
            className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
          />
          <select
            value={type}
            onChange={(e) =>
              setType(e.target.value as IntakeEventRecord["type"])
            }
            className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
          >
            <option value="Intake Reporting">Intake Reporting</option>
            <option value="MCA Outreach">MCA Outreach</option>
            <option value="Registration Deadline">Registration Deadline</option>
            <option value="Graduation">Graduation</option>
          </select>
          <input
            type="date"
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
            className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
          />
          <input
            type="number"
            min={10}
            value={targetCount}
            onChange={(e) => setTargetCount(Number(e.target.value))}
            placeholder="Target Capacity"
            className="px-3 py-2 text-xs tabular-kes bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
          />
          <button
            type="submit"
            className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer"
          >
            Create Event
          </button>
        </form>
      </section>
    </div>
  );
};
