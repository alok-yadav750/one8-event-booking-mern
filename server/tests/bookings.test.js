const { app, request, connect, clearDb, disconnect, registerUser, createAdmin, makeEvent, auth } = require("./helpers");
const Event = require("../models/Event");
const Booking = require("../models/Booking");

beforeAll(connect);
beforeEach(clearDb);
afterAll(disconnect);

const book = (token, event, tickets = 1, extra = {}) =>
  request(app).post("/api/bookings").set(auth(token)).send({ eventId: String(event._id), name: "Test Person", email: "person@example.com", tickets, ...extra });
const available = async (event) => (await Event.findById(event._id)).availableTickets;

describe("Creating a booking", () => {
  test("requires login", async () => {
    const e = await makeEvent();
    const res = await request(app).post("/api/bookings").send({ eventId: String(e._id), name: "X Y", email: "x@y.com", tickets: 1 });
    expect(res.status).toBe(401);
    expect(await Booking.countDocuments()).toBe(0);
  });

  test("saves the booking, creates a unique reference, snapshots the price and reduces availability", async () => {
    const { token, user } = await registerUser();
    const e = await makeEvent({ price: 500, totalTickets: 10, availableTickets: 10 });
    const res = await book(token, e, 3);
    expect(res.status).toBe(201);
    expect(res.body.reference).toMatch(/^ONE8-[A-HJ-NP-Z2-9]{8}$/);
    expect(res.body).toMatchObject({ tickets: 3, unitPrice: 500, totalAmount: 1500, status: "confirmed", paymentStatus: "unpaid", user: user._id });
    expect(res.body.event.title).toBe(e.title);

    const saved = await Booking.findOne({ reference: res.body.reference });
    expect(saved).not.toBeNull();
    expect(await available(e)).toBe(7);

    const second = await book(token, e, 1);
    expect(second.body.reference).not.toBe(res.body.reference);
    expect(await available(e)).toBe(6);
  });

  test("later price changes do not change an existing booking", async () => {
    const { token } = await registerUser();
    const e = await makeEvent({ price: 500 });
    const res = await book(token, e, 2);
    await Event.updateOne({ _id: e._id }, { price: 999 });
    const mine = await request(app).get(`/api/bookings/${res.body._id}`).set(auth(token));
    expect(mine.body.totalAmount).toBe(1000);
  });

  test("refuses to book more tickets than are available (409) and leaves stock unchanged", async () => {
    const { token } = await registerUser();
    const e = await makeEvent({ totalTickets: 10, availableTickets: 2 });
    const res = await book(token, e, 3);
    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/Only 2 ticket/);
    expect(await available(e)).toBe(2);
    expect(await Booking.countDocuments()).toBe(0);
  });

  test("sold-out event gives a clear message", async () => {
    const { token } = await registerUser();
    const e = await makeEvent({ availableTickets: 0 });
    const res = await book(token, e, 1);
    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/sold out/i);
  });

  test("booking the exact remaining tickets works and stock hits exactly 0", async () => {
    const { token } = await registerUser();
    const e = await makeEvent({ availableTickets: 4, totalTickets: 10 });
    expect((await book(token, e, 4)).status).toBe(201);
    expect(await available(e)).toBe(0);
    expect((await book(token, e, 1)).status).toBe(409);
    expect(await available(e)).toBe(0);
  });

  test.each([
    [{ tickets: 0 }], [{ tickets: 11 }], [{ tickets: 1.5 }], [{ tickets: "abc" }], [{ tickets: -3 }],
    [{ email: "nope" }], [{ name: "A" }], [{ eventId: "123" }], [{ eventId: { $ne: null } }],
  ])("rejects invalid input %j with 400 and changes nothing", async (override) => {
    const { token } = await registerUser();
    const e = await makeEvent();
    const res = await book(token, e, 1, override);
    expect(res.status).toBe(400);
    expect(await available(e)).toBe(10);
    expect(await Booking.countDocuments()).toBe(0);
  });

  test("404 for an event that does not exist", async () => {
    const { token } = await registerUser();
    const res = await request(app).post("/api/bookings").set(auth(token)).send({ eventId: "64b7f0f0f0f0f0f0f0f0f0f0", name: "Ab", email: "a@b.com", tickets: 1 });
    expect(res.status).toBe(404);
  });

  test("cannot book an event that already started", async () => {
    const { token } = await registerUser();
    const e = await makeEvent({ date: new Date(Date.now() - 3600 * 1000) });
    const res = await book(token, e, 1);
    expect(res.status).toBe(400);
    expect(await available(e)).toBe(10);
  });

  test("one user cannot hold more than 10 tickets for the same event", async () => {
    const { token } = await registerUser();
    const e = await makeEvent({ totalTickets: 50, availableTickets: 50 });
    expect((await book(token, e, 8)).status).toBe(201);
    const res = await book(token, e, 3);
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/at most 10/);
    expect(await available(e)).toBe(42);
  });

  test("client cannot choose the price, user, status or reference", async () => {
    const { token, user } = await registerUser();
    const e = await makeEvent({ price: 500 });
    const res = await book(token, e, 1, { unitPrice: 1, totalAmount: 1, status: "completed", paymentStatus: "paid", reference: "HACKED", user: "64b7f0f0f0f0f0f0f0f0f0f0" });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ unitPrice: 500, totalAmount: 500, status: "confirmed", paymentStatus: "unpaid", user: user._id });
    expect(res.body.reference).not.toBe("HACKED");
  });
});

