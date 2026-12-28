const User = require("../models/User");
const Ticket = require("../models/Ticket");

const log = (ticket, actor, action, detail) => ticket.activity.push({ actor, action, detail });

// The human agent with the fewest unfinished complaints.
const leastBusyAgent = async (isDemo) => {
  const agents = await User.find({ role: "agent", is_demo: isDemo ? true : { $ne: true } }).select("_id");
  const loads = await Promise.all(
    agents.map(async (agent) => ({
      id: agent._id,
      open: await Ticket.countDocuments({ assigned_to: agent._id, status: { $ne: "Closed" } }),
    }))
  );

  return loads.sort((a, b) => a.open - b.open)[0]?.id || null;
};

const escalate = async (ticket, reason, actor) => {
  ticket.handling = "escalated";
  ticket.status = "In Progress";
  ticket.escalation_reason = reason;
  ticket.assigned_to ||= await leastBusyAgent(ticket.is_demo);
  log(ticket, actor, "Escalated to a human agent", reason);
};

// Used whenever a ticket is closed or reopened.
const setStatus = (ticket, status, actor) => {
  if (status === ticket.status) return;

  if (status === "Closed") {
    ticket.resolved_at = new Date();
    ticket.resolved_by = actor === "AI Agent" ? "AI" : "Human";
    ticket.handling = "resolved";
  } else {
    ticket.resolved_at = null;
    ticket.resolved_by = null;
    if (ticket.handling === "resolved") ticket.handling = "human";
  }

  ticket.status = status;
  log(ticket, actor, "Status changed", status);
};

module.exports = { log, escalate, setStatus };
