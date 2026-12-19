import React, { useState } from "react";
import { Calendar, Plus } from "lucide-react";
import { usePortalData } from "../../context/PortalDataContext";
import { CalendarEventRecord } from "../../types/portal";

export const AcademicCalendarPage: React.FC = () => {
  const { calendarEvents, centers, activeCenterFilter, addCalendarEvent } =
    usePortalData();

  const [title, setTitle] = useState("");
  const [category, setCategory] =
    useState<CalendarEventRecord["category"]>("KNEC Window");
  const [startDate, setStartDate] = useState("2026-06-01");
  const [endDate, setEndDate] = useState("2026-06-15");
  const [notes, setNotes] = useState("");

  const visibleEvents = calendarEvents.filter(
    (e) =>
      activeCenterFilter === "all" ||
      e.centerId === "all" ||
      e.centerId === activeCenterFilter
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addCalendarEvent({
      title: title.trim(),
      category,
      startDate,
      endDate,
      centerId: activeCenterFilter,
      notes: notes.trim() || "Scheduled by Academic Registry.",
    });
    setTitle("");
    setNotes("");
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Operations &gt; Academic Calendar
        </p>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
          Academic Calendar &amp; Exam Windows
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Term dates, KNEC registration deadlines, and NITA practical assessment windows.
        </p>
      </div>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {visibleEvents.map((evt) => {
          const centerName =
            evt.centerId === "all"
              ? "All Centers"
              : centers.find((c) => c.id === evt.centerId)?.shortName ||
                evt.centerId;
          return (
            <div
              key={evt.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2.5"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-indigo-600 dark:text-indigo-400">
                  {evt.category}
                </span>
                <span className="text-slate-500">{centerName}</span>
              </div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {evt.title}
              </h2>
              <p className="text-xs font-mono-code text-slate-600 dark:text-slate-300 inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>
                  {evt.startDate} → {evt.endDate}
                </span>
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {evt.notes}
              </p>
            </div>
          );
        })}
      </section>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4 inline-flex items-center gap-1.5">
          <Plus className="w-4 h-4 text-indigo-600" />
          <span>Add Term or Examination Milestone</span>
        </h2>
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
        >
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Milestone Title"
            className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
          />
          <select
            value={category}
            onChange={(e) =>
              setCategory(e.target.value as CalendarEventRecord["category"])
            }
            className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
          >
            <option value="Term Dates">Term Dates</option>
            <option value="KNEC Window">KNEC Window</option>
            <option value="NITA Assessment">NITA Assessment</option>
            <option value="Fee Deadline">Fee Deadline</option>
          </select>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
          />
          <button
            type="submit"
            className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer"
          >
            Publish Date
          </button>
        </form>
      </section>
    </div>
  );
};
