import { setTimeout as sleep } from 'node:timers/promises';

export function debounce(fn, delay) {
  let timer;
  function wrapped(...args) {
    clearTimeout(timer);
    const self = this;
    timer = setTimeout(() => fn.apply(self, args), delay);
  }
  wrapped.cancel = () => clearTimeout(timer);
  wrapped.flush = (...args) => { clearTimeout(timer); return fn(...args); };
  return wrapped;
}

export function throttle(fn, interval) {
  let last = -Infinity;
  let timer;
  let trailing;
  return function (...args) {
    const now = Date.now();
    const remaining = interval - (now - last);
    if (remaining <= 0) {
      clearTimeout(timer); timer = undefined; last = now;
      return fn.apply(this, args);
    }
    trailing = [this, args];
    if (!timer) timer = setTimeout(() => {
      timer = undefined; last = Date.now();
      const [self, values] = trailing; trailing = undefined;
      fn.apply(self, values);
    }, remaining);
  };
}

export function promiseAll(iterable) {
  return new Promise((resolve, reject) => {
    const values = Array.from(iterable);
    if (values.length === 0) return resolve([]);
    let remaining = values.length;
    values.forEach((value, index) => Promise.resolve(value).then((result) => {
      values[index] = result;
      if (--remaining === 0) resolve(values);
    }, reject));
  });
}

export async function retry(operation, { attempts = 3, delay = 100, factor = 2, signal } = {}) {
  if (!Number.isInteger(attempts) || attempts < 1) throw new RangeError('attempts must be >= 1');
  let error;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    if (signal?.aborted) throw signal.reason ?? new Error('Aborted');
    try { return await operation({ attempt: attempt + 1, signal }); }
    catch (caught) {
      error = caught;
      if (attempt + 1 < attempts) await sleep(delay * factor ** attempt, undefined, { signal });
    }
  }
  throw error;
}

export async function runWithConcurrency(tasks, limit) {
  if (!Number.isInteger(limit) || limit < 1) throw new RangeError('limit must be a positive integer');
  const results = new Array(tasks.length);
  let next = 0;
  async function worker() {
    while (true) {
      const index = next++;
      if (index >= tasks.length) return;
      results[index] = await tasks[index]();
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, worker));
  return results;
}

export class PriorityScheduler {
  #queue = [];
  #sequence = 0;
  #running = 0;
  constructor(concurrency = 1) {
    if (!Number.isInteger(concurrency) || concurrency < 1) throw new RangeError('concurrency must be >= 1');
    this.concurrency = concurrency;
  }
  add(task, priority = 0) {
    return new Promise((resolve, reject) => {
      this.#queue.push({ task, priority, sequence: this.#sequence++, resolve, reject });
      this.#queue.sort((a, b) => b.priority - a.priority || a.sequence - b.sequence);
      this.#drain();
    });
  }
  #drain() {
    while (this.#running < this.concurrency && this.#queue.length) {
      const item = this.#queue.shift(); this.#running += 1;
      Promise.resolve().then(item.task).then(item.resolve, item.reject).finally(() => {
        this.#running -= 1; this.#drain();
      });
    }
  }
}
