const { app, request, connect, clearDb, disconnect } = require("./helpers");
const ContactMessage = require("../models/ContactMessage");

beforeAll(connect);
beforeEach(clearDb);
afterAll(disconnect);

const valid = { name: "Asha Verma", email: "Asha@Example.com", subject: "Question about tickets", message: "Hello, can I transfer a ticket to a friend?" };

test("saves a valid message in MongoDB", async () => {
  const res = await request(app).post("/api/contact").send(valid);
  expect(res.status).toBe(201);
  const saved = await ContactMessage.find();
  expect(saved).toHaveLength(1);
  expect(saved[0]).toMatchObject({ name: "Asha Verma", email: "asha@example.com", status: "new" });
});

test.each([
  [{ name: "" }], [{ email: "bad" }], [{ subject: "ab" }], [{ message: "too short" }], [{ message: "x".repeat(2001) }],
])("rejects invalid input %j", async (override) => {
  const res = await request(app).post("/api/contact").send({ ...valid, ...override });
  expect(res.status).toBe(400);
  expect(await ContactMessage.countDocuments()).toBe(0);
});

test("strips HTML tags before saving", async () => {
  await request(app).post("/api/contact").send({ ...valid, message: "Hi <script>alert(1)</script> there, please reply soon" });
  const [saved] = await ContactMessage.find();
  expect(saved.message).not.toContain("<script>");
});
