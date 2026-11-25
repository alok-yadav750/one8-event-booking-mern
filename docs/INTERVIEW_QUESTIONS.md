# Internship interview questions based on this project

Short model answers use *your* project. Practise saying them in your own words.

## Architecture & basics
1. **Explain the architecture of your project.** React SPA (Vite) -> Axios -> Express REST API (routes -> middleware -> controllers) -> Mongoose models -> MongoDB. Auth with JWT; roles `user`/`admin`.
2. **Why separate routes, controllers, models and middleware?** Single responsibility: routes map URLs, middleware handles cross-cutting concerns (auth, validation), controllers hold logic, models define data. Easier to test and change.
3. **What is `app.js` vs `server.js`?** `app.js` builds the Express app; `server.js` starts it. Separating them lets Supertest import the app without opening a port.
4. **What is middleware? Give examples.** A function `(req, res, next)` that runs before the controller: `protect`, `authorize`, `validate`, `helmet`, `cors`, `express.json`, rate limiters. Order matters.
5. **What is the Vite proxy and why use it?** Forwards `/api` to Express during development so the browser sees one origin - no CORS problems.
6. **What is CORS?** A browser rule that blocks a website from calling an API on another origin unless the API allows it. We allow only `CLIENT_URL` (plus 127.0.0.1 in development).
7. **REST: which HTTP verbs/status codes did you use and why?** GET read, POST create (201), PUT update, PATCH partial change (cancel/status), DELETE; 400 validation, 401 not logged in, 403 forbidden, 404 missing, 409 conflict (sold out), 429 rate limit.

## Authentication & security
8. **How does JWT authentication work?** Login verifies password, server signs `{id}` with `JWT_SECRET` and an expiry; client sends it as `Authorization: Bearer`; `protect` verifies signature/expiry and loads the user.
9. **Why bcrypt and not SHA-256/encryption?** bcrypt is deliberately slow and salted, one-way; SHA-256 is fast (easy to brute force); encryption is reversible. (I used `bcryptjs`, a pure-JS bcrypt implementation, to avoid native-build problems on Windows.)
10. **Where do you store the JWT and what are the risks?** `localStorage`: simple, but readable by injected scripts (XSS). Alternative: httpOnly cookie + CSRF protection. React escapes output and I strip HTML tags to reduce XSS risk.
11. **How do you stop a normal user becoming admin?** Registration ignores `role`; role is read from the DB on every request (not the token); admin routes use `authorize("admin")`; admins are created by seed only. There is a test that a forged token claiming admin gets 403.
12. **Authentication vs authorization?** Who you are vs what you may do.
13. **Why the same message for wrong password and unknown email?** Prevents user enumeration. I also run a dummy bcrypt compare so timing is similar.
14. **What is NoSQL injection and how did you prevent it?** Sending `{"$gt": ""}` instead of a string to bypass a query. Defences: `express-mongo-sanitize`, validators requiring strings (`isString()`), and a test proving the login attack fails.
15. **What does helmet / rate limiting do?** Helmet sets secure headers; rate limiter slows brute-force logins (10/15 min).
16. **What is mass assignment and where did you avoid it?** Letting the client set fields it shouldn't (`role`, `availableTickets`, `price`). I copy only whitelisted fields (`pick(req.body, EDITABLE)`) and compute price/user/status on the server.
17. **Why return 404 for another user's booking?** So attackers can't tell which ids exist.
18. **How are secrets handled?** `.env` (git-ignored), `.env.example` with placeholders, server refuses to start with a weak `JWT_SECRET`.

