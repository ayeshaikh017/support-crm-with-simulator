const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");
const HttpError = require("../utils/httpError");
const { isDemoEnabled } = require("../config/env");

const signToken = (user) =>
  jwt.sign({ sub: String(user._id) }, process.env.JWT_SECRET, {
    algorithm: "HS256",
    expiresIn: "8h",
  });

const requireAuth = async (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || "").split(" ");

  if (scheme !== "Bearer" || !token) {
    throw new HttpError(401, "Please log in");
  }

  let payload;

  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch {
    throw new HttpError(401, "Your session has expired. Please log in again");
  }

  // Look the user up each time, so a deleted account loses access at once.
  const user = mongoose.isValidObjectId(payload.sub)
    ? await User.findById(payload.sub)
    : null;

  if (!user || (user.role === "demo" && !isDemoEnabled())) {
    throw new HttpError(401, "Please log in");
  }

  req.user = user;
  next();
};

// The demo account sees only sample data. Real accounts never see samples.
const dataScope = (user) =>
  user.role === "demo" ? { is_demo: true } : { is_demo: { $ne: true } };

// Human agents see complaints assigned to them or entered by them.
// ($and keeps this apart from the $or used by text search.)
const ticketScope = (user) =>
  user.role === "agent"
    ? { ...dataScope(user), $and: [{ $or: [{ assigned_to: user._id }, { created_by: user._id }] }] }
    : dataScope(user);

const isDemo = (user) => user.role === "demo";

// Which accounts this user can see and assign tickets to.
const userScope = (user) =>
  isDemo(user)
    ? { is_demo: true }
    : { is_demo: { $ne: true }, role: { $ne: "demo" } };

const requireAdmin = (req, res, next) => {
  if (req.user.role !== "admin") {
    throw new HttpError(403, "Only an admin can do this");
  }

  next();
};

module.exports = {
  signToken,
  requireAuth,
  requireAdmin,
  isDemo,
  dataScope,
  ticketScope,
  userScope,
};
