import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Plus, Edit2, Trash2, TrendingUp, TrendingDown, Wallet, AlertCircle, Receipt, PieChart, Phone, Search,
} from "lucide-react";
import Modal from "../../components/ui/Modal";
import Input from "../../components/ui/Input";
import IncomeExpenseChart from "../../components/charts/IncomeExpenseChart";
import FinanceService from "../../services/financeService";
import ExpenseService, { EXPENSE_CATEGORIES, PAYMENT_MODES } from "../../services/expenseService";
import TeamService from "../../services/teamService";
import ProjectService from "../../services/projectService";
import { inr, formatDate, todayStr, errorMessage, idOf } from "../../utils/format";

function ymd(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Date-range presets. Financial year runs April–March (India). */
function presetRange(key) {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  switch (key) {
    case "lastMonth":
      return [ymd(new Date(y, m - 1, 1)), ymd(new Date(y, m, 0))];
    case "quarter": {
      const q = Math.floor(m / 3) * 3;
      return [ymd(new Date(y, q, 1)), todayStr()];
    }
    case "fy": {
      const fyStart = m >= 3 ? y : y - 1;
      return [`${fyStart}-04-01`, todayStr()];
    }
    case "12m":
      return [ymd(new Date(y, m - 11, 1)), todayStr()];
    case "all":
      return ["2000-01-01", todayStr()];
    default:
      return [ymd(new Date(y, m, 1)), todayStr()];
  }
}

const PRESETS = [
  ["month", "This month"], ["lastMonth", "Last month"], ["quarter", "This quarter"],
  ["fy", "This FY"], ["12m", "12 months"], ["all", "All time"],
];

const BLANK = {
  title: "", category: "Equipment", amount: "", expenseDate: todayStr(), paymentMode: "UPI",
  projectId: "", employeeId: "", vendor: "", referenceNumber: "", notes: "",
};

function ExpenseForm({ open, expense, projects, employees, onClose, onSaved }) {
  const [form, setForm] = useState(() =>
    expense ? { ...BLANK, ...expense, projectId: idOf(expense.projectId), employeeId: idOf(expense.employeeId) } : BLANK
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = Object.fromEntries(Object.keys(BLANK).map((k) => [k, form[k]]));
      expense ? await ExpenseService.update(expense._id, payload) : await ExpenseService.create(payload);
      onSaved();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} title={expense ? "Edit Expense" : "Add Expense"} onClose={onClose}>
      <form onSubmit={submit}>
        {error && <div className="form-error">{error}</div>}
        <div className="form-grid">
          <Input className="full" label="Description *" name="title" value={form.title} onChange={set} required autoFocus placeholder="e.g. Album printing, travel to venue" />
          <Input as="select" label="Category" name="category" value={form.category} onChange={set}>
            {EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </Input>
          <Input type="number" min="1" step="any" label="Amount (₹) *" name="amount" value={form.amount} onChange={set} required />
          <Input type="date" label="Date *" name="expenseDate" value={form.expenseDate} onChange={set} required />
          <Input as="select" label="Paid via" name="paymentMode" value={form.paymentMode} onChange={set}>
            {PAYMENT_MODES.map((m) => <option key={m}>{m}</option>)}
          </Input>
          <Input as="select" label="Project (optional)" name="projectId" value={form.projectId} onChange={set}>
            <option value="">General studio expense</option>
            {projects.map((p) => <option key={p._id} value={p._id}>{p.projectName}</option>)}
          </Input>
          <Input as="select" label="Paid to team member" name="employeeId" value={form.employeeId} onChange={set}>
            <option value="">—</option>
            {employees.map((e) => <option key={e._id} value={e._id}>{e.name}</option>)}
          </Input>
          <Input label="Vendor" name="vendor" value={form.vendor} onChange={set} />
          <Input label="Reference / bill no." name="referenceNumber" value={form.referenceNumber} onChange={set} />
          <Input as="textarea" className="full" label="Notes" name="notes" value={form.notes} onChange={set} style={{ minHeight: 60 }} />
        </div>
        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Saving…" : "Save"}</button>
        </div>
      </form>
    </Modal>
  );
}

export default function Finance() {
  const [preset, setPreset] = useState("month");
  const [range, setRange] = useState(presetRange("month"));
  const [summary, setSummary] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [expenseTotal, setExpenseTotal] = useState(0);
  const [category, setCategory] = useState("all");
  const [q, setQ] = useState("");
  const [projects, setProjects] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [form, setForm] = useState({ open: false, expense: null });
  const [error, setError] = useState("");

  const [startDate, endDate] = range;

  const load = useCallback(async () => {
    try {
      const params = { startDate, endDate, category };
      if (q.trim()) params.q = q.trim();
      const [s, ex] = await Promise.all([FinanceService.summary(startDate, endDate), ExpenseService.list(params)]);
      setSummary(s.data);
      setExpenses(ex.data || []);
      setExpenseTotal(ex.totalAmount || 0);
      setError("");
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [startDate, endDate, category, q]);

  useEffect(() => {
    const t = setTimeout(load, q ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  useEffect(() => {
    ProjectService.getAllProjects(500, 0, null, "createdAt", "DESC").then((r) => setProjects(r.data || [])).catch(() => {});
    TeamService.list().then((r) => setEmployees(r.data || [])).catch(() => {});
  }, []);

  const choosePreset = (key) => { setPreset(key); setRange(presetRange(key)); };

  const remove = async (e) => {
    if (!confirm(`Delete expense "${e.title}" (${inr(e.amount)})?`)) return;
    try { await ExpenseService.remove(e._id); load(); } catch (err) { alert(errorMessage(err)); }
  };

  const s = summary || {};
  const maxCat = useMemo(() => Math.max(1, ...(s.byCategory || []).map((c) => c.total)), [s.byCategory]);

  return (
    <div>
      <div className="page-header page-header-row">
        <div>
          <h1 className="page-title">Finance</h1>
          <p className="page-subtitle">Collections, expenses, salaries and profit — all in one place</p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <Link to="/payments" className="btn btn-ghost"><Wallet size={15} /> Record client payment</Link>
          <button className="btn btn-primary" onClick={() => setForm({ open: true, expense: null })}><Plus size={15} /> Add Expense</button>
        </div>
      </div>

      <div className="filters-bar">
        <div className="segmented">
          {PRESETS.map(([key, label]) => (
            <button key={key} className={preset === key ? "active" : ""} onClick={() => choosePreset(key)}>{label}</button>
          ))}
        </div>
        <input type="date" className="form-input" value={startDate} max={endDate}
          onChange={(e) => { setPreset("custom"); setRange([e.target.value, endDate]); }} aria-label="From" />
        <span className="text-muted">to</span>
        <input type="date" className="form-input" value={endDate} min={startDate}
          onChange={(e) => { setPreset("custom"); setRange([startDate, e.target.value]); }} aria-label="To" />
      </div>

      {error && <div className="form-error">{error}</div>}

      <div className="stats-grid four">
        {[
          { label: "Income Collected", value: inr(s.income), sub: `${s.incomeCount || 0} payments`, icon: TrendingUp, color: "green", c: "#4ade80" },
          { label: "Expenses", value: inr(s.expense), sub: `${s.expenseCount || 0} entries`, icon: TrendingDown, color: "yellow", c: "#facc15" },
          { label: "Net Profit", value: inr(s.profit), sub: s.income ? `${s.margin}% margin` : "No income in range", icon: PieChart, color: "blue", c: (s.profit || 0) < 0 ? "#f87171" : "#60a5fa" },
          { label: "To Collect", value: inr(s.receivables), sub: `${s.receivableProjects || 0} projects with balance`, icon: AlertCircle, color: "purple", c: "#c084fc" },
        ].map(({ label, value, sub, icon: Icon, color, c }) => (
          <div key={label} className={`stat-card ${color}`}>
            <div className="stat-label">{label}<div className={`stat-icon ${color}`}><Icon size={16} /></div></div>
            <div className="stat-value" style={{ color: c, fontSize: 24 }}>{value}</div>
            <div className="stat-sub">{sub}</div>
          </div>
        ))}
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-header">
          <span className="card-title"><TrendingUp size={16} className="text-blue" /> Last 12 months</span>
          {s.allTime && (
            <span className="text-secondary" style={{ fontSize: 12 }}>
              All-time profit: <b className={s.allTime.profit < 0 ? "text-red" : "text-green"}>{inr(s.allTime.profit)}</b>
            </span>
          )}
        </div>
        <IncomeExpenseChart data={s.trend || []} />
      </div>

      <div className="content-grid">
        <div className="card">
          <div className="card-header">
            <span className="card-title"><Receipt size={16} className="text-yellow" /> Spending by category</span>
            <span className="text-muted" style={{ fontSize: 12 }}>Selected range</span>
          </div>
          {(s.byCategory || []).length === 0 ? (
            <div className="empty-state" style={{ padding: 24 }}><p style={{ fontSize: 13 }}>No expenses in this range</p></div>
          ) : (
            s.byCategory.map((c) => (
              <div key={c.category} className="hbar" title={`${c.category}: ${inr(c.total)} (${c.count} entries)`}>
                <span className="text-secondary">{c.category}</span>
                <div className="hbar-track"><div className="hbar-fill" style={{ width: `${(c.total / maxCat) * 100}%` }} /></div>
                <span className="hbar-val">{inr(c.total)}</span>
              </div>
            ))
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title"><AlertCircle size={16} className="text-yellow" /> Biggest pending balances</span>
            <Link to="/payments" className="btn btn-ghost btn-sm">Collect</Link>
          </div>
          <div className="list-items">
            {(s.topPending || []).length === 0 ? (
              <div className="empty-state" style={{ padding: 24 }}><p style={{ fontSize: 13 }}>Every client is fully paid 🎉</p></div>
            ) : (
              s.topPending.map((p) => (
                <div key={p._id} className="list-item" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                  <div style={{ minWidth: 0 }}>
                    <Link to={`/projects/${p._id}`} style={{ fontWeight: 600, fontSize: 14 }}>{p.projectName}</Link>
                    <div className="text-muted" style={{ fontSize: 12, display: "flex", gap: 10 }}>
                      <span>{p.clientName}</span>
                      {p.phone && <a href={`tel:${p.phone}`} className="text-blue" style={{ display: "inline-flex", alignItems: "center", gap: 4, whiteSpace: "nowrap" }}><Phone size={11} />{p.phone}</a>}
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div className="text-yellow" style={{ fontWeight: 700 }}>{inr(p.balance)}</div>
                    <div className="text-muted" style={{ fontSize: 11 }}>of {inr(p.totalAmount)}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <div className="card-header" style={{ padding: "18px 24px 14px", marginBottom: 0, flexWrap: "wrap", gap: 12 }}>
          <span className="card-title"><Receipt size={16} /> Expenses <span className="text-muted" style={{ fontWeight: 400, fontSize: 13 }}>· {inr(expenseTotal)} in range</span></span>
          <div style={{ display: "flex", gap: 10 }}>
            <div className="search-input-wrap" style={{ maxWidth: 220 }}>
              <Search size={14} className="si" />
              <input placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <select className="form-select" style={{ width: "auto" }} value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="all">All categories</option>
              {EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Date</th><th>Description</th><th>Category</th><th>Linked to</th><th>Mode</th><th style={{ textAlign: "right" }}>Amount</th><th /></tr>
            </thead>
            <tbody>
              {expenses.length === 0 ? (
                <tr><td colSpan="7"><div className="empty-state" style={{ padding: 28 }}><Receipt size={28} /><p>No expenses recorded in this range</p></div></td></tr>
              ) : (
                expenses.map((e) => (
                  <tr key={e._id}>
                    <td style={{ whiteSpace: "nowrap" }}>{formatDate(e.expenseDate)}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{e.title}</div>
                      {(e.vendor || e.notes) && <div className="text-muted" style={{ fontSize: 12 }}>{[e.vendor, e.notes].filter(Boolean).join(" · ")}</div>}
                    </td>
                    <td><span className="badge badge-gray">{e.category}</span></td>
                    <td style={{ fontSize: 13 }}>
                      {e.projectId && <Link className="text-blue" to={`/projects/${e.projectId._id}`}>{e.projectId.projectName}</Link>}
                      {e.projectId && e.employeeId && " · "}
                      {e.employeeId && <span>{e.employeeId.name}</span>}
                      {!e.projectId && !e.employeeId && <span className="text-muted">Studio</span>}
                    </td>
                    <td className="text-secondary">{e.paymentMode}</td>
                    <td style={{ textAlign: "right", fontWeight: 700 }}>{inr(e.amount)}</td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <button className="icon-btn" title="Edit" onClick={() => setForm({ open: true, expense: e })}><Edit2 size={14} /></button>
                      <button className="icon-btn danger" title="Delete" onClick={() => remove(e)}><Trash2 size={14} /></button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {form.open && <ExpenseForm open expense={form.expense} projects={projects} employees={employees}
        onClose={() => setForm({ open: false, expense: null })} onSaved={load} />}
    </div>
  );
}
