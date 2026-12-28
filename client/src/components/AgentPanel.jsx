import { useState } from "react";
import api from "../services/api";
import Badge from "./Badge";
import { errorMessage, HANDLING } from "../utils/options";

// What the AI Agent did with this complaint, and what a person can do next.
function AgentPanel({ ticket, onChange }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = ticket.agent_run?.action ? ticket.agent_run : null;
  const handling = ticket.handling || "new";

  const post = async (path, body) => {
    setBusy(true);
    setError("");
    try {
      await api.post(`/tickets/${ticket.ticket_id}/${path}`, body);
    } catch (error) {
      setError(errorMessage(error, "The request failed."));
    } finally {
      setBusy(false);
      onChange();
    }
  };

  const button = (label, path, body, style = "btn-outline-primary") => (
    <button type="button" className={`btn btn-sm ${style}`} disabled={busy} onClick={() => post(path, body)}>
      {label}
    </button>
  );

  return (
    <div className="panel ai-panel mb-3">
      <div className="d-flex justify-content-between gap-2 mb-3">
        <h2 className="h6 fw-bold mb-0">AI Agent</h2>
        <span className="small fw-semibold">{HANDLING[handling]}</span>
      </div>
      {error && <div className="alert alert-danger">{error}</div>}
      {ticket.escalation_reason && handling !== "resolved" && (
        <div className="alert alert-warning py-2">Escalated: {ticket.escalation_reason}</div>
      )}

      {run && (
        <dl className="small">
          <dt>What it understood</dt>
          <dd>{run.understanding} {ticket.category && <Badge value={ticket.category} />}</dd>
          <dt>Knowledge it looked at</dt>
          <dd>{run.sources?.length ? run.sources.map((source) => source.title).join(", ") : "No matching article"}</dd>
          <dt>Decision</dt>
          <dd>
            {{ answer: "Replied to the customer", request_info: "Asked the customer for details", escalate: "Passed to a person" }[run.action]}
            {typeof run.confidence === "number" && ` (model's own confidence: ${Math.round(run.confidence * 100)}%)`}
          </dd>
          {run.reply && (<><dt>Reply (simulated, not really sent)</dt><dd className="pre-wrap">{run.reply}</dd></>)}
        </dl>
      )}
      {!run && <p className="text-muted small">The agent has not worked on this complaint.</p>}

      <div className="d-flex flex-wrap gap-2">
        {handling === "new" && ticket.status !== "Closed" && button(busy ? "Working..." : "Run AI Agent", "agent", {}, "btn-primary")}
        {handling !== "human" && ticket.status !== "Closed" && button("Take over", "take-over")}
        {handling === "awaiting_customer" && (
          run?.action === "request_info"
            ? button("Simulate: customer sends details", "customer-response", {})
            : <>
                {button("Simulate: customer says solved", "customer-response", { solved: true })}
                {button("Simulate: not solved", "customer-response", { solved: false })}
              </>
        )}
      </div>
    </div>
  );
}

export default AgentPanel;
