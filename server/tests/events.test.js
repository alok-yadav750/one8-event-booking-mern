const { app, request, connect, clearDb, disconnect, registerUser, createAdmin, makeEvent, auth } = require("./helpers");
const Event = require("../models/Event");

beforeAll(connect);
beforeEach(clearDb);
afterAll(disconnect);

const day = 24 * 3600 * 1000;
const newEventBody = (o = {}) => ({
  title: "Admin Created Concert", description: "Created by an admin through the API.", category: "Music", city: "Mumbai",
  venue: "Harbour Stage", date: new Date(Date.now() + 10 * day).toISOString(), price: 750, totalTickets: 100,
  image: "https://example.com/pic.jpg", ...o,
});

describe("GET /api/events (public discovery)", () => {
  test("returns an empty list (not an error) when there are no events", async () => {
    const res = await request(app).get("/api/events");
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
    expect(res.body.pagination.total).toBe(0);
  });

  test("lists events from MongoDB with availability fields", async () => {
    await makeEvent({ title: "Rock Night" });
    const res = await request(app).get("/api/events");
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0]).toMatchObject({ title: "Rock Night", price: 500, availableTickets: 10, totalTickets: 10 });
  });

  test("searches by name (case-insensitive, partial) and escapes regex characters", async () => {
    await makeEvent({ title: "Jazz Evening" });
    await makeEvent({ title: "Football Final" });
    expect((await request(app).get("/api/events?search=jazz")).body.data.map((e) => e.title)).toEqual(["Jazz Evening"]);
    expect((await request(app).get("/api/events?search=.*")).body.data).toHaveLength(0); // "." is NOT a wildcard
  });

  test("filters by category and rejects unknown categories", async () => {
    await makeEvent({ category: "Music" });
    await makeEvent({ category: "Sports" });
    expect((await request(app).get("/api/events?category=Sports")).body.data).toHaveLength(1);
    expect((await request(app).get("/api/events?category=Cooking")).status).toBe(400);
  });

  test("sorts by price and by date", async () => {
    await makeEvent({ title: "B", price: 900, date: new Date(Date.now() + 2 * day) });
    await makeEvent({ title: "A", price: 100, date: new Date(Date.now() + 9 * day) });
    await makeEvent({ title: "C", price: 500, date: new Date(Date.now() + 5 * day) });
    const titles = async (sort) => (await request(app).get(`/api/events?sort=${sort}`)).body.data.map((e) => e.title);
    expect(await titles("price")).toEqual(["A", "C", "B"]);
    expect(await titles("-price")).toEqual(["B", "C", "A"]);
    expect(await titles("date")).toEqual(["B", "C", "A"]);
    expect(await titles("-date")).toEqual(["A", "C", "B"]);
    expect((await request(app).get("/api/events?sort=hack")).status).toBe(400);
  });

  test("paginates", async () => {
    for (let i = 0; i < 5; i++) await makeEvent({ title: `Event ${i}`, date: new Date(Date.now() + (i + 1) * day) });
    const p1 = await request(app).get("/api/events?limit=2&page=1");
    const p3 = await request(app).get("/api/events?limit=2&page=3");
    expect(p1.body.data).toHaveLength(2);
    expect(p1.body.pagination).toEqual({ page: 1, limit: 2, total: 5, pages: 3 });
    expect(p3.body.data).toHaveLength(1);
    expect((await request(app).get("/api/events?limit=500")).status).toBe(400);
  });

  test("hides past events by default, shows them with upcoming=false", async () => {
    await makeEvent({ title: "Old", date: new Date(Date.now() - 3 * day) });
    await makeEvent({ title: "New" });
    expect((await request(app).get("/api/events")).body.data.map((e) => e.title)).toEqual(["New"]);
    expect((await request(app).get("/api/events?upcoming=false")).body.data).toHaveLength(2);
  });
});

