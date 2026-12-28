// Every complaint enters here: the form, the partner webhook and the simulator.
const Ticket = require("../models/Ticket");
const ai = require("./ai");
const { runAgent } = require("./agent");

// Two tickets in the same millisecond would get the same ID, so try the next one.
const createWithUniqueId = async (data, attempts = 5) => {
  const start = Date.now();

  for (let offset = 0; ; offset += 1) {
    try {
      return await Ticket.create({ ...data, ticket_id: `TKT-${start + offset}` });
    } catch (error) {
      if (error.code !== 11000 || offset >= attempts - 1) throw error;
    }
  }
};

const createComplaint = async (data, actor) => {
  const ticket = await createWithUniqueId({
    ...data,
    activity: [{ actor, action: "Complaint received", detail: data.source || "Source not given" }],
  });

  // Saved first, so an AI failure cannot lose it. The demo uses the button instead.
  if (ai.isConfigured() && !ticket.is_demo) {
    runAgent(ticket._id).catch((error) => console.error("AI Agent failed:", error.message));
  }

  return ticket;
};

module.exports = { createComplaint };
