import { useEffect, useState } from "react";
import api from "../services/api";
import useFetch from "../hooks/useFetch";
import Chat from "./Chat";
import { errorMessage } from "../utils/options";

// A side panel, so the agent replies without leaving the dashboard.
function TicketDrawer({ id, onClose }) {
  const { data, reload } = useFetch(`/chat/${id}`);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const ticket = data?.ticket;

  useEffect(() => {
    const timer = setInterval(reload, 4000);
    return () => clearInterval(timer);
  }, [reload]);

  const send = async (event) => {
    event.preventDefault();
    setError("");
    try {
      await api.post(`/chat/${id}/agent`, { text });
      setText("");
      reload();
    } catch (error) {
      setError(errorMessage(error, "Could not send."));
    }
  };

  return (
    <aside className="drawer">
      <div className="d-flex justify-content-between">
        <h2 className="h6 fw-bold">{id}</h2>
        <button type="button" className="btn-close" aria-label="Close" onClick={onClose} />
      </div>
      {ticket && (
        <p className="small text-muted">
          {ticket.customer_name}: {ticket.subject}
          {ticket.escalation_reason && <><br />Escalated: {ticket.escalation_reason}</>}
        </p>
      )}
      <Chat messages={ticket?.messages} mine="agent" />
      {error && <div className="alert alert-danger">{error}</div>}
      {ticket && ticket.status !== "Closed" && (
        <form className="d-flex gap-2" onSubmit={send}>
          <input className="form-control" value={text} onChange={(e) => setText(e.target.value)} placeholder="Reply to customer" aria-label="Reply" required />
          <button type="submit" className="btn btn-primary">Send</button>
        </form>
      )}
    </aside>
  );
}

export default TicketDrawer;