describe("GET /api/events/:id", () => {
  test("returns full details", async () => {
    const e = await makeEvent({ details: "Long details text" });
    const res = await request(app).get(`/api/events/${e._id}`);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: e.title, venue: "Test Arena", details: "Long details text" });
  });
  test("404 for a missing event and 400 for a malformed id", async () => {
    expect((await request(app).get("/api/events/64b7f0f0f0f0f0f0f0f0f0f0")).status).toBe(404);
    expect((await request(app).get("/api/events/abc")).status).toBe(400);
  });
});

describe("Admin event management", () => {
  test("anonymous -> 401, normal user -> 403 on create/update/delete", async () => {
    const user = await registerUser();
    const e = await makeEvent();
    for (const [method, url] of [["post", "/api/events"], ["put", `/api/events/${e._id}`], ["delete", `/api/events/${e._id}`]]) {
      expect((await request(app)[method](url).send(newEventBody())).status).toBe(401);
      expect((await request(app)[method](url).set(auth(user.token)).send(newEventBody())).status).toBe(403);
    }
    expect(await Event.countDocuments()).toBe(1); // nothing changed
  });

  test("admin can create an event (all tickets start available)", async () => {
    const admin = await createAdmin();
    const res = await request(app).post("/api/events").set(auth(admin.token)).send(newEventBody());
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ title: "Admin Created Concert", totalTickets: 100, availableTickets: 100, price: 750 });
    expect(await Event.countDocuments()).toBe(1);
  });

  test("create ignores a client-supplied availableTickets", async () => {
    const admin = await createAdmin();
    const res = await request(app).post("/api/events").set(auth(admin.token)).send(newEventBody({ availableTickets: 99999 }));
    expect(res.body.availableTickets).toBe(100);
  });

  test.each([
    [{ title: "" }], [{ category: "Cooking" }], [{ price: -5 }], [{ totalTickets: 0 }], [{ date: "not-a-date" }], [{ image: "javascript:alert(1)" }],
  ])("create rejects invalid input %j", async (override) => {
    const admin = await createAdmin();
    const res = await request(app).post("/api/events").set(auth(admin.token)).send(newEventBody(override));
    expect(res.status).toBe(400);
  });

  test("admin can update an event", async () => {
    const admin = await createAdmin();
    const e = await makeEvent();
    const res = await request(app).put(`/api/events/${e._id}`).set(auth(admin.token)).send({ title: "Renamed Event", price: 650 });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: "Renamed Event", price: 650 });
    expect((await Event.findById(e._id)).title).toBe("Renamed Event");
  });

  test("update cannot set availableTickets directly", async () => {
    const admin = await createAdmin();
    const e = await makeEvent();
    await request(app).put(`/api/events/${e._id}`).set(auth(admin.token)).send({ availableTickets: 9999 });
    expect((await Event.findById(e._id)).availableTickets).toBe(10);
  });

  test("changing total tickets keeps sold tickets and refuses to go below them", async () => {
    const admin = await createAdmin();
    const e = await makeEvent({ totalTickets: 10, availableTickets: 4 }); // 6 sold
    const tooLow = await request(app).put(`/api/events/${e._id}`).set(auth(admin.token)).send({ totalTickets: 5 });
    expect(tooLow.status).toBe(409);
    const ok = await request(app).put(`/api/events/${e._id}`).set(auth(admin.token)).send({ totalTickets: 20 });
    expect(ok.status).toBe(200);
    expect(ok.body).toMatchObject({ totalTickets: 20, availableTickets: 14 });
  });

  test("admin can delete an event without bookings; unknown id gives 404", async () => {
    const admin = await createAdmin();
    const e = await makeEvent();
    expect((await request(app).delete(`/api/events/${e._id}`).set(auth(admin.token))).status).toBe(200);
    expect(await Event.countDocuments()).toBe(0);
    expect((await request(app).delete(`/api/events/${e._id}`).set(auth(admin.token))).status).toBe(404);
  });
});
