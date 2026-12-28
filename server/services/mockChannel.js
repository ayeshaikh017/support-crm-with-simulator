// Stands in for email, SMS or a partner's messaging API. Nothing leaves the app.
const sendReply = (ticket, message) => ({
  action: "Reply sent (SIMULATED)",
  detail: `Via ${ticket.source || "Email"}: ${message}`,
});

module.exports = { sendReply };
