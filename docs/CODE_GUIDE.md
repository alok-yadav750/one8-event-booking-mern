# Code Guide - understand your MERN project

Written for a student learning MERN. Read Part 1 first (the big picture), then use Part 2 as a reference for each file.

---
# PART 1 - How everything fits together

## 1.1 The big picture

```
 BROWSER (React)                      SERVER (Express)                     DATABASE
 ───────────────                      ────────────────                     ────────
 Page/Component                       route  ->  middleware  ->  controller      MongoDB
   │ calls                                                          │ uses
   ▼                                                                ▼
 api/xxxService.js  ── HTTP/JSON ──►  routes/xxxRoutes.js          models/Xxx.js (Mongoose)  ◄──► collections
   (Axios)          ◄── JSON ──────   (+ validators, protect)       (schema = rules for a document)
```

* **MongoDB** stores data as *documents* (JSON-like) in *collections* (`users`, `events`, `bookings`, `contactmessages`).
* **Mongoose** (a library) lets Node.js talk to MongoDB using *models* - JavaScript classes that describe what a document looks like and validate it.
* **Express** receives HTTP requests and sends back JSON.
* **React** shows the user interface and calls the API with **Axios**.
* **Node.js** is the JavaScript runtime that runs Express.

## 1.2 How React communicates with Express

React runs in the **browser**; Express runs on the **server**. They are two separate programs that talk with HTTP requests, like a waiter (React) taking an order to the kitchen (Express).

In development the React app is served at `http://localhost:5173` and the API runs at `http://localhost:5000`. To avoid cross-origin problems the file `client/vite.config.js` has a **proxy**:

```js
server: { port: 5173, proxy: { "/api": "http://127.0.0.1:5000" } }
```

So when React asks for `/api/events`, the Vite dev server quietly forwards it to Express. In production you set `VITE_API_URL` to the real API address instead, and CORS (see `server/app.js`) decides which websites may call the API.

## 1.3 How Axios sends API requests

All requests go through **one** Axios instance in `client/src/api/http.js`:

```js
const http = axios.create({ baseURL: import.meta.env.VITE_API_URL || "/api", timeout: 15000 });

http.interceptors.request.use((config) => {          // runs before EVERY request
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;   // attach the JWT automatically
  return config;
});
```

Each feature has a small *service file* so components never write URLs themselves:

```js
// client/src/api/eventService.js
export const listEvents = async (params = {}) => (await http.get("/events", { params })).data;
// -> GET /api/events?search=jazz&category=Music
```

A component then does `const data = await listEvents({ search: "jazz" })`. The **response interceptor** logs the user out automatically if the server answers `401` (expired token). `getErrorMessage(err)` turns any failure into readable text for the UI.

**Why services?** One place to change a URL, easy to reuse, components stay short and readable.

## 1.4 How Express routes work

A *route* = HTTP method + URL + a chain of functions. Request travels through the chain from left to right:

```js
// server/routes/eventRoutes.js
router.post("/", protect, authorize("admin"), v.createEvent, validate, c.createEvent);
//                 │        │                  │              │         └─ controller: does the work
//                 │        │                  │              └─ stops with 400 if validation failed
//                 │        │                  └─ express-validator rules (checks/sanitises the body)
//                 │        └─ must have role "admin" else 403
//                 └─ must be logged in (valid JWT) else 401
```

`server/app.js` mounts each router under a prefix:
`app.use("/api/events", eventRoutes)` -> `router.get("/")` becomes `GET /api/events`.
Order matters in `app.js`: security middleware first (helmet, cors, body parser, mongoSanitize, rate limit), then routes, then `notFound` and the central `errorHandler` last.

## 1.5 How controllers process requests

A **controller** is a function `(req, res) => {...}`:
* `req` - what the browser sent: `req.body` (JSON), `req.params` (`/:id`), `req.query` (`?search=`), `req.user` (set by `protect`).
* `res` - what you send back: `res.status(201).json(data)`.

