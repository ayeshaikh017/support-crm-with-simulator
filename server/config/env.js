// Reads and checks environment variables in one place.

const DEFAULT_CLIENT_URL = "http://localhost:5173";

// CLIENT_URL may hold one origin, or several separated by commas.
const getAllowedOrigins = () =>
  (process.env.CLIENT_URL || DEFAULT_CLIENT_URL)
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

const isDemoEnabled = () => process.env.DEMO_ENABLED === "true";

// Stop at startup with a clear message instead of failing on the first request.
const assertRequiredEnv = () => {
  const problems = [];

  if (!process.env.MONGO_URI) {
    problems.push("MONGO_URI is missing");
  }

  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    problems.push("JWT_SECRET is missing or shorter than 32 characters");
  }

  if (problems.length > 0) {
    throw new Error(`${problems.join("; ")}. See server/.env.example.`);
  }
};

module.exports = { getAllowedOrigins, isDemoEnabled, assertRequiredEnv };
