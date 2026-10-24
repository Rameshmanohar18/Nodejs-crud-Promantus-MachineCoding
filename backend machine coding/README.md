# Backend Machine Coding Labs

An isolated Node.js + Express learning project for the 11 challenges in the pasted guide. It does not modify the original CRUD app. Labs share the small `src` application where integration is useful; each numbered folder contains its own working example/module and a short explanation.

## Setup

1. Copy `.env.example` to `.env` and set strong local secrets.
2. Install dependencies with `npm install`.
3. Start MongoDB and Redis, then run `npm run dev`.
4. Run the integration suite with `npm test`.

For the optional email worker, configure SMTP and run `npm run worker:email`. CSV import and image upload endpoints require authentication. MongoDB transactions require a replica set (the tests use `MongoMemoryReplSet`).

To create the first administrator, set `SUPERADMIN_EMAIL`, `SUPERADMIN_PASSWORD`, and `SUPERADMIN_NAME` in `.env`, then run `npm run seed:superadmin`. Log in with `POST /api/auth/login`; use its access token as `Authorization: Bearer <token>`. SuperAdmins can create Admins with `POST /api/admins`.

## Labs

| Folder | Topic | Main code |
| --- | --- | --- |
| `01-integration-testing` | Vitest, Supertest, in-memory replica set | `tests/` |
| `02-redis-cache` | Cache-aside, TTL, invalidation | `src/services/userCache.js` |
| `03-rbac` | Admin/SuperAdmin checks and safe seeding | `src/middleware/authorizeRole.js`, `scripts/seedSuperAdmin.js` |
| `04-mongodb-transactions` | Atomic user mutation and audit log | `src/services/userMutations.js` |
| `05-background-jobs` | BullMQ queue and email worker | `src/queues/`, `src/workers/` |
| `06-csv-streaming` | Bounded-memory import/export | `src/services/csvService.js`, `src/routes/csvRoutes.js` |
| `07-websockets` | JWT-authenticated Socket.IO admin room | `src/realtime/socket.js` |
| `08-sliding-rate-limit` | Atomic Redis sliding-window limiter | `src/middleware/slidingWindowRateLimit.js` |
| `09-image-upload` | File signature check and WebP variants | `src/services/imageService.js`, `src/routes/avatarRoutes.js` |
| `10-cron-jobs` | Cleanup and cache warm-up schedules | `src/jobs/cronJobs.js` |
| `11-observability` | Request IDs, structured logs, probes | `src/observability/`, `src/routes/healthRoutes.js` |

These are study solutions, not a claim that the sample thresholds or local storage choices fit every production deployment. See each lab README for assumptions and API usage.
