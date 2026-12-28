import { Link } from "react-router-dom";
import Badge from "./Badge";
import { formatDate, HANDLING } from "../utils/options";

function TicketTable({ tickets, agents }) {
  const names = new Map(agents.map((agent) => [agent.id, agent.name]));

  return (
    <div className="table-responsive">
      <table className="table table-hover align-middle mb-0">
        <thead>
          <tr>
            {["Ticket ID", "Customer", "Issue", "Category", "Priority", "Sentiment", "Status", "Assigned", "Created", ""].map(
              (heading, i) => <th key={i}>{heading}</th>
            )}
          </tr>
        </thead>
        <tbody>
          {tickets.map((ticket) => (
            <tr key={ticket.ticket_id}>
              <td className="text-nowrap">
                <Link to={`/tickets/${ticket.ticket_id}`} className="fw-semibold">{ticket.ticket_id}</Link>
              </td>
              <td className="text-nowrap">
                {ticket.customer_name}
                <div className="text-muted small">{ticket.source || "Source not recorded"}</div>
              </td>
              <td className="issue-cell">{ticket.subject}</td>
              <td><Badge value={ticket.category} /></td>
              <td><Badge value={ticket.priority} /></td>
              <td><Badge value={ticket.sentiment} /></td>
              <td className="text-nowrap">
                <Badge value={ticket.status} />
                {ticket.handling && ticket.handling !== "new" && <div className="text-muted small">{HANDLING[ticket.handling]}</div>}
              </td>
              <td className="text-nowrap">{names.get(ticket.assigned_to) || <span className="text-muted">Unassigned</span>}</td>
              <td className="text-nowrap">{formatDate(ticket.created_at)}</td>
              <td>
                <Link to={`/tickets/${ticket.ticket_id}`} className="btn btn-sm btn-outline-primary" aria-label={`Open ${ticket.ticket_id}`}>
                  Open
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default TicketTable;
