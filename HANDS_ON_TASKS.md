# 🚀 Node.js Backend Mastery: Hands-on Upskilling Tasks

Welcome! This guide contains **5 real-world hands-on engineering challenges** designed specifically around this repository. Completing these challenges will bridge the gap between building basic CRUD apps and engineering high-scale, production-ready Node.js backends.

---

## 📋 Table of Challenges

1. [Challenge 1: Automated Integration Testing Suite (Supertest & Vitest)](#-challenge-1-automated-integration-testing-suite)
2. [Challenge 2: In-Memory Redis Caching (Cache-Aside Pattern)](#-challenge-2-in-memory-redis-caching)
3. [Challenge 3: Role-Based Access Control (RBAC) & SuperAdmin Hierarchy](#-challenge-3-role-based-access-control-rbac)
4. [Challenge 4: MongoDB Multi-Document ACID Transactions & Audit Logging](#-challenge-4-mongodb-acid-transactions--audit-logging)
5. [Challenge 5: Asynchronous Background Job Worker (BullMQ + Redis)](#-challenge-5-asynchronous-background-job-worker)
6. [Challenge 6: High-Performance CSV Streaming & Bulk Ingestion (Node.js Streams & Pipelines)](#-challenge-6-high-performance-csv-streaming--bulk-ingestion)
7. [Challenge 7: Real-Time Bi-Directional Events with WebSockets (Socket.io)](#-challenge-7-real-time-bi-directional-events-with-websockets)
8. [Challenge 8: Production-Grade Sliding Window Rate Limiting with Redis](#-challenge-8-production-grade-sliding-window-rate-limiting-with-redis)
9. [Challenge 9: Multipart Media Upload & Sharp Image Processing Pipeline](#-challenge-9-multipart-media-upload--sharp-image-processing-pipeline)
10. [Challenge 10: Automated Maintenance & Scheduled Cron Jobs (node-cron)](#-challenge-10-automated-maintenance--scheduled-cron-jobs)
11. [Challenge 11: Production Observability, Correlation IDs & Health Probes](#-challenge-11-production-observability-correlation-ids--health-probes)

---

## 🧪 Challenge 1: Automated Integration Testing Suite

### 🎯 Objective:

Write automated API tests to verify your endpoints without having to manually trigger Postman or Thunder Client every time you make a change.

### 🛠️ What You Need to Install:

```bash
npm install -D vitest supertest mongodb-memory-server
```

### 📝 Step-by-Step Task:

1. Update `package.json` scripts:
   ```json
   "scripts": {
     "test": "vitest run",
     "test:watch": "vitest"
   }
   ```
2. Create a test setup file `tests/setup.js` using `mongodb-memory-server` so tests run in-memory without affecting your real database.
3. Create `tests/admin.test.js`:
   - ✅ Test 1: Successful Admin Registration (`POST /api/admin/register` $\rightarrow$ 201).
   - ✅ Test 2: Reject duplicate registration with same email $\rightarrow$ 400.
   - ✅ Test 3: Reject invalid login credentials $\rightarrow$ 401.
   - ✅ Test 4: Issue fresh access token via `POST /api/admin/refresh-token` $\rightarrow$ 200.
4. Create `tests/user.test.js`:
   - ✅ Test 1: Block user creation without JWT Bearer token $\rightarrow$ 401.
   - ✅ Test 2: Create user with valid admin token $\rightarrow$ 201.
   - ✅ Test 3: Pagination & search filter (`?page=1&limit=2&search=...`) $\rightarrow$ 200.
   - ✅ Test 4: Soft delete user $\rightarrow$ 200, verify user is omitted from active list.

### 💡 Expected Result:

Running `npm test` runs in under 3 seconds and displays green passing test suites.

---

## ⚡ Challenge 2: In-Memory Redis Caching

### 🎯 Objective:

Implement the **Cache-Aside Pattern** on `GET /api/users` so repeated queries are served in sub-5ms from RAM instead of querying MongoDB disk/network every time.

```mermaid
sequenceDiagram
    autonumber
    Client->>Express: GET /api/users?page=1&limit=5
    Express->>Redis: GET "users:page:1:limit:5"
    alt Cache HIT
        Redis-->>Express: Cached JSON
        Express-->>Client: Return 200 (Sub-5ms)
    else Cache MISS
        Redis-->>Express: null
        Express->>MongoDB: User.find()
        MongoDB-->>Express: User Docs
        Express->>Redis: SETEX "users:page:1:limit:5" 60 (TTL 60s)
        Express-->>Client: Return 200
    end
```

### 🛠️ What You Need to Install:

```bash
npm install ioredis
```

### 📝 Step-by-Step Task:

1. Create `Config/redis.js` to initialize an `ioredis` client.
2. In `Services/userService.js`:
   - Before executing `User.find()`, construct a cache key: `const cacheKey = \`users:p\${page}:l\${limit}:s\${search}\`;`.
   - Check `redis.get(cacheKey)`. If present, `JSON.parse` and return immediately!
   - If not found, run query, then call `redis.setex(cacheKey, 60, JSON.stringify(result))` (60-second TTL).
3. **Cache Invalidation (Crucial!)**:
   - In `createUser`, `updateUser`, `deleteUser`, and `restoreUser`, invalidate the cache:
     ```javascript
     const keys = await redis.keys("users:*");
     if (keys.length > 0) await redis.del(keys);
     ```

### 💡 Verification:

Use Postman or `curl` and inspect response headers or timings: First request takes ~50ms, second identical request takes ~3ms.

---

## 👑 Challenge 3: Role-Based Access Control (RBAC)

### 🎯 Objective:

Differentiate between `Admin` and `SuperAdmin`. Regular `Admin` can manage users, but only `SuperAdmin` can delete users permanently or promote admins.

### 📝 Step-by-Step Task:

1. You already have [`Middleware/roleMiddleware.js`](file:///f:/MERN-RAMESH-LEARNING/Projects/Nodejs-Hands-on-Coding/Promantus-Nodejs-CRUD-operations/Middleware/roleMiddleware.js).
2. Wire it into routes that require elevated privileges:

   ```javascript
   import authorizeRoles from "../Middleware/roleMiddleware.js";

   // Only SuperAdmin can permanently purge deleted users:
   router.delete(
     "/:id/hard-delete",
     protectAdmin,
     authorizeRoles("SuperAdmin"),
     purgeUser,
   );
   ```

3. Create a seed script (`Scripts/seedSuperAdmin.js`) that safely creates the initial SuperAdmin account if none exists.
4. Verify:
   - Login with a normal `"Admin"` account $\rightarrow$ `DELETE /api/users/:id/hard-delete` returns `403 Forbidden`.
   - Login with a `"SuperAdmin"` account $\rightarrow$ returns `200 OK`.

---

## 🔒 Challenge 4: MongoDB ACID Transactions & Audit Logging

### 🎯 Objective:

Learn multi-document transaction atomicity. When an admin deletes or updates a user, you must also write an immutable record into an `AuditLogs` collection. If either operation fails, the entire transaction rolls back.

### 📝 Step-by-Step Task:

1. Create `Model/AuditLog.js`:

   ```javascript
   import mongoose from "mongoose";

   const auditLogSchema = new mongoose.Schema(
     {
       action: { type: String, required: true }, // "USER_CREATED", "USER_DELETED", etc.
       performedBy: {
         type: mongoose.Schema.Types.ObjectId,
         ref: "Admin",
         required: true,
       },
       targetUser: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
       metadata: { type: Object },
     },
     { timestamps: true },
   );

   export default mongoose.model("AuditLog", auditLogSchema);
   ```

2. Refactor `deleteUser` in [`Controllers/userController.js`](file:///f:/MERN-RAMESH-LEARNING/Projects/Nodejs-Hands-on-Coding/Promantus-Nodejs-CRUD-operations/Controllers/userController.js) with a session transaction:

   ```javascript
   const session = await mongoose.startSession();
   session.startTransaction();
   try {
     const user = await User.findOneAndUpdate(
       { _id: id, isDeleted: false },
       { isDeleted: true, deletedAt: new Date() },
       { session, new: true },
     );
     if (!user) throw new AppError("User not found", 404);

     await AuditLog.create(
       [
         {
           action: "USER_DELETED",
           performedBy: req.admin._id,
           targetUser: user._id,
         },
       ],
       { session },
     );

     await session.commitTransaction();
     res.json({ message: "User deleted and action logged" });
   } catch (error) {
     await session.abortTransaction();
     throw error;
   } finally {
     session.endSession();
   }
   ```

---

## 📬 Challenge 5: Asynchronous Background Job Worker

### 🎯 Objective:

Prevent slow operations (like sending emails or generating PDF exports) from blocking the HTTP response.

```
[User POST /api/users]
        │
        ├── 1. Save user to DB
        ├── 2. Push job to BullMQ ("emailQueue")
        └── 3. Return HTTP 201 immediately (< 30ms)
                    │
                    ▼
          [BullMQ Background Worker]
                    │
                    └── Process job & send SMTP Email in background
```

### 🛠️ What You Need to Install:

```bash
npm install bullmq nodemailer
```

### 📝 Step-by-Step Task:

1. Create `Queues/emailQueue.js`:

   ```javascript
   import { Queue } from "bullmq";
   import { redisConnection } from "../Config/redis.js";

   export const emailQueue = new Queue("emailQueue", {
     connection: redisConnection,
   });
   ```

2. In `createUser` controller:
   ```javascript
   await emailQueue.add("sendWelcomeEmail", {
     email: user.email,
     name: user.name,
   });
   ```
3. Create a background worker `Workers/emailWorker.js`:

   ```javascript
   import { Worker } from "bullmq";
   import { redisConnection } from "../Config/redis.js";

   const emailWorker = new Worker(
     "emailQueue",
     async (job) => {
       console.log(`Processing email job for ${job.data.email}`);
       // Simulate / execute sending email via Nodemailer
     },
     { connection: redisConnection },
   );
   ```

---

## 🌊 Challenge 6: High-Performance CSV Streaming & Bulk Ingestion

### 🎯 Objective:

Process and import massive files (e.g., a 100,000-row CSV with 50MB+ of data) without running out of RAM (OOM - Out of Memory) using Node.js Streams (`stream.pipeline` and `csv-parser`) and batch inserting into MongoDB. Also build a streaming CSV export endpoint.

```mermaid
flowchart LR
    CSVFile[Large CSV File 50MB+] -->|Chunked Stream| Parser[csv-parser Transform]
    Parser -->|Batch Chunks of 500| BatchBuffer[Batch Ingestion Buffer]
    BatchBuffer -->|User.insertMany| MongoDB[(MongoDB Collection)]
```

### 🛠️ What You Need to Install:

```bash
npm install csv-parser fast-csv multer
```

### 📝 Step-by-Step Task:

1. **Bulk Ingestion Endpoint (`POST /api/users/import-csv`)**:
   - Receive uploaded CSV file via Multer disk/memory stream.
   - Use `fs.createReadStream()` piped into `csv-parser()`.
   - Accumulate rows into a buffer array of 500 records.
   - When batch reaches 500, trigger `User.insertMany(batch, { ordered: false })` and flush the buffer.
   - Track successful rows vs validation errors.
2. **Streaming Export Endpoint (`GET /api/users/export-csv`)**:
   - Instead of fetching all 100k records with `User.find()` in memory, use `User.find().cursor()`.
   - Pipe the cursor directly into `fast-csv.format({ headers: true })` and pipe into Express `res` HTTP stream with headers `Content-Disposition: attachment; filename="users.csv"`.

### 💡 Expected Result:

The Node.js process memory usage stays strictly under 50MB RAM even when processing hundreds of thousands of records!

---

## ⚡ Challenge 7: Real-Time Bi-Directional Events with WebSockets

### 🎯 Objective:

Enable real-time instant notifications and live dashboard metrics without the client needing to poll the backend repeatedly.

```mermaid
sequenceDiagram
    autonumber
    AdminBrowser->>ExpressServer: WebSocket Handshake (Socket.io)
    ExpressServer-->>AdminBrowser: Connection Established (Join "admin-room")
    Client->>ExpressServer: POST /api/users (Create User)
    ExpressServer->>MongoDB: User Created
    ExpressServer->>Socket.io: io.to("admin-room").emit("user_registered", newUserData)
    Socket.io-->>AdminBrowser: Instant Alert / Live UI Update (0ms delay)
```

### 🛠️ What You Need to Install:

```bash
npm install socket.io socket.io-client
```

### 📝 Step-by-Step Task:

1. Wrap Express `http.createServer(app)` in `server.js` and initialize `Server(httpServer)`.
2. Add Socket.io authentication middleware to verify JWT token during the handshake.
3. Emit real-time events:
   - When a user is registered $\rightarrow$ emit `"user:created"`.
   - When a user is soft-deleted or updated $\rightarrow$ emit `"user:status_changed"`.
   - Broadcast live server memory/CPU stats every 5 seconds to connected admins.
4. Create a lightweight HTML test client or test script to verify instant message delivery.

---

## 🛡️ Challenge 8: Production-Grade Sliding Window Rate Limiting with Redis

### 🎯 Objective:

Protect your API from DDoS attacks, brute-force password guessing, and aggressive web scraping using a Redis-backed Sliding Window Log algorithm.

```mermaid
graph TD
    Req[Incoming Request] --> Check[Redis Sorted Set: ZADD timestamp]
    Check --> Trim[ZREMRANGEBYSCORE: Remove requests older than 1 min]
    Trim --> Count[ZCARD: Count remaining requests]
    Count -->|Count <= 100| Allow[Allow Request (200 OK)]
    Count -->|Count > 100| Block[Block Request (429 Too Many Requests + Retry-After)]
```

### 🛠️ What You Need to Install:

```bash
npm install ioredis
```

### 📝 Step-by-Step Task:

1. Create `Middleware/slidingRateLimiter.js`:
   - Identify caller by IP (`req.ip`) or authenticated Admin ID.
   - Use Redis `MULTI` transaction:
     - `ZADD key now now` (add timestamp)
     - `ZREMRANGEBYSCORE key 0 (now - windowMs)` (clear expired window)
     - `ZCARD key` (count active requests)
     - `EXPIRE key windowSeconds`
   - If count exceeds threshold (e.g. 5 requests / 10 sec on `/api/admin/login`), return HTTP 429 with headers:
     - `RateLimit-Limit`
     - `RateLimit-Remaining`
     - `Retry-After`
2. Apply stricter limits on sensitive routes (`/api/admin/login`, `/api/admin/forgot-password`) and relaxed limits on general read queries.

---

## 🖼️ Challenge 9: Multipart Media Upload & Sharp Image Processing Pipeline

### 🎯 Objective:

Build a secure image upload and processing pipeline for user profile pictures with format conversion (to WebP), thumbnail generation, EXIF stripping, and secure file validation.

```mermaid
flowchart TD
    Upload[Client Uploads 10MB JPEG] --> Multer[Multer Memory Storage / Stream]
    Multer --> Validation{Check Magic Bytes & MIME}
    Validation -->|Invalid / Executable| Reject[400 Bad Request]
    Validation -->|Valid Image| SharpPipeline[Sharp Image Processing]
    SharpPipeline --> S1[Original: Resize to 1200x1200, WebP, 80% Q]
    SharpPipeline --> S2[Thumbnail: Resize to 150x150, WebP, 75% Q]
    S1 --> DiskOrS3[Persist to Storage / S3 Bucket]
    S2 --> DiskOrS3
```

### 🛠️ What You Need to Install:

```bash
npm install multer sharp file-type
```

### 📝 Step-by-Step Task:

1. Create `Middleware/uploadMiddleware.js` using `multer.memoryStorage()`.
2. Create `Services/imageService.js`:
   - Inspect buffer magic bytes using `file-type` to prevent disguised malware (.php/.exe renamed to .jpg).
   - Use `sharp(buffer)` to:
     - Auto-rotate based on EXIF and then strip sensitive EXIF GPS metadata.
     - Generate an avatar size (150x150) and a full display size (800x800).
     - Convert output to `.webp` format with 80% compression quality.
3. Save optimized images to `/uploads/avatars/` or upload directly to an S3 bucket / Cloudinary.
4. Update `User.avatar` field with the generated URL.

---

## ⏰ Challenge 10: Automated Maintenance & Scheduled Cron Jobs

### 🎯 Objective:

Automate recurring background tasks like archiving dormant records, sending weekly activity summaries, and purging soft-deleted users older than 30 days.

### 🛠️ What You Need to Install:

```bash
npm install node-cron
```

### 📝 Step-by-Step Task:

1. Create `Jobs/cronJobs.js` and initialize cron schedules:
   - **Nightly Cleanup (Runs at 02:00 AM daily `0 2 * * *`)**:
     - Find all users where `isDeleted: true` and `deletedAt < Date.now() - 30 days`.
     - Permanently remove them and log summary in `AuditLog`.
   - **Hourly Cache Warmup (Runs `0 * * * *`)**:
     - Pre-fetch the first page of active users and store in Redis cache so the first morning user encounters 0 latency.
   - **Weekly Digest (Runs Monday 09:00 AM `0 9 * * 1`)**:
     - Calculate new signups this week, active admins, and error rates.
2. Ensure cron jobs gracefully stop during SIGTERM/SIGINT shutdown in `server.js`.

---

## 📊 Challenge 11: Production Observability, Correlation IDs & Health Probes

### 🎯 Objective:

Transform your backend into a monitored production system with distributed request tracing, structured JSON logging, performance metrics, and Kubernetes/Docker liveness & readiness probes.

### 🛠️ What You Need to Install:

```bash
npm install winston winston-daily-rotate-file uuid
```

### 📝 Step-by-Step Task:

1. **Request Correlation ID Middleware**:
   - Generate a UUID for each request (`req.headers["x-request-id"] || uuidv4()`).
   - Attach `x-request-id` to response headers and pass through all Winston logs.
2. **Structured JSON Logging with Winston**:
   - Log HTTP requests with response time in ms, status code, IP, and correlation ID.
   - Configure Daily Log Rotation (`logs/application-%DATE%.log`, `logs/error-%DATE%.log`).
3. **Health Check Probes**:
   - `GET /health/live`: Returns 200 if Node.js event loop is responsive.
   - `GET /health/ready`: Pings MongoDB & Redis. If either is down, returns 503 Service Unavailable with diagnostic status.

---

## 🏆 Checklist for Completion

- [ ] **Challenge 1:** Integration tests setup and passing with `npm test`.
- [ ] **Challenge 2:** Redis caching active for `GET /api/users` with cache invalidation on mutations.
- [ ] **Challenge 3:** SuperAdmin RBAC middleware guarding critical endpoints.
- [ ] **Challenge 4:** MongoDB transaction writing AuditLog records on user mutations.
- [ ] **Challenge 5:** BullMQ background worker offloading email jobs.
- [ ] **Challenge 6:** High-Performance CSV Streaming & Bulk Ingestion with backpressure control.
- [ ] **Challenge 7:** WebSockets real-time bi-directional live admin event stream.
- [ ] **Challenge 8:** Redis sliding window rate limiter on auth & public endpoints.
- [ ] **Challenge 9:** Sharp image processing pipeline (WebP conversion + thumbnails + EXIF stripping).
- [ ] **Challenge 10:** Automated scheduled cron jobs (`node-cron`) for maintenance & archival.
- [ ] **Challenge 11:** Observability suite with Winston structured logs, Correlation IDs, and Health probes.

Completing these tasks will place your backend engineering skill well above standard CRUD development!

<!--

































 -->

Don't practise only CRUD APIs. You need three types of rounds:

- Machine coding: build a working application or feature within 45–120 minutes.
- Code debugging: find and fix bugs in an existing repository.
- DSA / JavaScript coding: solve algorithmic problems involving arrays, strings, objects, promises, concurrency and data structures.
  The problem statements below are designed as hands-on interview simulations. They are not claims that a particular company has asked these exact questions verbatim.

1. Exact practice problems — your master list
   I've organized 40 machine-coding and practical coding exercises into four levels. Start with Level 1, then progress to production-style backend work.
   Level 1 — JavaScript and Node.js fundamentals
   Target: 30–45 minutes per problem

# Problem statement Main concepts

1 Implement debounce(fn, delay) Closures, timers
2 Implement throttle(fn, interval) Timing, state
3 Implement Promise.all() from scratch Promises, concurrency
4 Build retry(fn, attempts, delay) Async/await, errors
5 Build a concurrency-limited task runner Queues, promises
6 Implement an in-memory TTL cache Map, expiration
7 Build an EventEmitter Pub/sub, listeners
8 Implement a deep-clone utility Recursion, objects
9 Build a task scheduler with priorities Heap/queue, scheduling
10 Create a file-processing pipeline using streams Backpressure, streaming
Level 2 — Express.js API machine coding
Target: 45–75 minutes per problem

# Problem statement Main concepts

11 Build a complete user CRUD REST API Express, CRUD
12 Add JWT login, refresh tokens and logout Authentication
13 Build RBAC for Admin and SuperAdmin Authorization
14 Add pagination, search, filtering and sorting API design, database
15 Build a product catalogue with category filters MongoDB, indexes
16 Implement a shopping cart with price calculation Business logic
17 Build an order API with status transitions State machines
18 Implement idempotent payment/webhook endpoints Duplicate prevention
19 Build a Redis-backed rate limiter Redis, middleware
20 Write integration tests for protected routes Vitest/Jest, Supertest
Level 3 — Advanced backend machine coding
Target: 60–120 minutes per problem

# Problem statement Main concepts

21 Build a URL shortener with click analytics IDs, caching
22 Create an email notification queue BullMQ, workers
23 Build a CSV bulk-import API for 100,000 rows Streams, batching
24 Implement streaming CSV export Cursors, backpressure
25 Build an image-upload and thumbnail service Multer, Sharp
26 Implement transactional user deletion with audit logs ACID, MongoDB
27 Build a real-time notification service Socket.IO
28 Build a scheduled cleanup and reporting service Cron, background jobs
29 Implement a multi-tenant project-management API Tenant isolation, RBAC
30 Build a cache-aside service with invalidation Redis, consistency
Level 4 — Production debugging and engineering
Target: 45–90 minutes per problem

# Problem statement Main concepts

31 Fix a race condition causing duplicate orders Concurrency
32 Fix an API that leaks memory during large exports Streams, profiling
33 Diagnose slow MongoDB queries Indexes, explain plans
34 Fix a Redis cache that returns stale user data Invalidation
35 Fix a background worker that processes jobs twice Idempotency
36 Fix an API that hangs when a downstream service times out Timeouts, cancellation
37 Fix incorrect pagination when records are inserted concurrently Cursor pagination
38 Implement graceful shutdown for API and workers Signals, lifecycle
39 Add request IDs, structured logs and health endpoints Observability
40 Debug and repair a broken repository using failing tests Root-cause analysis
These are practice specifications, not a verified list of questions asked verbatim by individual employers. For additional repository-based exercises, see the
