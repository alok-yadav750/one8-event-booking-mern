const { app, request, connect, clearDb, disconnect, registerUser, createAdmin, makeEvent, auth } = require("./helpers");
const Event = require("../models/Event");
const Booking = require("../models/Booking");
const ContactMessage = require("../models/ContactMessage");

beforeAll(connect);
beforeEach(clearDb);
afterAll(disconnect);

const book = (token, event, tickets = 1) =>
  request(app).post("/api/bookings").set(auth(token)).send({ eventId: String(event._id), name: "Test Person", email: "p@example.com", tickets });
const available = async (e) => (await Event.findById(e._id)).availableTickets;

describe("Admin routes are protected", () => {
  const routes = [["get", "/api/admin/stats"], ["get", "/api/admin/users"], ["get", "/api/admin/bookings"], ["get", "/api/admin/messages"],
    ["patch", "/api/admin/bookings/64b7f0f0f0f0f0f0f0f0f0f0/status"], ["patch", "/api/admin/messages/64b7f0f0f0f0f0f0f0f0f0f0/read"]];
  test.each(routes)("%s %s -> 401 anonymous, 403 for normal user", async (method, url) => {
    const user = await registerUser();
    expect((await request(app)[method](url).send({ status: "cancelled" })).status).toBe(401);
    expect((await request(app)[method](url).set(auth(user.token)).send({ status: "cancelled" })).status).toBe(403);
  });
});

describe("GET /api/admin/stats", () => {
  test("counts and revenue come from real data", async () => {
    const admin = await createAdmin();
    const u1 = await registerUser();
    const u2 = await registerUser();
    const music = await makeEvent({ category: "Music", price: 500, totalTickets: 20, availableTickets: 20 });
    const sports = await makeEvent({ category: "Sports", price: 200, totalTickets: 20, availableTickets: 20 });
    await book(u1.token, music, 2); // 1000
    await book(u2.token, sports, 3); // 600
    const cancelled = await book(u2.token, music, 4); // will be cancelled -> must NOT count
    await request(app).patch(`/api/bookings/${cancelled.body._id}/cancel`).set(auth(u2.token));
    await ContactMessage.create({ name: "Zed Zed", email: "z@z.com", subject: "Hello", message: "A message for the admin." });

    const res = await request(app).get("/api/admin/stats").set(auth(admin.token));
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      totalEvents: 2, totalBookings: 3, totalUsers: 3, ticketsSold: 5, bookedValue: 1600, paidValue: 0, unreadMessages: 1,
      bookingsByStatus: { confirmed: 2, cancelled: 1 },
    });
    expect(res.body.byCategory).toEqual(expect.arrayContaining([{ category: "Music", tickets: 2, bookedValue: 1000 }, { category: "Sports", tickets: 3, bookedValue: 600 }]));
    expect(res.body.topEvents[0]).toMatchObject({ title: sports.title, tickets: 3 }); // sports sold more tickets than music
    expect(res.body.recentBookings).toHaveLength(3);
  });

  test("returns zeros on an empty database", async () => {
    const admin = await createAdmin();
    const res = await request(app).get("/api/admin/stats").set(auth(admin.token));
    expect(res.body).toMatchObject({ totalEvents: 0, totalBookings: 0, ticketsSold: 0, bookedValue: 0 });
  });
});

