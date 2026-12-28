import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import useFetch from "../hooks/useFetch";
import Badge from "./Badge";
import { errorMessage } from "../utils/options";

function AiPanel({ ticket, onChange }) {
  const similar = useFetch(`/tickets/${ticket.ticket_id}/similar`);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [reply, setReply] = useState("");
  const [copied, setCopied] = useState(false);
  const ai = ticket.ai || {};

  const run = async (name, action) => {
    setBusy(name);
    setError("");
    try {
      await action();
    } catch (error) {
      setError(errorMessage(error, "The AI request failed."));
    } finally {
      setBusy("");
    }
  };

  const classify = () =>
    run("classify", async () => {
      await api.post(`/tickets/${ticket.ticket_id}/classify`);
      onChange();
    });

  const draft = () =>
    run("reply", async () => {
      const response = await api.post(`/tickets/${ticket.ticket_id}/suggest-reply`);
      setReply(response.data.reply);
      setCopied(false);
    });

  const send = () =>
    run("send", async () => {
      await api.post(`/tickets/${ticket.ticket_id}/reply`, { message: reply });
      setReply("");
      onChange();
    });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(reply);
      setCopied(true);
    } catch {
      setError("Copy failed. Select the text and copy it.");
    }
  };

  return (
    <div className="panel ai-panel mb-3">
      <h2 className="h6 fw-bold mb-3">Agent tools</h2>
      {error && <div className="alert alert-danger">{error}</div>}

      {ai.status === "done" && (
        <p className="d-flex flex-wrap gap-2 align-items-center">
          AI suggested: <Badge value={ai.category} /> <Badge value={ai.priority} /> <Badge value={ai.sentiment} />
        </p>
      )}
      {ai.status === "pending" && <p className="text-muted">Classification is in progress...</p>}
      {ai.status === "failed" && <p className="text-danger">Classification failed. You can retry.</p>}

      <div className="d-flex flex-wrap gap-2">
        <button type="button" className="btn btn-sm btn-outline-primary" disabled={Boolean(busy)} onClick={classify}>
          {busy === "classify" ? "Classifying..." : ai.status && ai.status !== "none" ? "Run classification again" : "Classify with AI"}
        </button>
        <button type="button" className="btn btn-sm btn-primary" disabled={Boolean(busy)} onClick={draft}>
          {busy === "reply" ? "Drafting..." : "Suggest a reply"}
        </button>
      </div>

      {reply && (
        <div className="mt-3">
          <label className="form-label small text-muted" htmlFor="reply">
            AI draft. Check and edit it before sending.
          </label>
          <textarea id="reply" className="form-control mb-2" rows="6" value={reply} onChange={(event) => setReply(event.target.value)} />
          <button type="button" className="btn btn-sm btn-outline-primary" onClick={copy}>{copied ? "Copied" : "Copy"}</button>
          <button type="button" className="btn btn-sm btn-primary ms-2" disabled={Boolean(busy) || !reply.trim()} onClick={send}>
            Send (simulated)
          </button>
        </div>
      )}

      <h3 className="h6 mt-4">Similar tickets <span className="text-muted small">(by shared wording)</span></h3>
      {similar.loading && <p className="text-muted small mb-0">Checking...</p>}
      {similar.error && <p className="text-danger small mb-0">{similar.error}</p>}
      {similar.data?.items.length === 0 && <p className="text-muted small mb-0">No similar tickets found.</p>}
      {similar.data?.items.map((item) => (
        <div key={item.ticket_id} className="d-flex justify-content-between gap-2 small mb-1">
          <Link to={`/tickets/${item.ticket_id}`}>{item.subject}</Link>
          <span className="text-muted text-nowrap">{item.score}% · {item.status}</span>
        </div>
      ))}
    </div>
  );
}

export default AiPanel;
