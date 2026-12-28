const express = require("express");
const { rateLimit } = require("express-rate-limit");
const Ticket = require("../models/Ticket");
const Note = require("../models/Note");
const User = require("../models/User");
const ai = require("../services/ai");
const classifyTicket = require("../services/classifyTicket");
const { createComplaint } = require("../services/intake");
const { runAgent, canRun } = require("../services/agent");
const { findOrder } = require("../services/orders");
const { sendReply } = require("../services/mockChannel");
const { log, escalate, setStatus } = require("../services/workflow");
const { findSimilar } = require("../services/similarity");
const { takeDemoQuota } = require("../services/aiQuota");
const HttpError = require("../utils/httpError");
const textSearch = require("../utils/search");
const mongoose = require("mongoose");
const {
  requireAuth,
  ticketScope,
  userScope,
  isDemo,
} = require("../middleware/auth");
const {
  getBody,
  validateNewTicket,
  validateTicketUpdate,
  validateListQuery,
  requireText,
  toPage,
} = require("../utils/validate");

const router = express.Router();

const aiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 40,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many AI requests. Please try again later" },
});

const SORTS = {
  newest: { created_at: -1 },
  oldest: { created_at: 1 },
  priority: { priority_rank: -1, created_at: -1 },
  updated: { updated_at: -1 },
};

const checkAssignee = async (req, id) => {
  if (id && !(await User.exists({ _id: id, ...userScope(req.user) }))) {
    throw new HttpError(400, "Unknown agent");
  }
};

const findTicket = async (req) => {
  const ticket = await Ticket.findOne({
    ticket_id: req.params.ticket_id,
    ...ticketScope(req.user),
  });

  if (!ticket) {
    throw new HttpError(404, "Ticket not found");
  }

  return ticket;
};

router.post("/tickets", requireAuth, async (req, res) => {
  res.locals.failureMessage = "Failed to create ticket";

  const data = validateNewTicket(getBody(req));

  await checkAssignee(req, data.assigned_to);

  const ticket = await createComplaint(
    { ...data, is_demo: isDemo(req.user), created_by: req.user._id },
    req.user.name
  );

  res.status(201).json({
    ticket_id: ticket.ticket_id,
    created_at: ticket.created_at,
  });
});

router.get("/tickets", requireAuth, async (req, res) => {
  res.locals.failureMessage = "Failed to fetch tickets";

  const query = validateListQuery(req.query);
  const { status, search, category, priority, assigned_to, customer_email } = query;
  const filter = ticketScope(req.user);

  if (status) filter.status = status;
  if (query.source) filter.source = query.source;
  if (query.handling) filter.handling = query.handling;
  if (category) filter.category = category;
  if (priority) filter.priority = priority;
  if (customer_email) filter.customer_email = customer_email.toLowerCase();

  if (assigned_to === "me") {
    filter.assigned_to = req.user._id;
  } else if (assigned_to === "unassigned") {
    filter.assigned_to = null;
  } else if (assigned_to) {
    if (!mongoose.isValidObjectId(assigned_to)) {
      throw new HttpError(400, "assigned_to must be an agent id");
    }
    filter.assigned_to = assigned_to;
  }

  const matches = textSearch(search, [
    "ticket_id", "customer_name", "customer_email", "subject", "description",
  ]);
  if (matches) filter.$or = matches;

  const sort = Object.hasOwn(SORTS, query.sort) ? SORTS[query.sort] : SORTS.newest;

  // Without ?page the response is the plain array it has always been.
  if (query.page === undefined) {
    return res.json(await Ticket.find(filter).sort(sort));
  }

  const { page, limit, skip } = toPage(query);
  const [items, total] = await Promise.all([
    Ticket.find(filter).sort(sort).skip(skip).limit(limit),
    Ticket.countDocuments(filter),
  ]);

  res.json({ items, total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) });
});

router.get("/tickets/:ticket_id", requireAuth, async (req, res) => {
  res.locals.failureMessage = "Failed to fetch ticket details";

  const ticket = await findTicket(req);

  const notes = await Note.find({ ticket_id: ticket.ticket_id }).sort({
    created_at: -1,
  });

  res.json({
    ticket,
    notes,
    order: await findOrder(ticket),
  });
});

