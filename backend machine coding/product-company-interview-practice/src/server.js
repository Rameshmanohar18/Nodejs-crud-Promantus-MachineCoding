import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import { requestId } from './production/safePatterns.js';

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));
app.use(requestId);
app.get('/health/live', (_req, res) => res.json({ status: 'ok' }));
app.get('/health/ready', (_req, res) => {
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({ status: ready ? 'ready' : 'not-ready', mongo: ready ? 'up' : 'down' });
});

const port = Number(process.env.PORT || 4000);
await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/interview_practice');
const server = app.listen(port, () => console.info(`Practice API listening on ${port}`));

async function shutdown() {
  await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
}
process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
