# Audit of the original project and list of changes

## 1. Audit of the original project (before any change)

The original project was a clean, small MERN conversion of an HTML/CSS/JS site. It worked for browsing events and a basic booking list, but it was not secure or complete.

### Backend problems
| # | Finding | Severity |
|---|---|---|
| B1 | **No authentication at all.** Anyone could call every endpoint. | Critical |
| B2 | `GET /api/bookings` returned **every user's bookings** (names, emails) to anyone. | Critical |
| B3 | `DELETE /api/bookings/:id` let **anyone delete any booking**. | Critical |
| B4 | Events had **no price, date, time, venue or ticket count**, so availability, revenue and sorting by date/price were impossible. | High |
| B5 | Bookings were not tied to a user and had **no reference number**, no status (cancel = hard delete). | High |
| B6 | No event create/update/delete, no admin role, no analytics. | High |
| B7 | No rate limiting, no helmet, no input sanitisation/NoSQL-injection filter, no body-size limit, no pagination. | Medium |
| B8 | No indexes besides `_id`. No automated tests. | Medium |
| B9 | `server/.env` was included in the ZIP (it only held local settings, but the habit is risky) and there was no `JWT_SECRET` concept. | Medium |
| B10 | `seed.js` always deleted all events **and bookings**. | Medium |

### Frontend problems
| # | Finding |
|---|---|
| F1 | Navbar **Home / About / Contact / Others were `href="#"`** - they did nothing. No About, Contact or Others pages existed. |
| F2 | **Explore Events** button had no click handler. |
| F3 | Login form was **not connected** to anything and its "Sign up" link went to a route that did not exist (404). |
| F4 | `index.html` had **no viewport meta tag** and cards were fixed at 400 px in a non-wrapping flex row -> not responsive; more than 3 events would overflow. |
| F5 | **Dark mode** only toggled a class on `<body>`; cards, modals and footer did not change; not remembered; button only on the home page. |
| F6 | Search used `alert()`; category filter had no active state or "All". |
| F7 | "Bookings: N" showed the count of **all users'** bookings. |
| F8 | Footer had no links. Images had no `alt` text or fallback. Card classes `h1, h2, h3` were position-based (broke with more events). |
| F9 | Page title and footer said "Smart Event Booking Website", not One8. |

### What was good and was kept
Folder structure (config/models/controllers/routes/middleware), `asyncHandler`, central `errorHandler`, `validateObjectId`, your three original events and their details-page text, the One8 logo and hero image, the green brand colour (`#2e9e44`), the "Bookings: N" idea, detail pages with `**bold**` text and the collapsible link, Vite + proxy setup.

## 2. Requirements checklist (implemented AND tested)

| Requirement | Status | Evidence |
|---|---|---|
| Events from MongoDB, search, category filter, details, empty message, pagination | Done | events tests + UI tests |
| Sort by date and price | Done | events test, UI test |
| Full booking workflow, validation, availability check, unique reference, confirmation, view + cancel | Done | 30 booking tests, UI test |
| Availability can't go negative / oversell | Done | concurrency tests (+ mutation check) |
| Registration, login, bcrypt, JWT, protected routes, logout, profile, roles | Done | 25 auth tests, UI tests |
| Admin dashboard stats, add/edit/delete events, all bookings, booking status | Done | 17 admin tests, UI tests |
| About, Contact (saved in MongoDB), Others (FAQ, Help, Terms) | Done | contact tests, UI tests |
| Working nav + footer links, dark/light mode, loading + error states | Done | UI tests |
| Responsive mobile/tablet/desktop | Done (desktop 1280 px and phone 390 px verified in Firefox; tablet layout is CSS-based and not separately screenshot-tested) | UI tests |
| Helmet, CORS, rate limit, validation, sanitisation, centralised errors, env vars | Done | tests |
| No fake payment; label unpaid | Done | "unpaid" everywhere; admin can mark paid manually |
| Automated API tests | Done (102) | TESTING.md |
| Frontend and backend production builds | Done | TESTING.md |
| Documentation, API docs, models, env examples | Done | README, docs/ |

### Deliberate decisions and deviations (please read)
1. **`bcryptjs` instead of `bcrypt`.** Same bcrypt algorithm, but pure JavaScript, so it installs on any machine without compiling native code (a common Windows problem). Hashes are interchangeable with `bcrypt`.
2. **The visual design was replaced.** Your old README promised the original `style.css` was unchanged. Because you asked for a premium, responsive, dark-mode design, I wrote a new design system. I kept the One8 green, logo, hero image and layout concepts (navbar, hero, search, categories, cards, footer).
3. **"Book Now" now opens the event page's booking panel** instead of a popup, because booking needs login, ticket availability, price and the details in one place. The old popup and My-Bookings popup were replaced by pages.
4. **Cancel keeps the record** (`status: cancelled`) instead of deleting it. `DELETE /api/bookings/:id` was replaced by `PATCH /api/bookings/:id/cancel`.
5. **`GET /api/events` response shape changed** from an array to `{ data, pagination }` to support pagination. Past events are hidden by default.
6. **Sample values.** The venue, price, date and ticket numbers in `seed.js` are placeholders I chose (dates are relative to the day you seed). Edit them in Admin. Demo events (`seed:demo`) are generic and use `picsum.photos` images.
7. **Admin creation** is via `.env` + `npm run seed` only - there is deliberately no public way to become admin. No default password is shipped.
8. **No `.env` is shipped** in the ZIP; copy `.env.example`.
9. **About/Footer disclaimer**: the site says it is not an official One8 product, because it is a student project using the brand's name and a hotlinked logo. Remove it only if you have the brand's permission.
10. **Known dependency advisory:** `react-router` 6.x has 2 moderate npm-audit findings whose fix is a breaking v7 upgrade; I did not make that jump untested (see README, Known limitations).
11. **Terms & Conditions are sample text** and say so; replace with real legal text before real use.

