import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Plus, Search, Edit2, Trash2, User, FolderOpen, Clock, LayoutGrid, List, ClipboardList,
} from "lucide-react";
import TaskService, { TASK_TYPES, TASK_STATUSES, PRIORITIES } from "../../services/taskService";
import TeamService from "../../services/teamService";
import ProjectService from "../../services/projectService";
import TaskFormModal from "./TaskFormModal";
import { deadlineInfo, errorMessage, formatDate } from "../../utils/format";

const PRIORITY_BADGE = {
  Urgent: "badge badge-red",
  High: "badge badge-yellow",
  Medium: "badge badge-blue",
  Low: "badge badge-gray",
};

const STATUS_BADGE = {
  "To Do": "badge badge-gray",
  "In Progress": "badge badge-blue",
  Review: "badge badge-purple",
  Done: "badge badge-green",
};

export function DueLabel({ task }) {
  const info = deadlineInfo(task.dueDate, task.status);
  return (
    <span className={`due ${info.tone}`} title={`Deadline: ${formatDate(task.dueDate)}`}>
      <Clock size={12} /> {info.label}
    </span>
  );
}

/**
 * Task board with filters, kanban/list views, drag-and-drop status changes and a create/edit modal.
 * - `projectId`: only tasks for this project (project select hidden in form)
 * - `types`: only these task types (also limits the form's type list)
 * - `onChange`: called after any change so parents can refresh stats
 */
