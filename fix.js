// Run from the support-crm folder:  node fix.js   (safe to run twice)
const fs = require("fs");
const read = (f) => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const out = {};

// 1. Reply in the language of the LATEST customer message
const A = "server/services/chatAgent.js";
let a = read(A);
if (!a.includes("LANGUAGE RULE")) {
  const end = '.join("\\\\n")}`;';
  const line = /`Conversation:.*`;/;
  if (!line.test(a)) throw new Error("Conversation line not found. Nothing was changed.");
  a = a.replace(line, (m) => m.slice(0, -1) + ` +
  "\\n\\nLANGUAGE RULE (most important): write reply and suggestions in the language and script of the LATEST customer message only. " +
  "English message: English reply. Hindi in Devanagari: Devanagari reply. Hinglish: Hinglish in Latin letters. " +
  "Ignore the language of earlier messages, policies and names.\\n" +
  \`LATEST customer message: \${ai.redact(ticket.messages.filter((x) => x.from === "customer").at(-1)?.text || "")}\`;`)
    .replace("- Reply in the customer's language and script, warm", "- Be warm");
  out[A] = a;
}

// 2. English popup that opens on every new chat
const Q = "client/src/components/QuickProblems.jsx";
let q = read(Q);
[["Order kahan hai?", "Where is my order?"], ["Mera order abhi tak nahi aaya, kab milega?", "My order has not arrived yet. When will I get it?"],
 ["Refund nahi aaya", "Refund not received"], ["Maine item return kiya tha, refund abhi tak nahi aaya.", "I returned my item but have not received the refund."],
 ["Ek order ke liye paise do baar kat gaye.", "I was charged twice for one order."],
 ["Mixer ka jar toota hua aaya hai, mujhe kya karna hoga?", "The mixer jar arrived broken. What should I do?"],
 ["Password reset link expired bata raha hai.", "My password reset link says it has expired."],
 ["Pay Now dabate hi app band ho jata hai.", "The app closes when I tap Pay Now."],
].forEach(([from, to]) => { q = q.split(`"${from}"`).join(`"${to}"`); });
out[Q] = q;

const C = "client/src/pages/CustomerChat.jsx";
let c = read(C);
if (!c.includes("setQuick(true);\n  };")) {
  if (!c.includes("setId(null);\n")) throw new Error("restart() not found. Nothing was changed.");
  out[C] = c.replace("setId(null);\n", "setId(null);\n    setQuick(true);\n");
}

for (const [f, s] of Object.entries(out)) { fs.writeFileSync(f, s); console.log("updated:", f); }
