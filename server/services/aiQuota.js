// The demo is public, so cap how much of your Gemini quota it can use per day.
const HttpError = require("../utils/httpError");

let day = "";
let used = 0;

const takeDemoQuota = () => {
  const today = new Date().toISOString().slice(0, 10);

  if (today !== day) {
    day = today;
    used = 0;
  }

  if (used >= Number(process.env.AI_DEMO_DAILY_LIMIT || 50)) {
    throw new HttpError(429, "The demo's daily AI limit is used up");
  }

  used += 1;
};

module.exports = { takeDemoQuota };
