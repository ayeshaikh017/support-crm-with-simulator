import { useState } from "react";
import api from "../services/api";
import useFetch from "../hooks/useFetch";
import { useAuth } from "../auth/authContext";
import PageHeader from "../components/PageHeader";
import States from "../components/States";
import Badge from "../components/Badge";
import { CATEGORIES, errorMessage } from "../utils/options";

const EMPTY = { title: "", category: "Refund", content: "", auto_resolve: false };

function KnowledgeBase() {
  const isAdmin = useAuth().user.role === "admin";
  const list = useFetch("/articles");
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState("");
  const [error, setError] = useState("");

  const save = async (action) => {
    setError("");
    try {
      await action();
      setForm(EMPTY);
      setEditing("");
      list.reload();
    } catch (error) {
      setError(errorMessage(error, "Request failed."));
    }
  };

  const submit = (event) => {
    event.preventDefault();
    save(() => (editing ? api.put(`/articles/${editing}`, form) : api.post("/articles", form)));
  };

  const edit = ({ _id, title, category, content, auto_resolve }) => {
    setEditing(_id);
    setForm({ title, category, content, auto_resolve });
    window.scrollTo(0, 0);
  };

  const remove = (article) => {
    if (window.confirm(`Delete "${article.title}"?`)) save(() => api.delete(`/articles/${article._id}`));
  };

  const set = (name) => (event) => setForm({ ...form, [name]: event.target.value });

  return (
    <>
      <PageHeader title="Knowledge Base" subtitle="The policies the AI Agent is allowed to use." />
      {error && <div className="alert alert-danger">{error}</div>}

      {isAdmin && (
        <form className="panel mb-3" onSubmit={submit}>
          <h2 className="h6 fw-bold">{editing ? "Edit article" : "Add an article"}</h2>
          <div className="row g-2 mb-2">
            <div className="col-md-8">
              <input className="form-control" aria-label="Title" placeholder="Title" maxLength="150" required value={form.title} onChange={set("title")} />
            </div>
            <div className="col-md-4">
              <select className="form-select" aria-label="Category" value={form.category} onChange={set("category")}>
                {CATEGORIES.map((category) => <option key={category}>{category}</option>)}
              </select>
            </div>
          </div>
          <textarea className="form-control mb-2" rows="3" aria-label="Policy text" placeholder="Policy text" maxLength="3000" required value={form.content} onChange={set("content")} />
          <label className="d-block mb-3">
            <input type="checkbox" className="form-check-input me-2" checked={form.auto_resolve}
              onChange={(event) => setForm({ ...form, auto_resolve: event.target.checked })} />
            The AI Agent may answer customers on its own using this article
          </label>
          <button type="submit" className="btn btn-primary me-2">Save</button>
          {editing && <button type="button" className="btn btn-link" onClick={() => { setEditing(""); setForm(EMPTY); }}>Cancel</button>}
        </form>
      )}

      <States loading={list.loading && !list.data} error={list.error} onRetry={list.reload}
        empty={list.data?.items.length === 0} emptyText="No articles yet. The AI Agent will escalate everything.">
        <div className="row g-3">
          {list.data?.items.map((article) => (
            <div className="col-md-6" key={article._id}>
              <div className="panel h-100">
                <div className="d-flex justify-content-between gap-2">
                  <h2 className="h6 fw-bold">{article.title}</h2>
                  <Badge value={article.category} />
                </div>
                <p className="small pre-wrap">{article.content}</p>
                <div className="small text-muted">{article.auto_resolve ? "AI may answer" : "A person must approve"}</div>
                {isAdmin && (
                  <div className="mt-2">
                    <button type="button" className="btn btn-sm btn-outline-primary me-2" onClick={() => edit(article)}>Edit</button>
                    <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => remove(article)}>Delete</button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </States>
    </>
  );
}

export default KnowledgeBase;
