const mongoose = require("mongoose");
const request = require("supertest");
const app = require("../app");
const User = require("../models/User");
const Event = require("../models/Event");

const connect = async () => {
  const dbName = new URL(process.env.MONGO_URI).pathname.replace("/", "");
  if (!dbName.includes("test")) throw new Error(`Refusing to run tests on database "${dbName}" (name must contain "test")`);
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
  await Promise.all(Object.values(mongoose.models).map((m) => m.init())); // make sure unique indexes exist
};
const clearDb = async () => {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
};
const disconnect = async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
};

let counter = 0;
const registerUser = async (overrides = {}) => {
  counter += 1;
  const body = { name: `Test User ${counter}`, email: `user${counter}_${Date.now()}@example.com`, password: "Passw0rdTest", ...overrides };
  const res = await request(app).post("/api/auth/register").send(body);
  return { token: res.body.token, user: res.body.user, body, res };
};
// Admins can only be created directly in the database (never through the public API)
const createAdmin = async () => {
  counter += 1;
  const email = `admin${counter}_${Date.now()}@example.com`;
  await User.create({ name: "Admin Tester", email, password: "AdminPass123", role: "admin" });
  const res = await request(app).post("/api/auth/login").send({ email, password: "AdminPass123" });
  return { token: res.body.token, user: res.body.user };
};
const makeEvent = (overrides = {}) =>
  Event.create({
    title: "Test Event " + Math.random().toString(36).slice(2, 7),
    description: "A test event with a long enough description.",
    category: "Music",
    city: "Delhi",
    venue: "Test Arena",
    date: new Date(Date.now() + 7 * 24 * 3600 * 1000),
    price: 500,
    totalTickets: 10,
    availableTickets: 10,
    image: "https://example.com/img.jpg",
    ...overrides,
  });
const auth = (token) => ({ Authorization: `Bearer ${token}` });

module.exports = { app, request, connect, clearDb, disconnect, registerUser, createAdmin, makeEvent, auth };
