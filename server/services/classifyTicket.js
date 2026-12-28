const Ticket = require("../models/Ticket");
const ai = require("./ai");
const { priorityRank } = require("../utils/constants");

// Saves the AI result without overwriting anything an agent has already chosen.
const classifyTicket = async (ticket) => {
  const where = { _id: ticket._id };
  const quiet = { timestamps: false };

  try {
    const result = await ai.classify(ticket);

    await Ticket.updateOne(
      where,
      { ai: { ...result, status: "done", model: ai.getModel(), classified_at: new Date() } },
      quiet
    );

    for (const field of ["category", "priority", "sentiment"]) {
      const update = { [field]: result[field] };
      if (field === "priority") update.priority_rank = priorityRank(result.priority);
      await Ticket.updateOne({ ...where, [field]: null }, update, quiet);
    }
  } catch (error) {
    await Ticket.updateOne(where, { "ai.status": "failed" }, quiet);
    throw error;
  }
};

module.exports = classifyTicket;
