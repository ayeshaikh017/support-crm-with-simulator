// One conversation per complaint, shared by the customer tab and the dashboard.
const express = require("express");
const Ticket = require("../models/Ticket");
const { createComplaint } = require("../services/intake");
const { answer, handOver, say } = require("../services/chatAgent");
const { setStatus, log } = require("../services/workflow");
const { requireAuth, ticketScope, isDemo } = require("../middleware/auth");
const { getBody, validateNewTicket } = require("../utils/validate");
const HttpError = require("../utils/httpError");

const router = express.Router();
const PHOTO = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

const readMessage = ({ text = "", image }) => {
  if (image && (!PHOTO.test(image) || image.length > 900000)) throw new HttpError(400, "Photo is invalid or too large");
  const clean = String(text).trim().slice(0, 2000);
  if (!clean && !image) throw new HttpError(400, "Type a message or add a photo");
  return { from: "customer", text: clean || "(photo attached)", image };
};

const find = async (req) => {
  const ticket = await Ticket.findOne({ ticket_id: req.params.id, ...ticketScope(req.user) }).select("+messages");
  if (!ticket) throw new HttpError(404, "Complaint not found");
  return ticket;
};

const findOpen = async (req) => {
  const ticket = await find(req);
  if (ticket.status === "Closed") throw new HttpError(409, "This chat is closed");
  return ticket;
};

// Customer starts a chat with a complaint in their own words.
router.post("/chat", requireAuth, async (req, res) => {
  const body = getBody(req);
  const message = readMessage(body);
  const data = validateNewTicket({
    customer_name: body.name,
    customer_email: body.email,
    order_id: body.order_id,
    subject: message.text.slice(0, 80),
    description: message.text,
  });
  const ticket = await createComplaint({ ...data, is_demo: isDemo(req.user) }, "Customer (SIMULATED)");
  await Ticket.updateOne({ _id: ticket._id }, { $push: { messages: message } });
  await answer(ticket._id);
  res.status(201).json({ ticket_id: ticket.ticket_id });
});

router.get("/chat/:id", requireAuth, async (req, res) => {
  res.json({ ticket: await find(req) });
});

router.post("/chat/:id/customer", requireAuth, async (req, res) => {
  const message = readMessage(getBody(req));
  const ticket = await findOpen(req);
  ticket.messages.push(message);
  await ticket.save();
  // Once a person owns the chat, the AI stays quiet.
  if (ticket.handling === "new" || ticket.handling === "awaiting_customer") await answer(ticket._id);
  res.json({ success: true });
});

router.post("/chat/:id/agent", requireAuth, async (req, res) => {
  const text = String(getBody(req).text || "").trim().slice(0, 2000);
  if (!text) throw new HttpError(400, "Type a reply");
  const ticket = await findOpen(req);
  say(ticket, "agent", text);
  ticket.handling = "human";
  ticket.status = "In Progress";
  log(ticket, req.user.name, "Replied in chat");
  await ticket.save();
  res.json({ success: true });
});

// The customer decides whether the problem is solved.
router.post("/chat/:id/resolve", requireAuth, async (req, res) => {
  const ticket = await findOpen(req);
  if (getBody(req).solved === true) {
    const byHuman = ticket.messages.some((m) => m.from === "agent") || ticket.handling === "escalated";
    setStatus(ticket, "Closed", byHuman ? "Customer" : "AI Agent");
    say(ticket, "system", "Marked as solved. Thank you!");
  } else if (ticket.handling !== "human" && ticket.handling !== "escalated") {
    await handOver(ticket, "Customer says the problem is not solved");
  }
  await ticket.save();
  res.json({ success: true });
});

module.exports = router;