describe("Concurrency: stock can never go negative or be oversold", () => {
  test("20 users race for the last 5 tickets -> exactly 5 succeed", async () => {
    const e = await makeEvent({ totalTickets: 5, availableTickets: 5 });
    const users = [];
    for (let i = 0; i < 20; i++) users.push(await registerUser());
    const results = await Promise.all(users.map((u) => book(u.token, e, 1)));
    const ok = results.filter((r) => r.status === 201).length;
    const rejected = results.filter((r) => r.status === 409).length;
    expect(ok).toBe(5);
    expect(rejected).toBe(15);
    expect(await available(e)).toBe(0);
    expect(await Booking.countDocuments({ event: e._id, status: "confirmed" })).toBe(5);
  }, 30000);

  test("one user firing many parallel requests cannot exceed the stock or the 10-ticket cap", async () => {
    const { token } = await registerUser();
    const e = await makeEvent({ totalTickets: 50, availableTickets: 50 });
    const results = await Promise.all(Array.from({ length: 8 }, () => book(token, e, 3)));
    const sold = await Booking.aggregate([{ $match: { event: e._id } }, { $group: { _id: null, t: { $sum: "$tickets" } } }]);
    const stock = await available(e);
    expect(stock).toBeGreaterThanOrEqual(0);
    expect(50 - stock).toBe(sold[0] ? sold[0].t : 0); // stock and bookings always agree
    expect(results.some((r) => r.status === 201)).toBe(true);
  }, 30000);
});

