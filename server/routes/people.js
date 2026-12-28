// Customers (worked out from tickets) and agents (user accounts).
const express = require("express");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const Ticket = require("../models/Ticket");
const User = require("../models/User");
const HttpError = require("../utils/httpError");
const textSearch = require("../utils/search");
const { requireAuth, requireAdmin, ticketScope, dataScope, userScope } = require("../middleware/auth");
const { getBody, toPage, validateNewAgent, validateListQuery } = require("../utils/validate");

const router = express.Router();
const isOpen = { $cond: [{ $ne: ["$status", "Closed"] }, 1, 0] };

router.get("/customers", requireAuth, async (req, res) => {
  res.locals.failureMessage = "Failed to load customers";

  const query = validateListQuery(req.query);
  const { page, limit, skip } = toPage(query);
  const match = ticketScope(req.user);
  const matches = textSearch(query.search, ["customer_name", "customer_email"]);
  if (matches) match.$or = matches;

  const [result] = await Ticket.aggregate([
    { $match: match },
    { $sort: { created_at: -1 } },
    {
      $group: {
        _id: "$customer_email",
        name: { $first: "$customer_name" },
        tickets: { $sum: 1 },
        open: { $sum: isOpen },
        last_ticket_at: { $first: "$created_at" },
      },
    },
    { $sort: { last_ticket_at: -1, _id: 1 } },
    { $facet: { items: [{ $skip: skip }, { $limit: limit }], count: [{ $count: "total" }] } },
  ]);

  const total = result.count[0]?.total || 0;

  res.json({
    items: result.items.map(({ _id, ...rest }) => ({ email: _id, ...rest })),
    total,
    page,
    limit,
    pages: Math.max(1, Math.ceil(total / limit)),
  });
});

router.get("/agents", requireAuth, async (req, res) => {
  res.locals.failureMessage = "Failed to load agents";

  const [users, loads] = await Promise.all([
    User.find(userScope(req.user)).sort({ name: 1 }).lean(),
    Ticket.aggregate([
      { $match: dataScope(req.user) },
      {
        $group: {
          _id: "$assigned_to",
          open: { $sum: isOpen },
          total: { $sum: 1 },
        },
      },
    ]),
  ]);

  const byId = new Map(loads.map((load) => [String(load._id), load]));

  res.json({
    items: users.map((user) => ({
      id: String(user._id),
      name: user.name,
      email: user.email,
      role: user.role,
      open: byId.get(String(user._id))?.open || 0,
      total: byId.get(String(user._id))?.total || 0,
    })),
  });
});

router.post("/agents", requireAuth, requireAdmin, async (req, res) => {
  res.locals.failureMessage = "Failed to add agent";
  const { name, email, password } = validateNewAgent(getBody(req));

  try {
    await User.create({
      name,
      email,
      role: "agent",
      password_hash: await bcrypt.hash(password, 12),
    });
  } catch (error) {
    if (error.code === 11000) {
      throw new HttpError(409, "An account with this email already exists");
    }
    throw error;
  }

  res.status(201).json({ success: true });
});

router.delete("/agents/:id", requireAuth, requireAdmin, async (req, res) => {
  res.locals.failureMessage = "Failed to remove agent";

  const user = mongoose.isValidObjectId(req.params.id)
    ? await User.findOne({ _id: req.params.id, ...userScope(req.user) })
    : null;

  if (!user) throw new HttpError(404, "Agent not found");
  if (user.role === "admin") throw new HttpError(400, "Admin accounts cannot be removed here");

  await Ticket.updateMany({ assigned_to: user._id }, { assigned_to: null }, { timestamps: false });
  await user.deleteOne();

  res.json({ success: true });
});

module.exports = router;
