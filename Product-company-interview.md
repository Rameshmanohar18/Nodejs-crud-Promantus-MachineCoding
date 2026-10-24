Ramesh, let's turn this into a real Node.js machine-coding practice list for product-based companies and backend/full-stack roles targeting 2–4 years of experience.

Don't practise only CRUD APIs. You need three types of rounds:

- Machine coding: build a working application or feature within 45–120 minutes.
- Code debugging: find and fix bugs in an existing repository.
- DSA / JavaScript coding: solve algorithmic problems involving arrays, strings, objects, promises, concurrency and data structures.

The problem statements below are designed as hands-on interview simulations. They are not claims that a particular company has asked these exact questions verbatim.

## 1. Exact practice problems — your master list

I've organized 40 machine-coding and practical coding exercises into four levels. Start with Level 1, then progress to production-style backend work.

### Level 1 — JavaScript and Node.js fundamentals

Target: 30–45 minutes per problem

| #  | Problem statement                               | Main concepts           |
| -- | ----------------------------------------------- | ----------------------- |
| 1  | Implement `debounce(fn, delay)`                 | Closures, timers        |
| 2  | Implement `throttle(fn, interval)`              | Timing, state           |
| 3  | Implement `Promise.all()` from scratch          | Promises, concurrency   |
| 4  | Build `retry(fn, attempts, delay)`              | Async/await, errors     |
| 5  | Build a concurrency-limited task runner         | Queues, promises        |
| 6  | Implement an in-memory TTL cache                | `Map`, expiration       |
| 7  | Build an `EventEmitter`                         | Pub/sub, listeners      |
| 8  | Implement a deep-clone utility                  | Recursion, objects      |
| 9  | Build a task scheduler with priorities          | Heap/queue, scheduling  |
| 10 | Create a file-processing pipeline using streams | Backpressure, streaming |

### Level 2 — Express.js API machine coding

Target: 45–75 minutes per problem

| #  | Problem statement                                | Main concepts          |
| -- | ------------------------------------------------ | ---------------------- |
| 11 | Build a complete user CRUD REST API              | Express, CRUD          |
| 12 | Add JWT login, refresh tokens and logout         | Authentication         |
| 13 | Build RBAC for Admin and SuperAdmin              | Authorization          |
| 14 | Add pagination, search, filtering and sorting    | API design, database   |
| 15 | Build a product catalogue with category filters  | MongoDB, indexes       |
| 16 | Implement a shopping cart with price calculation | Business logic         |
| 17 | Build an order API with status transitions       | State machines         |
| 18 | Implement idempotent payment/webhook endpoints   | Duplicate prevention   |
| 19 | Build a Redis-backed rate limiter                | Redis, middleware      |
| 20 | Write integration tests for protected routes     | Vitest/Jest, Supertest |

### Level 3 — Advanced backend machine coding

Target: 60–120 minutes per problem

| #  | Problem statement                                     | Main concepts          |
| -- | ----------------------------------------------------- | ---------------------- |
| 21 | Build a URL shortener with click analytics            | IDs, caching           |
| 22 | Create an email notification queue                    | BullMQ, workers        |
| 23 | Build a CSV bulk-import API for 100,000 rows          | Streams, batching      |
| 24 | Implement streaming CSV export                        | Cursors, backpressure  |
| 25 | Build an image-upload and thumbnail service           | Multer, Sharp          |
| 26 | Implement transactional user deletion with audit logs | ACID, MongoDB          |
| 27 | Build a real-time notification service                | Socket.IO              |
| 28 | Build a scheduled cleanup and reporting service       | Cron, background jobs  |
| 29 | Implement a multi-tenant project-management API       | Tenant isolation, RBAC |
| 30 | Build a cache-aside service with invalidation         | Redis, consistency     |

### Level 4 — Production debugging and engineering

Target: 45–90 minutes per problem

| #  | Problem statement                                               | Main concepts          |
| -- | --------------------------------------------------------------- | ---------------------- |
| 31 | Fix a race condition causing duplicate orders                   | Concurrency            |
| 32 | Fix an API that leaks memory during large exports               | Streams, profiling     |
| 33 | Diagnose slow MongoDB queries                                   | Indexes, explain plans |
| 34 | Fix a Redis cache that returns stale user data                  | Invalidation           |
| 35 | Fix a background worker that processes jobs twice               | Idempotency            |
| 36 | Fix an API that hangs when a downstream service times out       | Timeouts, cancellation |
| 37 | Fix incorrect pagination when records are inserted concurrently | Cursor pagination      |
| 38 | Implement graceful shutdown for API and workers                 | Signals, lifecycle     |
| 39 | Add request IDs, structured logs and health endpoints           | Observability          |
| 40 | Debug and repair a broken repository using failing tests        | Root-cause analysis    |

