// Shows how the AI read the problem.
function Insight({ run }) {
  if (!run?.understanding) return null;
  const percent = Math.round((run.confidence || 0) * 100);
  return (
    <details className="insight">
      <summary>AI analysis · {percent}% confident</summary>
      <div>{run.understanding}</div>
      {run.sources?.length > 0 && <div className="text-muted">Policies: {run.sources.map((s) => s.title).join(", ")}</div>}
    </details>
  );
}

export default Insight;
