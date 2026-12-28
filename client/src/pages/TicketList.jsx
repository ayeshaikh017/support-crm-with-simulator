import { useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import useFetch from "../hooks/useFetch";
import PageHeader from "../components/PageHeader";
import Pagination from "../components/Pagination";
import States from "../components/States";
import TicketTable from "../components/TicketTable";
import { STATUSES, CATEGORIES, PRIORITIES, SOURCES, HANDLING } from "../utils/options";

function TicketList() {
  const [params, setParams] = useSearchParams();
  const urlSearch = params.get("search") || "";
  const [draft, setDraft] = useState({ value: urlSearch, source: urlSearch });
  const timer = useRef(null);
  const search = draft.source === urlSearch ? draft.value : urlSearch;

  // Filters live in the URL, so they survive a refresh and can be shared.
  const setFilter = (name, value) => {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(name, value);
        else next.delete(name);
        if (name !== "page") next.delete("page");
        return next;
      },
      { replace: true }
    );
  };

  const handleSearch = (value) => {
    setDraft({ value, source: urlSearch });
    clearTimeout(timer.current);
    // Wait until typing pauses before asking the server.
    timer.current = setTimeout(() => setFilter("search", value.trim()), 350);
  };

  const list = useFetch("/tickets", { page: 1, ...Object.fromEntries(params) });
  const agents = useFetch("/agents");
  const agentList = agents.data?.items || [];

  const select = (name, label, options) => (
    <div className="col-6 col-lg">
      <select className="form-select" aria-label={label} value={params.get(name) || ""} onChange={(event) => setFilter(name, event.target.value)}>
        <option value="">{label}</option>
        {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
    </div>
  );

  return (
    <>
      <PageHeader title="Complaints" subtitle="Every source, in one place.">
        <Link to="/create-ticket" className="btn btn-primary">+ New complaint</Link>
      </PageHeader>

      <div className="panel">
        <div className="row g-2 mb-3">
          <div className="col-12">
            <input className="form-control" aria-label="Search tickets" placeholder="Search by ID, name, email, subject or description..."
              value={search} onChange={(event) => handleSearch(event.target.value)} />
          </div>
          {select("source", "All sources", SOURCES.map((v) => [v, v]))}
          {select("handling", "Any handling", Object.entries(HANDLING))}
          {select("status", "All statuses", STATUSES.map((v) => [v, v]))}
          {select("category", "All categories", CATEGORIES.map((v) => [v, v]))}
          {select("priority", "All priorities", PRIORITIES.map((v) => [v, v]))}
          {select("assigned_to", "Anyone", [["me", "Assigned to me"], ["unassigned", "Unassigned"], ...agentList.map((a) => [a.id, a.name])])}
          {select("sort", "Newest first", [["oldest", "Oldest first"], ["priority", "By priority"], ["updated", "Recently updated"]])}
        </div>

        {params.get("customer_email") && (
          <div className="alert alert-light border d-flex justify-content-between align-items-center py-2">
            Tickets from {params.get("customer_email")}
            <button type="button" className="btn-close" aria-label="Clear customer filter" onClick={() => setFilter("customer_email", "")} />
          </div>
        )}

        <States loading={list.loading} error={list.error} onRetry={list.reload}
          empty={list.data?.items.length === 0} emptyText="No tickets found.">
          {list.data && <TicketTable tickets={list.data.items} agents={agentList} />}
        </States>

        {list.data && (
          <Pagination page={list.data.page} pages={list.data.pages} total={list.data.total}
            onChange={(page) => setFilter("page", String(page))} />
        )}
      </div>
    </>
  );
}

export default TicketList;