router.put("/tickets/:ticket_id", requireAuth, async (req, res) => {
  res.locals.failureMessage = "Failed to update ticket";

  // Validate everything before writing anything.
  const { status, note, fields } = validateTicketUpdate(getBody(req));
  const ticket = await findTicket(req);
  await checkAssignee(req, fields.assigned_to);
  Object.assign(ticket, fields);

  if (status) setStatus(ticket, status, req.user.name);

  let createdNote;

  if (note) {
    createdNote = await Note.create({
      ticket_id: ticket.ticket_id,
      note_text: note,
    });
    // A new note counts as activity on the ticket.
    ticket.updated_at = new Date();
    log(ticket, req.user.name, "Added an internal note");
  }

  try {
    await ticket.save();
  } catch (error) {
    // Undo the note so a retry does not record it twice.
    if (createdNote) {
      await Note.deleteOne({ _id: createdNote._id });
    }

    throw error;
  }

  res.json({
    success: true,
    updated_at: ticket.updated_at,
  });
});

router.post("/tickets/:ticket_id/classify", requireAuth, aiLimiter, async (req, res) => {
  res.locals.failureMessage = "Failed to classify ticket";

  const ticket = await findTicket(req);
  if (ai.isConfigured() && isDemo(req.user)) takeDemoQuota();
  await classifyTicket(ticket);

  res.json({ ticket: await findTicket(req) });
});

router.post("/tickets/:ticket_id/suggest-reply", requireAuth, aiLimiter, async (req, res) => {
  res.locals.failureMessage = "Failed to draft a reply";

  const ticket = await findTicket(req);
  if (ai.isConfigured() && isDemo(req.user)) takeDemoQuota();

  // A draft only. Nothing is sent to the customer.
  res.json({ reply: await ai.suggestReply(ticket) });
});

router.get("/tickets/:ticket_id/similar", requireAuth, async (req, res) => {
  res.locals.failureMessage = "Failed to find similar tickets";

  const ticket = await findTicket(req);
  const others = await Ticket.find({
    ...ticketScope(req.user),
    ticket_id: { $ne: ticket.ticket_id },
  })
    .select("ticket_id subject description status")
    .sort({ created_at: -1 })
    .limit(500)
    .lean();

  res.json({
    items: findSimilar(ticket, others).map(({ ticket: match, score }) => ({
      ticket_id: match.ticket_id,
      subject: match.subject,
      status: match.status,
      score: Math.round(score * 100),
    })),
  });
});

// A complaint the AI may work on, or a clear error.
const useAiQuota = (req) => {
  if (!ai.isConfigured()) throw new HttpError(503, "AI is not set up. Add GEMINI_API_KEY on the server");
  if (isDemo(req.user)) takeDemoQuota();
};

router.post("/tickets/:ticket_id/agent", requireAuth, aiLimiter, async (req, res) => {
  res.locals.failureMessage = "The AI Agent could not finish";
  const ticket = await findTicket(req);

  if (!canRun(ticket)) throw new HttpError(409, "The AI Agent only works on new complaints");

  useAiQuota(req);
  await runAgent(ticket._id);
  res.json({ success: true });
});

router.post("/tickets/:ticket_id/take-over", requireAuth, async (req, res) => {
  res.locals.failureMessage = "Failed to take over";
  const ticket = await findTicket(req);

  if (ticket.status === "Closed") throw new HttpError(409, "This complaint is closed");

  ticket.assigned_to = req.user._id;
  ticket.handling = "human";
  ticket.status = "In Progress";
  log(ticket, req.user.name, "Took over the complaint");
  await ticket.save();
  res.json({ success: true });
});

router.post("/tickets/:ticket_id/reply", requireAuth, async (req, res) => {
  res.locals.failureMessage = "Failed to send the reply";
  const message = requireText(getBody(req).message, "message");
  const ticket = await findTicket(req);
  const sent = sendReply(ticket, message);

  log(ticket, req.user.name, sent.action, sent.detail);
  await ticket.save();
  res.json({ success: true, simulated: true });
});

// Stands in for the customer's answer, which would arrive through the channel.
router.post("/tickets/:ticket_id/customer-response", requireAuth, async (req, res) => {
  res.locals.failureMessage = "Failed to record the response";
  const { solved } = getBody(req);
  const ticket = await findTicket(req);

  if (ticket.handling !== "awaiting_customer") {
    throw new HttpError(409, "This complaint is not waiting for the customer");
  }

  const askedForDetails = ticket.agent_run?.action === "request_info";
  log(ticket, "Customer (SIMULATED)", "Replied", askedForDetails ? "Sent the requested details" : solved ? "Problem solved" : "Still not solved");

  if (askedForDetails) {
    await escalate(ticket, "Customer sent details that a person must verify", "System");
  } else if (solved === true) {
    setStatus(ticket, "Closed", "AI Agent");
  } else {
    await escalate(ticket, "Customer says the problem is not solved", "System");
  }

  await ticket.save();
  res.json({ success: true });
});

module.exports = router;
