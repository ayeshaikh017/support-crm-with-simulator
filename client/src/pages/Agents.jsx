import { useState } from "react";
import { useAuth } from "../auth/authContext";
import api from "../services/api";
import useFetch from "../hooks/useFetch";
import PageHeader from "../components/PageHeader";
import States from "../components/States";
import { errorMessage } from "../utils/options";

function Agents() {
  const { user } = useAuth();
  const isAdmin = user.role === "admin";
  const list = useFetch("/agents");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async (action) => {
    setSaving(true);
    setError("");
    try {
      await action();
      list.reload();
    } catch (error) {
      setError(errorMessage(error, "Request failed."));
    } finally {
      setSaving(false);
    }
  };

  const addAgent = (event) => {
    event.preventDefault();
    save(async () => {
      await api.post("/agents", form);
      setForm({ name: "", email: "", password: "" });
    });
  };

  const remove = (agent) => {
    if (window.confirm(`Remove ${agent.name}? Their tickets become unassigned.`)) {
      save(() => api.delete(`/agents/${agent.id}`));
    }
  };

  return (
    <>
      <PageHeader title="Agents" subtitle="Your team and their workload." />
      {error && <div className="alert alert-danger">{error}</div>}

      <div className="panel mb-3">
        <States loading={list.loading} error={list.error} onRetry={list.reload}
          empty={list.data?.items.length === 0} emptyText="No agents yet.">
          <div className="table-responsive">
            <table className="table align-middle mb-0">
              <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Not closed</th><th>Total assigned</th>{isAdmin && <th />}</tr></thead>
              <tbody>
                {list.data?.items.map((agent) => (
                  <tr key={agent.id}>
                    <td className="fw-semibold">{agent.name}</td>
                    <td>{agent.email}</td>
                    <td className="text-capitalize">{agent.role}</td>
                    <td>{agent.open}</td>
                    <td>{agent.total}</td>
                    {isAdmin && (
                      <td>
                        {agent.role !== "admin" && (
                          <button type="button" className="btn btn-sm btn-outline-danger" disabled={saving} onClick={() => remove(agent)}>Remove</button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </States>
      </div>

      {isAdmin && (
        <form className="panel" onSubmit={addAgent}>
          <h2 className="h6 fw-bold mb-3">Add an agent</h2>
          <div className="row g-2">
            {[["name", "Name", "text"], ["email", "Email", "email"], ["password", "Password (10+ characters)", "password"]].map(
              ([name, label, type]) => (
                <div className="col-md" key={name}>
                  <input className="form-control" type={type} placeholder={label} aria-label={label} required
                    autoComplete={name === "password" ? "new-password" : "off"} minLength={name === "password" ? 10 : undefined}
                    value={form[name]} onChange={(event) => setForm({ ...form, [name]: event.target.value })} />
                </div>
              )
            )}
            <div className="col-md-auto"><button type="submit" className="btn btn-primary w-100" disabled={saving}>Add agent</button></div>
          </div>
        </form>
      )}
    </>
  );
}

export default Agents;
