// The AI Agent. It follows fixed steps: classify, look up the order, search the
// knowledge base, decide, then act. The model proposes; these rules decide.
const Ticket = require("../models/Ticket");
const ai = require("./ai");
const classifyTicket = require("./classifyTicket");
const { findArticles } = require("./knowledge");
const { findOrder } = require("./orders");
const { sendReply } = require("./mockChannel");
const { escalate, log } = require("./workflow");

const AGENT = "AI Agent";
const MIN_CONFIDENCE = 0.75;
const REFUND_DAYS = 7;
// The reply must never claim that money or goods have already moved.
const CLAIMS_ACTION = /\b(i|we)( have|'ve)? (refunded|processed|issued|replaced|credited|cancelled)\b|\b(refund|replacement) (has been|was) (issued|processed|approved|completed)\b/i;
const running = new Set();
const SENSITIVE = /\b(fraud|hacked|unauthori[sz]ed|legal|lawyer|police|court|injur\w*|fire|electric shock)\b/i;

// Cases that always go to a person, whatever the model might say.
const mustEscalate = (ticket, order, articles) => {
  if (ticket.priority === "Urgent") return "Urgent complaints are handled by a person";
  if (SENSITIVE.test(`${ticket.subject} ${ticket.description}`)) return "Sensitive complaint (security, legal or safety)";
  if (order?.payment_count > 1) return "Records show more than one payment. A refund needs human approval";
  if (order?.refund_status === "initiated" && Date.now() - order.refund_started_at > REFUND_DAYS * 86400000) {
    return `Refund is older than ${REFUND_DAYS} days and needs checking`;
  }
  if (articles.length === 0) return "No policy in the knowledge base covers this";
  return null;
};

// Checks the model's proposal before anything happens.
const rejectReason = (decision, used) => {
  if (decision.action === "escalate") return decision.reason || "The AI asked for human help";
  if (!["answer", "request_info"].includes(decision.action) || !decision.reply?.trim()) return "The AI answer was incomplete";
  if (!(decision.confidence >= MIN_CONFIDENCE)) return "The AI was not confident enough";
  if (used.length === 0) return "The AI did not cite a policy";
  if (CLAIMS_ACTION.test(decision.reply)) return "The reply claimed an action that nobody has approved";
  if (decision.action === "answer" && !used.some((a) => a.auto_resolve)) {
    return "The policy does not allow the AI to answer on its own";
  }
  return null;
};

// The AI only works on complaints that nobody is handling yet.
const canRun = (ticket) => ticket.status !== "Closed" && ticket.handling === "new";

const work = async (id) => {
  let ticket = await Ticket.findById(id);
  if (!ticket || !canRun(ticket)) return;

  try {
    await classifyTicket(ticket);
    ticket = await Ticket.findById(id);

    const scope = ticket.is_demo ? { is_demo: true } : { is_demo: { $ne: true } };
    const order = await findOrder(ticket);
    const articles = await findArticles(ticket, ticket.category, scope);

    let decision = null;
    let reason = mustEscalate(ticket, order, articles);
    let used = [];

    if (!reason) {
      decision = await ai.decide(ticket, articles, order);
      used = articles.filter((a) => decision.article_ids?.includes(String(a._id)));
      reason = rejectReason(decision, used);
    }

    // A person may have taken over while the model was working.
    ticket = await Ticket.findById(id);
    if (!canRun(ticket)) return;

    log(ticket, AGENT, "Analysed complaint", `${ticket.category}, ${ticket.priority}, ${ticket.sentiment}`);
    log(ticket, AGENT, "Checked order record", order ? `Found: ${order.item}` : "No matching record");
    log(ticket, AGENT, "Searched knowledge base", articles.map((a) => a.title).join(", ") || "Nothing relevant");

    ticket.agent_run = {
      understanding: decision?.understanding || ticket.subject,
      action: reason ? "escalate" : decision.action,
      confidence: decision?.confidence,
      reply: reason ? "" : decision.reply,
      sources: (used.length ? used : articles).map((a) => ({ id: String(a._id), title: a.title })),
    };

    if (reason) {
      await escalate(ticket, reason, AGENT);
    } else {
      // Replying is not resolving: the ticket stays open until the customer confirms.
      const sent = sendReply(ticket, decision.reply);
      log(ticket, AGENT, sent.action, sent.detail);
      ticket.handling = "awaiting_customer";
      ticket.status = "In Progress";
      ticket.escalation_reason = null;
    }

    await ticket.save();
  } catch (error) {
    // If anything fails, a person takes it. Nothing is left unattended.
    ticket = await Ticket.findById(id);
    if (ticket && canRun(ticket)) {
      await escalate(ticket, "The AI Agent could not finish", AGENT);
      await ticket.save();
    }
    throw error;
  }
};

// Stops a double click from sending the customer two replies.
const runAgent = async (id) => {
  const key = String(id);
  if (running.has(key)) return;
  running.add(key);

  try {
    await work(id);
  } finally {
    running.delete(key);
  }
};

module.exports = { CLAIMS_ACTION, runAgent, canRun, mustEscalate, rejectReason };
