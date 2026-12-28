import { useState } from "react";
import api from "../services/api";
import { STATUSES, CATEGORIES, PRIORITIES, SENTIMENTS, errorMessage } from "../utils/options";

function UpdateTicketForm({ ticket, agents, onSaved }) {
  const [form, setForm] = useState({
    status: ticket.status,
    category: ticket.category || "",
    priority: ticket.priority || "",
    sentiment: ticket.sentiment || "",
    assigned_to: ticket.assigned_to || "",
    notes: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = (name) => (event) => setForm({ ...form, [name]: event.target.value });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      // Send only what changed, so another agent's edits are not overwritten.
      const changes = Object.fromEntries(
        Object.entries(form).filter(([name, value]) => name !== "notes" && value !== (ticket[name] || ""))
      );
      await api.put(`/tickets/${ticket.ticket_id}`, { ...changes, notes: form.notes.trim() });
      setForm((current) => ({ ...current, notes: "" }));
      onSaved();
    } catch (error) {
      setError(errorMessage(error, "Failed to update ticket."));
    } finally {
      setSaving(false);
    }
  };

  const select = (name, label, options, empty) => (
    <div className="mb-3">
      <label className="form-label" htmlFor={name}>{label}</label>
      <select id={name} className="form-select" value={form[name]} onChange={set(name)}>
        {empty && <option value="">{empty}</option>}
        {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
    </div>
  );
  const same = (values) => values.map((value) => [value, value]);

  return (
    <form className="panel" onSubmit={handleSubmit}>
      <h2 className="h6 fw-bold mb-3">Update ticket</h2>
      {error && <div className="alert alert-danger">{error}</div>}
      {select("status", "Status", same(STATUSES))}
      {select("category", "Category", same(CATEGORIES), "Not set")}
      {select("priority", "Priority", same(PRIORITIES), "Not set")}
      {select("sentiment", "Sentiment", same(SENTIMENTS), "Not set")}
      {select("assigned_to", "Assigned agent", agents.map((a) => [a.id, a.name]), "Unassigned")}

      <label className="form-label" htmlFor="note">Add a note</label>
      <textarea id="note" className="form-control mb-3" rows="4" maxLength="2000" placeholder="Write a note..."
        value={form.notes} onChange={set("notes")} />

      <button type="submit" className="btn btn-primary w-100" disabled={saving}>
        {saving ? "Updating..." : "Update Ticket"}
      </button>
    </form>
  );
}

export default UpdateTicketForm;
