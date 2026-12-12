import { useState } from "react";
import Input from "../ui/Input";
import PaymentService from "../../services/paymentService";
import { PAYMENT_MODES } from "../../services/expenseService";
import { todayStr, errorMessage, inr } from "../../utils/format";

/** Inline form to record a client payment against one project. */
export default function PaymentForm({ projectId, balance, onSuccess, onCancel }) {
  const [form, setForm] = useState({
    amount: balance > 0 ? balance : "",
    paymentDate: todayStr(),
    paymentMode: "UPI",
    referenceNumber: "",
    remarks: "",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await PaymentService.createPayment({ ...form, projectId });
      onSuccess?.();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="card card-sm" onSubmit={submit} style={{ marginBottom: 20 }}>
      {error && <div className="form-error">{error}</div>}
      <div className="form-grid" style={{ gridTemplateColumns: "repeat(3,minmax(0,1fr))" }}>
        <Input type="number" min="1" step="any" label={`Amount * ${balance > 0 ? `(balance ${inr(balance)})` : ""}`}
          name="amount" value={form.amount} onChange={set} required autoFocus />
        <Input type="date" label="Date *" name="paymentDate" value={form.paymentDate} onChange={set} required />
        <Input as="select" label="Mode" name="paymentMode" value={form.paymentMode} onChange={set}>
          {PAYMENT_MODES.map((m) => <option key={m}>{m}</option>)}
        </Input>
        <Input label="Reference / UTR" name="referenceNumber" value={form.referenceNumber} onChange={set} />
        <Input className="full" label="Remarks" name="remarks" value={form.remarks} onChange={set} span={2} />
      </div>
      <div className="form-actions">
        {onCancel && <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>Cancel</button>}
        <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>{saving ? "Saving…" : "Save payment"}</button>
      </div>
    </form>
  );
}
