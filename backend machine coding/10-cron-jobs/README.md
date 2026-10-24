# 10 — Scheduled jobs

Schedules include nightly 30-day soft-delete cleanup, hourly first-page cache warm-up, and a weekly signup/admin summary. Times use `CRON_TIMEZONE` (UTC by default); schedules stop during graceful shutdown.

Code: `src/jobs/cronJobs.js` and lifecycle integration in `src/server.js`.
