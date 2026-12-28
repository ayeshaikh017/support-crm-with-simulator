import { Link, useParams } from "react-router-dom";
import useFetch from "../hooks/useFetch";
import States from "../components/States";
import Badge from "../components/Badge";
import AiPanel from "../components/AiPanel";
import AgentPanel from "../components/AgentPanel";
import { OrderRecord, Timeline } from "../components/CaseHistory";
import UpdateTicketForm from "../components/UpdateTicketForm";

function TicketDetail() {
  const { ticketId } = useParams();
  const { data, loading, error, reload } = useFetch(`/tickets/${ticketId}`);
  const agents = useFetch("/agents");

  const ticket = data?.ticket;

  return (
    <>
      <Link to="/tickets" className="d-inline-block mb-3">← Back to complaints</Link>

      <States loading={loading && !data} error={data ? "" : error} onRetry={reload}>
        {ticket && (
          <div className="row g-3">
            <div className="col-lg-8">
              <div className="panel mb-3">
                <div className="d-flex justify-content-between align-items-start gap-3">
                  <div>
                    <div className="text-muted small">{ticket.ticket_id} · {ticket.source || "Source not recorded"}{ticket.order_id && ` · Order ${ticket.order_id}`}{ticket.is_demo && " · Sample data"}</div>
                    <h1 className="h3 fw-bold">{ticket.subject}</h1>
                    <div className="text-muted small">Created {new Date(ticket.created_at).toLocaleString()}</div>
                  </div>
                  <Badge value={ticket.status} />
                </div>
                <hr />
                <h2 className="h6 fw-bold">Customer</h2>
                <p className="mb-0"><strong>{ticket.customer_name}</strong></p>
                <p className="text-muted">{ticket.customer_email}</p>
                <h2 className="h6 fw-bold mt-4">Description</h2>
                <p className="pre-wrap mb-0">{ticket.description}</p>
              </div>

              {data.order && <OrderRecord order={data.order} />}
              <AgentPanel key={`agent-${ticket.ticket_id}`} ticket={ticket} onChange={reload} />
              <AiPanel key={ticket.ticket_id} ticket={ticket} onChange={reload} />

              <div className="panel">
                <h2 className="h6 fw-bold mb-3">Internal notes</h2>
                {data.notes.length === 0 && <p className="text-muted mb-0">No notes added yet.</p>}
                {data.notes.map((note) => (
                  <div key={note._id} className="border rounded-3 p-3 mb-2">
                    <p className="pre-wrap mb-1">{note.note_text}</p>
                    <small className="text-muted">{new Date(note.created_at).toLocaleString()}</small>
                  </div>
                ))}
              </div>
              <Timeline items={ticket.activity || []} />
            </div>

            <div className="col-lg-4">
              {/* The key resets the form whenever the saved ticket changes. */}
              <UpdateTicketForm key={`${ticket.updated_at}-${ticket.category}-${ticket.priority}-${ticket.sentiment}`}
                ticket={ticket} agents={agents.data?.items || []} onSaved={reload} />
            </div>
          </div>
        )}
      </States>
    </>
  );
}

export default TicketDetail;
