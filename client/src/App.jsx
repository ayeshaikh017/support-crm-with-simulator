import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import TicketList from "./pages/TicketList";
import CreateTicket from "./pages/CreateTicket";
import TicketDetail from "./pages/TicketDetail";
import Customers from "./pages/Customers";
import Analytics from "./pages/Analytics";
import AiInsights from "./pages/AiInsights";
import Agents from "./pages/Agents";
import KnowledgeBase from "./pages/KnowledgeBase";
import Settings from "./pages/Settings";
import CustomerSimulator from "./pages/CustomerSimulator";

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/customer-simulator" element={<CustomerSimulator />} />
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/tickets" element={<TicketList />} />
          <Route path="/create-ticket" element={<CreateTicket />} />
          <Route path="/tickets/:ticketId" element={<TicketDetail />} />
          <Route path="/customers" element={<Customers />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/ai-insights" element={<AiInsights />} />
          <Route path="/agents" element={<Agents />} />
          <Route path="/knowledge-base" element={<KnowledgeBase />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Route>
    </Routes>
  );
}

export default App;
