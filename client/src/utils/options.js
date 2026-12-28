export const STATUSES = ["Open", "In Progress", "Closed"];
export const CATEGORIES = ["Payment", "Delivery", "Refund", "Account", "Technical", "Other"];
export const PRIORITIES = ["Low", "Medium", "High", "Urgent"];
export const SENTIMENTS = ["Positive", "Neutral", "Negative"];

export const formatDate = (value) =>
  new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

export const formatDuration = (ms) => {
  if (ms === null || ms === undefined) return "No data";
  const minutes = Math.round(ms / 60000);
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 60 * 48) return `${(minutes / 60).toFixed(1)}h`;
  return `${(minutes / 1440).toFixed(1)}d`;
};

export const errorMessage = (error, fallback) => error.response?.data?.message || fallback;

export const PARTNERS = ["Amazon", "Flipkart", "Other partner"];
export const SOURCES = [...PARTNERS, "Walk-in", "Email", "Phone"];

// Who the complaint is waiting on.
export const HANDLING = {
  new: "New",
  awaiting_customer: "Waiting for customer",
  escalated: "Escalated",
  human: "With an agent",
  resolved: "Resolved",
};

export const formatTime = (value) => new Date(value).toLocaleString();
