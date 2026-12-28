function States({ loading, error, empty, emptyText = "Nothing here yet.", onRetry, children }) {
  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert alert-danger d-flex justify-content-between align-items-center">
        {error}
        {onRetry && (
          <button type="button" className="btn btn-sm btn-outline-danger" onClick={onRetry}>Retry</button>
        )}
      </div>
    );
  }

  if (empty) return <div className="text-center text-muted py-5">{emptyText}</div>;

  return children;
}

export default States;
