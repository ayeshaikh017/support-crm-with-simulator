import { useEffect, useState } from "react";
import api from "../services/api";
import useFetch from "../hooks/useFetch";
import Chat from "../components/Chat";
import QuickProblems from "../components/QuickProblems";
import Insight from "../components/Insight";
import MicButton from "../components/MicButton";
import { compressPhoto } from "../utils/photo";
import { errorMessage } from "../utils/options";

const KEY = "open_chat";

function CustomerChat() {
  // Remembered, so the chat is still there after switching tabs or refreshing.
  const [id, setId] = useState(() => localStorage.getItem(KEY));
  const [who, setWho] = useState({ name: "", email: "", order_id: "" });
  const [text, setText] = useState("");
  const [image, setImage] = useState("");
  const [busy, setBusy] = useState(false);
  const [quick, setQuick] = useState(!id);
  const [error, setError] = useState("");
  const chat = useFetch(id ? `/chat/${id}` : "/auth/me");
  const ticket = chat.data?.ticket;
  const closed = ticket?.status === "Closed";
  const { reload } = chat;

  // Polling picks up replies that a human agent sends from the dashboard.
  useEffect(() => {
    if (!id || closed) return undefined;
    const timer = setInterval(reload, 4000);
    return () => clearInterval(timer);
  }, [id, closed, reload]);

  const run = async (action) => {
    setBusy(true);
    setError("");
    try {
      await action();
      reload();
    } catch (error) {
      setError(errorMessage(error, "Something went wrong. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  const send = (event) => {
    event.preventDefault();
    run(async () => {
      if (id) {
        await api.post(`/chat/${id}/customer`, { text, image: image || undefined });
      } else {
        const res = await api.post("/chat", { ...who, text, image: image || undefined });
        localStorage.setItem(KEY, res.data.ticket_id);
        setId(res.data.ticket_id);
      }
      setText("");
      setImage("");
    });
  };

  
const pick = (problem) => {
  setQuick(false);

  run(async () => {
    if (id) {
      await api.post(`/chat/${id}/customer`, {
        text: problem.text,
      });
    } else {
      const customerData = {
        ...problem,
        name: who.name.trim() || problem.name,
        email: who.email.trim() || problem.email,
        order_id: who.order_id.trim() || problem.order_id,
      };

      const res = await api.post("/chat", customerData);

      localStorage.setItem(KEY, res.data.ticket_id);
      setId(res.data.ticket_id);
    }
  });
};

  const restart = () => {
    localStorage.removeItem(KEY);
    setId(null);
    setQuick(true);
  };

  const field = (name, label, extra) => (
    <div className="col-md-4">
      <input className="form-control" placeholder={label} aria-label={label} value={who[name]}
        onChange={(e) => setWho({ ...who, [name]: e.target.value })} {...extra} />
    </div>
  );

  return (
    <div className="panel chat-card">
      <h1 className="h5 fw-bold">{id ? `Complaint ${id}` : "Tell us what went wrong"}</h1>
      {(error || chat.error) && <div className="alert alert-danger">{error || chat.error}</div>}
      {chat.error && <button type="button" className="btn btn-link" onClick={restart}>Start a new chat</button>}
      {id && <Chat messages={ticket?.messages} mine="customer" typing={busy} />}

      {id && <Insight run={ticket?.agent_run} />}
      {!closed && !busy && ticket?.agent_run?.suggestions?.length > 0 && (
        <div className="d-flex flex-wrap gap-2 mb-2">
          {ticket.agent_run.suggestions.map((s) => (
            <button key={s} type="button" className="btn btn-sm btn-outline-primary rounded-pill" onClick={() => pick({ text: s })}>{s}</button>
          ))}
        </div>
      )}
      {!closed && (quick
        ? <QuickProblems onPick={pick} onClose={() => setQuick(false)} disabled={busy} />
        : <button type="button" className="btn btn-link btn-sm px-0 mb-2" onClick={() => setQuick(true)}>💡 Common problems</button>)}

      {closed ? (
        <button type="button" className="btn btn-primary" onClick={restart}>New complaint</button>
      ) : (
        <form onSubmit={send}>
          {!id && (
            <div className="row g-2 mb-2">
              {field("name", "Your name", { required: true })}
              {field("email", "Email", { required: true, type: "email" })}
              {field("order_id", "Order ID (optional)")}
            </div>
          )}
          <textarea className="form-control mb-2" rows="2" placeholder="Write or speak in any language"
            aria-label="Message" value={text} onChange={(e) => setText(e.target.value)} />
          {image && <img className="preview" src={image} alt="Selected" />}
          <div className="d-flex flex-wrap gap-2">
            <MicButton onText={(spoken) => setText((old) => `${old} ${spoken}`.trim())} />
            <label className="btn btn-outline-primary">
              📷 Photo
              {/* capture opens the camera directly on phones */}
              <input type="file" accept="image/*" capture="environment" hidden
                onChange={(e) => e.target.files[0] && compressPhoto(e.target.files[0]).then(setImage)} />
            </label>
            <button type="submit" className="btn btn-primary ms-auto" disabled={busy || (!text.trim() && !image)}>
              {busy ? "Sending…" : "Send"}
            </button>
          </div>
        </form>
      )}

      {id && ticket && !closed && (
        <div className="d-flex gap-2 mt-3">
          <button type="button" className="btn btn-sm btn-success" disabled={busy}
            onClick={() => run(() => api.post(`/chat/${id}/resolve`, { solved: true }))}>My problem is solved</button>
          <button type="button" className="btn btn-sm btn-outline-secondary" disabled={busy}
            onClick={() => run(() => api.post(`/chat/${id}/resolve`, { solved: false }))}>Talk to a person</button>
        </div>
      )}
    </div>
  );
}

export default CustomerChat;
