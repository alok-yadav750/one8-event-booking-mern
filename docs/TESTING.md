# Testing

## 1. Automated backend tests (Jest + Supertest)

```bash
# MongoDB must be running
npm test                      # from the project root (or: cd server && npm test)
```
* Tests use their **own database** `one8_test` (override with `MONGO_URI_TEST`). The helper refuses to run if the database name does not contain `test`, and drops the database afterwards, so your real data is never touched.
* They call the real Express app with real MongoDB - no mocks and no fake data.
* Rate limiting is switched off for most tests (`DISABLE_RATE_LIMIT=true` in `tests/setupEnv.js`) and switched on in `ratelimit.test.js`.

### What is covered

| File | Tests | Highlights |
|---|---|---|
| `auth.test.js` | 25 | Register hashes the password (bcrypt format) and never returns it; client-sent `role: admin` ignored; duplicate email 409; weak passwords 400; login; same 401 for wrong password/unknown email; NoSQL-injection login attempt blocked; token missing/garbage/forged/expired/deleted-user -> 401; role claim inside a token is not trusted; profile + password change; helmet headers; CORS allow/deny |
| `events.test.js` | 22 | Empty list is not an error; search (case-insensitive, regex characters escaped); category filter; price/date sorting; pagination; past events hidden by default; details 404/400; admin-only create/update/delete (401/403 for others); validation; `availableTickets` cannot be injected; capacity cannot drop below sold tickets; delete |
| `bookings.test.js` | 30 | Requires login; saves booking + unique reference + price snapshot; availability decreases; overselling refused (409) and stock unchanged; sold-out message; invalid tickets/email/ids (incl. `{"$ne":null}`); past events; 10-ticket cap; client cannot set price/status/user/reference; **20 users racing for 5 tickets -> exactly 5 succeed**; parallel requests keep stock and bookings consistent; `/my` shows only own bookings; others get 404; cancel returns tickets; double cancel releases once (also with 6 parallel cancels); cancelled tickets can be rebooked; admin can cancel any |
| `admin.test.js` | 17 | Every admin route is 401 (anonymous) / 403 (user); stats computed from real data (cancelled bookings excluded); booking list filters/search; cancel -> re-confirm moves stock out and back; re-confirm fails (409) when tickets were resold; mark paid -> collected revenue; payload validation; cannot delete event with active bookings; users list has no password hashes; messages list + mark read |
| `contact.test.js` | 7 | Saved in MongoDB; invalid input rejected and nothing saved; HTML tags stripped |
| `ratelimit.test.js` | 1 | Login endpoint returns 429 after the limit |
| **Total** | **102** | |

### Recorded result (final code, MongoDB 7.0.34, Node 22)
```
Test Suites: 6 passed, 6 total
Tests:       102 passed, 102 total
```

### Do the tests really catch overselling? (mutation check)
I temporarily replaced the atomic `reserveTickets` with a naive "read, check in JavaScript, save" version:
* `20 users race for the last 5 tickets` -> **20 bookings succeeded** (expected 5) -> test FAILED, as it should.
* After restoring the atomic version all 30 booking tests pass again.

## 2. Build and startup checks (recorded)

| Check | Result |
|---|---|
| `npm run build` (client) | succeeded - 137 modules, JS 287 kB (92 kB gzip), CSS 15.6 kB |
| `NODE_ENV=production node server.js` | started and connected to MongoDB |
| Server with placeholder/short `JWT_SECRET` | refuses to start with an explanatory message |
| `npm run seed` twice | 2nd run changes nothing (idempotent); an event in the old format (no date/price) was upgraded in place |

## 3. Live end-to-end and browser tests (recorded)

These were run by me against the running stack (Express + MongoDB + Vite dev server), using headless **Firefox** driven by Selenium at **1280x900 (desktop)** and **390x844 (phone)**. The script is not part of the repository; use the checklist below to repeat it by hand.

**55 of 55 checks passed**, covering: homepage loads 9 of 12 events + pagination; Explore Events scrolls; search; empty-result message; clear filters; category filter; sort by price; Home/About/Contact/Others links; `/others#terms` deep link; footer link; dark mode toggle and persistence after reload; event details fields; "Login to book" when logged out; `/bookings` and `/admin` redirect to login when logged out; register validation; register logs in and stores a JWT; booking form validation; booking confirmation with reference; unpaid label; My Bookings; logout; contact form validation and submit; admin login; dashboard cards; admin add, edit, delete event; admin sees the booking and changes its status; admin sees the contact message; on a phone: no horizontal overflow on Home, About, Contact, Others, Login, Register, Event details, Admin dashboard, Admin bookings table; hamburger menu opens and closes after navigating.

Bugs these browser tests found and I fixed:
1. **CORS blocked `http://127.0.0.1:5173`** (registration/login/booking failed with "Origin not allowed" when the site was opened by IP instead of `localhost`). Dev now allows both; production stays strict. A regression test was added.
2. **Admin pages overflowed sideways on phones** (grid children need `min-width: 0`).
3. **Page content touched the screen edge on phones** (a `.section` rule overrode the container padding).
4. **"Book Now" text unreadable in dark mode** (link colour out-ranked button colour).

### Not tested / limits
* Only Firefox was used; Chrome/Safari were not available here. Real phones were not used - "mobile" means a 390 px-wide browser window.
* External image URLs could not load in the sandbox (no internet), so the placeholder path was exercised instead of the real pictures.
* No load testing, no accessibility audit with a screen reader.

## 4. Manual test checklist (to repeat on your machine)

1. `npm run seed:demo`, `npm run dev`, open http://localhost:5173 - 9 cards and a pagination bar.
2. Click **Explore Events** (page scrolls). Search "sneaker". Click Sports. Sort by price. Resize the browser narrower than 900 px - hamburger menu appears.
3. Click About / Contact / Others / footer links / toggle Dark Mode, refresh (stays dark).
4. Register a new account -> open an event -> book 2 tickets -> note the reference -> check the ticket count dropped -> My Bookings -> Cancel -> count is restored.
5. In `mongosh`: `use one8_events; db.bookings.find().pretty(); db.users.findOne()` - booking saved, password is a bcrypt hash.
6. Open a **second browser/private window**, log in as another user: they must not see the first user's bookings; opening `/bookings/<id>` of the other user's booking shows "Booking not found".
7. As a normal user open `/admin` - "permission" message. Log in as admin - dashboard numbers match what you booked; add, edit and delete an event; change a booking's status.
8. Try to delete an event that has an active booking - it is refused with a clear message.
9. Contact page: submit invalid then valid data; admin -> Messages shows it.
10. Quick API security check: `curl http://localhost:5000/api/admin/stats` -> 401.
