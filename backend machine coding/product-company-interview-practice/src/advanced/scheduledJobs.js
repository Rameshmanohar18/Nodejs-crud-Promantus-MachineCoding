import cron from 'node-cron';

export function scheduleCleanup({ expireSessions, createDailyReport, logger = console }) {
  const cleanup = cron.schedule('*/15 * * * *', async () => {
    try { await expireSessions(); } catch (error) { logger.error('Session cleanup failed', error); }
  }, { noOverlap: true });
  const report = cron.schedule('0 2 * * *', async () => {
    try { await createDailyReport(); } catch (error) { logger.error('Daily report failed', error); }
  }, { noOverlap: true });
  return { stop: () => { cleanup.stop(); report.stop(); } };
}
