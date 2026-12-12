import { useState } from "react";
import Modal from "../ui/Modal";
import Input from "../ui/Input";
import TaskService, { TASK_TYPES, TASK_STATUSES, PRIORITIES } from "../../services/taskService";
import { todayStr, errorMessage, idOf } from "../../utils/format";

const blank = (defaults) => ({
  title: "",
  description: "",
  type: "Other",
  projectId: "",
  assignedTo: "",
  priority: "Medium",
  status: "To Do",
  startDate: todayStr(),
  dueDate: todayStr(3),
  notes: "",
  ...defaults,
});

/**
 * Create / edit a task.
 * - `task`: existing task to edit (null to create)
 * - `defaults`: prefilled values for a new task (e.g. projectId, type)
 * - `types`: limit the type dropdown
 * - `lockProject`: hide project select (when used inside a project)
 */
export default function TaskFormModal({
  open, task, defaults = {}, types = TASK_TYPES, employees = [], projects = [],
  lockProject = false, onClose, onSaved,
}) {
  // Parent mounts this only while open, so initial state comes straight from props
  const [form, setForm] = useState(() =>
    task
      ? { ...blank(), ...task, projectId: idOf(task.projectId), assignedTo: idOf(task.assignedTo) }
      : blank({ type: types[0], ...defaults })
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = {
        title: form.title, description: form.description, type: form.type,
        projectId: form.projectId || null, assignedTo: form.assignedTo || null,
        priority: form.priority, status: form.status, startDate: form.startDate,
        dueDate: form.dueDate, notes: form.notes,
      };
      const res = task ? await TaskService.update(task._id, payload) : await TaskService.create(payload);
      onSaved?.(res.data);
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const activeEmployees = employees.filter((e) => e.status !== "Inactive" || e._id === form.assignedTo);

  return (
    <Modal open={open} title={task ? "Edit Task" : "New Task"} onClose={onClose}>
      <form onSubmit={submit}>
        {error && <div className="form-error">{error}</div>}
        <div className="form-grid">
          <Input className="full" label="Title *" name="title" value={form.title} onChange={set} required
            placeholder="e.g. Edit wedding highlight film" autoFocus />
          <Input as="select" label="Type" name="type" value={form.type} onChange={set}>
            {(types.includes(form.type) ? types : [form.type, ...types]).map((t) => <option key={t}>{t}</option>)}
          </Input>
          <Input as="select" label="Assign to" name="assignedTo" value={form.assignedTo} onChange={set}>
            <option value="">Unassigned</option>
            {activeEmployees.map((e) => (
              <option key={e._id} value={e._id}>{e.name} — {e.role}</option>
            ))}
          </Input>
          {!lockProject && (
            <Input as="select" className="full" label="Project" name="projectId" value={form.projectId} onChange={set}>
              <option value="">No project (studio task)</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>{p.projectName} — {p.clientName}</option>
              ))}
            </Input>
          )}
          <Input type="date" label="Start date" name="startDate" value={form.startDate} onChange={set} />
          <Input type="date" label="Deadline *" name="dueDate" value={form.dueDate} onChange={set} required />
          <Input as="select" label="Priority" name="priority" value={form.priority} onChange={set}>
            {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
          </Input>
          <Input as="select" label="Status" name="status" value={form.status} onChange={set}>
            {TASK_STATUSES.map((s) => <option key={s}>{s}</option>)}
          </Input>
          <Input as="textarea" className="full" label="Description" name="description" value={form.description}
            onChange={set} rows={3} placeholder="What needs to be done, deliverable specs, links…" style={{ minHeight: 80 }} />
        </div>
        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving…" : task ? "Save changes" : "Create task"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
