import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Plus, Search, Users, Phone, Mail, Edit2, Trash2, Wallet, AlertTriangle, ListTodo, IndianRupee, Eye,
} from "lucide-react";
import Modal from "../../components/ui/Modal";
import Input from "../../components/ui/Input";
import { DueLabel } from "../../components/tasks/TaskBoard";
import TeamService, { ROLES, PAY_TYPES, EMPLOYEE_STATUSES } from "../../services/teamService";
import ExpenseService, { PAYMENT_MODES } from "../../services/expenseService";
import { inr, inrShort, formatDate, todayStr, errorMessage } from "../../utils/format";

const STATUS_BADGE = { Active: "badge badge-green", "On Leave": "badge badge-yellow", Inactive: "badge badge-gray" };
const PAY_UNIT = { Monthly: "/month", "Per Event": "/event", "Per Day": "/day" };

const BLANK = {
  name: "", role: "Photographer", phone: "", email: "", address: "", payType: "Monthly", payRate: "",
  joinDate: todayStr(), status: "Active", skills: "", equipment: "", emergencyContact: "", notes: "",
};

function EmployeeForm({ open, employee, onClose, onSaved }) {
  const [form, setForm] = useState(() => (employee ? { ...BLANK, ...employee } : BLANK));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = Object.fromEntries(Object.keys(BLANK).map((k) => [k, form[k]]));
      employee ? await TeamService.update(employee._id, payload) : await TeamService.create(payload);
      onSaved();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} title={employee ? "Edit Team Member" : "Add Team Member"} onClose={onClose} width={720}>
      <form onSubmit={submit}>
        {error && <div className="form-error">{error}</div>}
        <div className="form-grid">
          <Input label="Full name *" name="name" value={form.name} onChange={set} required autoFocus />
          <Input as="select" label="Role" name="role" value={form.role} onChange={set}>
            {ROLES.map((r) => <option key={r}>{r}</option>)}
          </Input>
          <Input label="Phone *" name="phone" value={form.phone} onChange={set} required />
          <Input type="email" label="Email" name="email" value={form.email} onChange={set} />
          <Input as="select" label="Pay type" name="payType" value={form.payType} onChange={set}>
            {PAY_TYPES.map((p) => <option key={p}>{p}</option>)}
          </Input>
          <Input type="number" min="0" label={`Pay rate (₹${PAY_UNIT[form.payType]})`} name="payRate" value={form.payRate} onChange={set} />
          <Input type="date" label="Joining date" name="joinDate" value={form.joinDate} onChange={set} />
          <Input as="select" label="Status" name="status" value={form.status} onChange={set}>
            {EMPLOYEE_STATUSES.map((s) => <option key={s}>{s}</option>)}
          </Input>
          <Input className="full" label="Skills" name="skills" value={form.skills} onChange={set} placeholder="Candid, drone, Premiere Pro…" />
          <Input className="full" label="Equipment held" name="equipment" value={form.equipment} onChange={set} placeholder="Studio gear issued to this person" />
          <Input label="Emergency contact" name="emergencyContact" value={form.emergencyContact} onChange={set} />
          <Input label="Address" name="address" value={form.address} onChange={set} />
          <Input as="textarea" className="full" label="Notes" name="notes" value={form.notes} onChange={set} style={{ minHeight: 70 }} />
        </div>
        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Saving…" : "Save"}</button>
        </div>
      </form>
    </Modal>
  );
}