## 3. Files

### New files (71)
* `client/src/api/adminService.js`
* `client/src/api/authService.js`
* `client/src/api/bookingService.js`
* `client/src/api/contactService.js`
* `client/src/api/eventService.js`
* `client/src/api/http.js`
* `client/src/components/BookingCard.jsx`
* `client/src/components/BookingForm.jsx`
* `client/src/components/EmptyState.jsx`
* `client/src/components/ErrorMessage.jsx`
* `client/src/components/EventFilters.jsx`
* `client/src/components/FormField.jsx`
* `client/src/components/ImageWithFallback.jsx`
* `client/src/components/Layout.jsx`
* `client/src/components/Pagination.jsx`
* `client/src/components/ProtectedRoute.jsx`
* `client/src/components/Spinner.jsx`
* `client/src/components/StatusBadge.jsx`
* `client/src/context/AuthContext.jsx`
* `client/src/context/ThemeContext.jsx`
* `client/src/hooks/index.js`
* `client/src/pages/About.jsx`
* `client/src/pages/BookingDetails.jsx`
* `client/src/pages/Contact.jsx`
* `client/src/pages/MyBookings.jsx`
* `client/src/pages/Others.jsx`
* `client/src/pages/Profile.jsx`
* `client/src/pages/Register.jsx`
* `client/src/pages/admin/AdminLayout.jsx`
* `client/src/pages/admin/Dashboard.jsx`
* `client/src/pages/admin/EventForm.jsx`
* `client/src/pages/admin/ManageBookings.jsx`
* `client/src/pages/admin/ManageEvents.jsx`
* `client/src/pages/admin/Messages.jsx`
* `client/src/styles/index.css`
* `client/src/utils/format.js`
* `client/src/utils/validators.js`
* `docs/API.md`
* `docs/CODE_GUIDE.md`
* `docs/INTERVIEW_QUESTIONS.md`
* `docs/TESTING.md`
* `server/app.js`
* `server/config/env.js`
* `server/controllers/adminController.js`
* `server/controllers/authController.js`
* `server/controllers/contactController.js`
* `server/middleware/auth.js`
* `server/middleware/rateLimiters.js`
* `server/middleware/validate.js`
* `server/models/ContactMessage.js`
* `server/models/User.js`
* `server/routes/adminRoutes.js`
* `server/routes/authRoutes.js`
* `server/routes/contactRoutes.js`
* `server/services/bookingService.js`
* `server/tests/admin.test.js`
* `server/tests/auth.test.js`
* `server/tests/bookings.test.js`
* `server/tests/contact.test.js`
* `server/tests/events.test.js`
* `server/tests/helpers.js`
* `server/tests/ratelimit.test.js`
* `server/tests/setupEnv.js`
* `server/utils/ApiError.js`
* `server/utils/generateReference.js`
* `server/utils/sanitize.js`
* `server/utils/token.js`
* `server/validators/authValidators.js`
* `server/validators/bookingValidators.js`
* `server/validators/contactValidators.js`
* `server/validators/eventValidators.js`

### Modified files (same path, changed content) (29)
* `.gitignore`
* `README.md`
* `client/.env.example`
* `client/index.html`
* `client/package.json`
* `client/src/App.jsx`
* `client/src/components/DetailText.jsx`
* `client/src/components/EventCard.jsx`
* `client/src/components/Footer.jsx`
* `client/src/components/Hero.jsx`
* `client/src/components/Navbar.jsx`
* `client/src/main.jsx`
* `client/src/pages/EventDetails.jsx`
* `client/src/pages/Home.jsx`
* `client/src/pages/Login.jsx`
* `client/src/pages/NotFound.jsx`
* `package.json`
* `server/.env.example`
* `server/config/db.js`
* `server/controllers/bookingController.js`
* `server/controllers/eventController.js`
* `server/middleware/errorHandler.js`
* `server/models/Booking.js`
* `server/models/Event.js`
* `server/package.json`
* `server/routes/bookingRoutes.js`
* `server/routes/eventRoutes.js`
* `server/seed.js`
* `server/server.js`

### Removed files (replaced by the new structure) (8)
* `client/src/api.js`
* `client/src/components/BookingModal.jsx`
* `client/src/components/Categories.jsx`
* `client/src/components/MyBookingsModal.jsx`
* `client/src/components/SearchSection.jsx`
* `client/src/extras.css`
* `client/src/hooks.js`
* `client/src/style.css`

### Unchanged files (3)
* `client/vite.config.js`
* `server/middleware/asyncHandler.js`
* `server/middleware/validateObjectId.js`