## Database & booking logic
19. **How do you prevent overselling?** One atomic `findOneAndUpdate({ availableTickets: { $gte: n } }, { $inc: { availableTickets: -n } })`. Only one concurrent request can succeed for the last tickets. Demonstrated by the 20-users-5-tickets test.
20. **What is a race condition? Show the bug.** Read-check-write as separate steps lets two requests both see "1 left". I reproduced it by swapping in the naive code: 20 bookings succeeded for 5 tickets.
21. **What if saving the booking fails after reserving tickets?** Compensation: `releaseTickets` puts them back. Limitation: a crash exactly between the two steps could leak tickets; multi-document **transactions** (replica set/Atlas) are the production upgrade.
22. **Why store `unitPrice` and `totalAmount` inside the booking?** Price history: later price changes must not change past bookings.
23. **How do you stop a double-cancel releasing tickets twice?** The update filter includes `status: "confirmed"`; only one request can match.
24. **Explain relationships/populate.** Booking stores `user` and `event` ObjectIds (`ref`); `.populate("event")` joins the event's fields in the query result.
25. **Which indexes did you add and why?** Unique `email`, unique `reference`; compound `{user, createdAt}` for "my bookings"; `{category, date}`, `{price}` for filtering/sorting; `{event, status}` for per-event checks.
26. **How does pagination work?** `skip((page-1)*limit).limit(limit)` plus `countDocuments` for the total; the API returns `{ data, pagination }`. (Large collections would use cursor-based pagination.)
27. **How are the dashboard numbers calculated?** MongoDB aggregation pipelines (`$match`, `$group`, `$lookup`) over real bookings; cancelled bookings are excluded; "paid" is tracked separately because no payment gateway exists.
28. **Why not hard-delete cancelled bookings?** Keeps history for the user and admin analytics; status field instead.
29. **How did you migrate old events?** `seed.js` finds events missing `date/totalTickets` and fills only the new fields, without deleting data.

## React
30. **What are controlled components?** Inputs whose value lives in React state (`value` + `onChange`) - used in all forms.
31. **Explain Context.** `AuthContext` and `ThemeContext` share login/theme state with any component without prop drilling.
32. **What does `useFetch` do?** Wraps loading/error/data for an async call and ignores outdated responses when inputs change (race condition on the client side too).
33. **Why keep filters in the URL?** Back button, bookmarking and sharing work; the URL is the single source of truth (`useSearchParams`).
34. **What is a protected route? Is it secure by itself?** A wrapper that redirects when logged out / not admin. It is only UX - the API middleware is the real security.
35. **How does dark mode work?** CSS variables + `data-theme` on `<html>`, saved in `localStorage`, applied before React loads to avoid a flash.
36. **How did you make it responsive?** Mobile-first CSS, grid/flex, a hamburger menu, tables scroll inside a container. A grid bug (`min-width: auto`) made admin tables overflow on phones - fixed with `min-width: 0`.
37. **How do you avoid XSS in React?** JSX escapes text by default; no `dangerouslySetInnerHTML`; `DetailText` renders `**bold**` using elements, not HTML strings.

## Testing & process
38. **What did you test and how?** 102 Jest/Supertest tests against a real MongoDB test database: auth, authorization, validation, booking rules, concurrency, admin stats, rate limit.
39. **Why test against a real DB instead of mocks?** The riskiest logic (atomic updates, indexes, aggregations) lives in MongoDB; mocks wouldn't catch overselling.
40. **A bug you found and fixed?** CORS blocked `127.0.0.1` vs `localhost` (browser sends an `Origin` header on POST). Found by a browser test; fixed and covered by a regression test.
41. **What would you improve next?** Payment gateway (Stripe/Razorpay) with webhooks, email confirmations, password reset, transactions, httpOnly-cookie auth, image upload, full-text search, CI pipeline, E2E tests in the repo.
42. **How would you deploy it?** API on Render with env vars + `TRUST_PROXY=1`; Atlas for MongoDB; client on Vercel/Netlify with `VITE_API_URL` and an SPA rewrite.

## Quick-fire
* `req.params` vs `req.query` vs `req.body`? Path `/:id`, `?search=`, JSON payload.
* `PUT` vs `PATCH`? Replace vs partial update.
* `useEffect` dependency array? Re-run the effect when listed values change.
* `async/await` vs `.then`? Same promises, nicer syntax; errors via `try/catch`.
* What is an ObjectId? MongoDB's 12-byte unique id.
