# Product-company backend interview practice

A standalone Node.js practice project for all 40 exercises and five mock rounds from the supplied guide. It sits beside the original CRUD application and the earlier backend labs. Each numbered directory has a problem brief and points to the implementation in `src/`; focused reusable solutions for problems 1–10 live in `src/fundamentals/`.

## Start

Use Node.js 20+. Copy `.env.example` to `.env`, run `npm install`, start MongoDB, then run `npm start`. Run the included Node test-runner suite with `npm test`; protected-route tests also use Supertest. Redis-backed examples need Redis. Transaction examples need MongoDB configured as a replica set. Image, realtime and scheduled-job modules require their declared dependencies.

## Layout

- `level-1-js-node/01-...` through `10-...`: JavaScript and Node fundamentals.
- `level-2-express/11-...` through `20-...`: API, authentication, authorization, filtering and protection.
- `level-3-advanced/21-...` through `30-...`: URL analytics, queues, CSV, media, transactions, realtime, tenancy and caching.
- `level-4-production/31-...` through `40-...`: corrected production patterns and regression exercises.
- `mock-rounds/round-1-...` through `round-5-...`: complete interview specifications and the relevant solution entry points.
- `src/`: implementation modules grouped by domain; don't duplicate shared code between exercises.

The mock rounds are executable practice briefs, not claims that an individual employer asked these questions verbatim. Financial and tenant-safety examples use database-level constraints/transactions where configured; transaction-based examples require MongoDB replica-set support.

## Code conventions

- Keep HTTP handlers thin; move domain rules into reusable functions/services.
- Validate input at the boundary, allowlist sort fields, and normalize values before persistence.
- Use integer cents for money and stable cursor tuples for concurrent pagination.
- Put uniqueness/idempotency guarantees in database indexes and make multi-document stock changes transactional.
- Stream large files with backpressure; do not collect entire exports in memory.
- Use structured errors, request IDs, bounded retries/timeouts, and graceful resource shutdown.

The solutions are focused reference modules rather than one monolithic deployed ERP. Compose them into the route/model layer required by each round, and supply real secrets and infrastructure before running service-backed examples.
