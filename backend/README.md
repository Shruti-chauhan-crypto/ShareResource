# BorrowHub backend

Node.js 24, Express 5, MongoDB Atlas and Mongoose. See [API documentation](API_DOCUMENTATION.md) for the HTTP endpoints and examples.

## Return reminders and fees

The signed-in borrower sees an in-app reminder during the last 24 hours and an overdue notice afterwards. The frontend refreshes reminders every minute and on window focus. No email, background push or automatic money transfer is sent. Each started 24 hours past due costs ₹10 until lender confirmation, including time awaiting confirmation. Active loans created before this feature use the same rate. Previously completed loans stay unchanged. The final fee is recorded in the return transaction. Participants settle it directly.

## Local setup

From the project root in PowerShell, run the following commands for a fresh checkout.

    cd backend
    npm.cmd ci
    if (!(Test-Path .env)) { Copy-Item .env.example .env }

Set these keys in the local .env file. Keep it out of version control.

| Key | Value |
| --- | --- |
| PORT | 5000 by default |
| CLIENT_ORIGIN | Browser origin, normally http://localhost:5173 |
| MONGODB_URI | Atlas driver URI with database name and URL-encoded database credentials |
| JWT_SECRET | At least 32 characters generated from secure random bytes. Use a separate value per environment. |

Use Atlas or a transaction-capable replica set. Allow the development machine's IP in Atlas. The database user needs access to the intended database and its indexes. The test command also needs permission to create and drop a separate temporary database.

    npm.cmd run dev
    # Or start without watching files
    npm.cmd start

Run one server per port. After editing .env restart the server. Test GET http://localhost:5000/api/health. The normal server uses the database selected by MONGODB_URI. For a new community, an operator must create an active Community document with name, type, location, uppercase inviteCode and isActive set to true. Registration cannot create communities or assign admin roles.

## Placement demo

From backend, run these in development only.

    npm.cmd run seed
    npm.cmd run demo

Use http://127.0.0.1:5001/api for demo requests. The demo server listens on loopback, uses separate JWT signing material and selects borrowhub_demo on the same cluster. Reserve this database exclusively for demo data. The seed skips populated collections and creates sample data in a transaction when empty. It never clears existing records. Repeating the command does not refresh dates.

| Invitation | Demo emails |
| --- | --- |
| PUNE-DEMO | aarav@borrowhub.test, priya@borrowhub.test, kabir@borrowhub.test, ananya@borrowhub.test |
| CHENNAI-DEMO | riya@borrowhub.test, dev@borrowhub.test |

Shared development password is **CampusDemo!2026**. Never deploy these accounts. For a quick demo, log in as Aarav and Priya in separate clients. Priya can see her pending scientific calculator request under outgoing. Aarav can approve it under incoming. Pickup starts on the seeded start date. For immediate pickup create a fresh request starting today on an available listing owned by the other user.

## Tests

    npm.cmd test

Supertest exercises Express directly with a fresh UUID-named test database on the configured cluster. The cleanup hook checks the generated database name before dropping only that test database. Tests do not need a running HTTP server.

Verified on 15 December 2026 with Node 24.20.0. Seven integration tests passed covering auth, permissions, CRUD, search, parallel approvals, pickup and return, expiry, reviews, dashboards, wanted offers and rate limiting. Six demo logins succeeded. The two communities had 14 and 6 listings respectively. Seed totals were 2 communities, 6 users, 20 items, 8 transactions, 2 reviews and 2 wanted posts. Both servers returned HTTP 200 for health.

## Code map

- src/server.js loads settings, connects to MongoDB and waits for model indexes before listening.
- src/app.js registers JSON, CORS, public routes, authentication, protected routes and error handling.
- src/config/db.js opens the connection. src/models contains Community, User, Item, BorrowRequest, WantedRequest and Review.
- src/routes validates HTTP input. src/controllers applies ownership and community rules and sends responses.
- src/services/borrowService.js manages transactional item and request changes. src/utils signs JWTs and generates and hashes pickup codes.
- src/scripts/seed.js creates demo data. tests/api.test.js contains API tests.

## Operational limits

The auth limiter uses process memory. Multi-instance deployments need shared rate-limit storage. Set proxy handling explicitly for the deployment. JWTs expire after seven days and have no revocation list. Dates use UTC. Overdue flags are computed at read time. Reservations remain until pickup or borrower cancellation, including missed pickup windows. Lists other than items are not paginated. Health reports HTTP availability after startup and does not ping MongoDB per request. There is no admin moderation UI, email verification delivery or automated reminder service in this backend.
