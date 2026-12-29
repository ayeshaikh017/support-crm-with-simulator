import { useState } from "react";

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

// Speech to text using the browser's Web Speech API (Chrome and Edge).
function MicButton({ onText }) {
  const [lang, setLang] = useState("en-IN");
  const [listening, setListening] = useState(false);

  if (!Recognition) return null;

  const listen = () => {
    const recognition = new Recognition();
    recognition.lang = lang;
    recognition.onresult = (event) => onText(event.results[0][0].transcript);
    recognition.onend = () => setListening(false);
    setListening(true);
    recognition.start();
  };

  return (
    <>
     
      <button type="button" className={`btn btn-outline-primary ${listening ? "listening" : ""}`} onClick={listen} disabled={listening}>
        🎤 {listening ? "Listening" : "Speak"}
      </button>
    </>
  );
}

export default MicButton;
