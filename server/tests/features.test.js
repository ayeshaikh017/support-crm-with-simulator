const request = require("supertest");

jest.mock("../models/Ticket", () => ({
  create: jest.fn(),
  find: jest.fn(),
  findOne: jest.fn(),
  countDocuments: jest.fn(),
  updateOne: jest.fn(),
}));
jest.mock("../models/Note", () => ({ create: jest.fn(), find: jest.fn(), deleteOne: jest.fn() }));
jest.mock("../models/User", () => ({ findById: jest.fn(), findOne: jest.fn(), exists: jest.fn() }));

const Ticket = require("../models/Ticket");
const User = require("../models/User");
const createApp = require("../app");
const ai = require("../services/ai");
const classifyTicket = require("../services/classifyTicket");
const { findSimilar } = require("../services/similarity");
const { signToken } = require("../middleware/auth");

process.env.JWT_SECRET = "test-secret-that-is-at-least-32-characters";

const agent = { _id: "64b000000000000000000001", role: "agent" };
const auth = () => ({ Authorization: `Bearer ${signToken(agent)}` });
const reply = (text) => ({
  ok: true,
  json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }),
});

let app;
const realFetch = global.fetch;

beforeEach(() => {
  jest.clearAllMocks();
  User.findById.mockResolvedValue(agent);
  delete process.env.GEMINI_API_KEY;
  app = createApp();
});
afterAll(() => {
  global.fetch = realFetch;
});

test("?page returns a paginated object", async () => {
  const chain = { sort: jest.fn(() => chain), skip: jest.fn(() => chain), limit: jest.fn().mockResolvedValue([]) };
  Ticket.find.mockReturnValue(chain);
  Ticket.countDocuments.mockResolvedValue(25);

  const res = await request(app).get("/api/tickets?page=2&sort=priority").set(auth());

  expect(res.body).toEqual({ items: [], total: 25, page: 2, limit: 10, pages: 3 });
  expect(chain.skip).toHaveBeenCalledWith(10);
  expect(chain.sort).toHaveBeenCalledWith({ priority_rank: -1, created_at: -1 });
});

test.each(["page=0", "page=abc", "page=1&limit=1000", "assigned_to=xyz"])("rejects ?%s", async (query) => {
  expect((await request(app).get(`/api/tickets?${query}`).set(auth())).status).toBe(400);
});

test("rejects an unknown priority and an unknown agent", async () => {
  Ticket.findOne.mockResolvedValue({ ticket_id: "T", save: jest.fn() });
  User.exists.mockResolvedValue(null);

  const bad = await request(app).put("/api/tickets/T").set(auth()).send({ priority: "Huge" });
  const unknown = await request(app)
    .put("/api/tickets/T")
    .set(auth())
    .send({ assigned_to: "64b000000000000000000009" });

  expect(bad.status).toBe(400);
  expect(unknown.status).toBe(400);
});

test("closing sets resolved_at and reopening clears it", async () => {
  const ticket = { ticket_id: "T", status: "Open", save: jest.fn() };
  Ticket.findOne.mockResolvedValue(ticket);

  await request(app).put("/api/tickets/T").set(auth()).send({ status: "Closed" });
  expect(ticket.resolved_at).toBeInstanceOf(Date);

  await request(app).put("/api/tickets/T").set(auth()).send({ status: "Open" });
  expect(ticket.resolved_at).toBeNull();
});

test("AI endpoints say clearly when there is no key", async () => {
  Ticket.findOne.mockResolvedValue({ ticket_id: "T", subject: "s", description: "d" });
  const res = await request(app).post("/api/tickets/T/suggest-reply").set(auth());

  expect(res.status).toBe(503);
  expect(res.body.message).toMatch(/GEMINI_API_KEY/);
});

test("classification sends no email or phone, and keeps agent choices", async () => {
  process.env.GEMINI_API_KEY = "test";
  global.fetch = jest.fn().mockResolvedValue(
    reply('{"category":"Refund","priority":"High","sentiment":"Negative"}')
  );

  await classifyTicket({ _id: "1", subject: "Refund", description: "me@x.com or +91 98765 43210" });

  const sent = global.fetch.mock.calls[0][1].body;
  expect(sent).not.toContain("me@x.com");
  expect(sent).not.toContain("98765");
  expect(Ticket.updateOne).toHaveBeenCalledWith(
    { _id: "1", category: null },
    { category: "Refund" },
    { timestamps: false }
  );
});

test("an invalid AI answer marks the ticket failed", async () => {
  process.env.GEMINI_API_KEY = "test";
  global.fetch = jest.fn().mockResolvedValue(reply('{"category":"Nonsense"}'));

  await expect(classifyTicket({ _id: "1", subject: "a", description: "b" })).rejects.toThrow();
  expect(Ticket.updateOne).toHaveBeenCalledWith({ _id: "1" }, { "ai.status": "failed" }, { timestamps: false });
});

test("a Gemini error becomes a short message", async () => {
  process.env.GEMINI_API_KEY = "test";
  jest.spyOn(console, "error").mockImplementation(() => {});
  global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 429, text: async () => "secret detail" });

  await expect(ai.suggestReply({ subject: "a", description: "b" })).rejects.toThrow("usage limit");
  console.error.mockRestore();
});

test("similarity matches related tickets only", () => {
  const target = { subject: "Refund not received", description: "I returned the item and no refund arrived" };
  const matches = findSimilar(target, [
    { id: 1, subject: "Refund not processed", description: "Returned item, refund still missing" },
    { id: 2, subject: "App crashes", description: "The app closes when I open the camera" },
  ]);

  expect(matches.map((match) => match.ticket.id)).toEqual([1]);
});
