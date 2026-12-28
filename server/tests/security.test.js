const request = require("supertest");
const bcrypt = require("bcryptjs");

jest.mock("../models/Ticket", () => ({
  create: jest.fn(),
  find: jest.fn(),
  findOne: jest.fn(),
}));
jest.mock("../models/Note", () => ({
  create: jest.fn(),
  find: jest.fn(),
  deleteOne: jest.fn(),
}));
jest.mock("../models/User", () => ({
  findOne: jest.fn(),
  findById: jest.fn(),
}));

const Ticket = require("../models/Ticket");
const Note = require("../models/Note");
const User = require("../models/User");
const createApp = require("../app");
const { signToken } = require("../middleware/auth");

process.env.JWT_SECRET = "test-secret-that-is-at-least-32-characters";

const agent = { _id: "64b000000000000000000001", role: "agent", name: "A", email: "a@example.com" };
const demo = { _id: "64b000000000000000000002", role: "demo", name: "D", email: "d@example.com" };

const as = (user) => ({ Authorization: `Bearer ${signToken(user)}` });
const sorted = (docs) => ({ sort: jest.fn().mockResolvedValue(docs) });
const withSelect = (doc) => ({ select: jest.fn().mockResolvedValue(doc) });

let app;

beforeEach(() => {
  jest.clearAllMocks();
  process.env.DEMO_ENABLED = "true";
  delete process.env.CLIENT_URL;
  User.findById.mockImplementation(async (id) => (id === demo._id ? demo : agent));
  app = createApp();
});

describe("authentication", () => {
  test.each([
    ["get", "/api/tickets"],
    ["post", "/api/tickets"],
    ["get", "/api/tickets/TKT-1"],
    ["put", "/api/tickets/TKT-1"],
  ])("%s %s needs a login", async (method, url) => {
    const res = await request(app)[method](url);
    expect(res.status).toBe(401);
  });

  test("rejects a forged token", async () => {
    const res = await request(app).get("/api/tickets").set({ Authorization: "Bearer nonsense" });
    expect(res.status).toBe(401);
  });

  test("logs in with the right password and hides the hash", async () => {
    const password_hash = await bcrypt.hash("correct-password", 4);
    User.findOne.mockReturnValue(withSelect({ ...agent, password_hash }));

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "a@example.com", password: "correct-password" });

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(JSON.stringify(res.body)).not.toContain("password");
  });

  test("rejects a wrong password", async () => {
    const password_hash = await bcrypt.hash("correct-password", 4);
    User.findOne.mockReturnValue(withSelect({ ...agent, password_hash }));

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "a@example.com", password: "wrong" });

    expect(res.status).toBe(401);
  });

  test("rejects a query object in place of an email", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: { $ne: null }, password: "x" });

    expect(res.status).toBe(400);
    expect(User.findOne).not.toHaveBeenCalled();
  });

  test("blocks the demo when it is switched off", async () => {
    process.env.DEMO_ENABLED = "false";

    expect((await request(app).post("/api/auth/demo")).status).toBe(404);
    expect((await request(app).get("/api/tickets").set(as(demo))).status).toBe(401);
  });
});

describe("demo isolation", () => {
  test("the demo account only queries sample tickets", async () => {
    Ticket.find.mockReturnValue(sorted([]));
    await request(app).get("/api/tickets").set(as(demo));
    expect(Ticket.find).toHaveBeenCalledWith({ is_demo: true });
  });

  test("real accounts do not see sample tickets", async () => {
    Ticket.find.mockReturnValue(sorted([]));
    await request(app).get("/api/tickets").set(as(agent));
    expect(Ticket.find.mock.calls[0][0]).toMatchObject({ is_demo: { $ne: true } });
    // A human agent is limited to their own complaints.
    expect(Ticket.find.mock.calls[0][0].$and).toBeDefined();
  });

  test("the demo account cannot open a real ticket by ID", async () => {
    Ticket.findOne.mockResolvedValue(null);
    const res = await request(app).get("/api/tickets/TKT-1").set(as(demo));
    expect(res.status).toBe(404);
    expect(Ticket.findOne).toHaveBeenCalledWith({ ticket_id: "TKT-1", is_demo: true });
  });
});

describe("invalid input returns 400", () => {
  const valid = {
    customer_name: "A",
    customer_email: "a@example.com",
    subject: "S",
    description: "D",
  };

  test.each([
    ["no body", undefined],
    ["spaces only", { ...valid, subject: "   " }],
    ["bad email", { ...valid, customer_email: "nope" }],
    ["a number", { ...valid, subject: 42 }],
    ["too long", { ...valid, description: "x".repeat(5001) }],
  ])("create with %s", async (label, body) => {
    const res = await request(app).post("/api/tickets").set(as(agent)).send(body);
    expect(res.status).toBe(400);
    expect(Ticket.create).not.toHaveBeenCalled();
  });

  test("broken JSON", async () => {
    const res = await request(app)
      .post("/api/tickets")
      .set(as(agent))
      .set("Content-Type", "application/json")
      .send("{oops");

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message: "Request body is not valid JSON" });
  });

  test("repeated query parameters", async () => {
    const res = await request(app).get("/api/tickets?status=Open&status=Closed").set(as(agent));
    expect(res.status).toBe(400);
  });

  test.each([
    ["an unknown status", { status: "Done", notes: "hi" }],
    ["a blank note", { status: "Closed", notes: "   " }],
  ])("update with %s writes nothing", async (label, body) => {
    const res = await request(app).put("/api/tickets/TKT-1").set(as(agent)).send(body);
    expect(res.status).toBe(400);
    expect(Note.create).not.toHaveBeenCalled();
    expect(Ticket.findOne).not.toHaveBeenCalled();
  });
});

describe("PUT consistency", () => {
  test("removes the note if the ticket cannot be saved", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    Ticket.findOne.mockResolvedValue({
      ticket_id: "TKT-1",
      activity: [],
      save: jest.fn().mockRejectedValue(new Error("db down")),
    });
    Note.create.mockResolvedValue({ _id: "n1" });

    const res = await request(app)
      .put("/api/tickets/TKT-1")
      .set(as(agent))
      .send({ status: "Closed", notes: "Done" });

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ message: "Failed to update ticket" });
    expect(Note.deleteOne).toHaveBeenCalledWith({ _id: "n1" });
    console.error.mockRestore();
  });
});

describe("CORS", () => {
  test("uses CLIENT_URL, ignoring a trailing slash", async () => {
    process.env.CLIENT_URL = "https://app.example.com/";
    const res = await request(createApp()).get("/api/health").set("Origin", "https://app.example.com");
    expect(res.headers["access-control-allow-origin"]).toBe("https://app.example.com");
  });

  test("does not allow other origins", async () => {
    const res = await request(app).get("/api/health").set("Origin", "https://evil.example.com");
    expect(res.headers["access-control-allow-origin"]).toBeUndefined();
  });
});
