import { useEffect, useRef } from "react";

// The message list, used by both the customer and the agent. "mine" goes on the right.
function Chat({ messages = [], mine, typing }) {
  const end = useRef(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length, typing]);

  return (
    <div className="chat">
      {messages.map((m, i) => (
        <div key={i} className={`msg ${m.from} rise ${m.from === mine ? "mine" : ""}`}>
          {m.from !== "system" && <small>{m.from === "ai" ? "AI assistant" : m.from}</small>}
          {m.image && <img src={m.image} alt="Sent by customer" />}
          <div className="pre-wrap">{m.text}</div>
        </div>
      ))}
      {typing && <div className="msg ai typing">Typing…</div>}
      <div ref={end} />
    </div>
  );
}

export default Chat;
