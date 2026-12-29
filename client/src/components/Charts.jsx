// Small SVG charts, so no chart library is needed.
const COLORS = ["#4f46e5", "#9333ea", "#10b981", "#f59e0b", "#0ea5e9", "#ef4444", "#a1a1aa"];

export function TrendChart({ data }) {
  const width = 600;
  const height = 220;
  const max = Math.max(4, ...data.flatMap((day) => [day.created, day.resolved]));
  const x = (i) => 34 + (i * (width - 54)) / Math.max(1, data.length - 1);
  const y = (value) => height - 24 - (value / max) * (height - 40);
  const line = (key) => data.map((day, i) => `${x(i)},${y(day[key])}`).join(" ");
  const step = Math.max(1, Math.ceil(data.length / 7));

  return (
    <>
      <div className="small mb-2">
        <span className="dot" style={{ background: COLORS[0] }} /> Created
        <span className="dot ms-3" style={{ background: COLORS[1] }} /> Resolved
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" role="img" aria-label="Tickets created and resolved per day">
        {[0, 0.5, 1].map((part) => (
          <g key={part}>
            <line x1="34" x2={width - 10} y1={y(max * part)} y2={y(max * part)} stroke="#e8e6f5" />
            <text x="0" y={y(max * part) + 4} fontSize="11" fill="#77748f">{Math.round(max * part)}</text>
          </g>
        ))}
        {["created", "resolved"].map((key, i) => (
          <polyline key={key} points={line(key)} fill="none" stroke={COLORS[i]} strokeWidth="2.5" strokeLinejoin="round" />
        ))}
        {data.map((day, i) => (
          <g key={day.date}>
            {["created", "resolved"].map((key, j) => (
              <circle key={key} cx={x(i)} cy={y(day[key])} r="3" fill={COLORS[j]}>
                <title>{`${day.date}: ${day[key]} ${key}`}</title>
              </circle>
            ))}
            {i % step === 0 && (
              <text x={x(i)} y={height - 4} fontSize="11" textAnchor="middle" fill="#77748f">{day.date.slice(5)}</text>
            )}
          </g>
        ))}
      </svg>
    </>
  );
}

export function Donut({ values }) {
  const entries = Object.entries(values).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((sum, [, count]) => sum + count, 0);

  if (!total) return <p className="text-muted">No tickets yet.</p>;

  const offsets = entries.map((_, i) => entries.slice(0, i).reduce((sum, [, count]) => sum + count, 0));

  return (
    <div className="d-flex flex-wrap align-items-center gap-3">
      <svg viewBox="0 0 42 42" width="150" height="150" role="img" aria-label="Tickets by group">
        {entries.map(([label, count], i) => (
          <circle key={label} cx="21" cy="21" r="15.9155" fill="none" stroke={COLORS[i % COLORS.length]} strokeWidth="6"
            strokeDasharray={`${(count / total) * 100} ${100 - (count / total) * 100}`}
            strokeDashoffset={25 - (offsets[i] / total) * 100}>
            <title>{`${label}: ${count}`}</title>
          </circle>
        ))}
        <text x="21" y="23" textAnchor="middle" fontSize="7" fontWeight="700">{total}</text>
      </svg>
      <ul className="list-unstyled small mb-0 flex-grow-1">
        {entries.map(([label, count], i) => (
          <li key={label} className="d-flex justify-content-between gap-3 mb-1">
            <span><span className="dot" style={{ background: COLORS[i % COLORS.length] }} /> {label}</span>
            <span className="text-muted">{Math.round((count / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Bars({ items, onSelect }) {
  const max = Math.max(1, ...items.map(([, value]) => value));

  return items.map(([label, value]) => (
    <button key={label} type="button" className="bar-btn mb-3" onClick={() => onSelect?.(label)}
      disabled={label === "Not set" || label === "Uncategorised"}>
      <div className="d-flex justify-content-between small mb-1"><span>{label}</span><strong>{value}</strong></div>
      <div className="bar-track"><div className="bar-fill" style={{ width: `${(value / max) * 100}%` }} /></div>
    </button>
  ));
}
