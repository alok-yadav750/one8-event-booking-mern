# API Reference

Base URL (development): `http://localhost:5000/api` (the React app calls `/api/...` and the Vite proxy forwards it).
All bodies are JSON. Protected routes need the header `Authorization: Bearer <token>`.

**Errors** always look like `{ "message": "readable text" }`. Validation errors also include `"errors": [{ "field": "email", "message": "..." }]`.

| Status | Meaning |
|---|---|
| 200 / 201 | Success / created |
| 400 | Validation failed or invalid id |
| 401 | Missing, invalid or expired token; wrong login |
| 403 | Logged in but not allowed (e.g. user calling an admin route); origin not allowed by CORS |
| 404 | Not found (also used when you ask for someone else's booking) |
| 409 | Conflict: sold out, not enough tickets, duplicate email, already cancelled |
| 413 | Request body too large (limit 10 kb) |
| 429 | Rate limit exceeded |
| 500 | Unexpected server error (details are only in the server log) |

## Health
| Method | URL | Auth | Description |
|---|---|---|---|
| GET | `/health` | - | `200 {"status":"ok"}`; `503` if MongoDB is not connected |

## Auth
| Method | URL | Auth | Body | Response |
|---|---|---|---|---|
| POST | `/auth/register` | - (rate limited) | `{ name, email, password }` | `201 { token, user }`; role is always `user` |
| POST | `/auth/login` | - (rate limited) | `{ email, password }` | `200 { token, user }`; `401` "Invalid email or password" |
| GET | `/auth/me` | user | - | `{ user }` |
| PUT | `/auth/me` | user | `{ name?, currentPassword?, newPassword? }` | `{ user }` |

Password rule: 8-72 characters with at least one letter and one number. Logout is done in the browser by deleting the token (JWTs are stateless).

```bash
curl -X POST http://localhost:5000/api/auth/login -H "Content-Type: application/json" \
  -d '{"email":"you@example.com","password":"YourPassw0rd"}'
```

## Events
| Method | URL | Auth | Description |
|---|---|---|---|
| GET | `/events` | - | List. Query: `search`, `category` (Music/Sports/Shopping), `sort` (`date`, `-date`, `price`, `-price`, `newest`), `page`, `limit` (1-50, default 9), `upcoming` (`true` default / `false` shows past events too). Returns `{ data: [...], pagination: { page, limit, total, pages } }` |
| GET | `/events/:id` | - | One event with all detail fields |
| POST | `/events` | admin | Create. `{ title, description, category, venue, date (ISO), price, totalTickets, image, city?, heading?, detailImage?, details?, link? }`. All tickets start available. |
| PUT | `/events/:id` | admin | Partial update. `availableTickets` cannot be set directly. `totalTickets` cannot go below tickets already sold (`409`). |
| DELETE | `/events/:id` | admin | `409` while the event has active bookings |

Event JSON includes the virtual field `soldTickets` (= total - available).

## Bookings (all require login)
| Method | URL | Description |
|---|---|---|
| POST | `/bookings` | `{ eventId, name, email, tickets (1-10) }` -> `201` booking with `reference`. `409` if sold out / not enough tickets, `400` if the event already started or you would hold more than 10 tickets for it. Price, user, status and reference are decided by the server. |
| GET | `/bookings/my` | Your bookings only. Query: `status`, `page`, `limit`. Returns `{ data, pagination }` |
| GET | `/bookings/:id` | Your booking (admins can open any). Others get `404`. |
| PATCH | `/bookings/:id/cancel` | Cancel a `confirmed` booking and return its tickets. Users: only before the event starts. Second cancel -> `409`. |

Booking JSON: `{ _id, reference, user, event: {title, city, venue, date, category, image, price}, name, email, tickets, unitPrice, totalAmount, status, paymentStatus, createdAt }`.

## Admin (role `admin` required for every route)
| Method | URL | Description |
|---|---|---|
| GET | `/admin/stats` | `totalEvents, totalBookings, totalUsers, ticketsSold, bookedValue, paidValue, unreadMessages, bookingsByStatus, byCategory[], topEvents[], recentBookings[]` |
| GET | `/admin/bookings` | All bookings. Query: `status`, `search` (reference/name/email), `page`, `limit` |
| PATCH | `/admin/bookings/:id/status` | `{ status?: confirmed|completed|cancelled, paymentStatus?: unpaid|paid }`. Cancelling returns tickets; re-confirming reserves them again (`409` if sold out). |
| GET | `/admin/users` | Registered users (no password data) |
| GET | `/admin/messages` | Contact messages |
| PATCH | `/admin/messages/:id/read` | Mark a message as read |

## Contact
| Method | URL | Auth | Body |
|---|---|---|---|
| POST | `/contact` | - (10/hour/IP) | `{ name, email, subject (3-120), message (10-2000) }` -> `201` |
