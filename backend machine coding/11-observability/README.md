# 11 — Logs, correlation IDs, and health probes

Every response has an `x-request-id`; accepted client IDs are length/character checked and otherwise replaced with a UUID. Winston emits structured JSON to the console and rotates application/error logs. `GET /health/live` reports process liveness; `/health/ready` checks MongoDB and Redis and returns 503 if either is unavailable.

Code: `src/observability/`, `src/routes/healthRoutes.js`, and middleware ordering in `src/app.js`.