Controllers contain the business logic: load data, apply rules, save, respond. They are wrapped in `asyncHandler` so any thrown error (e.g. `throw new ApiError(404, "Event not found")`) is passed to the central error handler, which converts it into a clean JSON response. That is why controllers have no repeated `try/catch` blocks.

## 1.6 How Mongoose models interact with MongoDB

A **schema** describes a document; a **model** is the tool to query it:

```js
const Event = mongoose.model("Event", eventSchema);
await Event.find({ category: "Music" }).sort({ date: 1 }).limit(9);   // read
await Event.create({ title: "...", ... });                            // insert (validates first)
await Event.findByIdAndUpdate(id, { $set: { price: 500 } });          // update
```

Schema rules (`required`, `min`, `enum`, `unique`...) are enforced before saving. A **relationship** is just a stored id with `ref`:

```js
// Booking.js
user:  { type: ObjectId, ref: "User",  required: true },
event: { type: ObjectId, ref: "Event", required: true },
// later:  Booking.find().populate("event", "title city")   -> replaces the id with the event's data
```

**Indexes** make queries fast (like a book's index). Example: `bookingSchema.index({ user: 1, createdAt: -1 })` speeds up "my bookings, newest first".

## 1.7 How JWT authentication works

1. **Register** - password is hashed with bcrypt (`models/User.js`, `pre("save")` hook). The database stores something like `$2a$12$...` - never the real password. Hashing is one-way: the server can *check* a password but never *read* it.
2. **Login** - `bcrypt.compare(typedPassword, storedHash)`. If it matches, the server creates a **JWT** (`utils/token.js`): a signed string `header.payload.signature` containing the user id and an expiry date. Only the server knows `JWT_SECRET`, so only the server can create valid signatures.
3. The browser saves the token in `localStorage` and Axios adds `Authorization: Bearer <token>` to every request.
4. **`protect` middleware** (`server/middleware/auth.js`) verifies the signature and expiry, loads the user from MongoDB and puts it in `req.user`. Tampered/expired token -> `401`.
5. **Logout** - the browser deletes the token. (A JWT is stateless; there is nothing to delete on the server.)

In React, `context/AuthContext.jsx` keeps `user` in state; on page load it calls `GET /auth/me` to check whether the saved token is still valid.

Why the same error for "wrong password" and "unknown email"? So attackers cannot discover which emails are registered.

## 1.8 How admin authorization works

*Authentication* = "who are you?" (JWT). *Authorization* = "what may you do?" (role).

```js
exports.authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) return next(new ApiError(403, "You do not have permission..."));
  next();
};
// routes/adminRoutes.js
router.use(protect, authorize("admin"));   // ONE line protects every admin route below it
```

Important details:
* The role is read from the **database** on every request, not from the token, so a forged `role: "admin"` inside a token does nothing (there is a test for this).
* Registration ignores any `role` sent by the client. Admins are created only by `npm run seed`.
* In React, `ProtectedRoute adminOnly` hides admin pages from normal users - but that is only for convenience. **The server is the real gate.** Never rely on the frontend for security.

## 1.9 The booking process, from frontend to database

```
1  EventDetails page loads the event            GET /api/events/:id
2  BookingForm: user picks tickets, checks name/email (client-side validation)
3  Axios POST /api/bookings  { eventId, name, email, tickets }   + Authorization header
4  Express:  protect -> validators (express-validator) -> validate -> bookingController.createBooking
5  Controller: load event -> is it in the future? -> would this user exceed 10 tickets?
6  RESERVE (atomic):  Event.findOneAndUpdate({ _id, availableTickets: { $gte: n } }, { $inc: { availableTickets: -n } })
        └ null? -> 409 "Only X tickets available" / "sold out"
7  SAVE:  Booking.create({ reference: ONE8-XXXXXXXX, user, event, tickets, unitPrice, totalAmount, ... })
        └ if saving fails -> releaseTickets() puts the tickets back
8  201 + booking JSON -> React navigates to /bookings/:id and shows "Booking confirmed!" with the reference
```

### Why step 6 is a single atomic operation (the most important idea in this project)

A beginner approach is: *read* the event, *check* tickets in JavaScript, *subtract*, *save*. With two users booking the last ticket at the same moment, both read "1 left", both pass the check, both save - **2 tickets sold, only 1 existed**.

The fix is to let MongoDB do check + subtract as **one indivisible step**: the filter `availableTickets >= n` and the `$inc` happen together, so exactly one of the two requests wins; the other gets `null` and a polite 409.

I proved this with an experiment: replacing the atomic code with the read-then-write version made the test "20 users race for 5 tickets" **sell all 20**; the real code sells exactly 5. That test is in `server/tests/bookings.test.js` ("Concurrency").

Cancelling uses the same idea: `Booking.findOneAndUpdate({ _id, status: "confirmed" }, { status: "cancelled" })` can only succeed once, so pressing Cancel twice (or two admins at once) releases the tickets only once.

---
# PART 2 - Important files, one by one

Format for each: **File - Purpose - Important code - How it works - How to test**.

## Backend

### `server/server.js`
* **Purpose:** the program you start (`npm run dev`).
* **Important code:** `validateEnv()` then `connectDB().then(() => app.listen(PORT))`.
* **How it works:** refuses to start without `MONGO_URI` and a strong `JWT_SECRET`; connects to MongoDB first, listens second.
* **Test:** remove `JWT_SECRET` from `.env` and start - you get a clear error instead of a half-working server.

### `server/app.js`
* **Purpose:** creates the Express app (separate from `listen` so tests can import it).
* **Important code:** `helmet()`, CORS allow-list, `express.json({ limit: "10kb" })`, `mongoSanitize()`, `apiLimiter`, route mounting, `notFound`, `errorHandler`.
* **How it works:** each request passes through these layers in order.
* **Test:** `curl -i http://localhost:5000/api/health` shows helmet headers (`X-Content-Type-Options`...).

### `server/models/User.js`
* **Purpose:** the shape of a user + password hashing.
* **Important code:** `password: { select: false }`, `pre("save")` hook with `bcrypt.hash`, `comparePassword`, `toJSON` that deletes the password.
* **How it works:** the hash is created automatically whenever `password` changes; queries never return it unless you ask with `.select("+password")` (only login does).
* **Test:** register, then in `mongosh`: `db.users.findOne()` -> `password` starts with `$2a$`.

### `server/models/Event.js`
* **Purpose:** events with `date` (date+time), `venue`, `price`, `totalTickets`, `availableTickets` and your original detail-page fields (`heading`, `details`, `link`...).
* **Important code:** virtual `soldTickets`; indexes on `{category,date}`, `{date}`, `{price}`.
* **Test:** `GET /api/events/<id>` shows `soldTickets`.

### `server/models/Booking.js`
* **Purpose:** one booking: relationships to `User` and `Event`, `reference`, `tickets`, `unitPrice`, `totalAmount`, `status`, `paymentStatus`.
* **Important code:** `reference: { unique: true }`; `unitPrice` is **copied** from the event at booking time so later price edits never change old bookings.
* **Test:** book, change the event price in Admin, open the booking - total is unchanged.

### `server/models/ContactMessage.js`
Stores Contact-form messages. Test: send a message on `/contact`, then `db.contactmessages.find()`.

### `server/middleware/auth.js`
* **Purpose:** `protect` (valid JWT) and `authorize(...roles)`.
* **Test:** `curl http://localhost:5000/api/admin/stats` -> 401; with a normal user's token -> 403; with an admin token -> 200.

### `server/middleware/validate.js` + `server/validators/*.js`
* **Purpose:** check and clean input *before* the controller. Example: `body("tickets").isInt({ min: 1, max: 10 }).toInt()`.
* **How it works:** validators collect problems; `validate` returns `400 { message, errors:[{field,message}] }` and the React forms show the message under the right field.
* **Why also validate in React?** For instant feedback. The browser can be bypassed (e.g. with curl), so the server **always** re-checks.

### `server/middleware/errorHandler.js`
Central place that turns errors into JSON: `ApiError` -> its status, Mongoose validation -> 400, duplicate key -> 409, bad JWT -> 401, anything unknown -> 500 `"Server error"` (details only logged, never sent to users).

### `server/middleware/rateLimiters.js`
Login/register: 10 attempts / 15 min / IP (slows password guessing). **Test:** send 11 wrong logins quickly -> `429`.

### `server/controllers/authController.js`
* `register`: duplicate email -> 409; always `role: "user"`.
* `login`: compares with `bcrypt` even if the email does not exist (equal timing).
* `updateMe`: password change requires the current password.
* **Test:** the "Authentication" tests in `tests/auth.test.js`, or use the Register/Login/Profile pages.

### `server/controllers/eventController.js`
* `getEvents`: builds a filter from `search` (regex with escaped characters), `category`, `upcoming`; sorts via a whitelist (`SORTS`) so users can't sort by arbitrary fields; paginates with `skip`/`limit`.
* `updateEvent`: lowering `totalTickets` below tickets already sold is refused **inside the database filter** (`$expr`), safe even if someone books at the same moment.
* `deleteEvent`: blocked while active bookings exist.
* `pick(req.body, EDITABLE)`: only allowed fields are copied, so a client can't set `availableTickets` directly (mass-assignment protection).

### `server/services/bookingService.js`  (the heart of availability)
* `reserveTickets` - the atomic "if enough, subtract" update.
* `releaseTickets` - gives tickets back with a pipeline update capped at `totalTickets`.
* `changeBookingStatus` - handles `confirmed/completed -> cancelled` (release) and `cancelled -> confirmed` (reserve again), guarded by `{ status: <old status> }` so repeated clicks can't double-release.

### `server/controllers/bookingController.js`
* `createBooking`: the 8-step flow in section 1.9. Price, user, status, reference are **never** taken from the client.
* `getMyBookings`: `Booking.find({ user: req.user._id })` - this one line makes bookings private.
* `getBookingById` / `cancelBooking`: someone else's booking returns **404**, not 403, so valid ids can't be probed.
* `adminListBookings`, `adminUpdateBooking`: used by the admin pages.

### `server/controllers/adminController.js`
`getStats` runs MongoDB **aggregations** (`$group`, `$lookup`) on real bookings: tickets sold, booked value, per-category totals, top events. Cancelled bookings are excluded. "Paid value" only counts bookings an admin marked paid.

### `server/seed.js`
Adds your 3 original events (with sample date/venue/price/tickets), optional demo events, and the admin user from `.env`. Idempotent; upgrades old-format events.

### `server/tests/*.test.js`
102 tests with Jest + Supertest against a real MongoDB test database. See `docs/TESTING.md`.

## Frontend

### `client/src/main.jsx` and `App.jsx`
`main.jsx` wraps the app in `BrowserRouter`, `ThemeProvider`, `AuthProvider`. `App.jsx` lists every route:
* public: `/`, `/events/:id`, `/about`, `/contact`, `/others`, `/login`, `/register`
* any logged-in user (`<ProtectedRoute />`): `/bookings`, `/bookings/:id`, `/profile`
* admin (`<ProtectedRoute adminOnly />`): `/admin`, `/admin/events`, `/admin/events/new`, `/admin/events/:id/edit`, `/admin/bookings`, `/admin/messages`

### `client/src/context/AuthContext.jsx`
* **Purpose:** global login state. `useAuth()` gives `{ user, isAdmin, login, register, logout }` to any component.
* **How it works:** on first load, if a token is stored it calls `/auth/me`; `login()` saves the token and user; `logout()` clears them.
* **Test:** log in, refresh the page - you stay logged in. Delete `one8_token` in DevTools -> Application -> Local Storage and refresh - you are logged out.

### `client/src/context/ThemeContext.jsx` + `styles/index.css`
Dark mode = changing the `data-theme` attribute on `<html>`; every colour in the CSS is a variable (`var(--surface)`) with a second set of values under `[data-theme="dark"]`. The choice is saved in `localStorage`, and a tiny script in `index.html` applies it before React loads (no flash).

### `client/src/hooks/index.js`
* `useFetch(fn, deps)` -> `{ data, loading, error, reload }` (every list/detail page uses it; it ignores outdated responses).
* `useDebounce` -> waits until the user stops typing before searching.

### `client/src/pages/Home.jsx`
* **Purpose:** hero, search, filters, sort, event grid, pagination.
* **How it works:** filters live in the **URL** (`/?q=jazz&category=Music&sort=price&page=2`) via `useSearchParams`; whenever they change, `useFetch` calls `listEvents(...)`. Back button and shared links work. States handled: loading, error (with *Try again*), empty ("No events match your search"), results.
* **Explore Events button:** `eventsRef.current.scrollIntoView({ behavior: "smooth" })`.
* **Test:** type in the search box, click a category, change the sort, go to page 2 - watch the URL change.

### `client/src/components/EventCard.jsx`, `EventFilters.jsx`, `Pagination.jsx`
Reusable pieces. `EventCard` shows image (with fallback), date, venue, price and availability; the whole card is clickable (CSS trick in `.event-card h3 a::after`) while "Book Now" is a separate link to `/events/:id#book`.

### `client/src/pages/EventDetails.jsx` and `components/BookingForm.jsx`
Details page keeps your original content (heading, bold text, collapsible link) and adds facts + booking panel. `BookingForm` flow: validate -> `createBooking()` -> on success `navigate("/bookings/<id>", { state: { justBooked: true } })`; on failure shows the server's message (e.g. "Only 2 ticket(s) are available.") and refreshes availability.
* **Test:** open an event with few tickets, book more than available via two browser windows.

### `client/src/pages/BookingDetails.jsx`, `MyBookings.jsx`
Confirmation/receipt with the big reference number; booking history with status filter, pagination and Cancel (asks for confirmation, then `PATCH /bookings/:id/cancel`).

### `client/src/pages/Login.jsx`, `Register.jsx`, `Profile.jsx`
Controlled forms (`value` + `onChange` keep form data in React state), client validation, server errors displayed. After login you are sent back to the page you came from (`location.state.from`).

### `client/src/components/ProtectedRoute.jsx`
Shows a spinner while the session is being checked, redirects to `/login` if logged out, shows "permission" message for non-admins on admin routes.

### `client/src/pages/admin/*`
* `Dashboard.jsx` - stat cards + simple bar charts (plain CSS, no chart library) from `/admin/stats`.
* `ManageEvents.jsx` + `EventForm.jsx` - table with search/pagination; one form is reused for **add** and **edit** (`useParams().id` decides).
* `ManageBookings.jsx` - filter/search, change status and payment with dropdowns (server errors such as "sold out" are shown and the dropdown resets).
* `Messages.jsx` - contact messages; text is rendered by React, which escapes it, so a malicious message cannot run scripts.

### `client/src/pages/About.jsx`, `Contact.jsx`, `Others.jsx`
Content pages. `Contact` posts to `/api/contact` (saved in MongoDB). `Others` has FAQ (accordion), Help Centre and Terms; links like `/others#faq` scroll to the section (`Layout.jsx` handles the `#hash`).

---
# PART 3 - Things worth remembering

* **Never trust the client.** Re-validate on the server; never accept price, role, status or user id from the request body.
* **Frontend protection is cosmetic.** Real protection = server middleware.
* **Make "check + change" atomic** when many users share a resource (stock).
* **Hash passwords, never encrypt or store them**; use a long random `JWT_SECRET`; keep secrets in `.env` (git-ignored).
* **Return the same error for wrong email and wrong password.**
* **Use 404 instead of 403** when hiding the existence of other users' data.
* **Reuse:** services (Axios), hooks (`useFetch`), components (`FormField`, `Pagination`) keep the code short.
