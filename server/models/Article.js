const mongoose = require("mongoose");
const { CATEGORIES } = require("../utils/constants");

// A company policy or FAQ that the AI Agent is allowed to use.
const articleSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    category: { type: String, enum: CATEGORIES, required: true },
    content: { type: String, required: true, trim: true, maxlength: 3000 },
    // Admin's permission for the AI to answer on its own using this article.
    auto_resolve: { type: Boolean, default: false },
    is_demo: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } }
);

module.exports = mongoose.model("Article", articleSchema);
