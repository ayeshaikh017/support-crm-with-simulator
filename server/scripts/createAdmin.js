// Creates your own login, or resets its password.
// Reads ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD from server/.env.
require("dotenv").config();

const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../models/User");

const run = async () => {
  const { MONGO_URI, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

  if (!MONGO_URI || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error("Set MONGO_URI, ADMIN_EMAIL and ADMIN_PASSWORD in server/.env");
  }

  // bcrypt ignores everything after 72 bytes.
  if (ADMIN_PASSWORD.length < 10 || Buffer.byteLength(ADMIN_PASSWORD) > 72) {
    throw new Error("ADMIN_PASSWORD must be 10 to 72 characters");
  }

  await mongoose.connect(MONGO_URI);

  const email = ADMIN_EMAIL.trim().toLowerCase();
  const existing = await User.findOne({ email });

  if (existing?.role === "demo") {
    throw new Error("That email belongs to the demo account");
  }

  await User.findOneAndUpdate(
    { email },
    {
      name: ADMIN_NAME || "Admin",
      email,
      role: "admin",
      password_hash: await bcrypt.hash(ADMIN_PASSWORD, 12),
    },
    { upsert: true, runValidators: true }
  );

  console.log(`Admin account ready: ${email} (database: ${mongoose.connection.name})`);
};

run()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
