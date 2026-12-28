const request = require("supertest");

jest.mock("../models/Ticket", () => ({ findOne: jest.fn(), findById: jest.fn(), create: jest.fn(), countDocuments: jest.fn() }));
jest.mock("../models/User", () => ({ findById: jest.fn(), find: jest.fn() }));

const Ticket = require("../models/Ticket");
const User = require("../models/User");
const createApp = require("../app");
const { signToken } = require("../middleware/auth");

process.env.JWT_SECRET = "test-secret-that-is-at-least-32-characters";
process.env.DEMO_ENABLED = "true";

const as = (role) => {
  User.findById.mockResolvedValue({ _id: "64b000000000000000000001", role });
  return { Authorization: `Bearer ${signToken({ _id: "64b000000000000000000001" })}` };
};

beforeEach(() => {
  jest.clearAllMocks();
  delete process.env.GEMINI_API_KEY;
});

test("only the demo account can use the simulator", async () => {
  const res = await request(createApp()).post("/api/simulator/complaints").set(as("admin")).send({});
  expect(res.status).toBe(403);
});

test("without AI, the complaint goes to a person", async () => {
  jest.spyOn(console, "error").mockImplementation(() => {});
  const doc = { _id: "t1", ticket_id: "TKT-1", handling: "new", activity: [], save: jest.fn(), is_demo: true };
  Ticket.create.mockResolvedValue(doc);
  Ticket.findById.mockResolvedValue(doc);
  User.find.mockReturnValue({ select: jest.fn().mockResolvedValue([]) });

  const res = await request(createApp()).post("/api/simulator/complaints").set(as("demo")).send({
    customer_name: "A", customer_email: "a@example.com", subject: "S", description: "D", source: "Email",
  });

  expect(res.status).toBe(201);
  expect(doc.handling).toBe("escalated");
});

test("the customer never sees internal reasons or notes", async () => {
  Ticket.findOne.mockResolvedValue({
    ticket_id: "TKT-1", status: "In Progress", handling: "escalated",
    activity: [
      { actor: "AI Agent", action: "Escalated to a human agent", detail: "Secret internal reason" },
      { actor: "Riya", action: "Added an internal note", detail: "Private" },
      { actor: "Riya", action: "Reply sent (SIMULATED)", detail: "Via Email: We are checking." },
    ],
  });

  const res = await request(createApp()).get("/api/simulator/complaints/TKT-1").set(as("demo"));
  const text = JSON.stringify(res.body);

  expect(text).not.toMatch(/Secret|Private/);
  expect(res.body.messages.map((m) => m.text)).toContain("We are checking.");
});
