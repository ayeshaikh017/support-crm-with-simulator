import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../auth/authContext";
import { errorMessage } from "../utils/options";

// The messages that play in the hero, showing the whole journey.
const STORY = [
  ["customer", "मेरा parcel टूटा हुआ आया 📷"],
  ["ai", "I can see the crack. I am sending this to an agent for approval."],
  ["agent", "Approved. A replacement pickup is being arranged."],
  ["system", "Solved ✓"],
];

function Home() {
  const { user, startDemo } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (user) return <Navigate to="/" replace />;

  const start = async () => {
    setBusy(true);
    setError("");
    try {
      await startDemo();
    } catch (error) {
      setError(errorMessage(error, "Cannot reach the server. Please try again."));
      setBusy(false);
    }
  };

  return (
    <div className="hero">
      <div>
        <h1>Complaints that answer themselves.</h1>
        <p>AI chats in your language, reads damage photos and brings in a person when it matters.</p>
        {error && <div className="alert alert-danger">{error}</div>}
        <button type="button" className="btn btn-light btn-lg" onClick={start} disabled={busy}>
          {busy ? "Opening..." : "Start the demo"}
        </button>
      </div>
      <div aria-hidden="true">
        {STORY.map(([from, text], i) => (
          <div key={text} className={`msg ${from} rise`} style={{ animationDelay: `${0.5 + i * 0.9}s` }}>{text}</div>
        ))}
      </div>
    </div>
  );
}

export default Home;
