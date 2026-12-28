import { useState } from "react";
import { Link } from "react-router-dom";
import useFetch from "../hooks/useFetch";
import PageHeader from "../components/PageHeader";
import Pagination from "../components/Pagination";
import States from "../components/States";
import { formatDate } from "../utils/options";

function Customers() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const list = useFetch("/customers", { search, page });

  const handleSubmit = (event) => {
    event.preventDefault();
    setSearch(new FormData(event.target).get("search").trim());
    setPage(1);
  };

  return (
    <>
      <PageHeader title="Customers" subtitle="Everyone who has raised a ticket." />
      <div className="panel">
        <form className="d-flex gap-2 mb-3" onSubmit={handleSubmit}>
          <input name="search" className="form-control" placeholder="Search by name or email..." aria-label="Search customers" />
          <button type="submit" className="btn btn-primary">Search</button>
        </form>

        <States loading={list.loading} error={list.error} onRetry={list.reload}
          empty={list.data?.items.length === 0} emptyText="No customers found.">
          <div className="table-responsive">
            <table className="table table-hover align-middle">
              <thead><tr><th>Customer</th><th>Email</th><th>Tickets</th><th>Not closed</th><th>Last ticket</th></tr></thead>
              <tbody>
                {list.data?.items.map((customer) => (
                  <tr key={customer.email}>
                    <td className="fw-semibold">{customer.name}</td>
                    <td><Link to={`/tickets?customer_email=${encodeURIComponent(customer.email)}`}>{customer.email}</Link></td>
                    <td>{customer.tickets}</td>
                    <td>{customer.open}</td>
                    <td>{formatDate(customer.last_ticket_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </States>

        {list.data && <Pagination page={list.data.page} pages={list.data.pages} total={list.data.total} onChange={setPage} />}
      </div>
    </>
  );
}

export default Customers;
