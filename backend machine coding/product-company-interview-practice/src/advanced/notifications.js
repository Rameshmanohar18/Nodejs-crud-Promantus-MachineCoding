export function createNotificationQueue(Queue, connection) {
  return new Queue('notifications', { connection, defaultJobOptions: {
    attempts: 5, backoff: { type: 'exponential', delay: 1000 },
    removeOnComplete: 1000, removeOnFail: 5000,
  } });
}

export async function enqueueNotification(queue, { idempotencyKey, recipient, template, data }) {
  if (!idempotencyKey) throw new TypeError('idempotencyKey is required');
  return queue.add('send-notification', { recipient, template, data }, { jobId: idempotencyKey });
}

export async function cancelJob(queue, id) {
  const job = await queue.getJob(id);
  if (!job) return false;
  return job.remove().then(() => true, () => false);
}