describe("Admin booking management", () => {
  test("lists all bookings with filters and search", async () => {
    const admin = await createAdmin();
    const u1 = await registerUser();
    const u2 = await registerUser();
    const e = await makeEvent({ totalTickets: 20, availableTickets: 20 });
    const b1 = await book(u1.token, e, 1);
    await book(u2.token, e, 1);
    await request(app).patch(`/api/bookings/${b1.body._id}/cancel`).set(auth(u1.token));
    const all = await request(app).get("/api/admin/bookings").set(auth(admin.token));
    expect(all.body.pagination.total).toBe(2);
    expect(all.body.data[0].user).toHaveProperty("email");
    expect((await request(app).get("/api/admin/bookings?status=cancelled").set(auth(admin.token))).body.data).toHaveLength(1);
    expect((await request(app).get(`/api/admin/bookings?search=${b1.body.reference}`).set(auth(admin.token))).body.data).toHaveLength(1);
    expect((await request(app).get("/api/admin/bookings?status=bogus").set(auth(admin.token))).status).toBe(400);
  });

  test("cancel -> re-confirm moves stock out and back correctly", async () => {
    const admin = await createAdmin();
    const user = await registerUser();
    const e = await makeEvent();
    const b = await book(user.token, e, 3);
    const patch = (status) => request(app).patch(`/api/admin/bookings/${b.body._id}/status`).set(auth(admin.token)).send({ status });
    expect((await patch("cancelled")).status).toBe(200);
    expect(await available(e)).toBe(10);
    expect((await patch("confirmed")).status).toBe(200);
    expect(await available(e)).toBe(7);
    expect((await patch("completed")).status).toBe(200);
    expect(await available(e)).toBe(7); // active -> active does not touch stock
  });

  test("re-confirming fails with 409 when the tickets were sold to someone else", async () => {
    const admin = await createAdmin();
    const a = await registerUser();
    const b = await registerUser();
    const e = await makeEvent({ totalTickets: 2, availableTickets: 2 });
    const first = await book(a.token, e, 2);
    await request(app).patch(`/api/bookings/${first.body._id}/cancel`).set(auth(a.token));
    await book(b.token, e, 2);
    const res = await request(app).patch(`/api/admin/bookings/${first.body._id}/status`).set(auth(admin.token)).send({ status: "confirmed" });
    expect(res.status).toBe(409);
    expect(await available(e)).toBe(0);
    expect((await Booking.findById(first.body._id)).status).toBe("cancelled");
  });

  test("admin can mark a booking paid; revenue reports it as collected", async () => {
    const admin = await createAdmin();
    const user = await registerUser();
    const e = await makeEvent({ price: 300 });
    const b = await book(user.token, e, 2);
    const res = await request(app).patch(`/api/admin/bookings/${b.body._id}/status`).set(auth(admin.token)).send({ paymentStatus: "paid" });
    expect(res.status).toBe(200);
    expect(res.body.paymentStatus).toBe("paid");
    const stats = await request(app).get("/api/admin/stats").set(auth(admin.token));
    expect(stats.body).toMatchObject({ bookedValue: 600, paidValue: 600 });
  });

  test("validates the status payload", async () => {
    const admin = await createAdmin();
    const user = await registerUser();
    const e = await makeEvent();
    const b = await book(user.token, e, 1);
    const url = `/api/admin/bookings/${b.body._id}/status`;
    expect((await request(app).patch(url).set(auth(admin.token)).send({ status: "teleported" })).status).toBe(400);
    expect((await request(app).patch(url).set(auth(admin.token)).send({})).status).toBe(400);
  });

  test("a booking cancelled by admin cannot be marked as paid", async () => {
    const admin = await createAdmin();
    const user = await registerUser();
    const e = await makeEvent();
    const b = await book(user.token, e, 1);
    await request(app).patch(`/api/admin/bookings/${b.body._id}/status`).set(auth(admin.token)).send({ status: "cancelled" });
    const res = await request(app).patch(`/api/admin/bookings/${b.body._id}/status`).set(auth(admin.token)).send({ paymentStatus: "paid" });
    expect(res.status).toBe(400);
  });
});

describe("Admin deleting events with bookings", () => {
  test("is blocked while bookings are active, allowed after they are cancelled", async () => {
    const admin = await createAdmin();
    const user = await registerUser();
    const e = await makeEvent();
    const b = await book(user.token, e, 1);
    expect((await request(app).delete(`/api/events/${e._id}`).set(auth(admin.token))).status).toBe(409);
    await request(app).patch(`/api/bookings/${b.body._id}/cancel`).set(auth(user.token));
    expect((await request(app).delete(`/api/events/${e._id}`).set(auth(admin.token))).status).toBe(200);
  });
});

describe("Admin users & messages", () => {
  test("lists users without password hashes", async () => {
    const admin = await createAdmin();
    await registerUser();
    const res = await request(app).get("/api/admin/users").set(auth(admin.token));
    expect(res.body.pagination.total).toBe(2);
    expect(JSON.stringify(res.body)).not.toMatch(/\$2[aby]\$/);
  });

  test("lists contact messages and marks one as read", async () => {
    const admin = await createAdmin();
    const m = await ContactMessage.create({ name: "Zed Zed", email: "z@z.com", subject: "Hello", message: "A message for the admin." });
    const list = await request(app).get("/api/admin/messages").set(auth(admin.token));
    expect(list.body.data).toHaveLength(1);
    const read = await request(app).patch(`/api/admin/messages/${m._id}/read`).set(auth(admin.token));
    expect(read.body.status).toBe("read");
  });
});
