# Node.js Backend Engineering, CRUD API & Machine-Coding Mastery Repository

A comprehensive, multi-layered Node.js backend engineering repository built around a **production-style Admin & User CRUD API** and expanded into **11 Backend Machine Coding Labs**, **40 Product-Company Interview Exercises**, and **5 Timed Mock Interview Rounds**.

---

## Table of Contents

1. [Repository Architecture (3 Layers)](#1-repository-architecture-3-layers)
2. [Layer 1: Root Admin & User CRUD Application](#2-layer-1-root-admin--user-crud-application)
   - [Tech Stack & Key Features](#tech-stack--key-features)
   - [Folder & File Breakdown](#folder--file-breakdown)
   - [Environment Variables](#environment-variables)
   - [API Endpoints Reference](#api-endpoints-reference)
   - [Running & Testing the Root App](#running--testing-the-root-app)
3. [Layer 2: Backend Machine Coding Labs (`backend machine coding/`)](#3-layer-2-backend-machine-coding-labs)
   - [The 11 Engineering Labs](#the-11-engineering-labs)
   - [Shared Application Architecture (`src/`)](#shared-application-architecture)
   - [Lab API & Realtime Endpoints](#lab-api--realtime-endpoints)
   - [Running, Seeding & Testing the Labs](#running-seeding--testing-the-labs)
4. [Layer 3: Product-Company Interview Practice (`product-company-interview-practice/`)](#4-layer-3-product-company-interview-practice)
   - [Level 1 — JavaScript & Node.js Fundamentals (01–10)](#level-1--javascript--nodejs-fundamentals-0110)
   - [Level 2 — Express.js API Machine Coding (11–20)](#level-2--expressjs-api-machine-coding-1120)
   - [Level 3 — Advanced Backend Machine Coding (21–30)](#level-3--advanced-backend-machine-coding-2130)
   - [Level 4 — Production Debugging & Engineering (31–40)](#level-4--production-debugging--engineering-3140)
   - [5 Complete Timed Mock Rounds](#5-complete-timed-mock-rounds)
5. [Documentation Guides Included in This Repo](#5-documentation-guides-included-in-this-repo)
6. [What Remains To Be Done (Action Checklist & Improvements)](#6-what-remains-to-be-done-action-checklist--improvements)

---

## 1. Repository Architecture (3 Layers)

This repository is organized as three progressive, self-contained layers inside one workspace:

```text
Promantus-Nodejs-CRUD-operations/
├── Config/, Controllers/, DB/, Middleware/, Model/, Routes/, Services/, Utils/, Validations/, tests/
│   └── server.js                              # Layer 1: Core Admin & User CRUD API (Port 5000 / 3000)
│
├── backend machine coding/                    # Layer 2: 11 Production Backend Engineering Labs (Port 3001)
│   ├── 01-integration-testing/ ... 11-observability/
│   ├── scripts/seedSuperAdmin.js
│   ├── src/                                   # Unified Express + Socket.IO + BullMQ + Sharp + Winston app
│   └── product-company-interview-practice/    # Layer 3: 40 Interview Exercises + 5 Mock Rounds (Port 4000)
│       ├── level-1-js-node/        (01–10)
│       ├── level-2-express/        (11–20)
│       ├── level-3-advanced/       (21–30)
│       ├── level-4-production/     (31–40)
│       ├── mock-rounds/            (round-1 to round-5)
│       ├── src/                    (fundamentals, api, advanced, production)
│       └── tests/                  (Node built-in test runner + Supertest)
│
└── Guides: HANDS_ON_TASKS.md, CONCEPTS_DEEP_DIVE.md, API_testing.md, Clean-code.md, Product-company-interview.md
```

```mermaid
flowchart TB
    L1["Layer 1: Root CRUD API\n(Express 5, MongoDB, JWT, Redis Cache-Aside, Swagger)"]
    L2["Layer 2: 11 Machine Coding Labs\n(RBAC, ACID Transactions, BullMQ, Streams, Socket.IO, Sharp, Cron, Winston)"]
    L3["Layer 3: 40 Interview Problems + 5 Mock Rounds\n(JS Async/Concurrency, State Machines, Idempotency, Multi-Tenancy, Debugging)"]

    L1 -->|"Upskill into production features"| L2
    L2 -->|"Simulate timed product-company rounds"| L3
```

---

## 2. Layer 1: Root Admin & User CRUD Application

The root project (`package.json` → `nodejs-crud-operations`) is a layered REST API for managing **Admins** and **Users** with authentication, soft deletes, audit logging, and Redis caching.

### Tech Stack & Key Features

- **Runtime & Framework:** Node.js (ESM `"type": "module"`), Express `5.2.1`
- **Database:** MongoDB via Mongoose `9.2.1` (with compound index `{ isDeleted: 1, createdAt: -1 }`)
- **Authentication & Authorization:**
  - Short-lived JWT Access Tokens + persisted Refresh Tokens (`Model/RefreshToken.js`)
  - Setup-key-guarded Admin Registration (`x-admin-setup-key` verified with `crypto.timingSafeEqual`)
  - Role-Based Access Control (`Admin` vs `SuperAdmin` via `Middleware/roleMiddleware.js`)
- **Caching:** `ioredis` cache-aside pattern on paginated `GET /api/users` (`60s` TTL, regex-escaped search, graceful failover when Redis is offline)
- **Security & Performance:** `helmet`, `cors`, `compression`, tiered `express-rate-limit` (100 req/15m global; 5 req/15m on `/api/admin/login` and `/api/admin/register`), Joi request validation
- **Observability & Lifecycle:** `X-Request-Id` correlation middleware (`uuid`), `morgan` logging, centralized `AppError` + `errorMiddleware`, `SIGTERM`/`SIGINT` graceful shutdown, Swagger UI (`/api-docs`)
- **Testing:** Vitest + Supertest + `mongodb-memory-server`

### Folder & File Breakdown

| Directory / File | Responsibility |
| :--- | :--- |
| `server.js` | App bootstrap, env validation, security/rate-limit middleware, Swagger, routes, error handler, graceful shutdown |
| `DB/connection.js` | Mongoose MongoDB connection handler |
| `Config/redis.js` | `ioredis` client with retry cap and non-crashing fallback |
| `Config/Swagger.js` | OpenAPI 3.0 spec builder & Swagger UI mount at `/api-docs` |
| `Model/` | `admin.js`, `User.js`, `RefreshToken.js`, `AuditLog.js` |
| `Routes/` | `adminRoutes.js` (factory accepting `authLimiter`) and `userRoutes.js` |
| `Controllers/` | `adminController.js` and `userController.js` |
| `Services/` | `authService.js` (token generation/verification) and `userService.js` (paginated search + Redis cache-aside & invalidation) |
| `Middleware/` | `adminauthMiddleware.js`, `roleMiddleware.js`, `validationMiddleware.js`, `requestIdMiddleware.js`, `errorMiddleware.js` |
| `Validations/` | `authValidation.js` (Joi schemas for admin auth and user CRUD) |
| `Utils/` | `AppError.js` and `asyncHandler.js` |
| `tests/` | `setup.js`, `admin.test.js`, `user.test.js` |
| `Dockerfile` & `docker-compose.yml` | Container image & compose definition for app + MongoDB |

### Environment Variables

Copy `.env.example` to `.env` in the root folder:

```env
MONGO_URI=mongodb://127.0.0.1:27017/nodejs-crud-operations
JWT_SECRET=replace-with-a-long-random-secret
JWT_REFRESH_SECRET=replace-with-another-long-random-secret
ADMIN_REGISTRATION_KEY=replace-with-a-long-random-setup-key
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
PORT=5000
```

### API Endpoints Reference

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Public | Welcome / alive text response |
| `GET` | `/check` | Public | JSON health status + process uptime |
| `GET` | `/api-docs` | Public | Interactive Swagger UI |
| `POST` | `/api/admin/register` | Setup Key + Rate Limit | Register Admin (`x-admin-setup-key` required) |
| `POST` | `/api/admin/login` | Public + Rate Limit | Authenticate & receive access + refresh tokens |
| `POST` | `/api/admin/refresh-token` | Public | Issue a fresh access token |
| `POST` | `/api/admin/logout` | Public | Revoke refresh token |
| `GET` | `/api/admin/profile` | Bearer Token | Get logged-in admin profile |
| `POST` | `/api/users` | Bearer Token | Create user + write `AuditLog` + invalidate cache |
| `GET` | `/api/users` | Bearer Token | List users (`?page=&limit=&search=`) with Redis cache |
| `GET` | `/api/users/:id` | Bearer Token | Get single active user |
| `PUT` | `/api/users/:id` | Bearer Token | Update user + write `AuditLog` + invalidate cache |
| `DELETE` | `/api/users/:id` | Bearer Token | Soft-delete user (`isDeleted: true`) + invalidate cache |
| `PATCH` | `/api/users/:id/restore` | Bearer Token | Restore soft-deleted user + invalidate cache |
| `DELETE` | `/api/users/:id/hard-delete` | `SuperAdmin` Only | Permanently delete user from MongoDB |

### Running & Testing the Root App

```bash
# 1. Install dependencies
npm install

# 2. Run in development (nodemon) or production
npm run dev
npm start

# 3. Run automated integration tests (Vitest + mongodb-memory-server)
npm test
npm run test:watch

# 4. Run via Docker Compose
docker compose up --build
```

---

## 3. Layer 2: Backend Machine Coding Labs

Located in [`backend machine coding/`](./backend%20machine%20coding/README.md) (`backend-machine-coding-labs`), this is a dedicated, isolated Node.js + Express application implementing **all 11 real-world backend challenges** from [`HANDS_ON_TASKS.md`](./HANDS_ON_TASKS.md).

### The 11 Engineering Labs

| Lab Folder | Engineering Pattern | Key Implementation Files |
| :--- | :--- | :--- |
| `01-integration-testing` | Automated API tests with in-memory MongoDB replica set | `vitest.config.js`, `tests/setup.js`, `tests/api.test.js`, `tests/auth.test.js` |
| `02-redis-cache` | Cache-aside pattern with SHA-256 query keys, 60s TTL & `SCAN` invalidation | `src/services/userCache.js`, `src/services/userQueries.js` |
| `03-rbac` | Role hierarchy (`Admin` vs `SuperAdmin`), admin promotion & safe CLI seeding | `src/middleware/authorizeRole.js`, `src/routes/adminRoutes.js`, `scripts/seedSuperAdmin.js` |
| `04-mongodb-transactions` | Multi-document ACID transactions updating users & writing `AuditLog` atomically | `src/services/userMutations.js` |
| `05-background-jobs` | Non-blocking welcome emails offloaded via BullMQ queue + exponential backoff worker | `src/queues/emailQueue.js`, `src/workers/emailWorker.js` |
| `06-csv-streaming` | Bounded-memory 500-row batched CSV import (`pipeline` + `csv-parser`) & formula-safe streaming export (`cursor` + `fast-csv`) | `src/services/csvService.js`, `src/routes/csvRoutes.js`, `src/middleware/uploadCsv.js` |
| `07-websockets` | JWT-authenticated Socket.IO server emitting `user:created`, `user:status_changed` & 5s CPU/memory metrics to `admin-room` | `src/realtime/socket.js`, `07-websockets/client-example.js` |
| `08-sliding-rate-limit` | Atomic Redis Lua script sliding-window log (`ZREMRANGEBYSCORE` + `ZADD` + `ZCARD` + `PEXPIRE`) with `Retry-After` headers | `src/middleware/slidingWindowRateLimit.js` |
| `09-image-upload` | Magic-byte validation (`file-type`), EXIF stripping, auto-rotate & WebP variant generation (`150x150` + `800x800`) via `sharp` | `src/services/imageService.js`, `src/middleware/uploadAvatar.js`, `src/routes/avatarRoutes.js` |
| `10-cron-jobs` | Scheduled retention purge (30-day soft-deleted users), hourly cache warm-up, weekly digest & graceful stop | `src/jobs/cronJobs.js` |
| `11-observability` | Correlation IDs (`X-Request-Id`), Winston daily rotating JSON logs & Kubernetes liveness/readiness probes | `src/observability/logger.js`, `src/observability/requestId.js`, `src/routes/healthRoutes.js` |

### Shared Application Architecture

```text
backend machine coding/
├── scripts/seedSuperAdmin.js          # Idempotent CLI script to create initial SuperAdmin
└── src/
    ├── app.js                         # createApp({ io }) Express factory
    ├── server.js                      # HTTP server + Socket.IO + Cron + 5s metrics + graceful shutdown
    ├── config/redis.js                # Shared ioredis connection & BullMQ config
    ├── models/                        # Admin, User, AuditLog, RefreshToken
    ├── middleware/                    # authenticate, authorizeRole, slidingWindowRateLimit, uploadAvatar, uploadCsv, errorHandler
    ├── routes/                        # authRoutes, adminRoutes, userRoutes, csvRoutes, avatarRoutes, healthRoutes
    ├── services/                      # userCache, userQueries, userMutations, csvService, imageService
    ├── queues/ & workers/             # emailQueue + emailWorker (Nodemailer + BullMQ)
    ├── realtime/socket.js             # Authenticated Socket.IO admin room
    ├── jobs/cronJobs.js               # node-cron schedules
    └── observability/                 # Winston daily rotate logger + requestId middleware
```

### Lab API & Realtime Endpoints

- **Health Probes:** `GET /health/live`, `GET /health/ready` (checks MongoDB + Redis ping)
- **Auth:** `POST /api/auth/login` (sliding rate-limited: 5 req / 10s), `POST /api/auth/refresh` (with token reuse detection)
- **Admins (`SuperAdmin` only):** `POST /api/admins`, `PATCH /api/admins/:id/promote`
- **Users (`Admin` / `SuperAdmin`):**
  - `GET /api/users` (rate-limited + Redis cached), `POST /api/users` (enqueues welcome email + emits `user:created`)
  - `PUT /api/users/:id`, `DELETE /api/users/:id`, `PATCH /api/users/:id/restore` (transactional + `AuditLog` + WebSocket event)
  - `DELETE /api/users/:id/hard-delete` (`SuperAdmin` transactional purge)
  - `POST /api/users/csv/import` (multipart CSV), `GET /api/users/csv/export` (streaming CSV download)
- **Media:** `POST /api/avatar/:id` (multipart image → WebP avatar & full size served from `/uploads`)

### Running, Seeding & Testing the Labs

```bash
cd "backend machine coding"
cp .env.example .env
npm install

# Seed initial SuperAdmin (requires MongoDB running)
npm run seed:superadmin

# Start API server (Port 3001)
npm run dev

# Start BullMQ email worker in a separate terminal (requires Redis + SMTP)
npm run worker:email

# Run integration test suite (uses MongoMemoryReplSet)
npm test
```

---

## 4. Layer 3: Product-Company Interview Practice

Located in [`backend machine coding/product-company-interview-practice/`](./backend%20machine%20coding/product-company-interview-practice/README.md), this standalone package contains **40 timed coding exercises** across 4 difficulty levels and **5 full mock interview rounds**, tested with Node's native test runner (`node --test`).

### Level 1 — JavaScript & Node.js Fundamentals (`01`–`10`)

Implementations live in `src/fundamentals/` (`async.js`, `data.js`, `streams.js`):

1. `01-debounce`: `debounce(fn, delay)` with timers & closure state
2. `02-throttle`: `throttle(fn, interval)` rate-controlling invocations
3. `03-promise-all`: `promiseAll` preserving input order & failing fast
4. `04-retry`: `retry(fn, attempts, delay)` with async backoff
5. `05-concurrency-runner`: Concurrency-limited async worker pool preserving output order
6. `06-ttl-cache`: In-memory `Map`-based TTL cache with lazy expiration
7. `07-event-emitter`: Custom pub/sub `EventEmitter` (`on`, `once`, `off`, `emit`)
8. `08-deep-clone`: Cycle-safe deep clone supporting `Map`, `Set`, `Date`, `RegExp`, objects
9. `09-priority-scheduler`: Priority-ordered task queue/scheduler
10. `10-stream-pipeline`: Backpressure-aware Node.js stream transformation pipeline

### Level 2 — Express.js API Machine Coding (`11`–`20`)

Implementations live in `src/api/`:

11. `11-user-crud`: Thin controllers, boundary validation & soft-delete CRUD (`employeeCrud.js`)
12. `12-jwt-refresh-logout`: JWT access + refresh token rotation & logout (`auth.js`)
13. `13-rbac`: Role authorization guards (`middleware.js`)
14. `14-pagination-search-filter-sort`: Allowlisted sorting, bounded limits & search (`pagination.js`)
15. `15-product-catalogue`: Product catalogue with category/price filters & indexes (`productCatalogue.js`)
16. `16-shopping-cart`: Integer-cent monetary calculations avoiding floating-point bugs (`orders.js`)
17. `17-order-state-machine`: Validated state transitions preventing illegal transitions like paying a cancelled order (`orders.js`)
18. `18-idempotent-payment-webhook`: Replay-safe payment & webhook handling via idempotency keys (`paymentWebhook.js`)
19. `19-redis-rate-limiter`: Sliding-window Redis limiter (`rateLimit.js`)
20. `20-protected-route-integration-tests`: Supertest + Node test runner verification (`tests/employeeRoutes.test.js`)

### Level 3 — Advanced Backend Machine Coding (`21`–`30`)

Implementations live in `src/advanced/` & `src/api/`:

21. `21-url-shortener-analytics`: Short code generation, caching & click analytics (`urlShortener.js`)
22. `22-email-notification-queue`: Background queue & retryable delivery (`notifications.js`)
23. `23-csv-bulk-import`: Streamed, batched CSV ingestion (`csv.js`)
24. `24-streaming-csv-export`: Cursor-based streaming CSV export (`csv.js`)
25. `25-image-thumbnail-service`: Signature-checked image resizing (`image.js`)
26. `26-transactional-delete-audit`: MongoDB session transactions + audit trails (`transactionalDelete.js`)
27. `27-realtime-notifications`: Authenticated Socket.IO channels (`realtime.js`)
28. `28-scheduled-cleanup-reporting`: Cron-driven retention & reporting (`scheduledJobs.js`)
29. `29-multitenant-project-api`: Strict tenant isolation enforcement (`tenant.js`)
30. `30-cache-aside-invalidation`: Cache-aside reads with targeted invalidation

### Level 4 — Production Debugging & Engineering (`31`–`40`)

Implementations live in `src/production/safePatterns.js` & `tests/regressions.test.js`:

31. `31-duplicate-order-race`: Preventing concurrent duplicate orders via unique constraints / idempotency
32. `32-export-memory-leak`: Replacing buffered exports with streaming cursors
33. `33-slow-mongodb-query`: Index design & query optimization
34. `34-stale-redis-cache`: Fixing missing cache invalidation paths
35. `35-worker-duplicate-processing`: Idempotent job processing
36. `36-downstream-timeout`: `AbortController` timeouts & bounded retries
37. `37-concurrent-pagination`: Stable keyset/cursor tuple pagination under concurrent inserts
38. `38-graceful-shutdown`: `SIGTERM`/`SIGINT` connection draining (`src/server.js`)
39. `39-request-ids-health-logging`: Request ID propagation + `/health/live` & `/health/ready`
40. `40-broken-repository-regression`: Regression test suite verification

### 5 Complete Timed Mock Rounds

| Mock Round | Focus | Duration | Entry File |
| :--- | :--- | :---: | :--- |
| **Round 1** | Employee Management API (CRUD, JWT, filters, 5+ tests) | 60 min | `mock-rounds/round-1-employee-api/` |
| **Round 2** | Order & Inventory System (atomic stock reservation, idempotency, state machine) | 90 min | `mock-rounds/round-2-orders-inventory/` |
| **Round 3** | Redis Caching & Rate Limiting (cache-aside, invalidation, 429 + `Retry-After`) | 60 min | `mock-rounds/round-3-redis-cache-rate-limit/` |
| **Round 4** | Background Job Processing (HTTP 202, BullMQ worker, retries, job status) | 90 min | `mock-rounds/round-4-background-jobs/` |
| **Round 5** | Production ERP Debugging (tenant leak, race condition, pagination, stale cache, worker bugs) | 75 min | `mock-rounds/round-5-erp-production-debugging/` |

```bash
cd "backend machine coding/product-company-interview-practice"
cp .env.example .env
npm install
npm test      # Runs fundamentals, employeeRoutes, and regressions tests via node --test
npm start     # Starts practice API on port 4000
```

---

## 5. Documentation Guides Included in This Repo

| Document | Purpose |
| :--- | :--- |
| [`HANDS_ON_TASKS.md`](./HANDS_ON_TASKS.md) | Step-by-step engineering guide & Mermaid architecture diagrams for Challenges 1–11 |
| [`CONCEPTS_DEEP_DIVE.md`](./CONCEPTS_DEEP_DIVE.md) | Architectural deep dive on testing, Redis caching, ACID transactions, RBAC, and error handling |
| [`API_testing.md`](./API_testing.md) | End-to-end Postman / cURL walkthrough for all root Admin & User APIs |
| [`Clean-code.md`](./Clean-code.md) | Code review notes, clean-code strengths, and security bug audit checklist |
| [`Product-company-interview.md`](./Product-company-interview.md) | Master roadmap of the 40 practice problems, 5 mock rounds, and preparation sequence |

---

## 6. What Remains To Be Done (Action Checklist & Improvements)

### A. Your Personal Practice Checklist
- [ ] **Root CRUD API Mastery:** Walk through all 12 steps in [`API_testing.md`](./API_testing.md) and review the security notes in [`Clean-code.md`](./Clean-code.md).
- [ ] **Timed Mock Rounds:** Rebuild Mock Rounds 1–5 from scratch under the target time limits without looking at `src/`.
- [ ] **Run Live Infra Features:** Start local **Redis (`6379`)** and a **MongoDB Replica Set** (required for ACID transactions) so you can test the BullMQ email worker, sliding-window rate limiting, and live Redis caching end-to-end.

### B. Repository Engineering Improvements (Next Steps to Upgrade to 100%)
1. **Isolate Root Vitest Config:** Add `include: ["tests/**/*.test.js"]` to root [`vitest.config.js`](./vitest.config.js) so running `npm test` at the root does not attempt to execute tests inside `backend machine coding/`.
2. **Upgrade Root `docker-compose.yml`:** Add a `redis` service and configure `mongo` as a single-node replica set (`--replSet rs0`) so both the root app and `backend machine coding` work out-of-the-box with `docker compose up`.
3. **Use Transactions in Root App Mutations:** Refactor `deleteUser` / `updateUser` in [`Controllers/userController.js`](./Controllers/userController.js) to wrap the `User` update and `AuditLog.create()` inside a Mongoose `session.withTransaction(...)` (matching `backend machine coding/src/services/userMutations.js`).
4. **Fix Minor Code Typo in Labs Socket Auth:** Fix `role: a  ctor.role` → `role: actor.role` on line 14 of `backend machine coding/src/realtime/socket.js`.
5. **Clean Up Unused Root Directories:** Remove empty placeholder directories `src/middleware` and `src/models` at the repo root (since the root app uses `Middleware/` and `Model/`).
6. **Optional Monorepo Workspace Setup:** Consider converting root `package.json` to npm/pnpm workspaces to unify dependency management across all three layers.
