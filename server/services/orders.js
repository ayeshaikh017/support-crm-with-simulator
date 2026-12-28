const Order = require("../models/Order");

// The order ID AND email must both match, so one customer never sees another's order.
const findOrder = (ticket) =>
  ticket.order_id
    ? Order.findOne({
        order_id: ticket.order_id,
        customer_email: ticket.customer_email,
        is_demo: ticket.is_demo ? true : { $ne: true },
      })
        .select("-_id item amount order_status delivered_at payment_count refund_status refund_started_at")
        .lean()
    : null;

module.exports = { findOrder };
