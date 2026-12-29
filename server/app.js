const express = require("express");
const cors = require("cors");
const { rateLimit } = require("express-rate-limit");
const createAuthRouter = require("./routes/auth");
const ticketRoutes = require("./routes/tickets");
const statsRoutes = require("./routes/stats");
const peopleRoutes = require("./routes/people");
const knowledgeRoutes = require("./routes/knowledge");
const integrationRoutes = require("./routes/integrations");
const chatRoutes = require("./routes/chat");
const { notFound, errorHandler } = require("./middleware/errorHandler");
const { getAllowedOrigins } = require("./config/env");

// Builds the app without starting it, so tests use the same setup as production.
const createApp = () => {
  const app = express();

  // Render puts one proxy in front of the app. Needed to see each visitor's IP.
  if (process.env.RENDER) {
    app.set("trust proxy", 1);
  }

  app.use(cors({ origin: getAllowedOrigins() }));
  app.use(express.json({ limit: "1mb" })); // room for one compressed photo

  app.get("/api/health", (req, res) => {
    res.json({ ok: true });
  });

  app.use(
    "/api",
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 600,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      message: { message: "Too many requests. Please slow down" },
    })
  );

  app.use("/api/auth", createAuthRouter());
  // First, because the webhook uses a secret instead of a login.
  app.use("/api", integrationRoutes);
  app.use("/api", chatRoutes);
  app.use("/api", ticketRoutes);
  app.use("/api", statsRoutes);
  app.use("/api", peopleRoutes);
  app.use("/api", knowledgeRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
};

module.exports = createApp;
