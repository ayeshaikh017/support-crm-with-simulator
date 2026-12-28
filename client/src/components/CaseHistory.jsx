import { formatDate, formatTime } from "../utils/options";

export function OrderRecord({ order }) {
  const rows = [
    ["Item", order.item],
    ["Amount", `₹${order.amount}`],
    ["Order", order.order_status],
    ["Delivered", order.delivered_at && formatDate(order.delivered_at)],
    ["Payments taken", order.payment_count],
    ["Refund", order.refund_status],
  ];

  return (
    <div className="panel mb-3">
      <h2 className="h6 fw-bold">Order record <span className="text-muted small">(simulated)</span></h2>
      <dl className="row small mb-0">
        {rows.filter(([, value]) => value).map(([label, value]) => (
          <div className="col-6 col-md-4" key={label}><dt>{label}</dt><dd>{value}</dd></div>
        ))}
      </dl>
    </div>
  );
}

export function Timeline({ items }) {
  return (
    <div className="panel mt-3">
      <h2 className="h6 fw-bold mb-3">History</h2>
      {items.length === 0 && <p className="text-muted mb-0">No history recorded.</p>}
      <ul className="timeline">
        {[...items].reverse().map((item, index) => (
          <li key={index}>
            <div className="small"><strong>{item.actor || "Staff"}</strong> · {item.action}</div>
            {item.detail && <div className="small text-muted pre-wrap">{item.detail}</div>}
            <div className="text-muted stat-note">{formatTime(item.at)}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}
