import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../auth/authContext";

function Login() {
  const { user, login, startDemo } = useAuth();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [demoEnabled, setDemoEnabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/auth/config")
      .then((response) => setDemoEnabled(response.data.demoEnabled))
      .catch(() => setError("Cannot reach the server. Please try again shortly."));
  }, []);

  if (user) {
    return <Navigate to={location.state?.from || "/"} replace />;
  }

  const run = async (action) => {
    setError("");
    setLoading(true);

    try {
      await action();
    } catch (error) {
      setError(error.response?.data?.message || "Login failed. Please try again.");
      setLoading(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    run(() => login(email.trim(), password));
  };

  return (
    <div className="container login-page py-5">
      <div className="row justify-content-center">
        <div className="col-sm-9 col-md-6 col-lg-4">
          <div className="panel">
              <h2 className="mb-1">Sign in</h2>
              <p className="text-muted">Support CRM for agents.</p>

              {error && <div className="alert alert-danger">{error}</div>}

              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label htmlFor="email" className="form-label">
                    Email
                  </label>
                  <input
                    type="email"
                    id="email"
                    className="form-control"
                    autoComplete="username"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="password" className="form-label">
                    Password
                  </label>
                  <input
                    type="password"
                    id="password"
                    className="form-control"
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                  />
                </div>

                <button type="submit" className="btn btn-primary w-100" disabled={loading}>
                  {loading ? "Please wait..." : "Sign in"}
                </button>
              </form>

              {demoEnabled && (
                <>
                  <hr />
                  <button
                    type="button"
                    className="btn btn-outline-primary w-100"
                    disabled={loading}
                    onClick={() => run(startDemo)}
                  >
                    Try the demo
                  </button>
                  <small className="text-muted d-block mt-2">
                    Uses sample data only. Demo changes are visible to other visitors.
                  </small>
                </>
              )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
