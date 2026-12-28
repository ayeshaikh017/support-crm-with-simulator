// Imaginary customers. Labels and AI outcomes are SAMPLE values, not real AI output.

// name, source, category, priority, sentiment, status, daysAgo, subject, description, outcome
const rows = [
  ["Priya Sharma", "Amazon", "Return", "Medium", "Negative", "Open", 0, "Received a damaged product", "The mixer jar was cracked when I opened the box.", ""],
  ["Rahul Verma", "Flipkart", "Refund", "High", "Negative", "Open", 0, "Refund not arrived after 7 days", "My refund has not arrived even after 7 days.", ""],
  ["Neha Patil", "Walk-in", "Delivery", "Medium", "Negative", "In Progress", 1, "Wrong product delivered", "I ordered black headphones and received white ones.", "escalated"],
  ["Arjun Mehta", "Email", "Payment", "High", "Negative", "Open", 0, "Payment deducted twice", "Money was deducted twice for one order.", ""],
  ["Sneha Joshi", "Phone", "Account", "High", "Neutral", "Open", 1, "Cannot access my account", "The password reset link says it has expired.", ""],
  ["Kabir Singh", "Amazon", "Delivery", "Low", "Neutral", "Closed", 2, "When will my order arrive?", "My order has shipped. When will it arrive?", "ai"],
  ["Meera Nair", "Flipkart", "Return", "Low", "Neutral", "Closed", 3, "How do I return a kurta?", "I want to know the return window for clothing.", "ai"],
  ["Rohan Das", "Email", "Account", "Medium", "Neutral", "Closed", 4, "How to reset password", "Please tell me how to reset my password.", "ai"],
  ["Isha Patel", "Phone", "Technical", "High", "Negative", "In Progress", 2, "App crashes at checkout", "The app closes when I tap Pay Now.", "escalated"],
  ["Vikram Joshi", "Amazon", "Payment", "Urgent", "Negative", "In Progress", 3, "Money debited, no order", "Amount left my bank but no order was created.", "escalated"],
  ["Ananya Iyer", "Walk-in", "Return", "Medium", "Negative", "Closed", 6, "Blender stopped working", "The blender stopped working on the second day.", "human"],
  ["Farhan Ali", "Other partner", "Refund", "Medium", "Negative", "Closed", 7, "Refund amount is short", "The refund is less than what I paid.", "human"],
  ["Divya Menon", "Flipkart", "Delivery", "Low", "Positive", "Closed", 9, "Delivery timing question", "Great service. How long does delivery to Pune take?", "ai"],
  ["Harsh Gupta", "Email", "Account", "High", "Negative", "Open", 5, "OTP not arriving", "I am not receiving the one-time password.", ""],
  ["Pooja Verma", "Amazon", "Delivery", "Medium", "Negative", "In Progress", 11, "Tracking not updating", "Tracking has shown the same status for four days.", "escalated"],
];

const DAY = 86400000;

const orders = [
  ["AMZ-1001", "Priya Sharma", "Mixer grinder", 3499, "Delivered", 1, 1, "none"],
  ["FK-2002", "Rahul Verma", "Running shoes", 2199, "Returned", 14, 1, "initiated", 9],
  ["EM-4004", "Arjun Mehta", "Smart watch", 4999, "Delivered", 3, 2, "none"],
  ["AMZ-6006", "Kabir Singh", "Desk lamp", 899, "Shipped", 0, 1, "none"],
];

const emailOf = (name) => `${name.toLowerCase().replace(/\s+/g, ".")}@example.com`;

const demoOrders = () =>
  orders.map(([order_id, name, item, amount, order_status, delivered, payment_count, refund_status, refundAge]) => ({
    order_id, item, amount, order_status, payment_count, refund_status,
    customer_email: emailOf(name),
    delivered_at: delivered ? new Date(Date.now() - delivered * DAY) : undefined,
    refund_started_at: refundAge ? new Date(Date.now() - refundAge * DAY) : undefined,
    is_demo: true,
  }));

// Returns are handled under the "Refund" category.
const complaints = rows.map(([name, source, category, priority, sentiment, status, daysAgo, subject, description, outcome]) => ({
  name, source, priority, sentiment, status, daysAgo, subject, description, outcome,
  category: category === "Return" ? "Refund" : category,
  email: emailOf(name),
  order_id: orders.find((order) => order[1] === name)?.[0],
}));

// [title, category, auto_resolve, content]
const articles = [
  ["Damaged or wrong item", "Refund", false, "Damaged or wrong items can be replaced or returned within 7 days of delivery. Ask the customer for photos of the product and package. A person must verify the photos before approving a replacement."],
  ["Return window", "Refund", true, "Unused products, including clothing and kurta items, can be returned within 7 days of delivery with tags and original packaging. The return is requested from the platform or store where it was bought."],
  ["Refund timeline", "Refund", true, "After a return is received, a refund takes 5 to 7 working days to reach the original payment method. A refund older than this must be checked by a person."],
  ["Delivery timelines", "Delivery", true, "Shipped orders usually arrive within 3 to 5 working days. Metro cities such as Pune and Mumbai take 2 to 4 days. Tracking can take 24 hours to update."],
  ["Password reset", "Account", true, "To reset a password, choose Forgot password on the sign-in page. The link is valid for 15 minutes. Request a new link if it has expired."],
  ["Duplicate payments", "Payment", false, "If a payment was taken twice, the finance team verifies both transactions before any refund. Never promise a refund before verification."],
].map(([title, category, auto_resolve, content]) => ({ title, category, auto_resolve, content }));

module.exports = { complaints, demoOrders, articles };
