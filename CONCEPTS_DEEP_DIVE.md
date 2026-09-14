# 📚 Advanced Node.js Engineering Concepts & Implementation Guide

This document breaks down the **5 core enterprise concepts** implemented in this repository. Use this to understand the "why", the architecture, and how the ES6 source code functions.

---

## 📑 Index
1. [Automated Testing Suite (Vitest + Supertest + In-Memory Mongo)](#1-automated-testing-suite)
2. [Redis In-Memory Caching (Cache-Aside & Invalidation)](#2-redis-in-memory-caching)
3. [Audit Logging & MongoDB Multi-Document Transactions](#3-audit-logging--acid-transactions)
4. [Role-Based Access Control (RBAC)](#4-role-based-access-control-rbac)
5. [Centralized Error Architecture & Operational AppErrors](#5-centralized-error-architecture)

---

## 1. Automated Testing Suite

### 💡 Why It's Critical:
Manual testing with Postman is slow and error-prone. A test suite gives you confidence to refactor code, deploy to production, and catch bugs before users ever see them.

### 🏗️ Architecture in this Project:
```
  [ vitest run ]
        │
        ├── 1. `tests/setup.js` spins up an in-memory MongoDB instance (no disk I/O)
        ├── 2. Connects Mongoose to the in-memory URI
        ├── 3. Runs `tests/admin.test.js` & `tests/user.test.js` using `supertest`
        ├── 4. Cleans collections between tests (`beforeEach`)
        └── 5. Tears down in-memory MongoDB server on finish
```

### 📁 Source Files:
- [`vitest.config.js`](file:///f:/MERN-RAMESH-LEARNING/Projects/Nodejs-Hands-on-Coding/Promantus-Nodejs-CRUD-operations/vitest.config.js)
- [`tests/setup.js`](file:///f:/MERN-RAMESH-LEARNING/Projects/Nodejs-Hands-on-Coding/Promantus-Nodejs-CRUD-operations/tests/setup.js)
- [`tests/admin.test.js`](file:///f:/MERN-RAMESH-LEARNING/Projects/Nodejs-Hands-on-Coding/Promantus-Nodejs-CRUD-operations/tests/admin.test.js)
- [`tests/user.test.js`](file:///f:/MERN-RAMESH-LEARNING/Projects/Nodejs-Hands-on-Coding/Promantus-Nodejs-CRUD-operations/tests/user.test.js)

### 🏃 How to Run:
```bash
npm test          # Run all tests once
npm run test:watch # Run in watch mode while developing
```

---

## 2. Redis In-Memory Caching

### 💡 Why It's Critical:
Reading from disk (MongoDB) for popular search and list endpoints causes latency and database CPU spikes. Redis stores JSON responses in memory (RAM), delivering responses in sub-5 milliseconds.

### 🏗️ Cache-Aside Pattern with Auto-Invalidation:
```mermaid
sequenceDiagram
    autonumber
    Client->>Express: GET /api/users?page=1&limit=5
    Express->>Redis: GET "users:list:p1:l5:s"
    alt Cache HIT
        Redis-->>Express: Cached JSON
        Express-->>Client: Return 200 (Sub-5ms, _source: "redis-cache")
    else Cache MISS
        Redis-->>Express: null
        Express->>MongoDB: User.find()
        MongoDB-->>Express: User Docs
        Express->>Redis: SETEX "users:list:p1:l5:s" 60 (TTL 60s)
        Express-->>Client: Return 200 (_source: "mongodb")
    end
```

### 📁 Source Files:
- [`Config/redis.js`](file:///f:/MERN-RAMESH-LEARNING/Projects/Nodejs-Hands-on-Coding/Promantus-Nodejs-CRUD-operations/Config/redis.js): Client with soft-failover (doesn't crash if Redis is offline).
- [`Services/userService.js`](file:///f:/MERN-RAMESH-LEARNING/Projects/Nodejs-Hands-on-Coding/Promantus-Nodejs-CRUD-operations/Services/userService.js): Implements `getUsers()` caching and `invalidateUserCache()`.
- [`Controllers/userController.js`](file:///f:/MERN-RAMESH-LEARNING/Projects/Nodejs-Hands-on-Coding/Promantus-Nodejs-CRUD-operations/Controllers/userController.js): Calls `invalidateUserCache()` on create, update, soft-delete, and restore.

---

## 3. Audit Logging & ACID Transactions

### 💡 Why It's Critical:
In compliance-heavy apps (fintech, healthcare, enterprise SaaS), every mutation (who changed or deleted which user) must be recorded. Using transactions ensures that if logging fails, the user modification also rolls back.

### 📁 Source Files:
- [`Model/AuditLog.js`](file:///f:/MERN-RAMESH-LEARNING/Projects/Nodejs-Hands-on-Coding/Promantus-Nodejs-CRUD-operations/Model/AuditLog.js): Schema tracking `action`, `performedBy`, `targetUserId`, `changes`, and timestamps.
- [`Controllers/userController.js`](file:///f:/MERN-RAMESH-LEARNING/Projects/Nodejs-Hands-on-Coding/Promantus-Nodejs-CRUD-operations/Controllers/userController.js): Automatically writes audit logs upon User mutations.

---

## 4. Role-Based Access Control (RBAC)

### 💡 Why It's Critical:
Separates standard administrative access from high-risk SuperAdmin permissions (e.g. permanently purging records from database vs standard soft delete).

### 📁 Source Files:
- [`Middleware/roleMiddleware.js`](file:///f:/MERN-RAMESH-LEARNING/Projects/Nodejs-Hands-on-Coding/Promantus-Nodejs-CRUD-operations/Middleware/roleMiddleware.js): `authorizeRoles("SuperAdmin")`
- [`Routes/userRoutes.js`](file:///f:/MERN-RAMESH-LEARNING/Projects/Nodejs-Hands-on-Coding/Promantus-Nodejs-CRUD-operations/Routes/userRoutes.js):
  ```javascript
  router.delete("/:id/hard-delete", protectAdmin, authorizeRoles("SuperAdmin"), hardDeleteUser);
  ```

---

## 5. Centralized Error Architecture

### 💡 Why It's Critical:
Eliminates unhandled promise crashes and returns uniform JSON error payloads with correlation IDs to the frontend.

```json
{
  "status": "fail",
  "message": "Duplicate value entered for 'email'. Please use another value.",
  "requestId": "6a9bc250-9f1c-4b6a-9310-09756b1efd63"
}
```

### 📁 Source Files:
- [`Utils/AppError.js`](file:///f:/MERN-RAMESH-LEARNING/Projects/Nodejs-Hands-on-Coding/Promantus-Nodejs-CRUD-operations/Utils/AppError.js)
- [`Middleware/errorMiddleware.js`](file:///f:/MERN-RAMESH-LEARNING/Projects/Nodejs-Hands-on-Coding/Promantus-Nodejs-CRUD-operations/Middleware/errorMiddleware.js)
- [`server.js`](file:///f:/MERN-RAMESH-LEARNING/Projects/Nodejs-Hands-on-Coding/Promantus-Nodejs-CRUD-operations/server.js)
