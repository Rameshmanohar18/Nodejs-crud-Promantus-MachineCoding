# 01 — Integration testing

Vitest and Supertest exercise the in-process Express application against a one-node MongoDB replica set in memory. The replica set is important because later labs use transactions. Tests cover auth failure, create/list/search/soft-delete, RBAC, login failures, and refresh-token rotation.

Run `npm test` from `backend machine coding`. The suite seeds a SuperAdmin directly in its isolated test database; the app has no public admin-registration endpoint. `NODE_ENV=test` bypasses the Redis login limiter and email enqueue so core API tests do not require external services.
