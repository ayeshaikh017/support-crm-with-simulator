import { useEffect, useState } from "react";
import useFetch from "../hooks/useFetch";
import StatCard from "../components/StatCard";
import States from "../components/States";
import TicketDrawer from "../components/TicketDrawer";
import Insight from "../components/Insight";
import { TrendChart, Bars } from "../components/Charts";
import { HANDLING, formatTime } from "../utils/options";

const Card = ({ title, width, children }) => (
  <div className={width}>
    <div className="panel h-100">
      <h2 className="h6 fw-bold mb-3">{title}</h2>
      {children}
    </div>
  </div>
);

// Charts, complaints and customers on one screen.
function Dashboard() {
  const [open, setOpen] = useState("");
  const [search, setSearch] = useState("");
  const [days, setDays] = useState(7);
  const [filter, setFilter] = useState({});
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const stats = useFetch("/stats/dashboard", { days, tz });
  const tickets = useFetch("/tickets", { page: 1, limit: 15, search, ...filter });
  const customers = useFetch("/customers", { page: 1, limit: 8 });
  const data = stats.data;
  const reloadStats = stats.reload;
  const reloadTickets = tickets.reload;

  // New escalations appear without a manual refresh.
  useEffect(() => {
    const timer = setInterval(() => { reloadStats(); reloadTickets(); }, 8000);
    return () => clearInterval(timer);
  }, [reloadStats, reloadTickets]);

  return (
    <>
      <States loading={stats.loading} error={stats.error} onRetry={stats.reload}>
        {data && (
          <div className="row g-3 mb-3">
            <div className="col-12 d-flex gap-2 justify-content-end">
              {[7, 30, 90].map((d) => (
                <button key={d} type="button" className={`btn btn-sm ${days === d ? "btn-primary" : "btn-outline-primary"}`} onClick={() => setDays(d)}>{d} days</button>
              ))}
            </div>
            {[
              ["Total complaints", data.totals.total, "tickets", "blue", {}],
              ["Open", data.totals.open, "tickets", "violet", { status: "Open" }],
              ["Sent to people", data.escalated, "agents", "amber", { handling: "escalated" }],
              ["Resolved", data.totals.closed, "check", "green", { status: "Closed" }],
            ].map(([label, value, icon, tone, next]) => (
              <div key={label} className="col-6 col-lg-3">
                <button type="button" className="stat-btn" onClick={() => setFilter(next)}>
                  <StatCard label={label} value={value} icon={icon} tone={tone} />
                </button>
              </div>
            ))}
            <Card title="Created and resolved" width="col-lg-6"><TrendChart data={data.trend} /></Card>
            <Card title="Problem type (click to filter)" width="col-md-6 col-lg-3">
              <Bars items={Object.entries(data.categories)} onSelect={(category) => setFilter({ category })} />
            </Card>
            <Card title="Priority (click to filter)" width="col-md-6 col-lg-3">
              <Bars items={Object.entries(data.priorities)} onSelect={(priority) => setFilter({ priority })} />
            </Card>
          </div>
        )}
      </States>

      <div className="row g-3">
        <Card title="Complaints (click one to chat)" width="col-lg-8">
          <input className="form-control mb-2" placeholder="Search" aria-label="Search complaints" value={search} onChange={(e) => setSearch(e.target.value)} />
          {Object.keys(filter).length > 0 && (
            <button type="button" className="btn btn-sm btn-warning mb-2" onClick={() => setFilter({})}>Filter: {Object.values(filter).join(", ")} ✕</button>
          )}
          {tickets.data?.items.length === 0 && <p className="text-muted small">No complaints match.</p>}
          <div className="table-responsive">
            <table className="table table-hover align-middle small">
              <tbody>
                {tickets.data?.items.map((t) => (
                  <tr key={t.ticket_id} className="rise" onClick={() => setOpen(t.ticket_id)}>
                    <td><button type="button" className="btn btn-link btn-sm p-0">{t.ticket_id}</button></td>
                    <td>{t.customer_name}<div className="text-muted">{t.subject}</div><Insight run={t.agent_run} /></td>
                    <td><span className={`badge ${t.handling === "escalated" ? "text-bg-warning" : "text-bg-light"}`}>{HANDLING[t.handling]}</span></td>
                    <td className="text-muted">{formatTime(t.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card title="Customers" width="col-lg-4">
          {customers.data?.items.map((c) => (
            <button key={c.email} type="button" className="customer-row" onClick={() => setSearch(c.email)}>
              <span>{c.name}<small>{c.email}</small></span>
              <span className="badge text-bg-light">{c.tickets}</span>
            </button>
          ))}
        </Card>
      </div>
      {open && <TicketDrawer key={open} id={open} onClose={() => setOpen("")} />}
    </>
  );
}

export default Dashboard;