function EmployeeDetail({ id, onClose, onChanged }) {
  const [data, setData] = useState(null);
  const [payout, setPayout] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    if (!id) return;
    TeamService.get(id).then((r) => setData(r.data)).catch((e) => setError(errorMessage(e)));
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const startPayout = () =>
    setPayout({
      amount: data.payRate || "",
      expenseDate: todayStr(),
      paymentMode: "Bank Transfer",
      category: data.payType === "Monthly" ? "Salary" : "Freelancer",
      notes: "",
    });

  const savePayout = async (e) => {
    e.preventDefault();
    try {
      await ExpenseService.create({
        ...payout,
        title: `${payout.category === "Salary" ? "Salary" : "Payout"} — ${data.name}`,
        employeeId: data._id,
      });
      setPayout(null);
      load();
      onChanged();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const setP = (e) => setPayout((p) => ({ ...p, [e.target.name]: e.target.value }));

  return (
    <Modal open={!!id} title={data ? data.name : "Team member"} onClose={onClose} width={820}>
      {error && <div className="form-error">{error}</div>}
      {!data ? (
        <div className="loading-state">Loading…</div>
      ) : (
        <div style={{ display: "grid", gap: 18 }}>
          <div className="content-grid" style={{ marginBottom: 0 }}>
            <div className="card card-sm">
              <div className="kv"><span>Role</span><span>{data.role}</span></div>
              <div className="kv"><span>Status</span><span className={STATUS_BADGE[data.status]}>{data.status}</span></div>
              <div className="kv"><span>Phone</span><a className="text-blue" href={`tel:${data.phone}`}>{data.phone}</a></div>
              <div className="kv"><span>Email</span><span>{data.email || "—"}</span></div>
              <div className="kv"><span>Joined</span><span>{formatDate(data.joinDate)}</span></div>
              <div className="kv"><span>Skills</span><span>{data.skills || "—"}</span></div>
              <div className="kv"><span>Equipment</span><span>{data.equipment || "—"}</span></div>
              <div className="kv"><span>Emergency</span><span>{data.emergencyContact || "—"}</span></div>
            </div>
            <div className="card card-sm">
              <div className="kv"><span>Pay</span><span>{inr(data.payRate)}{PAY_UNIT[data.payType]}</span></div>
              <div className="kv"><span>Total paid</span><span className="text-green">{inr(data.totalPaid)}</span></div>
              <div className="kv"><span>Last paid</span><span>{formatDate(data.lastPaid)}</span></div>
              <div className="kv"><span>Open tasks</span><span>{data.openTasks}</span></div>
              <div className="kv"><span>Overdue tasks</span><span className={data.overdueTasks ? "text-red" : ""}>{data.overdueTasks}</span></div>
              <div className="kv"><span>Completed tasks</span><span>{data.doneTasks}</span></div>
              <button className="btn btn-primary btn-sm" style={{ marginTop: 12 }} onClick={startPayout}>
                <IndianRupee size={13} /> Record salary / payout
              </button>
            </div>
          </div>

          {payout && (
            <form className="card card-sm" onSubmit={savePayout}>
              <div className="form-grid" style={{ gridTemplateColumns: "repeat(4,minmax(0,1fr))" }}>
                <Input type="number" min="1" label="Amount *" name="amount" value={payout.amount} onChange={setP} required />
                <Input type="date" label="Date *" name="expenseDate" value={payout.expenseDate} onChange={setP} required />
                <Input as="select" label="Type" name="category" value={payout.category} onChange={setP}>
                  <option>Salary</option><option>Freelancer</option>
                </Input>
                <Input as="select" label="Mode" name="paymentMode" value={payout.paymentMode} onChange={setP}>
                  {PAYMENT_MODES.map((m) => <option key={m}>{m}</option>)}
                </Input>
                <Input className="full" label="Note" name="notes" value={payout.notes} onChange={setP} placeholder="e.g. November salary, Sharma wedding shoot" />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPayout(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary btn-sm">Save payout</button>
              </div>
            </form>
          )}

          <div>
            <div className="card-title" style={{ marginBottom: 10 }}><ListTodo size={15} /> Assigned tasks</div>
            {data.tasks.length === 0 ? (
              <p className="text-muted" style={{ fontSize: 13 }}>No tasks assigned.</p>
            ) : (
              <div className="list-items">
                {data.tasks.map((t) => (
                  <div key={t._id} className="list-item" style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{t.title}</div>
                      <div className="text-muted" style={{ fontSize: 12 }}>
                        {t.type}{t.projectId ? <> · <Link className="text-blue" to={`/projects/${t.projectId._id}`}>{t.projectId.projectName}</Link></> : null}
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: 12 }}>{t.status}</div>
                      <DueLabel task={t} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="card-title" style={{ marginBottom: 10 }}><Wallet size={15} /> Payout history</div>
            {data.payouts.length === 0 ? (
              <p className="text-muted" style={{ fontSize: 13 }}>No payouts recorded yet.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Date</th><th>Type</th><th>Mode</th><th>Note</th><th style={{ textAlign: "right" }}>Amount</th></tr></thead>
                  <tbody>
                    {data.payouts.map((p) => (
                      <tr key={p._id}>
                        <td>{formatDate(p.expenseDate)}</td>
                        <td>{p.category}</td>
                        <td>{p.paymentMode}</td>
                        <td className="text-secondary">{p.notes || p.title}</td>
                        <td style={{ textAlign: "right", fontWeight: 600 }}>{inr(p.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

export default function Team() {
  const [employees, setEmployees] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({ q: "", role: "all", status: "all" });
  const [form, setForm] = useState({ open: false, employee: null });
  const [detailId, setDetailId] = useState(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const params = { role: filters.role, status: filters.status };
      if (filters.q.trim()) params.q = filters.q.trim();
      const [list, st] = await Promise.all([TeamService.list(params), TeamService.stats()]);
      setEmployees(list.data || []);
      setStats(st.data || {});
      setError("");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const t = setTimeout(load, filters.q ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, filters.q]);

  const remove = async (emp) => {
    if (!confirm(`Remove ${emp.name} from the team? Their tasks will become unassigned; payout history is kept.`)) return;
    try { await TeamService.remove(emp._id); load(); } catch (err) { alert(errorMessage(err)); }
  };

  const setF = (e) => setFilters((f) => ({ ...f, [e.target.name]: e.target.value }));
  const totalOverdue = employees.reduce((s, e) => s + (e.overdueTasks || 0), 0);
  const totalOpen = employees.reduce((s, e) => s + (e.openTasks || 0), 0);

  return (
    <div>
      <div className="page-header page-header-row">
        <div>
          <h1 className="page-title">Team</h1>
          <p className="page-subtitle">Photographers, editors and crew — workload, pay and payout history</p>
        </div>
        <button className="btn btn-primary" onClick={() => setForm({ open: true, employee: null })}>
          <Plus size={15} /> Add Member
        </button>
      </div>

      <div className="stats-grid four">
        {[
          { label: "Team Size", value: stats.total ?? 0, sub: `${stats.active ?? 0} active · ${stats.onLeave ?? 0} on leave`, icon: Users, color: "blue", c: "#60a5fa" },
          { label: "Monthly Payroll", value: inrShort(stats.monthlyPayroll), sub: "Fixed monthly salaries", icon: IndianRupee, color: "green", c: "#4ade80" },
          { label: "Open Tasks", value: totalOpen, sub: "Across listed members", icon: ListTodo, color: "cyan", c: "#22d3ee" },
          { label: "Overdue Tasks", value: totalOverdue, sub: "Assigned & past deadline", icon: AlertTriangle, color: "yellow", c: totalOverdue ? "#f87171" : "#facc15" },
        ].map(({ label, value, sub, icon: Icon, color, c }) => (
          <div key={label} className={`stat-card ${color}`}>
            <div className="stat-label">{label}<div className={`stat-icon ${color}`}><Icon size={16} /></div></div>
            <div className="stat-value" style={{ color: c }}>{value}</div>
            <div className="stat-sub">{sub}</div>
          </div>
        ))}
      </div>

      <div className="filters-bar">
        <div className="search-input-wrap">
          <Search size={15} className="si" />
          <input name="q" placeholder="Search by name, phone, skill…" value={filters.q} onChange={setF} />
        </div>
        <select className="form-select" name="role" value={filters.role} onChange={setF}>
          <option value="all">All roles</option>
          {ROLES.map((r) => <option key={r}>{r}</option>)}
        </select>
        <select className="form-select" name="status" value={filters.status} onChange={setF}>
          <option value="all">Any status</option>
          {EMPLOYEE_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      {error && <div className="form-error">{error}</div>}

      {loading && employees.length === 0 ? (
        <div className="loading-state">Loading team…</div>
      ) : employees.length === 0 ? (
        <div className="card empty-state"><Users size={32} /><p>No team members yet. Add your first photographer or editor.</p></div>
      ) : (
        <div className="people-grid">
          {employees.map((e) => (
            <div key={e._id} className="card" style={{ padding: 18 }}>
              <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 14 }}>
                <div className="avatar">{e.name[0]?.toUpperCase()}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{e.name}</div>
                  <div className="text-secondary" style={{ fontSize: 12 }}>{e.role}</div>
                </div>
                <span className={STATUS_BADGE[e.status]}>{e.status}</span>
              </div>
              <div className="kv"><span><Phone size={12} /> Phone</span><a className="text-blue" href={`tel:${e.phone}`}>{e.phone}</a></div>
              {e.email && <div className="kv"><span><Mail size={12} /> Email</span><span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{e.email}</span></div>}
              <div className="kv"><span>Pay</span><span>{inr(e.payRate)}<span className="text-muted">{PAY_UNIT[e.payType]}</span></span></div>
              <div className="kv"><span>Open / overdue tasks</span><span>{e.openTasks} / <span className={e.overdueTasks ? "text-red" : ""}>{e.overdueTasks}</span></span></div>
              <div className="kv"><span>Total paid</span><span className="text-green">{inr(e.totalPaid)}</span></div>
              <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
                <button className="btn btn-ghost btn-sm" onClick={() => setDetailId(e._id)}><Eye size={13} /> Details & pay</button>
                <span style={{ flex: 1 }} />
                <button className="icon-btn" title="Edit" onClick={() => setForm({ open: true, employee: e })}><Edit2 size={14} /></button>
                <button className="icon-btn danger" title="Remove" onClick={() => remove(e)}><Trash2 size={14} /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      {form.open && <EmployeeForm open employee={form.employee} onClose={() => setForm({ open: false, employee: null })} onSaved={load} />}
      {detailId && <EmployeeDetail key={detailId} id={detailId} onClose={() => setDetailId(null)} onChanged={load} />}
    </div>
  );
}
