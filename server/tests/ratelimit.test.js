process.env.AUTH_RATE_LIMIT_MAX = "3";
const { app, request, connect, clearDb, disconnect } = require("./helpers");

beforeAll(async () => {
  await connect();
  await clearDb();
  process.env.DISABLE_RATE_LIMIT = "false"; // enable the limiter just for this file
});
afterAll(disconnect);

test("auth endpoints are rate limited (429 after the limit)", async () => {
  const statuses = [];
  for (let i = 0; i < 5; i++) {
    const res = await request(app).post("/api/auth/login").send({ email: "x@example.com", password: "Whatever123" });
    statuses.push(res.status);
  }
  expect(statuses.slice(0, 3)).toEqual([401, 401, 401]);
  expect(statuses.slice(3)).toEqual([429, 429]);
});
