// Measures how often Gemini agrees with the hand-written labels in data/demoData.js.
require("dotenv").config();

const ai = require("../services/ai");
const { complaints } = require("../data/demoData");

const FIELDS = ["category", "priority", "sentiment"];
// Free API keys allow only a few requests per minute.
const DELAY_MS = Number(process.env.EVAL_DELAY_MS || 5000);

const run = async () => {
  if (!ai.isConfigured()) throw new Error("Set GEMINI_API_KEY in server/.env first");

  const correct = { category: 0, priority: 0, sentiment: 0 };
  let answered = 0;

  for (const complaint of complaints) {
    try {
      const result = await ai.classify(complaint);
      answered += 1;

      for (const field of FIELDS) {
        if (result[field] === complaint[field]) correct[field] += 1;
        else console.log(`${field}: expected ${complaint[field]}, got ${result[field]} | ${complaint.subject}`);
      }
    } catch (error) {
      console.log(`Failed: ${complaint.subject} | ${error.message}`);
    }

    await new Promise((resolve) => setTimeout(resolve, DELAY_MS));
  }

  console.log(`\nAnswered ${answered} of ${complaints.length}`);
  for (const field of FIELDS) {
    const percent = answered ? Math.round((correct[field] / answered) * 100) : 0;
    console.log(`${field}: ${correct[field]}/${answered} correct (${percent}%)`);
  }
};

run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
