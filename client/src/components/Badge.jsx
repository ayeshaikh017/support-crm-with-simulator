function Badge({ value, empty = "—" }) {
  if (!value) return <span className="text-muted">{empty}</span>;

  return <span className={`tag tag-${value.toLowerCase().replace(/\s+/g, "-")}`}>{value}</span>;
}

export default Badge;
