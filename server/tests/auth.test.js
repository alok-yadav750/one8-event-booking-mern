const { app, request, connect, clearDb, disconnect, registerUser, createAdmin, auth } = require("./helpers");
const User = require("../models/User");
const jwt = require("jsonwebtoken");

beforeAll(connect);
beforeEach(clearDb);
afterAll(disconnect);

describe("POST /api/auth/register", () => {
  test("creates a user, hashes the password and never returns it", async () => {
    const { res, body } = await registerUser();
    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ name: body.name, email: body.email, role: "user" });
    expect(res.body.user.password).toBeUndefined();

    const stored = await User.findOne({ email: body.email }).select("+password");
    expect(stored.password).not.toBe(body.password);
    expect(stored.password).toMatch(/^\$2[aby]\$/); // bcrypt hash format
  });

  test("ignores a client-supplied role (no privilege escalation)", async () => {
    const { res } = await registerUser({ role: "admin" });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe("user");
  });

  test("rejects duplicate email with 409", async () => {
    const first = await registerUser();
    const second = await request(app).post("/api/auth/register").send({ ...first.body, name: "Someone Else" });
    expect(second.status).toBe(409);
  });

  test.each([
    [{ password: "short1" }, "8-72"],
    [{ password: "onlyletters" }, "number"],
    [{ password: "12345678" }, "letter"],
    [{ email: "not-an-email" }, "valid email"],
    [{ name: "A" }, "Name"],
  ])("rejects invalid input %j with 400", async (override, fragment) => {
    const { res } = await registerUser(override);
    expect(res.status).toBe(400);
    expect(res.body.message).toContain(fragment);
  });
});

describe("POST /api/auth/login", () => {
  test("logs in with correct credentials and returns a JWT", async () => {
    const { body } = await registerUser();
    const res = await request(app).post("/api/auth/login").send({ email: body.email, password: body.password });
    expect(res.status).toBe(200);
    const payload = jwt.verify(res.body.token, process.env.JWT_SECRET);
    expect(payload.id).toBe(res.body.user._id);
  });

  test("is case-insensitive for email", async () => {
    const { body } = await registerUser();
    const res = await request(app).post("/api/auth/login").send({ email: body.email.toUpperCase(), password: body.password });
    expect(res.status).toBe(200);
  });

  test("wrong password and unknown email give the SAME 401 message", async () => {
    const { body } = await registerUser();
    const wrong = await request(app).post("/api/auth/login").send({ email: body.email, password: "WrongPass123" });
    const unknown = await request(app).post("/api/auth/login").send({ email: "nobody@example.com", password: "WrongPass123" });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body.message).toBe(unknown.body.message);
  });

  test("blocks NoSQL operator injection", async () => {
    await registerUser();
    const res = await request(app).post("/api/auth/login").send({ email: { $gt: "" }, password: { $gt: "" } });
    expect(res.status).toBe(400);
    expect(res.body.token).toBeUndefined();
  });
});

describe("JWT protection", () => {
  test("GET /me requires a token", async () => {
    expect((await request(app).get("/api/auth/me")).status).toBe(401);
  });
  test("GET /me works with a valid token", async () => {
    const { token, user } = await registerUser();
    const res = await request(app).get("/api/auth/me").set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(user.email);
  });
  test("rejects a garbage token, a token signed with another secret, and an expired token", async () => {
    const { user } = await registerUser();
    expect((await request(app).get("/api/auth/me").set(auth("garbage"))).status).toBe(401);
    const forged = jwt.sign({ id: user._id }, "some-other-secret-some-other-secret-1234");
    expect((await request(app).get("/api/auth/me").set(auth(forged))).status).toBe(401);
    const expired = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: -10 });
    expect((await request(app).get("/api/auth/me").set(auth(expired))).status).toBe(401);
  });
  test("a token for a deleted user stops working", async () => {
    const { token, user } = await registerUser();
    await User.findByIdAndDelete(user._id);
    expect((await request(app).get("/api/auth/me").set(auth(token))).status).toBe(401);
  });
  test("a role claim inside the token is NOT trusted", async () => {
    const { user } = await registerUser();
    const sneaky = jwt.sign({ id: user._id, role: "admin" }, process.env.JWT_SECRET);
    expect((await request(app).get("/api/admin/stats").set(auth(sneaky))).status).toBe(403);
  });
});

describe("PUT /api/auth/me (profile)", () => {
  test("updates the name", async () => {
    const { token } = await registerUser();
    const res = await request(app).put("/api/auth/me").set(auth(token)).send({ name: "New Name" });
    expect(res.status).toBe(200);
    expect(res.body.user.name).toBe("New Name");
  });
  test("changes the password only with the correct current password", async () => {
    const { token, body } = await registerUser();
    const bad = await request(app).put("/api/auth/me").set(auth(token)).send({ currentPassword: "Nope12345", newPassword: "BrandNew123" });
    expect(bad.status).toBe(400);
    const ok = await request(app).put("/api/auth/me").set(auth(token)).send({ currentPassword: body.password, newPassword: "BrandNew123" });
    expect(ok.status).toBe(200);
    const login = await request(app).post("/api/auth/login").send({ email: body.email, password: "BrandNew123" });
    expect(login.status).toBe(200);
  });
  test("cannot change role through the profile endpoint", async () => {
    const { token } = await registerUser();
    const res = await request(app).put("/api/auth/me").set(auth(token)).send({ role: "admin" });
    expect(res.body.user.role).toBe("user");
  });
});

describe("Role-based authorization", () => {
  test("admin token passes the admin gate, user token does not", async () => {
    const admin = await createAdmin();
    const user = await registerUser();
    expect((await request(app).get("/api/admin/stats").set(auth(admin.token))).status).toBe(200);
    expect((await request(app).get("/api/admin/stats").set(auth(user.token))).status).toBe(403);
    expect((await request(app).get("/api/admin/stats")).status).toBe(401);
  });
});

describe("Security headers & CORS", () => {
  test("sends helmet headers", async () => {
    const res = await request(app).get("/api/health");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });
  test("rejects a browser origin that is not allowed", async () => {
    const res = await request(app).get("/api/health").set("Origin", "https://evil.example");
    expect(res.status).toBe(403);
  });
  test("in development, 127.0.0.1 is accepted as the twin of localhost", async () => {
    const res = await request(app).post("/api/auth/login").set("Origin", "http://127.0.0.1:5173").send({ email: "x@example.com", password: "Whatever123" });
    expect(res.status).toBe(401); // reached the controller (wrong credentials), i.e. CORS did not block it
  });
  test("allows the configured client origin", async () => {
    const res = await request(app).get("/api/health").set("Origin", "http://localhost:5173");
    expect(res.status).toBe(200);
    expect(res.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
  });
});
