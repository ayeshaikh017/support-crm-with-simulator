function Pagination({ page, pages, total, onChange }) {
  return (
    <div className="d-flex justify-content-between align-items-center pt-3">
      <small className="text-muted">{total} total · page {page} of {pages}</small>
      <div className="btn-group">
        <button type="button" className="btn btn-sm btn-outline-primary" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          Previous
        </button>
        <button type="button" className="btn btn-sm btn-outline-primary" disabled={page >= pages} onClick={() => onChange(page + 1)}>
          Next
        </button>
      </div>
    </div>
  );
}

export default Pagination;
