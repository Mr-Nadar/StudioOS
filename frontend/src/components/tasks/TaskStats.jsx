import { useEffect, useState } from "react";
import { AlertTriangle, Clock, CalendarClock, CheckCircle2, ListTodo } from "lucide-react";
import TaskService from "../../services/taskService";

const TILES = [
  { key: "open", label: "Open Tasks", icon: ListTodo, color: "blue", sub: (s) => `${s.total || 0} total` },
  { key: "overdue", label: "Overdue", icon: AlertTriangle, color: "red", sub: () => "Past deadline, not done" },
  { key: "dueToday", label: "Due Today", icon: Clock, color: "yellow", sub: () => "Needs attention" },
  { key: "dueThisWeek", label: "Due in 7 Days", icon: CalendarClock, color: "cyan", sub: () => "Upcoming deadlines" },
  { key: "completedThisWeek", label: "Done This Week", icon: CheckCircle2, color: "green", sub: () => "Last 7 days" },
];

const VALUE_COLOR = { blue: "#60a5fa", red: "#f87171", yellow: "#facc15", cyan: "#22d3ee", green: "#4ade80" };

/** Deadline KPI row. Re-fetches whenever `refreshKey` changes. */
export default function TaskStats({ types = null, refreshKey = 0 }) {
  const [stats, setStats] = useState({});
  const typeKey = types ? types.join(",") : "";

  useEffect(() => {
    TaskService.stats(typeKey ? { type: typeKey } : {})
      .then((r) => setStats(r.data || {}))
      .catch(() => {});
  }, [typeKey, refreshKey]);

  return (
    <div className="stats-grid">
      {TILES.map(({ key, label, icon: Icon, color, sub }) => (
        <div key={key} className={`stat-card ${color === "red" ? "yellow" : color}`}>
          <div className="stat-label">
            {label}
            <div className={`stat-icon ${color}`}><Icon size={16} /></div>
          </div>
          <div className="stat-value" style={{ color: VALUE_COLOR[color] }}>{stats[key] ?? 0}</div>
          <div className="stat-sub">{sub(stats)}</div>
        </div>
      ))}
    </div>
  );
}
