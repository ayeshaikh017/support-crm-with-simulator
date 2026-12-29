// Common problems. Each demo customer matches a seeded order, so the AI has real records to check.
const PROBLEMS = [
  ["📦", "Where is my order?", "My order has not arrived yet. When will I get it?", "Anubhav Singh", "ORD-6006"],
  ["💸", "Refund not received", "I returned my item but have not received the refund.", "Rahul Verma", "ORD-2002"],
  ["💳", "Double payment", "I was charged twice for one order.", "Arjun Mehta", "ORD-4004"],
  ["📦", "Damaged product", "The mixer jar arrived broken. What should I do?", "Priya Sharma", "ORD-1001"],
  ["🔑", "Password reset", "My password reset link says it has expired.", "Rohan Das", ""],
  ["📱", "App crash", "The app closes when I tap Pay Now.", "Isha Patel", ""],
];

function QuickProblems({ onPick, onClose, disabled }) {
  return (
    <div className="quick-pop rise" role="dialog" aria-label="Common problems">
      <div className="d-flex justify-content-between mb-2">
        <strong>Common problems, tap to send</strong>
        <button type="button" className="btn-close" aria-label="Close" onClick={onClose} />
      </div>
      <div className="quick-grid">
        {PROBLEMS.map(([icon, label, text, name, order_id]) => (
          <button key={label} type="button" className="quick-card" disabled={disabled}
            onClick={() => onPick({ text, name, order_id, email: name.toLowerCase().replace(" ", ".") + "@example.com" })}>
            <span>{icon}</span>{label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default QuickProblems;
