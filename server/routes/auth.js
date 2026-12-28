const express = require("express");
const bcrypt = require("bcryptjs");
const { rateLimit } = require("express-rate-limit");
const User = require("../models/User");
const HttpError = require("../utils/httpError");
const { getBody, isValidPassword, PASSWORD_RULE } = require("../utils/validate");
const { signToken, requireAuth } = require("../middleware/auth");
const { isDemoEnabled } = require("../config/env");

// Compared against when the email is unknown, so both cases take similar time.
const DUMMY_HASH = bcrypt.hashSync("no-such-user", 12);

const publicUser = (user) => ({
  id: String(user._id),
  name: user.name,
  email: user.email,
  role: user.role,
});

// Built by a function so that each app (and each test) has its own counters.
const createAuthRouter = () => {
  const router = express.Router();

  const limiter = (limit, skipSuccessfulRequests) =>
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit,
      skipSuccessfulRequests,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      message: { message: "Too many attempts. Please try again later" },
    });

  router.get("/config", (req, res) => {
    res.json({ demoEnabled: isDemoEnabled() });
  });

  router.post("/login", limiter(10, true), async (req, res) => {
    res.locals.failureMessage = "Failed to log in";
    const { email, password } = getBody(req);

    if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
      throw new HttpError(400, "Email and password are required");
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    }).select("+password_hash");

    const matches = await bcrypt.compare(
      password,
      user ? user.password_hash : DUMMY_HASH
    );

    // The demo account is only reachable through /demo.
    if (!user || !matches || user.role === "demo" || user.is_demo) {
      throw new HttpError(401, "Incorrect email or password");
    }

    res.json({ token: signToken(user), user: publicUser(user) });
  });

  router.post("/demo", limiter(30, false), async (req, res) => {
    res.locals.failureMessage = "Failed to start the demo";

    const user = isDemoEnabled()
      ? await User.findOne({ role: "demo" })
      : null;

    if (!user) {
      throw new HttpError(404, "The demo is not available");
    }

    res.json({ token: signToken(user), user: publicUser(user) });
  });

  router.get("/me", requireAuth, (req, res) => {
    res.json({ user: publicUser(req.user) });
  });

  router.put("/password", requireAuth, limiter(10, true), async (req, res) => {
    res.locals.failureMessage = "Failed to change password";
    const { current_password, new_password } = getBody(req);

    if (req.user.role === "demo") {
      throw new HttpError(403, "The demo account has no password to change");
    }

    if (typeof current_password !== "string" || !isValidPassword(new_password)) {
      throw new HttpError(400, PASSWORD_RULE);
    }

    const user = await User.findById(req.user._id).select("+password_hash");

    if (!(await bcrypt.compare(current_password, user.password_hash))) {
      throw new HttpError(400, "Current password is incorrect");
    }

    user.password_hash = await bcrypt.hash(new_password, 12);
    await user.save();
    res.json({ success: true });
  });

  return router;
};

module.exports = createAuthRouter;
