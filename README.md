# One8 Event Booking Platform (MERN Stack)

🌐 **Live Website:** https://one8-event-booking-mern.vercel.app

💻 **GitHub Repository:** https://github.com/alok-yadav750/one8-event-booking-mern

🚀 **Backend API:** https://one8-event-booking-backend.onrender.com/api/events

A full-stack event booking website built with **MongoDB, Express.js, React and Node.js**.
Users browse events, register/login, book tickets and manage their bookings. Admins manage events and bookings and see sales analytics.

> Student project, inspired by the One8 sports & lifestyle brand. Not an official One8 product.
> **No payment gateway exists.** Every booking is "confirmed" and "unpaid"; an admin can mark it as paid manually.

## Features

| Area | What works |
|------|-----------|
| Discovery | Events loaded from MongoDB, search by name, Music/Sports/Shopping filter, sort by date/price, pagination, event details page |
| Booking | Choose tickets, validated form, server-side availability check, unique reference (`ONE8-XXXXXXXX`), confirmation page, "My Bookings", cancel |
| Availability | Atomic stock updates - tickets can never go negative or be oversold, even with simultaneous requests |
| Auth | Register, login, logout, profile, bcrypt password hashing, JWT, protected routes, `user` / `admin` roles |
| Admin | Dashboard (events, bookings, users, tickets sold, booked value), add/edit/delete events, all bookings, change booking/payment status, contact messages |
| Pages | Home, About, Contact (saved in MongoDB), Others (FAQ, Help Centre, Terms) |
| UI | Responsive (mobile/tablet/desktop), light + dark mode (remembered), loading spinners, error messages, empty states |
| Security | helmet, CORS allow-list, rate limiting on login/register, input validation + sanitisation, NoSQL-injection filter, no secrets in code |

## Tech stack

| Part | Technology |
|------|-----------|
| Frontend | React 18, React Router 6, Axios, Vite, plain CSS (CSS variables) |
| Backend | Node.js 18+, Express 4, express-validator, helmet, express-rate-limit, express-mongo-sanitize |
| Database | MongoDB with Mongoose 8 |
| Auth | JSON Web Tokens (`jsonwebtoken`) + `bcryptjs` |
| Tests | Jest + Supertest (against a real MongoDB) |

## Requirements

