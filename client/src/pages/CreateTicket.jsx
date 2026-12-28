import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import PageHeader from "../components/PageHeader";
import { errorMessage, SOURCES } from "../utils/options";

const FIELDS = [
  { name: "customer_name", label: "Customer Name", maxLength: 100 },
  {
    name: "customer_email", label: "Customer Email", maxLength: 254, type: "email",
    pattern: "[A-Za-z0-9._%+\\-]+@[A-Za-z0-9.\\-]+\\.[A-Za-z]{2,}",
  },
  { name: "subject", label: "Issue Title", maxLength: 200 },
  { name: "description", label: "Issue Description", maxLength: 5000, rows: 5 },
];

const EMPTY = {
  ...Object.fromEntries(FIELDS.map((field) => [field.name, ""])),
  source: "Walk-in",
  order_id: "",
};

function CreateTicket() {
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();

    // "required" lets spaces through, so check the trimmed value too.
    const missing = FIELDS.find((field) => !form[field.name].trim());
    if (missing) return setError(`${missing.label} is required.`);

    setSaving(true);
    setError("");

    try {
      await api.post("/tickets", form);
      navigate("/tickets");
    } catch (error) {
      setError(errorMessage(error, "Failed to create ticket. Please try again."));
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto form-page">
      <PageHeader title="New complaint" subtitle="For walk-in, phone and email complaints. The customer needs no account." />

      <form className="panel" onSubmit={handleSubmit}>
        {error && <div className="alert alert-danger">{error}</div>}

        <div className="row g-3 mb-3">
          <div className="col-sm-6">
            <label className="form-label" htmlFor="source">Source</label>
            <select id="source" className="form-select" value={form.source}
              onChange={(event) => setForm({ ...form, source: event.target.value })}>
              {SOURCES.map((source) => <option key={source}>{source}</option>)}
            </select>
          </div>
          <div className="col-sm-6">
            <label className="form-label" htmlFor="order_id">Order ID (optional)</label>
            <input id="order_id" className="form-control" maxLength="40" value={form.order_id}
              onChange={(event) => setForm({ ...form, order_id: event.target.value })} />
          </div>
        </div>

        {FIELDS.map(({ name, label, rows, type = "text", ...limits }) => {
          const Input = rows ? "textarea" : "input";

          return (
            <div className="mb-3" key={name}>
              <label className="form-label" htmlFor={name}>{label}</label>
              <Input id={name} className="form-control" rows={rows} type={rows ? undefined : type} required {...limits}
                value={form[name]} onChange={(event) => setForm({ ...form, [name]: event.target.value })} />
            </div>
          );
        })}

        <div className="text-end">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving..." : "Save complaint"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default CreateTicket;
