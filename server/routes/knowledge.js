const express = require("express");
const mongoose = require("mongoose");
const Article = require("../models/Article");
const HttpError = require("../utils/httpError");
const { requireAuth, requireAdmin, dataScope } = require("../middleware/auth");
const { getBody, validateArticle } = require("../utils/validate");

const router = express.Router();

const checkId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, "Article not found");
  return id;
};

router.get("/articles", requireAuth, async (req, res) => {
  res.locals.failureMessage = "Failed to load the knowledge base";
  res.json({ items: await Article.find(dataScope(req.user)).sort({ category: 1, title: 1 }) });
});

router.post("/articles", requireAuth, requireAdmin, async (req, res) => {
  res.locals.failureMessage = "Failed to save the article";
  res.status(201).json(await Article.create(validateArticle(getBody(req))));
});

router.put("/articles/:id", requireAuth, requireAdmin, async (req, res) => {
  res.locals.failureMessage = "Failed to save the article";
  const article = await Article.findOneAndUpdate(
    { _id: checkId(req.params.id), ...dataScope(req.user) },
    validateArticle(getBody(req)),
    { returnDocument: "after", runValidators: true }
  );
  if (!article) throw new HttpError(404, "Article not found");
  res.json(article);
});

router.delete("/articles/:id", requireAuth, requireAdmin, async (req, res) => {
  res.locals.failureMessage = "Failed to delete the article";
  const { deletedCount } = await Article.deleteOne({ _id: checkId(req.params.id), ...dataScope(req.user) });
  if (!deletedCount) throw new HttpError(404, "Article not found");
  res.json({ success: true });
});

module.exports = router;
