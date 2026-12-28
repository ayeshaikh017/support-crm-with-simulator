const mongoose = require("mongoose");

// Simulated order and payment records. A real system would ask the partner's API.
const orderSchema = new mongoose.Schema({
  order_id: { type: String, required: true },
  customer_email: { type: String, required: true, lowercase: true },
  item: String,
  amount: Number,
  order_status: String,
  delivered_at: Date,
  payment_count: { type: Number, default: 1 },
  refund_status: { type: String, default: "none" },
  refund_started_at: Date,
  is_demo: { type: Boolean, default: false },
});

module.exports = mongoose.model("Order", orderSchema);