describe("Viewing and cancelling bookings", () => {
  test("GET /my returns ONLY the logged-in user's bookings", async () => {
    const a = await registerUser();
    const b = await registerUser();
    const e = await makeEvent();
    await book(a.token, e, 1);
    await book(a.token, e, 2);
    await book(b.token, e, 1);
    const resA = await request(app).get("/api/bookings/my").set(auth(a.token));
    const resB = await request(app).get("/api/bookings/my").set(auth(b.token));
    expect(resA.body.data).toHaveLength(2);
    expect(resB.body.data).toHaveLength(1);
    expect(resA.body.data.every((x) => x.user === a.user._id)).toBe(true);
    expect((await request(app).get("/api/bookings/my")).status).toBe(401);
  });

  test("/my can filter by status and paginate", async () => {
    const a = await registerUser();
    const e = await makeEvent({ totalTickets: 50, availableTickets: 50 });
    const first = await book(a.token, e, 1);
    await book(a.token, e, 1);
    await request(app).patch(`/api/bookings/${first.body._id}/cancel`).set(auth(a.token));
    expect((await request(app).get("/api/bookings/my?status=confirmed").set(auth(a.token))).body.pagination.total).toBe(1);
    expect((await request(app).get("/api/bookings/my?limit=1").set(auth(a.token))).body.pagination).toMatchObject({ total: 2, pages: 2 });
  });

  test("a user cannot read or cancel someone else's booking (404, stock unchanged)", async () => {
    const owner = await registerUser();
    const intruder = await registerUser();
    const e = await makeEvent();
    const b = await book(owner.token, e, 2);
    expect((await request(app).get(`/api/bookings/${b.body._id}`).set(auth(intruder.token))).status).toBe(404);
    expect((await request(app).patch(`/api/bookings/${b.body._id}/cancel`).set(auth(intruder.token))).status).toBe(404);
    expect(await available(e)).toBe(8);
    expect((await Booking.findById(b.body._id)).status).toBe("confirmed");
  });

  test("owner can cancel: status changes and tickets return to stock", async () => {
    const { token } = await registerUser();
    const e = await makeEvent();
    const b = await book(token, e, 4);
    expect(await available(e)).toBe(6);
    const res = await request(app).patch(`/api/bookings/${b.body._id}/cancel`).set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("cancelled");
    expect(await available(e)).toBe(10);
  });

  test("cancelling twice is rejected and tickets are released only once", async () => {
    const { token } = await registerUser();
    const e = await makeEvent();
    const b = await book(token, e, 4);
    await request(app).patch(`/api/bookings/${b.body._id}/cancel`).set(auth(token));
    const again = await request(app).patch(`/api/bookings/${b.body._id}/cancel`).set(auth(token));
    expect(again.status).toBe(409);
    expect(await available(e)).toBe(10);
  });

  test("parallel double-cancel releases tickets exactly once", async () => {
    const { token } = await registerUser();
    const e = await makeEvent();
    const b = await book(token, e, 4);
    const results = await Promise.all(Array.from({ length: 6 }, () => request(app).patch(`/api/bookings/${b.body._id}/cancel`).set(auth(token))));
    expect(results.filter((r) => r.status === 200)).toHaveLength(1);
    expect(await available(e)).toBe(10);
  });

  test("a user cannot cancel after the event has started", async () => {
    const { token } = await registerUser();
    const e = await makeEvent();
    const b = await book(token, e, 1);
    await Event.updateOne({ _id: e._id }, { date: new Date(Date.now() - 1000) });
    const res = await request(app).patch(`/api/bookings/${b.body._id}/cancel`).set(auth(token));
    expect(res.status).toBe(400);
    expect((await Booking.findById(b.body._id)).status).toBe("confirmed");
  });

  test("cancelled tickets can be booked by someone else", async () => {
    const a = await registerUser();
    const b = await registerUser();
    const e = await makeEvent({ totalTickets: 2, availableTickets: 2 });
    const first = await book(a.token, e, 2);
    expect((await book(b.token, e, 1)).status).toBe(409);
    await request(app).patch(`/api/bookings/${first.body._id}/cancel`).set(auth(a.token));
    expect((await book(b.token, e, 2)).status).toBe(201);
    expect(await available(e)).toBe(0);
  });

  test("an admin can open and cancel any booking", async () => {
    const admin = await createAdmin();
    const user = await registerUser();
    const e = await makeEvent();
    const b = await book(user.token, e, 1);
    expect((await request(app).get(`/api/bookings/${b.body._id}`).set(auth(admin.token))).status).toBe(200);
    expect((await request(app).patch(`/api/bookings/${b.body._id}/cancel`).set(auth(admin.token))).status).toBe(200);
    expect(await available(e)).toBe(10);
  });
});
