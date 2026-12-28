import { useState } from "react";
import useFetch from "../hooks/useFetch";
import PageHeader from "../components/PageHeader";
import States from "../components/States";
import { TrendChart, Donut, Bars } from "../components/Charts";
import { formatDuration } from "../utils/options";

function Analytics() {
  const [days, setDays] = useState(30);
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const { data, loading, error, reload } = useFetch("/stats/dashboard", { days, tz });

  return (
    <>
      <PageHeader title="Analytics" subtitle="Calculated from your tickets.">
        <div className="btn-group">
          {[7, 30, 90].map((value) => (
            <button key={value} type="button" className={`btn ${days === value ? "btn-primary" : "btn-outline-primary"}`} onClick={() => setDays(value)}>
              {value}D
            </button>
          ))}
        </div>
      </PageHeader>

      <States loading={loading} error={error} onRetry={reload}>
        {data && (
          <div className="row g-3">
            <div className="col-12">
              <div className="panel">
                <h2 className="h6 fw-bold">Created and resolved</h2>
                <TrendChart data={data.trend} />
              </div>
            </div>
            <div className="col-lg-4">
              <div className="panel h-100">
                <h2 className="h6 fw-bold mb-3">Open vs resolved</h2>
                <Bars items={[["Open", data.totals.open], ["In Progress", data.totals.in_progress], ["Closed (resolved)", data.totals.closed]]} />
                <p className="small text-muted mb-0">Average time to first internal note: {formatDuration(data.avg_first_note_ms)}</p>
              </div>
            </div>
            <div className="col-lg-4">
              <div className="panel h-100"><h2 className="h6 fw-bold mb-3">Category</h2><Donut values={data.categories} /></div>
            </div>
            <div className="col-lg-4">
              <div className="panel h-100"><h2 className="h6 fw-bold mb-3">Sentiment</h2><Donut values={data.sentiments} /></div>
            </div>
          </div>
        )}
      </States>
    </>
  );
}

export default Analytics;
