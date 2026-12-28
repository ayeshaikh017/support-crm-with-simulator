import { Link } from "react-router-dom";
import useFetch from "../hooks/useFetch";
import PageHeader from "../components/PageHeader";
import States from "../components/States";
import Badge from "../components/Badge";

const TicketLink = ({ ticket }) => (
  <Link to={`/tickets/${ticket.ticket_id}`} className="d-block">{ticket.subject} <small className="text-muted">{ticket.ticket_id}</small></Link>
);

function AiInsights() {
  const { data, loading, error, reload } = useFetch("/insights");

  return (
    <>
      <PageHeader title="AI Insights" subtitle="Priority alerts, classification and possible duplicates." />
      <States loading={loading} error={error} onRetry={reload}>
        {data && (
          <div className="row g-3">
            <div className="col-12">
              <div className="panel ai-panel">
                <h2 className="h6 fw-bold">Ticket classification and sentiment</h2>
                <p className="mb-1">{data.ai.classified} of {data.ai.total} tickets have been classified by AI.</p>
                <p className="text-muted small mb-0">
                  {data.ai.configured
                    ? `AI is on (${data.ai.model}).`
                    : "AI is off because no API key is set on the server. Sample labels in the demo were written by hand."}
                </p>
              </div>
            </div>
            <div className="col-lg-6">
              <div className="panel h-100">
                <h2 className="h6 fw-bold mb-3">Priority alerts</h2>
                {data.urgent.length === 0 && <p className="text-muted mb-0">No open high-priority tickets.</p>}
                {data.urgent.map((ticket) => (
                  <div key={ticket.ticket_id} className="d-flex justify-content-between gap-2 mb-2">
                    <TicketLink ticket={ticket} />
                    <Badge value={ticket.priority} />
                  </div>
                ))}
              </div>
            </div>
            <div className="col-lg-6">
              <div className="panel h-100">
                <h2 className="h6 fw-bold">Possible duplicates</h2>
                <p className="text-muted small">Based on shared wording. Please check before acting.</p>
                {data.duplicates.length === 0 && <p className="text-muted mb-0">No similar open tickets found.</p>}
                {data.duplicates.map((pair) => (
                  <div key={pair.tickets.map((t) => t.ticket_id).join()} className="border rounded-3 p-2 mb-2">
                    <small className="text-muted">{pair.score}% similar</small>
                    {pair.tickets.map((ticket) => <TicketLink key={ticket.ticket_id} ticket={ticket} />)}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </States>
    </>
  );
}

export default AiInsights;
