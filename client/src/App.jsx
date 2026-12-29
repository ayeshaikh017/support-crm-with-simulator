import { NavLink, Outlet, Route, Routes, Navigate } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import CustomerChat from "./pages/CustomerChat";
import Dashboard from "./pages/Dashboard";
import { useAuth } from "./auth/authContext";
import "./app.css";

// Only two tabs: the customer's chat and the support dashboard.
function Shell() {
  const { logout } = useAuth();
  return (
    <>
      <header className="nav-bar">
        <strong>Support CRM</strong>
        <nav>
          <NavLink to="/" end>Customer simulator</NavLink>
          <NavLink to="/dashboard">Dashboard</NavLink>
        </nav>
        <button type="button" className="btn btn-sm btn-outline-primary" onClick={logout}>Exit</button>
      </header>
      <main className="container py-4"><Outlet /></main>
    </>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Home />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<Shell />}>
          <Route path="/" element={<CustomerChat />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Route>
    </Routes>
  );
}

export default App;
