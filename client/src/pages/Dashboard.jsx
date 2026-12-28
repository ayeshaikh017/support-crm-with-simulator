import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../auth/authContext";
import useFetch from "../hooks/useFetch";
import PageHeader from "../components/PageHeader";
import StatCard from "../components/StatCard";
import States from "../components/States";
import TicketTable from "../components/TicketTable";
import { TrendChart, Donut, Bars } from "../components/Charts";
import { errorMessage, formatTime } from "../utils/options";

const Card = ({ title, width, children }) => (
  <div className={width}>
    <div className="panel h-100">
      <h2 className="h6 fw-bold mb-3">{title}</h2>
      {children}
    </div>
  </div>
);

function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [days, setDays] = useState(7);
  const [error, setError] = useState("");
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const stats = useFetch("/stats/dashboard", { days, tz });
  const recent = useFetch("/tickets", { page: 1, limit: 5 });
  const agents = useFetch("/agents");
  const data = stats.data;
  const agentList = agents.data?.items || [];

  const simulate = async () => {
    setError("");
    try {
      const response = await api.post("/integrations/simulate");
      navigate(`/tickets/${response.data.ticket_id}`);
    } catch (error) {
      setError(errorMessage(error, "Could not create a sample complaint."));
    }
  };

  return (
    <>
      <PageHeader title={`Welcome, ${user.name.split(" ")[0]}`} subtitle="Complaints from every source.">
        <div className="d-flex gap-2">
          {user.role === "demo" && (
            <button type="button" className="btn btn-primary" onClick={simulate}>Simulate partner complaint</button>
          )}
          <select className="form-select w-auto" value={days} onChange={(event) => setDays(Number(event.target.value))} aria-label="Period">
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
        </div>
      </PageHeader>
      {error && <div className="alert alert-danger">{error}</div>}

      <States loading={stats.loading} error={stats.error} onRetry={stats.reload}>
        {data && (
          <>
            <div className="row row-cols-1 row-cols-sm-2 row-cols-xl-5 g-3 mb-3">
              <div className="col"><StatCard label="Total complaints" value={data.totals.total} icon="tickets" tone="blue" /></div>
              <div className="col"><StatCard label="AI-resolved" value={data.ai_resolved} icon="ai" /></div>
              <div className="col"><StatCard label="Escalated to people" value={data.escalated} icon="agents" tone="amber" /></div>
              <div className="col"><StatCard label="Pending" value={data.totals.open + data.totals.in_progress} icon="clock" tone="amber" note={`${data.awaiting_customer} waiting for customer`} /></div>
              <div className="col"><StatCard label="Resolution rate" value={data.resolution_rate === null ? "No data" : `${data.resolution_rate}%`} icon="check" tone="green" note="All time" /></div>
            </div>

            <div className="row g-3 mb-3">
              <Card title="Created and resolved" width="col-xl-6"><TrendChart data={data.trend} /></Card>
              <Card title="Complaint sources" width="col-md-6 col-xl-3"><Donut values={data.sources} /></Card>
              <Card title="Priority" width="col-md-6 col-xl-3"><Bars items={Object.entries(data.priorities)} /></Card>
              <Card title="AI Agent activity" width="col-lg-7">
                {data.ai_activity.length === 0 && <p className="text-muted mb-0">No AI Agent actions yet.</p>}
                {data.ai_activity.map((item, index) => (
                  <div key={index} className="d-flex justify-content-between gap-3 small mb-2">
                    <span><Link to={`/tickets/${item.ticket_id}`}>{item.ticket_id}</Link> · {item.action}</span>
                    <span className="text-muted text-nowrap">{formatTime(item.at)}</span>
                  </div>
                ))}
              </Card>
              <Card title="Human agent workload (not closed)" width="col-lg-5">
                <Bars items={agentList.filter((agent) => agent.role === "agent").map((agent) => [agent.name, agent.open])} />
              </Card>
            </div>
          </>
        )}
      </States>

      <div className="panel">
        <div className="d-flex justify-content-between mb-3">
          <h2 className="h6 fw-bold mb-0">Recent complaints</h2>
          <Link to="/tickets">View all</Link>
        </div>
        <States loading={recent.loading} error={recent.error} onRetry={recent.reload}
          empty={recent.data?.items.length === 0} emptyText="No complaints yet. Add the first one.">
          {recent.data && <TicketTable tickets={recent.data.items} agents={agentList} />}
        </States>
      </div>
    </>
  );
}

export default Dashboard;
