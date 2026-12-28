// The customer's side of the demo. It stands in for a partner app, a phone call
// or an email, so the whole journey can be shown without a real channel.
const express = require("express");
const Ticket = require("../models/Ticket");
const ai = require("../services/ai");
const { createComplaint } = require("../services/intake");
const { runAgent } = require("../services/agent");
const { escalate } = require("../services/workflow");
const { takeDemoQuota } = require("../services/aiQuota");
const HttpError = require("../utils/httpError");
const { requireAuth } = require("../middleware/auth");
const { getBody, validateNewTicket } = require("../utils/validate");

const router = express.Router();

const demoOnly = (req, res, next) => {
  if (req.user.role !== "demo") throw new HttpError(403, "The simulator only works in the demo");
  next();
};

// Turns the internal history into the messages a customer would receive.
// Internal notes and escalation reasons are never included.
const customerMessages = (ticket) =>
  ticket.activity.flatMap(({ action, detail, actor, at }) => {
    const message = (from, text) => [{ from, text, at }];

    if (action === "Complaint received") return message("support", `We received your complaint. Your reference is ${ticket.ticket_id}.`);
    if (action === "Reply sent (SIMULATED)") return message("support", detail.replace(/^Via [^:]+: /, ""));
    if (action === "Escalated to a human agent") return message("support", "A member of our team will look into this and reply here.");
    if (actor === "Customer (SIMULATED)") return message("customer", detail);
    if (action === "Status changed" && detail === "Closed") return message("support", "Your complaint is now marked as resolved.");
    return [];
  });

router.post("/simulator/complaints", requireAuth, demoOnly, async (req, res) => {
  res.locals.failureMessage = "Failed to send the complaint";

  const data = validateNewTicket(getBody(req));
  const ticket = await createComplaint({ ...data, is_demo: true }, "Customer (SIMULATED)");

  // The agent runs right away. If it cannot, a person gets the complaint.
  try {
    if (!ai.isConfigured()) throw new HttpError(503, "AI is not set up");
    takeDemoQuota();
    await runAgent(ticket._id);
  } catch (error) {
    console.error("Simulator: AI Agent did not run:", error.message);
    const latest = await Ticket.findById(ticket._id);

    if (latest.handling === "new") {
      await escalate(latest, "The AI Agent is not available", "System");
      await latest.save();
    }
  }

  res.status(201).json({ ticket_id: ticket.ticket_id });
});

router.get("/simulator/complaints/:ticket_id", requireAuth, demoOnly, async (req, res) => {
  res.locals.failureMessage = "Failed to load the conversation";

  const ticket = await Ticket.findOne({ ticket_id: req.params.ticket_id, is_demo: true });
  if (!ticket) throw new HttpError(404, "Complaint not found");

  res.json({
    status: ticket.status,
    // What the customer can do next, if anything.
    waiting_for: ticket.handling === "awaiting_customer"
      ? ticket.agent_run?.action === "request_info" ? "details" : "confirmation"
      : null,
    messages: customerMessages(ticket),
  });
});

module.exports = router;