1. **Node.js 18 or newer** (https://nodejs.org - choose LTS)
2. **MongoDB** - choose ONE:
   - **Local**: install *MongoDB Community Server* (https://www.mongodb.com/try/download/community). On Windows keep "Install MongoDB as a Service" ticked so it starts automatically. Check it with `mongosh` (optional).
   - **Cloud (free)**: create a free cluster on https://www.mongodb.com/atlas -> *Database Access*: create a user -> *Network Access*: allow your IP -> *Connect -> Drivers*: copy the connection string (`mongodb+srv://...`).

## Installation (Windows / Mac / Linux)

Open a terminal in the project folder.

### 1. Install packages
```bash
npm run install-all
```

### 2. Create `server/.env`
```bash
# Mac / Linux
cp server/.env.example server/.env
# Windows (Command Prompt)
copy server\.env.example server\.env
```
Open `server/.env` and set:

1. `MONGO_URI` - leave the local default, or paste your Atlas string (add the database name `one8_events` before the `?`).
2. `JWT_SECRET` - **required**. Generate one and paste it:
   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```
   The server refuses to start without a strong secret.
3. `ADMIN_EMAIL` and `ADMIN_PASSWORD` - choose your own admin login (password min. 8 characters).

### 3. Add sample data (run once)
```bash
npm run seed
```
This adds your 3 original events (with sample date, venue, price and ticket numbers) and creates the admin user.
It is **safe to run again** - it never deletes your bookings or users, and it upgrades events saved by the old version of the project.

* `npm run seed:demo` - also adds 9 generic demo events (useful to see pagination and sorting).
* `npm run seed:reset --prefix server` - deletes ALL events and bookings first, then seeds.

### 4. Start everything
```bash
npm run dev
```
* Website: http://localhost:5173
* API: http://localhost:5000/api/health

Login as admin with the `ADMIN_EMAIL` / `ADMIN_PASSWORD` you chose, then open **Admin** in the menu.

## Scripts

| Command (from project root) | What it does |
|---|---|
| `npm run dev` | Backend (nodemon) + frontend (Vite) together |
| `npm run seed` / `npm run seed:demo` | Add sample data / sample data + 9 demo events |
| `npm test` | Backend automated tests (needs MongoDB running) |
| `npm run build` | Frontend production build -> `client/dist` |
| `npm start --prefix server` | Start the API in production mode |

## Environment variables

**server/.env** (copy from `server/.env.example`; never commit it)

| Name | Required | Meaning |
|------|----------|---------|
| `PORT` | no (5000) | API port |
| `NODE_ENV` | no | `development` / `production` |
| `CLIENT_URL` | yes for deployment | Allowed browser origin(s) for CORS, comma separated |
| `MONGO_URI` | **yes** | MongoDB connection string |
| `JWT_SECRET` | **yes** | >= 32 random characters |
| `JWT_EXPIRES_IN` | no (7d) | Token lifetime |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | for seeding | First admin account |
| `AUTH_RATE_LIMIT_MAX` | no (10) | Login/register attempts per 15 min per IP |
| `TRUST_PROXY` | when behind a proxy | Set to `1` on Render/Heroku/Nginx |
| `MONGO_URI_TEST` | no | Database for tests (default `mongodb://127.0.0.1:27017/one8_test`) |

**client/.env** (optional, only for deployment): `VITE_API_URL=https://your-api.example.com/api`

## Project structure
```
one8-event-booking-mern/
├── package.json                 shortcut commands
├── docs/                        API.md, CODE_GUIDE.md, INTERVIEW_QUESTIONS.md, AUDIT_AND_CHANGES.md, TESTING.md
├── server/
│   ├── app.js                   builds the Express app (imported by tests)
│   ├── server.js                validates env, connects to MongoDB, starts listening
│   ├── seed.js                  sample data + admin user
│   ├── config/                  db.js (connection), env.js (startup checks)
│   ├── models/                  User, Event, Booking, ContactMessage
│   ├── routes/                  auth, event, booking, admin, contact
│   ├── controllers/             request handling logic
│   ├── services/bookingService.js   atomic reserve/release of tickets
│   ├── middleware/              auth (protect/authorize), validate, errorHandler, rateLimiters, ...
│   ├── validators/              express-validator rules per feature
│   ├── utils/                   ApiError, token, generateReference, sanitize
│   └── tests/                   Jest + Supertest (102 tests)
└── client/
    ├── vite.config.js           dev proxy: /api -> http://127.0.0.1:5000
    └── src/
        ├── main.jsx, App.jsx    providers + all routes
        ├── api/                 Axios services (http, auth, event, booking, admin, contact)
        ├── context/             AuthContext, ThemeContext
        ├── hooks/, utils/       useFetch, useDebounce, formatters, validators
        ├── components/          Navbar, Footer, Hero, EventCard, BookingForm, Pagination, ...
        ├── pages/               Home, EventDetails, Login, Register, Profile, MyBookings, BookingDetails, About, Contact, Others, NotFound
        ├── pages/admin/         Dashboard, ManageEvents, EventForm, ManageBookings, Messages
        └── styles/index.css     design system (light + dark)
```

## Database models (summary)

| Model | Important fields |
|---|---|
| **User** | name, email (unique), password (bcrypt hash, hidden), role (`user`/`admin`) |
| **Event** | title, description, category, city, venue, date (date + time), price, totalTickets, availableTickets, image, optional details-page fields |
| **Booking** | reference (unique), user -> User, event -> Event, name, email, tickets (1-10), unitPrice, totalAmount, status (`confirmed`/`completed`/`cancelled`), paymentStatus (`unpaid`/`paid`) |
| **ContactMessage** | name, email, subject, message, status (`new`/`read`) |

Indexes: unique `User.email`, unique `Booking.reference`; `Event {category,date}`, `Event {date}`, `Event {price}`, `Booking {user,createdAt}`, `Booking {event,status}`, `Booking {status,createdAt}`.
Details: `docs/CODE_GUIDE.md`.

## API
Full reference with examples: **[docs/API.md](docs/API.md)**.

## Testing
```bash
npm test          # MongoDB must be running
```
Uses a separate database (`one8_test`) that is dropped afterwards. See **[docs/TESTING.md](docs/TESTING.md)** for what is covered, the manual checklist and recorded results.

## Deployment notes
* Deploy the API (e.g. Render) with all `server/.env` variables set as environment variables, `NODE_ENV=production`, `TRUST_PROXY=1`, and `CLIENT_URL` = your frontend URL exactly (no trailing slash).
* Deploy `client` (e.g. Vercel/Netlify) with `VITE_API_URL=https://<your-api>/api`. Add a rewrite of all paths to `index.html` so React Router deep links work.
* Use MongoDB Atlas and allow your host's IP.

## Known limitations (honest list)
* No online payments (by design). Revenue figures are "booked value"; "payment collected" counts only bookings an admin marked Paid.
* No password-reset-by-email and no email notifications (needs an email service).
* JWT is kept in `localStorage` (simple and common; vulnerable to XSS theft - mitigated by React's escaping, but httpOnly cookies + CSRF protection would be stronger).
* Event/hero/logo images are hotlinked from the original project's URLs and may break; a placeholder is shown when they do. Upload your own and paste the URLs in Admin.
* Ticket reservation uses atomic MongoDB updates with a compensating step (not multi-document transactions) so it works on a standalone local MongoDB. A server crash between "reserve" and "save booking" could leak tickets; transactions (needs a replica set / Atlas) are the production upgrade.
* `npm audit` reports 2 moderate advisories for `react-router` 6.x (open redirect via backslash in `<Link>`/`navigate`; an SSR-only hydration issue). The only fix is a major upgrade to React Router 7. This app is client-only (no SSR) and only navigates to internal paths it builds itself, so exposure is low, but plan the upgrade to v7 and re-run the UI checks afterwards. Server runtime dependencies: 0 known vulnerabilities.
* Search is a case-insensitive "contains" match on the title (no full-text index).

## Upload to GitHub
```bash
git init
git add .
git commit -m "Upgrade One8 Event Booking Platform"
git branch -M main
git remote add origin https://github.com/<your-username>/one8-event-booking-platform.git
git push -u origin main
```
`.gitignore` blocks `node_modules`, `.env` and `dist`, so secrets are not uploaded. Always check `git status` before committing.

## Author
Alok Yadav
