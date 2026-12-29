const request = require("supertest");

jest.mock("../models/Ticket", () => ({
  findOne: jest.fn(), create: jest.fn(), findById: jest.fn(), updateOne: jest.fn(), countDocuments: jest.fn(),
}));
jest.mock("../models/User", () => ({ findById: jest.fn(), find: jest.fn() }));
jest.mock("../models/Article", () => ({ find: jest.fn() }));
jest.mock("../models/Order", () => ({ findOne: jest.fn() }));

const Ticket = require("../models/Ticket");
const User = require("../models/User");
const Article = require("../models/Article");
const createApp = require("../app");
const { runAgent, mustEscalate, rejectReason } = require("../services/agent");
const { signToken } = require("../middleware/auth");

process.env.JWT_SECRET = "test-secret-that-is-at-least-32-characters";

const ticket = { subject: "Refund", description: "Where is it?", priority: "Medium" };
const policy = [{ title: "Refund timeline", auto_resolve: true }];
const good = { action: "answer", reply: "Within 7 days.", confidence: 0.9 };

describe("agent safety rules", () => {
  test("allows a confident answer backed by an auto-resolve policy", () => {
    expect(mustEscalate(ticket, null, policy)).toBeNull();
    expect(rejectReason(good, policy)).toBeNull();
  });

  test.each([
    ["urgent", { ...ticket, priority: "Urgent" }, null, policy],
    ["sensitive", { ...ticket, description: "My account was hacked" }, null, policy],
    ["paid twice", ticket, { payment_count: 2 }, policy],
    ["late refund", ticket, { refund_status: "initiated", refund_started_at: new Date(0) }, policy],
    ["no policy", ticket, null, []],
  ])("always escalates: %s", (label, t, order, articles) => {
    expect(mustEscalate(t, order, articles)).toEqual(expect.any(String));
  });

  test.each([
    ["low confidence", { ...good, confidence: 0.4 }, policy],
    ["no confidence value", { ...good, confidence: undefined }, policy],
    ["no cited policy", good, []],
    ["policy needs a person", good, [{ auto_resolve: false }]],
    ["empty reply", { ...good, reply: " " }, policy],
    ["model escalates", { ...good, action: "escalate" }, policy],
  ])("rejects a proposal with %s", (label, decision, used) => {
    expect(rejectReason(decision, used)).toEqual(expect.any(String));
  });
});

test("rejects a reply that claims a refund was made", () => {
  expect(rejectReason({ ...good, reply: "We have refunded your money." }, policy)).toMatch(/claimed/);
});

describe("agent run", () => {
  const article = { _id: "a1", title: "Delivery timelines", category: "Delivery", content: "3 to 5 days", auto_resolve: true };
  let doc;

  // Pretends to be Gemini: first call classifies, second call decides.
  const gemini = (decision) => {
    const answers = [{ category: "Delivery", priority: "Low", sentiment: "Neutral" }, decision];
    global.fetch = jest.fn(async () => ({
      ok: true,
      json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(answers.shift()) }] } }] }),
    }));
  };

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.GEMINI_API_KEY = "test-key";
    doc = {
      _id: "t1", subject: "Delivery", description: "When will it arrive?", status: "Open", handling: "new",
      category: "Delivery", priority: "Low", sentiment: "Neutral", activity: [], save: jest.fn(),
    };
    Ticket.findById.mockResolvedValue(doc);
    Article.find.mockReturnValue({ lean: jest.fn().mockResolvedValue([article]) });
    User.find.mockReturnValue({ select: jest.fn().mockResolvedValue([{ _id: "u1" }]) });
    Ticket.countDocuments.mockResolvedValue(0);
  });

  test("replies but does not close the complaint", async () => {
    gemini({ action: "answer", reply: "In 3 to 5 days.", confidence: 0.9, article_ids: ["a1"], understanding: "ETA" });
    await runAgent("t1");

    expect(doc.handling).toBe("awaiting_customer");
    expect(doc.status).toBe("In Progress");
    expect(doc.activity.map((a) => a.action)).toContain("Reply sent (SIMULATED)");
  });

  test("escalates to a person and records why", async () => {
    gemini({ action: "escalate", reason: "Needs verification", reply: "", confidence: 0.9, article_ids: [] });
    await runAgent("t1");

    expect(doc.handling).toBe("escalated");
    expect(doc.assigned_to).toBe("u1");
    expect(doc.escalation_reason).toBe("Needs verification");
  });

  test("leaves a taken-over complaint alone", async () => {
    doc.handling = "human";
    gemini({});
    await runAgent("t1");

    expect(global.fetch).not.toHaveBeenCalled();
    expect(doc.save).not.toHaveBeenCalled();
  });
});

describe("partner webhook", () => {
  const body = {
    platform: "Website", external_id: "A-1", customer_name: "A",
    customer_email: "a@example.com", subject: "S", description: "D",
  };
  const send = (secret, payload = body) =>
    request(createApp()).post("/api/webhooks/complaints").set("x-webhook-secret", secret).send(payload);

  beforeEach(() => {
    jest.clearAllMocks();
    delete process.env.GEMINI_API_KEY;
    process.env.WEBHOOK_SECRET = "hook-secret";
  });

  test("rejects a wrong or unset secret", async () => {
    expect((await send("nope")).status).toBe(401);
    delete process.env.WEBHOOK_SECRET;
    expect((await send("")).status).toBe(401);
    expect(Ticket.create).not.toHaveBeenCalled();
  });

  test("creates a complaint once", async () => {
    Ticket.findOne.mockResolvedValueOnce(null).mockResolvedValueOnce({ ticket_id: "TKT-1" });
    Ticket.create.mockImplementation(async (data) => data);

    expect((await send("hook-secret")).status).toBe(201);
    expect((await send("hook-secret")).body).toEqual({ ticket_id: "TKT-1", duplicate: true });
    expect(Ticket.create).toHaveBeenCalledTimes(1);
    expect(Ticket.create.mock.calls[0][0].source).toBe("Website");
  });
});

test("only an admin can change the knowledge base", async () => {
  User.findById.mockResolvedValue({ _id: "64b000000000000000000001", role: "agent" });
  const token = signToken({ _id: "64b000000000000000000001" });
  const res = await request(createApp()).post("/api/articles").set("Authorization", `Bearer ${token}`).send({});
  expect(res.status).toBe(403);
});
