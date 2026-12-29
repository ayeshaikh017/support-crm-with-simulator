const mongoose = require("mongoose");
const {
  STATUSES,
  CATEGORIES,
  PRIORITIES,
  SENTIMENTS,
  SOURCES,
  HANDLING,
  priorityRank,
} = require("../utils/constants");

const optionalChoice = (values) => ({
  type: String,
  enum: [...values, null],
  default: null,
});

const ticketSchema = new mongoose.Schema(
  {
    ticket_id: {
      type: String,
      required: true,
      unique: true,
    },

    customer_name: {
      type: String,
      required: true,
      trim: true,
    },

    customer_email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },

    subject: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },

    status: {
      type: String,
      enum: STATUSES,
      default: "Open",
    },

    // All optional, so tickets created before these fields stay valid.
    category: optionalChoice(CATEGORIES),
    priority: optionalChoice(PRIORITIES),
    priority_rank: { type: Number, default: 0 },
    sentiment: optionalChoice(SENTIMENTS),
    assigned_to: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    resolved_at: { type: Date, default: null },

    // Where the complaint came from, and the order it is about.
    source: optionalChoice(SOURCES),
    order_id: { type: String, trim: true },
    external_id: { type: String, trim: true },
    created_by: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

    handling: { type: String, enum: HANDLING, default: "new" },
    resolved_by: { type: String, enum: ["AI", "Human", null], default: null },
    escalation_reason: { type: String, default: null },

    // The AI Agent's latest decision: what it understood, used and replied.
    agent_run: {
      understanding: String,
      action: String,
      confidence: Number,
      reply: String,
      suggestions: [String],
      sources: [{ _id: false, id: String, title: String }],
    },
    // The live chat. Hidden from lists (select: false) because photos are large.
    messages: {
      select: false,
      type: [{ _id: false, from: String, text: String, image: String, at: { type: Date, default: Date.now } }],
    },

    // Everything that happened, by the AI, people or the system.
    activity: [
      {
        _id: false,
        at: { type: Date, default: Date.now },
        actor: String,
        action: String,
        detail: String,
      },
    ],

    // What the AI answered, kept even if an agent later changes the fields above.
    ai: {
      status: {
        type: String,
        enum: ["none", "pending", "done", "failed"],
        default: "none",
      },
      category: String,
      priority: String,
      sentiment: String,
      model: String,
      classified_at: Date,
    },

    // Sample data for the demo account. Existing tickets simply lack this field.
    is_demo: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: {
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  }
);

ticketSchema.pre("validate", function setPriorityRank() {
  this.priority_rank = priorityRank(this.priority);
});

ticketSchema.index({ is_demo: 1, created_at: -1 });
// A partner sending the same complaint twice must not create two tickets.
ticketSchema.index(
  { source: 1, external_id: 1 },
  { unique: true, partialFilterExpression: { external_id: { $type: "string" } } }
);

module.exports = mongoose.model("Ticket", ticketSchema);
