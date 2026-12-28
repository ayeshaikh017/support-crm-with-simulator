import Icon from "./Icon";

function StatCard({ label, value, icon, tone = "violet", note }) {
  return (
    <div className="panel stat h-100">
      <span className={`stat-icon tone-${tone}`}><Icon name={icon} size={22} /></span>
      <div>
        <div className="stat-value">{value}</div>
        <div className="text-muted small">{label}</div>
        {note && <div className="text-muted stat-note">{note}</div>}
      </div>
    </div>
  );
}

export default StatCard;
