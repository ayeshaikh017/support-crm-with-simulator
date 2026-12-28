import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/authContext";
import Icon from "./Icon";

const LINKS = [
  ["/", "Dashboard", "dashboard"],
  ["/tickets", "Complaints", "tickets"],
  ["/customers", "Customers", "customers"],
  ["/analytics", "Analytics", "analytics"],
  ["/ai-insights", "AI Insights", "ai"],
  ["/agents", "Agents", "agents"],
  ["/knowledge-base", "Knowledge Base", "knowledge"],
  ["/settings", "Settings", "settings"],
];

function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [popup, setPopup] = useState("");
  const [term, setTerm] = useState("");

  const toggle = (name) => setPopup(popup === name ? "" : name);

  const handleSearch = (event) => {
    event.preventDefault();
    navigate(term.trim() ? `/tickets?search=${encodeURIComponent(term.trim())}` : "/tickets");
    setTerm("");
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? "open" : ""}`}>
        <Link to="/" className="brand" onClick={() => setMenuOpen(false)}>
          <span className="brand-mark"><Icon name="ai" /></span>
          <span>
            Support CRM
            <small>Complaint resolution</small>
          </span>
        </Link>

        <nav>
          {LINKS.map(([to, label, icon]) => (
            <NavLink key={to} to={to} end={to === "/"} onClick={() => setMenuOpen(false)}>
              <Icon name={icon} />
              {label}
            </NavLink>
          ))}
          {user.role === "demo" && (
            <a href="/customer-simulator" target="_blank" rel="noreferrer">
              <Icon name="customers" />
              Customer simulator ↗
            </a>
          )}
        </nav>
      </aside>

      {menuOpen && (
        <button type="button" className="backdrop" aria-label="Close menu" onClick={() => setMenuOpen(false)} />
      )}

      <div className="main-area">
        <header className="topbar">
          <button type="button" className="icon-button d-lg-none" aria-label="Open menu" onClick={() => setMenuOpen(true)}>
            <Icon name="menu" />
          </button>

          <form className="top-search" onSubmit={handleSearch} role="search">
            <Icon name="search" size={18} />
            <input
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              placeholder="Search complaints or customers..."
              aria-label="Search complaints or customers"
            />
          </form>

          <div className="position-relative ms-auto">
            <button type="button" className="icon-button" aria-label="Notifications" onClick={() => toggle("bell")}>
              <Icon name="bell" />
            </button>
            {popup === "bell" && <div className="popup">Notifications are coming soon.</div>}
          </div>

          <div className="position-relative">
            <button type="button" className="avatar" aria-label="Profile menu" onClick={() => toggle("user")}>
              {user.name.charAt(0).toUpperCase()}
            </button>
            {popup === "user" && (
              <div className="popup">
                <strong>{user.name}</strong>
                <div className="text-muted small mb-2 text-capitalize">{user.role}</div>
                <Link to="/settings" onClick={() => setPopup("")} className="d-block mb-2">Settings</Link>
                <button type="button" className="btn btn-sm btn-outline-primary w-100" onClick={logout}>
                  Log out
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="content">
          {user.role === "demo" && (
            <div className="alert alert-info py-2 small">
              Demo: imaginary customers and sample history. Partner platforms, order records and customer messages are simulated.
            </div>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default Layout;
