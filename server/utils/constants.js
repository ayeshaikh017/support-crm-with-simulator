const STATUSES = ["Open", "In Progress", "Closed"];
const CATEGORIES = ["Payment", "Delivery", "Refund", "Account", "Technical", "Other"];
const PRIORITIES = ["Low", "Medium", "High", "Urgent"];
const SENTIMENTS = ["Positive", "Neutral", "Negative"];
const PARTNERS = ["Amazon", "Flipkart", "Other partner"];
const SOURCES = [...PARTNERS, "Walk-in", "Email", "Phone"];
// Who the complaint is waiting on.
const HANDLING = ["new", "awaiting_customer", "escalated", "human", "resolved"];

// Used to sort by priority. Tickets without one sort last.
const priorityRank = (priority) => PRIORITIES.indexOf(priority) + 1;

module.exports = {
  STATUSES, CATEGORIES, PRIORITIES, SENTIMENTS, PARTNERS, SOURCES, HANDLING, priorityRank,
};
