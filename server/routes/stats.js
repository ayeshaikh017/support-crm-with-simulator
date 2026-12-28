const express = require("express");
const Ticket = require("../models/Ticket");
const Note = require("../models/Note");
const ai = require("../services/ai");
const { findPairs } = require("../services/similarity");
const { requireAuth, ticketScope } = require("../middleware/auth");

const router = express.Router();
const DAY = 24 * 60 * 60 * 1000;

const safeTimeZone = (value) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return typeof value === "string" ? value : "UTC";
  } catch {
    return "UTC";
  }
};

const countBy = (field) => [{ $group: { _id: `$${field}`, count: { $sum: 1 } } }];

const toObject = (rows, fallback) =>
  Object.fromEntries(rows.map((row) => [row._id || fallback, row.count]));

router.get("/stats/dashboard", requireAuth, async (req, res) => {
  res.locals.failureMessage = "Failed to load statistics";

  const days = [7, 30, 90].includes(Number(req.query.days)) ? Number(req.query.days) : 7;
  const timezone = safeTimeZone(req.query.tz || "UTC");
  const scope = ticketScope(req.user);
  const since = new Date(Date.now() - (days - 1) * DAY);

  const dayOf = (date) => ({ $dateToString: { format: "%Y-%m-%d", date, timezone } });
  const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: timezone });
  const labels = Array.from({ length: days }, (_, i) => dayKey.format(new Date(since.getTime() + i * DAY)));

  // Older closed tickets have no resolved_at, so their last update stands in.
  const resolvedAt = {
    $ifNull: ["$resolved_at", { $cond: [{ $eq: ["$status", "Closed"] }, "$updated_at", null] }],
  };

  const [facets] = await Ticket.aggregate([
    { $match: scope },
    {
      $facet: {
        status: countBy("status"),
        category: countBy("category"),
        sentiment: countBy("sentiment"),
        source: countBy("source"),
        priority: countBy("priority"),
        handling: countBy("handling"),
        ai_resolved: [{ $match: { resolved_by: "AI" } }, { $count: "count" }],
        activity: [
          { $unwind: "$activity" },
          { $match: { "activity.actor": "AI Agent" } },
          { $sort: { "activity.at": -1 } },
          { $limit: 6 },
          { $project: { _id: 0, ticket_id: 1, at: "$activity.at", action: "$activity.action", detail: "$activity.detail" } },
        ],
        urgent: [
          { $match: { status: { $ne: "Closed" }, priority: { $in: ["High", "Urgent"] } } },
          { $count: "count" },
        ],
        created: [{ $group: { _id: dayOf("$created_at"), count: { $sum: 1 } } }],
        resolved: [
          { $match: { status: "Closed" } },
          { $group: { _id: dayOf(resolvedAt), count: { $sum: 1 } } },
        ],
        // Time from creation to the first internal note, for tickets in the period.
        response: [
          { $match: { created_at: { $gte: since } } },
          {
            $lookup: {
              from: Note.collection.name,
              localField: "ticket_id",
              foreignField: "ticket_id",
              as: "notes",
            },
          },
          { $match: { "notes.0": { $exists: true } } },
          {
            $group: {
              _id: null,
              ms: { $avg: { $subtract: [{ $min: "$notes.created_at" }, "$created_at"] } },
            },
          },
        ],
      },
    },
  ]);

  const status = toObject(facets.status);
  const total = Object.values(status).reduce((sum, count) => sum + count, 0);
  const created = toObject(facets.created);
  const resolved = toObject(facets.resolved);

  res.json({
    days,
    totals: {
      total,
      open: status.Open || 0,
      in_progress: status["In Progress"] || 0,
      closed: status.Closed || 0,
      high_priority_open: facets.urgent[0]?.count || 0,
    },
    resolution_rate: total ? Math.round(((status.Closed || 0) / total) * 100) : null,
    avg_first_note_ms: facets.response[0]?.ms ?? null,
    ai_resolved: facets.ai_resolved[0]?.count || 0,
    // Closed tickets keep handling "resolved", so these are unfinished ones.
    escalated: toObject(facets.handling).escalated || 0,
    awaiting_customer: toObject(facets.handling).awaiting_customer || 0,
    sources: toObject(facets.source, "Not recorded"),
    priorities: toObject(facets.priority, "Not set"),
    ai_activity: facets.activity,
    categories: toObject(facets.category, "Uncategorised"),
    sentiments: toObject(facets.sentiment, "Not analysed"),
    trend: labels.map((date) => ({
      date,
      created: created[date] || 0,
      resolved: resolved[date] || 0,
    })),
  });
});

router.get("/insights", requireAuth, async (req, res) => {
  res.locals.failureMessage = "Failed to load insights";

  const active = { ...ticketScope(req.user), status: { $ne: "Closed" } };
  const fields = "ticket_id subject description priority status";

  const [urgent, recent, classified, total] = await Promise.all([
    Ticket.find({ ...active, priority: { $in: ["High", "Urgent"] } })
      .select(fields)
      .sort({ priority_rank: -1, created_at: -1 })
      .limit(10)
      .lean(),
    Ticket.find(active).select(fields).sort({ created_at: -1 }).limit(200).lean(),
    Ticket.countDocuments({ ...ticketScope(req.user), "ai.status": "done" }),
    Ticket.countDocuments(ticketScope(req.user)),
  ]);

  const brief = ({ ticket_id, subject, priority, status }) => ({ ticket_id, subject, priority, status });

  res.json({
    ai: { configured: ai.isConfigured(), model: ai.getModel(), classified, total },
    urgent: urgent.map(brief),
    duplicates: findPairs(recent).map((pair) => ({
      score: Math.round(pair.score * 100),
      tickets: pair.tickets.map(brief),
    })),
  });
});

module.exports = router;
