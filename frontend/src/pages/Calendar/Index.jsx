import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, CalendarDays, Clock, MapPin, Sparkles } from "lucide-react";
import EventService from "../../services/eventService";

const STATUS_FILTERS = ["all", "Scheduled", "Completed", "Cancelled"];

function formatMonth(date) {
  return date.toLocaleString("en-US", { month: "long", year: "numeric" });
}

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function endOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

function toKey(date) {
  return date.toISOString().split("T")[0];
}

function parseEventDate(value) {
  return new Date(`${value}T00:00:00`);
}

export default function Calendar() {
  const [events, setEvents] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [filterStatus, setFilterStatus] = useState("all");

  useEffect(() => {
    fetchCalendar();
  }, [filterStatus]);

  const fetchCalendar = async () => {
    try {
      setLoading(true);
      const [eventsResponse, statsResponse] = await Promise.all([
        EventService.getAllEvents(200, 0, null, filterStatus !== "all" ? filterStatus : null, "eventDate", "ASC"),
        EventService.getEventStats(),
      ]);

      setEvents(eventsResponse.data?.data || []);
      setStats(statsResponse.data?.data || {});
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const eventMap = useMemo(() => {
    const map = new Map();
    events.forEach((event) => {
      const key = event.eventDate;
      if (!map.has(key)) {
        map.set(key, []);
      }
      map.get(key).push(event);
    });
    return map;
  }, [events]);

  const days = useMemo(() => {
    const start = startOfMonth(currentMonth);
    const end = endOfMonth(currentMonth);
    const cells = [];
    const leadingDays = start.getDay();
    const totalDays = end.getDate();

    for (let i = 0; i < leadingDays; i += 1) {
      cells.push(null);
    }

    for (let day = 1; day <= totalDays; day += 1) {
      cells.push(new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day));
    }

    return cells;
  }, [currentMonth]);

  const todayKey = toKey(new Date());
  const upcomingEvents = useMemo(() => {
    return [...events]
      .filter((event) => event.eventDate >= todayKey && event.status !== "Cancelled")
      .slice(0, 6);
  }, [events, todayKey]);

  const selectedMonthEventCount = eventMap.size;

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-gray-400">
        Loading calendar...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Calendar</h1>
          <p className="mt-2 text-gray-400">Track upcoming shoots and keep the schedule visible.</p>
        </div>

        <div className="flex flex-wrap gap-3">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none focus:border-blue-600"
          >
            {STATUS_FILTERS.map((status) => (
              <option key={status} value={status}>
                {status === "all" ? "All Status" : status}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2">
            <button
              type="button"
              onClick={() => setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1))}
              className="rounded-md p-2 text-gray-300 transition hover:bg-slate-700"
              aria-label="Previous month"
            >
              <ChevronLeft size={18} />
            </button>
            <span className="min-w-[150px] text-center font-medium text-white">{formatMonth(currentMonth)}</span>
            <button
              type="button"
              onClick={() => setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1))}
              className="rounded-md p-2 text-gray-300 transition hover:bg-slate-700"
              aria-label="Next month"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-red-400">{error}</div>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total Events", value: stats.totalEvents || 0, color: "blue", icon: CalendarDays },
          { label: "Scheduled", value: stats.scheduledEvents || 0, color: "cyan", icon: Clock },
          { label: "Upcoming", value: stats.upcomingEvents || 0, color: "green", icon: Sparkles },
          { label: "This View", value: selectedMonthEventCount, color: "yellow", icon: MapPin },
        ].map(({ label, value, color, icon: Icon }) => (
          <div key={label} className={`stat-card ${color}`}>
            <div className="stat-label">
              {label}
              <div className={`stat-icon ${color}`}><Icon size={14} /></div>
            </div>
            <div className="stat-value" style={{ color: { blue: "#60a5fa", cyan: "#22d3ee", green: "#4ade80", yellow: "#facc15" }[color] }}>
              {value}
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-8 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold">Month Grid</h2>
              <p className="text-sm text-gray-400">Events appear on the dates they are scheduled.</p>
            </div>
            <span className="text-sm text-gray-400">{events.length} loaded</span>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-xs uppercase tracking-wider text-gray-500">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
              <div key={day} className="py-2">{day}</div>
            ))}
          </div>

          <div className="mt-2 grid grid-cols-7 gap-2">
            {days.map((day, index) => {
              if (!day) {
                return <div key={`empty-${index}`} className="min-h-[104px] rounded-xl border border-dashed border-slate-800 bg-slate-950/40" />;
              }

              const key = toKey(day);
              const dayEvents = eventMap.get(key) || [];
              const isToday = key === todayKey;

              return (
                <div
                  key={key}
                  className={`min-h-[104px] rounded-xl border p-3 ${isToday ? "border-blue-500 bg-blue-500/10" : "border-slate-800 bg-slate-950/50"}`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-sm font-semibold ${isToday ? "text-blue-300" : "text-white"}`}>{day.getDate()}</span>
                    {dayEvents.length > 0 && <span className="rounded-full bg-slate-800 px-2 py-0.5 text-xs text-gray-300">{dayEvents.length}</span>}
                  </div>
                  <div className="mt-2 space-y-1">
                    {dayEvents.slice(0, 2).map((event) => (
                      <div key={event._id || event.id} className="rounded-md bg-slate-800/70 px-2 py-1 text-left text-xs text-gray-200">
                        <div className="font-medium text-white">{event.eventName}</div>
                        <div className="text-gray-400">{event.venue || "Venue pending"}</div>
                      </div>
                    ))}
                    {dayEvents.length > 2 && <div className="text-xs text-gray-500">+{dayEvents.length - 2} more</div>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <div className="mb-6 flex items-center gap-3">
              <CalendarDays size={18} className="text-blue-400" />
              <h2 className="text-xl font-semibold">Upcoming Shoots</h2>
            </div>
            <div className="space-y-3">
              {upcomingEvents.length > 0 ? (
                upcomingEvents.map((event) => (
                  <div key={event._id || event.id} className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-medium text-white">{event.eventName}</p>
                        <p className="text-sm text-gray-400">{event.eventType}</p>
                      </div>
                      <span className="text-sm font-semibold text-blue-400">{event.eventDate}</span>
                    </div>
                    <div className="mt-2 space-y-1 text-sm text-gray-400">
                      <p>{event.venue || "Venue not set"}</p>
                      <p>{event.assignedTeam || "Team not assigned"}</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950/60 p-4 text-center text-sm text-gray-400">No upcoming shoots.</div>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <div className="mb-6 flex items-center gap-3">
              <Sparkles size={18} className="text-purple-400" />
              <h2 className="text-xl font-semibold">Calendar Notes</h2>
            </div>
            <div className="space-y-3">
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-sm text-gray-400">
                This view is powered by the existing Events API and requires no extra backend module.
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-sm text-gray-400">
                Use event venue, team, and date to keep the schedule aligned before each shoot.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
