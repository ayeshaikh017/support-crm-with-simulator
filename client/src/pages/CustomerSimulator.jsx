import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../auth/authContext";
import useFetch from "../hooks/useFetch";
import { SOURCES, errorMessage, formatTime } from "../utils/options";

// Imaginary customers whose order records exist in the demo data.
const scenario = (label, source, name, subject, description, order_id = "") => ({
  label,
  form: { source, customer_name: name, customer_email: `${name.toLowerCase().replace(" ", ".")}@example.com`, subject, description, order_id },
});

const SCENARIOS = [
  scenario("Where is my order?", "Amazon", "Kabir Singh", "Where is my order?", "My order has shipped. How many days will delivery take?", "AMZ-6006"),
  scenario("Money taken twice", "Email", "Arjun Mehta", "Payment deducted twice", "Money was deducted twice for one order.", "EM-4004"),
  scenario("Damaged product", "Amazon", "Priya Sharma", "Damaged product received", "The mixer jar was cracked when I opened the box.", "AMZ-1001"),
  scenario("Refund is late", "Flipkart", "Rahul Verma", "Refund not received", "My refund has not arrived even after 7 days.", "FK-2002"),
];

function Conversation({ ticketId, onRestart }) {
  const { data, error, reload } = useFetch(`/simulator/complaints/${ticketId}`);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");
  const closed = data?.status === "Closed";

  // Check for new replies, such as one a human agent sends from the CRM.
  useEffect(() => {
    if (closed) return undefined;
    const timer = setInterval(reload, 5000);
    return () => clearInterval(timer);
  }, [closed, reload]);

  const respond = async (solved) => {
    setBusy(true);
    setFailed("");
    try {
      await api.post(`/tickets/${ticketId}/customer-response`, { solved });
      reload();
    } catch (error) {
      setFailed(errorMessage(error, "Could not send your answer."));
    } finally {
      setBusy(false);
    }
  };

  const button = (label, solved) => (
    <button type="button" className="btn btn-sm btn-outline-primary" disabled={busy} onClick={() => respond(solved)}>{label}</button>
  );

  return (
    <div className="panel">
      {(error || failed) && <div className="alert alert-danger">{error || failed}</div>}
      {data?.messages.map((message, index) => (
        <div key={index} className={`bubble ${message.from}`}>
          <div className="pre-wrap">{message.text}</div>
          <div className="stat-note">{message.from === "customer" ? "You" : "Support"} · {formatTime(message.at)}</div>
        </div>
      ))}

      <div className="d-flex flex-wrap gap-2 mt-3">
        {data?.waiting_for === "confirmation" && <>{button("Yes, that solved it", true)}{button("No, still a problem", false)}</>}
        {data?.waiting_for === "details" && button("Send the requested details", undefined)}
        <Link to={`/tickets/${ticketId}`} target="_blank" className="btn btn-sm btn-primary">See it in the CRM</Link>
        <button type="button" className="btn btn-sm btn-link" onClick={onRestart}>New complaint</button>
      </div>
    </div>
  );
}

function CustomerSimulator() {
  const { user } = useAuth();
  const [form, setForm] = useState(SCENARIOS[0].form);
  const [ticketId, setTicketId] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const set = (name) => (event) => setForm({ ...form, [name]: event.target.value });

  const submit = async (event) => {
    event.preventDefault();
    setSending(true);
    setError("");
    try {
      const response = await api.post("/simulator/complaints", form);
      setTicketId(response.data.ticket_id);
    } catch (error) {
      setError(errorMessage(error, "Could not send the complaint."));
    } finally {
      setSending(false);
    }
  };

  const field = (name, label, extra) => (
    <div className="mb-2">
      <label className="form-label small mb-1" htmlFor={name}>{label}</label>
      <input id={name} className="form-control" value={form[name]} onChange={set(name)} {...extra} />
    </div>
  );

  return (
    <div className="container py-4 customer-page">
      <div className="alert alert-info small">
        Simulator: you are playing the customer. No real Amazon, Flipkart, email or phone service is connected.
      </div>
      <h1 className="h4 fw-bold mb-3">Customer complaint</h1>

      {user.role !== "demo" && <div className="alert alert-warning">Sign in with "Try the demo" to use the simulator.</div>}

      {user.role === "demo" && ticketId && <Conversation ticketId={ticketId} onRestart={() => setTicketId("")} />}

      {user.role === "demo" && !ticketId && (
        <form className="panel" onSubmit={submit}>
          <div className="d-flex flex-wrap gap-2 mb-3">
            {SCENARIOS.map((item) => (
              <button key={item.label} type="button" className="btn btn-sm btn-outline-primary" onClick={() => setForm(item.form)}>
                {item.label}
              </button>
            ))}
          </div>
          {error && <div className="alert alert-danger">{error}</div>}

          <label className="form-label small mb-1" htmlFor="source">Complaining through</label>
          <select id="source" className="form-select mb-2" value={form.source} onChange={set("source")}>
            {SOURCES.map((source) => <option key={source}>{source}</option>)}
          </select>
          {field("customer_name", "Your name", { required: true, maxLength: 100 })}
          {field("customer_email", "Your email", { required: true, type: "email", maxLength: 254 })}
          {field("order_id", "Order ID (optional)", { maxLength: 40 })}
          {field("subject", "Problem", { required: true, maxLength: 200 })}
          <label className="form-label small mb-1" htmlFor="description">Details</label>
          <textarea id="description" className="form-control mb-3" rows="3" required maxLength="5000" value={form.description} onChange={set("description")} />

          <button type="submit" className="btn btn-primary w-100" disabled={sending}>
            {sending ? "Sending. The AI Agent is working..." : "Send complaint"}
          </button>
        </form>
      )}
    </div>
  );
}

export default CustomerSimulator;
