const Article = require("../models/Article");
const { findSimilar } = require("./similarity");

// Retrieval: articles of the same category first, then those sharing the most words.
const findArticles = async (ticket, category, scope) => {
  const articles = await Article.find(scope).lean();
  const sameCategory = articles.filter((article) => article.category === category);
  const asTickets = (list) => list.map((a) => ({ ...a, subject: a.title, description: a.content }));

  const ranked = findSimilar(ticket, asTickets(articles), 3, 0.15).map((match) => match.ticket);
  const unique = new Map([...sameCategory, ...ranked].map((a) => [String(a._id), a]));

  return [...unique.values()].slice(0, 3);
};

module.exports = { findArticles };
