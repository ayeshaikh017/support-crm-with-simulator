// Partner complaints. No real Amazon or Flipkart connection: this shows the shape of one.
const crypto = require("crypto");
const express = require("express");
const Ticket = require("../models/Ticket");
const HttpError = require("../utils/httpError");
const { requireAuth } = require("../middleware/auth");
const { getBody, validatePartnerComplaint } = require("../utils/validate");
const { createComplaint } = require("../services/intake");
const samples = require("../data/partnerSamples");

const router = express.Router();

const secretMatches = (given) => {
  const secret = process.env.WEBHOOK_SECRET;
  const hash = (value) => crypto.createHash("sha256").update(String(value)).digest();

  return Boolean(secret) && crypto.timingSafeEqual(hash(given), hash(secret));
};

router.post("/webhooks/complaints", async (req, res) => {
  res.locals.failureMessage = "Failed to receive the complaint";

  if (!secretMatches(req.headers["x-webhook-secret"])) {
    throw new HttpError(401, "Invalid webhook secret");
  }

  const data = validatePartnerComplaint(getBody(req));
  const existing = await Ticket.findOne({ source: data.source, external_id: data.external_id });

  if (existing) return res.json({ ticket_id: existing.ticket_id, duplicate: true });

  const ticket = await createComplaint(data, "Partner webhook");
  res.status(201).json({ ticket_id: ticket.ticket_id, duplicate: false });
});

router.post("/integrations/simulate", requireAuth, async (req, res) => {
  res.locals.failureMessage = "Failed to simulate a complaint";

  if (req.user.role !== "demo") {
    throw new HttpError(403, "The simulator only works in the demo");
  }

  const sample = samples[crypto.randomInt(samples.length)];
  const ticket = await createComplaint({ ...sample, is_demo: true }, "Partner simulator");
  res.status(201).json({ ticket_id: ticket.ticket_id });
});

module.exports = router;
