# 🚀 Node.js Backend Mastery: Hands-on Upskilling Tasks

Welcome! This guide contains **5 real-world hands-on engineering challenges** designed specifically around this repository. Completing these challenges will bridge the gap between building basic CRUD apps and engineering high-scale, production-ready Node.js backends.

---

## 📋 Table of Challenges

1. [Challenge 1: Automated Integration Testing Suite (Supertest & Vitest)](#-challenge-1-automated-integration-testing-suite)
2. [Challenge 2: In-Memory Redis Caching (Cache-Aside Pattern)](#-challenge-2-in-memory-redis-caching)
3. [Challenge 3: Role-Based Access Control (RBAC) & SuperAdmin Hierarchy](#-challenge-3-role-based-access-control-rbac)
4. [Challenge 4: MongoDB Multi-Document ACID Transactions & Audit Logging](#-challenge-4-mongodb-acid-transactions--audit-logging)
5. [Challenge 5: Asynchronous Background Job Worker (BullMQ + Redis)](#-challenge-5-asynchronous-background-job-worker)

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
   router.delete("/:id/hard-delete", protectAdmin, authorizeRoles("SuperAdmin"), purgeUser);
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

   const auditLogSchema = new mongoose.Schema({
     action: { type: String, required: true }, // "USER_CREATED", "USER_DELETED", etc.
     performedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", required: true },
     targetUser: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
     metadata: { type: Object },
   }, { timestamps: true });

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
       { session, new: true }
     );
     if (!user) throw new AppError("User not found", 404);

     await AuditLog.create([{
       action: "USER_DELETED",
       performedBy: req.admin._id,
       targetUser: user._id,
     }], { session });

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

   export const emailQueue = new Queue("emailQueue", { connection: redisConnection });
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

   const emailWorker = new Worker("emailQueue", async (job) => {
     console.log(`Processing email job for ${job.data.email}`);
     // Simulate / execute sending email via Nodemailer
   }, { connection: redisConnection });
   ```

---

## 🏆 Checklist for Completion

- [ ] **Challenge 1:** Integration tests setup and passing with `npm test`.
- [ ] **Challenge 2:** Redis caching active for `GET /api/users` with cache invalidation on mutations.
- [ ] **Challenge 3:** SuperAdmin RBAC middleware guarding critical endpoints.
- [ ] **Challenge 4:** MongoDB transaction writing AuditLog records on user mutations.
- [ ] **Challenge 5:** BullMQ background worker offloading email jobs.

Completing these tasks will place your backend engineering skill well above standard CRUD development!
