import { useState } from "react";
import { useAuth } from "../auth/authContext";
import api from "../services/api";
import PageHeader from "../components/PageHeader";
import { errorMessage } from "../utils/options";

function Settings() {
  const { user } = useAuth();
  const [form, setForm] = useState({ current_password: "", new_password: "" });
  const [message, setMessage] = useState(null);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage(null);
    try {
      await api.put("/auth/password", form);
      setForm({ current_password: "", new_password: "" });
      setMessage({ type: "success", text: "Password changed." });
    } catch (error) {
      setMessage({ type: "danger", text: errorMessage(error, "Failed to change password.") });
    }
  };

  return (
    <>
      <PageHeader title="Settings" subtitle="Your account." />
      <div className="row g-3">
        <div className="col-lg-6">
          <div className="panel">
            <h2 className="h6 fw-bold mb-3">Profile</h2>
            <dl className="row mb-0">
              <dt className="col-4">Name</dt><dd className="col-8">{user.name}</dd>
              <dt className="col-4">Email</dt><dd className="col-8">{user.email}</dd>
              <dt className="col-4">Role</dt><dd className="col-8 text-capitalize">{user.role}</dd>
            </dl>
          </div>
        </div>
        {user.role !== "demo" && (
          <div className="col-lg-6">
            <form className="panel" onSubmit={handleSubmit}>
              <h2 className="h6 fw-bold mb-3">Change password</h2>
              {message && <div className={`alert alert-${message.type}`}>{message.text}</div>}
              {[["current_password", "Current password"], ["new_password", "New password (10+ characters)"]].map(([name, label]) => (
                <div className="mb-3" key={name}>
                  <label className="form-label" htmlFor={name}>{label}</label>
                  <input id={name} type="password" className="form-control" required value={form[name]}
                    onChange={(event) => setForm({ ...form, [name]: event.target.value })} />
                </div>
              ))}
              <button type="submit" className="btn btn-primary">Change password</button>
            </form>
          </div>
        )}
      </div>
    </>
  );
}

export default Settings;
