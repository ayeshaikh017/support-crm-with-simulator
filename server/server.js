require("dotenv").config();

const connectDB = require("./config/db");
const createApp = require("./app");
const { assertRequiredEnv, getAllowedOrigins } = require("./config/env");

try {
  assertRequiredEnv();
} catch (error) {
  console.error("Configuration error:", error.message);
  process.exit(1);
}

const PORT = process.env.PORT || 5000;

connectDB();
createApp().listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Allowed frontend origins: ${getAllowedOrigins().join(", ")}`);
});