export default function TaskBoard({ projectId = null, types = null, onChange, emptyHint }) {
  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [view, setView] = useState("board");
  const [filters, setFilters] = useState({ q: "", assignedTo: "all", type: "all", priority: "all", due: "all" });
  const [modal, setModal] = useState({ open: false, task: null });
  const [dragId, setDragId] = useState(null);
  const [dropCol, setDropCol] = useState(null);

  const typeKey = types ? types.join(",") : "";

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};
      if (projectId) params.projectId = projectId;
      if (filters.type !== "all") params.type = filters.type;
      else if (typeKey) params.type = typeKey;
      if (filters.assignedTo !== "all") params.assignedTo = filters.assignedTo;
      if (filters.priority !== "all") params.priority = filters.priority;
      if (filters.due !== "all") params.due = filters.due;
      if (filters.q.trim()) params.q = filters.q.trim();
      const res = await TaskService.list(params);
      setTasks(res.data || []);
      setError("");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [projectId, typeKey, filters]);

  useEffect(() => {
    const t = setTimeout(load, filters.q ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, filters.q]);

  useEffect(() => {
    TeamService.list().then((r) => setEmployees(r.data || [])).catch(() => {});
    if (!projectId) {
      ProjectService.getAllProjects(500, 0, null, "createdAt", "DESC")
        .then((r) => setProjects((r.data || []).filter((p) => p.status !== "Archived")))
        .catch(() => {});
    }
  }, [projectId]);

  const changed = () => {
    load();
    onChange?.();
  };

  const moveTo = async (task, status) => {
    if (task.status === status) return;
    // Optimistic update
    setTasks((ts) => ts.map((t) => (t._id === task._id ? { ...t, status } : t)));
    try {
      await TaskService.setStatus(task._id, status);
      onChange?.();
    } catch (err) {
      alert(errorMessage(err));
      load();
    }
  };

  const remove = async (task) => {
    if (!confirm(`Delete task "${task.title}"?`)) return;
    try {
      await TaskService.remove(task._id);
      changed();
    } catch (err) {
      alert(errorMessage(err));
    }
  };

  const columns = useMemo(
    () => TASK_STATUSES.map((s) => ({ status: s, items: tasks.filter((t) => t.status === s) })),
    [tasks]
  );

  const setF = (e) => setFilters((f) => ({ ...f, [e.target.name]: e.target.value }));
  const typeOptions = types || TASK_TYPES;

  const card = (t) => (
    <div
      key={t._id}
      className={`task-card ${deadlineInfo(t.dueDate, t.status).tone}`}
      draggable
      onDragStart={() => setDragId(t._id)}
      onDragEnd={() => { setDragId(null); setDropCol(null); }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
        <div className="task-card-title">{t.title}</div>
        <span className={PRIORITY_BADGE[t.priority]} style={{ height: "fit-content" }}>{t.priority}</span>
      </div>
      <div className="task-meta">
        <DueLabel task={t} />
        <span><User size={12} />{t.assignedTo?.name || <em className="text-muted">Unassigned</em>}</span>
        {!projectId && t.projectId && (
          <Link to={`/projects/${t.projectId._id}`} className="text-blue" style={{ display: "inline-flex", gap: 4, alignItems: "center" }}>
            <FolderOpen size={12} />{t.projectId.projectName}
          </Link>
        )}
        <span className="text-muted">{t.type}</span>
      </div>
      <div className="task-actions">
        <select className="mini-select" value={t.status} onChange={(e) => moveTo(t, e.target.value)} aria-label="Status">
          {TASK_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <span style={{ flex: 1 }} />
        <button className="icon-btn" title="Edit" onClick={() => setModal({ open: true, task: t })}><Edit2 size={14} /></button>
        <button className="icon-btn danger" title="Delete" onClick={() => remove(t)}><Trash2 size={14} /></button>
      </div>
    </div>
  );

  return (
    <div>
      <div className="filters-bar">
        <div className="search-input-wrap">
          <Search size={15} className="si" />
          <input name="q" placeholder="Search tasks…" value={filters.q} onChange={setF} />
        </div>
        <select className="form-select" name="assignedTo" value={filters.assignedTo} onChange={setF}>
          <option value="all">Everyone</option>
          <option value="unassigned">Unassigned</option>
          {employees.map((e) => <option key={e._id} value={e._id}>{e.name}</option>)}
        </select>
        {typeOptions.length > 1 && (
          <select className="form-select" name="type" value={filters.type} onChange={setF}>
            <option value="all">All types</option>
            {typeOptions.map((t) => <option key={t}>{t}</option>)}
          </select>
        )}
        <select className="form-select" name="priority" value={filters.priority} onChange={setF}>
          <option value="all">Any priority</option>
          {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
        </select>
        <select className="form-select" name="due" value={filters.due} onChange={setF}>
          <option value="all">Any deadline</option>
          <option value="overdue">Overdue</option>
          <option value="today">Due today</option>
          <option value="week">Due in 7 days</option>
        </select>
        <span style={{ flex: 1 }} />
        <div className="segmented" role="tablist" aria-label="View">
          <button className={view === "board" ? "active" : ""} onClick={() => setView("board")}><LayoutGrid size={12} /> Board</button>
          <button className={view === "list" ? "active" : ""} onClick={() => setView("list")}><List size={12} /> List</button>
        </div>
        <button className="btn btn-primary" onClick={() => setModal({ open: true, task: null })}>
          <Plus size={15} /> New Task
        </button>
      </div>

      {error && <div className="form-error">{error}</div>}

      {loading && tasks.length === 0 ? (
        <div className="loading-state">Loading tasks…</div>
      ) : tasks.length === 0 && view === "list" ? (
        <div className="card empty-state">
          <ClipboardList size={32} />
          <p>{emptyHint || "No tasks match these filters."}</p>
        </div>
      ) : view === "board" ? (
        <div className="board">
          {columns.map((col) => (
            <div
              key={col.status}
              className={`board-col${dropCol === col.status ? " drop" : ""}`}
              onDragOver={(e) => { e.preventDefault(); setDropCol(col.status); }}
              onDragLeave={() => setDropCol((c) => (c === col.status ? null : c))}
              onDrop={(e) => {
                e.preventDefault();
                const t = tasks.find((x) => x._id === dragId);
                if (t) moveTo(t, col.status);
                setDropCol(null);
              }}
            >
              <div className="board-col-head">
                <span>{col.status}</span>
                <span className={STATUS_BADGE[col.status]}>{col.items.length}</span>
              </div>
              {col.items.map(card)}
              {col.items.length === 0 && (
                <div className="text-muted" style={{ fontSize: 12, textAlign: "center", padding: "20px 0" }}>
                  {col.status === "To Do" && tasks.length === 0 ? emptyHint || "No tasks yet" : "Drop tasks here"}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: "hidden" }}>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Task</th><th>Assigned</th>{!projectId && <th>Project</th>}<th>Deadline</th>
                  <th>Priority</th><th>Status</th><th />
                </tr>
              </thead>
              <tbody>
                {tasks.map((t) => (
                  <tr key={t._id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{t.title}</div>
                      <div className="text-muted" style={{ fontSize: 12 }}>{t.type}</div>
                    </td>
                    <td>{t.assignedTo?.name || <span className="text-muted">—</span>}</td>
                    {!projectId && (
                      <td>{t.projectId ? <Link className="text-blue" to={`/projects/${t.projectId._id}`}>{t.projectId.projectName}</Link> : <span className="text-muted">—</span>}</td>
                    )}
                    <td><div>{formatDate(t.dueDate)}</div><DueLabel task={t} /></td>
                    <td><span className={PRIORITY_BADGE[t.priority]}>{t.priority}</span></td>
                    <td>
                      <select className="mini-select" value={t.status} onChange={(e) => moveTo(t, e.target.value)} aria-label="Status">
                        {TASK_STATUSES.map((s) => <option key={s}>{s}</option>)}
                      </select>
                    </td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <button className="icon-btn" title="Edit" onClick={() => setModal({ open: true, task: t })}><Edit2 size={14} /></button>
                      <button className="icon-btn danger" title="Delete" onClick={() => remove(t)}><Trash2 size={14} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modal.open && <TaskFormModal
        open
        task={modal.task}
        types={typeOptions}
        defaults={projectId ? { projectId } : {}}
        lockProject={!!projectId}
        employees={employees}
        projects={projects}
        onClose={() => setModal({ open: false, task: null })}
        onSaved={changed}
      />}
    </div>
  );
}
