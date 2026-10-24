# 05 — Background email jobs

Creating a user queues a welcome email with retries and exponential backoff. Run `npm run worker:email` as a separate process. Configure SMTP in `.env`; local development can use a mail catcher such as Mailpit. Queue failure is logged while the already-created user response remains successful.

Code: `src/queues/emailQueue.js` and `src/workers/emailWorker.js`.