These are practice specifications, not a verified list of questions asked verbatim by individual employers. For additional repository-based exercises, see the [machine-coding and production-debugging problem collection](https://github.com/sasrivas25/machine-coding-lld-interview-problems) and [Node.js interview coding exercises](https://github.com/ivan-koltsov/nodejs-interview).&#x20;

[image](https://www.google.com/s2/favicons?domain=https://github.com\&sz=32)

GitHub

+1



## 2. Five complete mock machine-coding rounds

Use these as actual interview simulations. Set a timer, create a fresh project or branch, and don't look up solutions while coding.

## Mock Round 1: Employee Management API

60 minutes · Easy–Medium

Start here

Requirements

- Create, list, retrieve, update and soft-delete employees.
- Validate email, name and department.
- Support `page`, `limit`, `search` and `department` filters.
- Protect mutation routes with JWT authentication.
- Return consistent error responses.
- Write at least five automated integration tests.

Required endpoints

```
POST   /api/auth/register
POST   /api/auth/login
POST   /api/employees
GET    /api/employees?page=1&limit=10
GET    /api/employees/:id
PATCH  /api/employees/:id
DELETE /api/employees/:id
```

Acceptance criteria: Invalid input is rejected, unauthenticated writes return 401, deleted employees disappear from active listings, and pagination metadata is correct.

## Mock Round 2: Order and Inventory System

90 minutes · Medium–Hard

Requirements

- Create products with a stock quantity and price.
- Create an order containing multiple products.
- Reserve stock atomically.
- Prevent stock from becoming negative under concurrent requests.
- Cancel eligible orders and restore reserved stock.
- Reject duplicate requests using an idempotency key.

Required endpoints

```
POST /api/products
GET  /api/products/:id
POST /api/orders
GET  /api/orders/:id
POST /api/orders/:id/cancel
```

Acceptance criteria: Two concurrent orders cannot buy the same final unit; failed orders don't leave partially reserved inventory; repeated requests don't create duplicate orders.

## Mock Round 3: Redis Caching and Rate Limiting

60 minutes · Medium

Requirements

- Cache product-list responses in Redis for 60 seconds.
- Include search and pagination parameters in cache keys.
- Invalidate affected cache entries after product mutations.
- Limit login attempts to five requests per 10 seconds per IP.
- Return HTTP 429 and a meaningful `Retry-After` header.
- Demonstrate cache hits and misses in automated tests.

Acceptance criteria: Different queries don't share incorrect cached results, updates don't serve stale data indefinitely, and concurrent rate-limit checks are atomic.

## Mock Round 4: Background Job Processing

90 minutes · Medium–Hard

Requirements

- Accept a request to generate a report or send a notification.
- Return HTTP 202 with a job ID after successful queue submission.
- Process the job in a separate BullMQ worker.
- Track queued, running, completed and failed states.
- Retry transient failures with exponential backoff.
- Prevent duplicate side effects and expose job status.

Required endpoints

```
POST /api/jobs
GET  /api/jobs/:id
POST /api/jobs/:id/cancel
```

Acceptance criteria: Worker failures are recoverable, retries are bounded, and a repeated request with the same idempotency key does not trigger duplicate processing.

## Mock Round 5: Debug a Production ERP API

75 minutes · Medium–Hard

Scenario

An existing ERP backend has these bugs:

- A user can access another tenant's invoice.
- Two concurrent requests create duplicate sales orders.
- The invoice-list endpoint returns incorrect pagination totals.
- Redis returns outdated order information after an update.
- A failed email job is marked as successful.

Your task

1. Reproduce each bug with a test.
2. Identify its root cause.
3. Fix the implementation.
4. Add regression tests.
5. Explain the security and consistency trade-offs.

Acceptance criteria: All five defects are fixed without breaking existing functionality. Prioritize tenant isolation and financial-data correctness.

## 3. Your interactive practice tracker

### Practice progress

## 0/9

JavaScript fundamentals

Problems 1–10

Express API development

Problems 11–20

Advanced backend

Problems 21–30

Debugging and production

Problems 31–40

Mock Round 1 — Employee API

60 minutes

Mock Round 2 — Orders and inventory

90 minutes

Mock Round 3 — Redis

60 minutes

Mock Round 4 — Background jobs

90 minutes

Mock Round 5 — ERP debugging

75 minutes

&#x20; Copy progress checklist&#x20;

## 4. What should you practise first?

Given your MERN background and current work with Angular-based ERP applications, I'd prioritize the following sequence:

1. Employee Management API.
2. Order and Inventory System.
3. Redis Caching and Rate Limiting.
4. Background Jobs and Retries.
5. Production ERP Debugging.
6. JavaScript concurrency and promises.
7. CSV streaming and database performance.

Keep DSA preparation running alongside these projects. Machine coding does not replace arrays, strings, hash maps, stacks, queues, trees, sorting and common time-complexity questions.

Your first task: build Mock Round 1 from scratch in 60 minutes using Node.js, Express, MongoDB, JWT and Vitest/Supertest. Once it works, add tests for duplicate emails, invalid IDs, unauthorized requests, deleted records and pagination edge cases.

That is the kind of practice that turns a repository full of features into interview-ready engineering skill. 