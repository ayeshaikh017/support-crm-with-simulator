// Creates the demo account and sample agents, complaints, orders and policies.
// Only demo data is deleted. Real tickets and accounts are never touched.
require("dotenv").config();

const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../models/User");
const Ticket = require("../models/Ticket");
const Note = require("../models/Note");
const Article = require("../models/Article");
const Order = require("../models/Order");
const { complaints, demoOrders, articles } = require("../data/demoData");
const { priorityRank } = require("../utils/constants");

const DAY = 24 * 60 * 60 * 1000;

// Nobody signs in to these with a password, so each gets a random one.
const upsertUser = async (name, email, role) =>
  User.findOneAndUpdate(
    { email },
    {
      name,
      email,
      role,
      is_demo: true,
      password_hash: await bcrypt.hash(crypto.randomBytes(32).toString("hex"), 12),
    },
    { upsert: true, runValidators: true, returnDocument: "after" }
  );

const run = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error("Set MONGO_URI in server/.env");
  }

  await mongoose.connect(process.env.MONGO_URI);

  const agents = [
    await upsertUser("Demo Agent", "demo@supportcrm.example", "demo"),
    await upsertUser("Riya Sen", "riya@supportcrm.example", "agent"),
    await upsertUser("Sneha Roy", "sneha@supportcrm.example", "agent"),
    await upsertUser("Divya Rao", "divya@supportcrm.example", "agent"),
  ];

  const oldIds = await Ticket.find({ is_demo: true }).distinct("ticket_id");
  await Note.deleteMany({ ticket_id: { $in: oldIds } });
  await Promise.all([Ticket, Article, Order].map((Model) => Model.deleteMany({ is_demo: true })));

  await Article.insertMany(articles.map((a) => ({ ...a, is_demo: true })));
  await Order.insertMany(demoOrders());

  // Starter policies for your real account, only if it has none. Edit them in the app.
  if (!(await Article.exists({ is_demo: { $ne: true } }))) {
    await Article.insertMany(articles);
  }

  const humans = agents.slice(1);
  const tickets = complaints.map((c, index) => {
    const createdAt = new Date(Date.now() - c.daysAgo * DAY - (index + 1) * 17 * 60 * 1000);
    const doneAt = new Date(createdAt.getTime() + 30 * 60 * 1000);
    const activity = [{ at: createdAt, actor: "System", action: "Complaint received", detail: c.source }];

    if (c.outcome) {
      const actor = c.outcome === "human" ? "Demo Agent" : "AI Agent";
      const action = { ai: "Resolved after customer confirmation", escalated: "Escalated to a human agent", human: "Resolved" }[c.outcome];
      activity.push({ at: doneAt, actor, action, detail: "Sample history" });
    }

    return {
      ticket_id: `TKT-${createdAt.getTime()}`,
      customer_name: c.name,
      customer_email: c.email,
      subject: c.subject,
      description: c.description,
      source: c.source,
      order_id: c.order_id,
      status: c.status,
      category: c.category,
      priority: c.priority,
      priority_rank: priorityRank(c.priority),
      sentiment: c.sentiment,
      assigned_to: c.outcome === "ai" || !c.outcome ? null : humans[index % humans.length]._id,
      handling: c.status === "Closed" ? "resolved" : c.outcome === "escalated" ? "escalated" : "new",
      resolved_by: c.status === "Closed" ? (c.outcome === "ai" ? "AI" : "Human") : null,
      resolved_at: c.status === "Closed" ? doneAt : null,
      escalation_reason: c.outcome === "escalated" ? "Sample: needs human verification" : null,
      activity,
      is_demo: true,
      created_at: createdAt,
      updated_at: c.outcome ? doneAt : createdAt,
    };
  });

  // timestamps: false keeps the past dates above.
  await Ticket.insertMany(tickets, { timestamps: false });

  console.log(`Demo ready: ${tickets.length} complaints (database: ${mongoose.connection.name})`);
};

run()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
