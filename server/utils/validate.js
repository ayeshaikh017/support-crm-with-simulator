const HttpError = require("./httpError");

const mongoose = require("mongoose");
const {
  STATUSES, CATEGORIES, PRIORITIES, SENTIMENTS, SOURCES, PARTNERS,
} = require("./constants");
const EMAIL_PATTERN = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

const LIMITS = {
  customer_name: 100,
  customer_email: 254,
  name: 100,
  email: 254,
  subject: 200,
  description: 5000,
  notes: 2000,
  order_id: 40,
  external_id: 80,
  message: 2000,
  title: 150,
  content: 3000,
};

const PASSWORD_RULE = "Password must be 10 to 72 characters";

// bcrypt ignores everything after 72 bytes.
const isValidPassword = (value) =>
  typeof value === "string" &&
  value.length >= 10 &&
  Buffer.byteLength(value) <= 72;

// Returns only the optional fields that were sent. "" or null clears a field.
const pickClassification = (body) => {
  const data = {};
  const choices = {
    category: CATEGORIES,
    priority: PRIORITIES,
    sentiment: SENTIMENTS,
  };

  for (const [field, allowed] of Object.entries(choices)) {
    const value = body[field];
    if (value === undefined) continue;

    if (value !== "" && value !== null && !allowed.includes(value)) {
      throw new HttpError(400, `${field} must be one of: ${allowed.join(", ")}`);
    }

    data[field] = value || null;
  }

  const assignee = body.assigned_to;

  if (assignee !== undefined) {
    const empty = assignee === "" || assignee === null;

    if (!empty && !(typeof assignee === "string" && mongoose.isValidObjectId(assignee))) {
      throw new HttpError(400, "assigned_to must be an agent id");
    }

    data.assigned_to = empty ? null : assignee;
  }

  return data;
};

// A request without a JSON body leaves req.body undefined.
const getBody = (req) =>
  req.body && typeof req.body === "object" ? req.body : {};

const checkLength = (value, field) => {
  if (value.length > LIMITS[field]) {
    throw new HttpError(
      400,
      `${field} must be ${LIMITS[field]} characters or fewer`
    );
  }
};

const validateNewTicket = (body) => {
  const fields = ["customer_name", "customer_email", "subject", "description"];
  const data = {};

  for (const field of fields) {
    const value = body[field];

    if (value === undefined || value === null || value === "") {
      throw new HttpError(400, "All fields are required");
    }

    if (typeof value !== "string") {
      throw new HttpError(400, `${field} must be text`);
    }

    data[field] = value.trim();

    if (!data[field]) {
      throw new HttpError(400, "All fields are required");
    }

    checkLength(data[field], field);
  }

  if (!EMAIL_PATTERN.test(data.customer_email)) {
    throw new HttpError(400, "Enter a valid email address");
  }

  if (body.source) {
    if (!SOURCES.includes(body.source)) {
      throw new HttpError(400, `source must be one of: ${SOURCES.join(", ")}`);
    }
    data.source = body.source;
  }

  if (body.order_id) data.order_id = requireText(body.order_id, "order_id");

  return { ...data, ...pickClassification(body) };
};

const requireText = (value, field) => {
  if (typeof value !== "string" || !value.trim()) {
    throw new HttpError(400, `${field} is required`);
  }

  checkLength(value.trim(), field);
  return value.trim();
};

// A complaint sent by a partner platform.
const validatePartnerComplaint = (body) => {
  if (!PARTNERS.includes(body.platform)) {
    throw new HttpError(400, `platform must be one of: ${PARTNERS.join(", ")}`);
  }

  return {
    ...validateNewTicket({ ...body, source: body.platform, category: undefined, priority: undefined, sentiment: undefined, assigned_to: undefined }),
    external_id: requireText(body.external_id, "external_id"),
  };
};

const validateArticle = (body) => {
  if (!CATEGORIES.includes(body.category)) {
    throw new HttpError(400, `category must be one of: ${CATEGORIES.join(", ")}`);
  }

  return {
    title: requireText(body.title, "title"),
    content: requireText(body.content, "content"),
    category: body.category,
    auto_resolve: body.auto_resolve === true,
  };
};

const validateNewAgent = (body) => {
  const data = {};

  for (const field of ["name", "email"]) {
    const value = body[field];

    if (typeof value !== "string" || !value.trim()) {
      throw new HttpError(400, "Name and email are required");
    }

    data[field] = value.trim();
    checkLength(data[field], field);
  }

  if (!EMAIL_PATTERN.test(data.email)) {
    throw new HttpError(400, "Enter a valid email address");
  }

  if (!isValidPassword(body.password)) {
    throw new HttpError(400, PASSWORD_RULE);
  }

  return { ...data, password: body.password };
};

// Both fields are optional. Empty strings mean "leave unchanged", as before.
const validateTicketUpdate = (body) => {
  const { status, notes } = body;
  const update = { fields: pickClassification(body) };

  if (status !== undefined && status !== null && status !== "") {
    if (!STATUSES.includes(status)) {
      throw new HttpError(400, `status must be one of: ${STATUSES.join(", ")}`);
    }

    update.status = status;
  }

  if (notes !== undefined && notes !== null && notes !== "") {
    if (typeof notes !== "string" || !notes.trim()) {
      throw new HttpError(400, "notes must be non-empty text");
    }

    update.note = notes.trim();
    checkLength(update.note, "notes");
  }

  return update;
};

// ?status=a&status=b arrives as an array, which the API does not support.
const validateListQuery = (query) => {
  const keys = [
    "status", "search", "category", "priority", "assigned_to",
    "customer_email", "sort", "page", "limit", "source", "handling",
  ];

  for (const key of keys) {
    if (query[key] !== undefined && typeof query[key] !== "string") {
      throw new HttpError(400, `${key} must be a single value`);
    }
  }

  return query;
};

const toPage = (query) => {
  const page = Number(query.page || 1);
  const limit = Number(query.limit || 10);

  if (!Number.isInteger(page) || page < 1 || page > 100000) {
    throw new HttpError(400, "page must be a positive number");
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new HttpError(400, "limit must be between 1 and 100");
  }

  return { page, limit, skip: (page - 1) * limit };
};

module.exports = {
  toPage,
  isValidPassword,
  PASSWORD_RULE,
  getBody,
  validateNewTicket,
  validateNewAgent,
  validatePartnerComplaint,
  validateArticle,
  requireText,
  validateTicketUpdate,
  validateListQuery,
};
