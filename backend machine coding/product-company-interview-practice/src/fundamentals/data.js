import { EventEmitter as NodeEventEmitter } from 'node:events';

export class TTLCache {
  #entries = new Map();
  set(key, value, ttlMs) {
    if (ttlMs <= 0) { this.#entries.delete(key); return this; }
    this.#entries.set(key, { value, expiresAt: Date.now() + ttlMs }); return this;
  }
  get(key) {
    const entry = this.#entries.get(key);
    if (!entry) return undefined;
    if (entry.expiresAt <= Date.now()) { this.#entries.delete(key); return undefined; }
    return entry.value;
  }
  has(key) {
    const entry = this.#entries.get(key);
    if (!entry) return false;
    if (entry.expiresAt <= Date.now()) { this.#entries.delete(key); return false; }
    return true;
  }
  delete(key) { return this.#entries.delete(key); }
  clear() { this.#entries.clear(); }
  get size() { this.#prune(); return this.#entries.size; }
  #prune() { for (const [key, item] of this.#entries) if (item.expiresAt <= Date.now()) this.#entries.delete(key); }
}

export class EventEmitter extends NodeEventEmitter {
  emit(event, ...args) { return super.emit(event, ...args); }
  subscribe(event, listener) {
    this.on(event, listener);
    return () => this.off(event, listener);
  }
}

export function deepClone(value, seen = new WeakMap()) {
  if (value === null || typeof value !== 'object') return value;
  if (seen.has(value)) return seen.get(value);
  if (value instanceof Date) return new Date(value);
  if (value instanceof RegExp) return new RegExp(value.source, value.flags);
  if (value instanceof WeakMap || value instanceof WeakSet || value instanceof Promise)
    throw new TypeError(`Cannot clone ${value.constructor.name}`);
  if (value instanceof Map) {
    const copy = new Map(); seen.set(value, copy);
    for (const [key, item] of value) copy.set(deepClone(key, seen), deepClone(item, seen));
    return copy;
  }
  if (value instanceof Set) {
    const copy = new Set(); seen.set(value, copy);
    for (const item of value) copy.add(deepClone(item, seen));
    return copy;
  }
  if (ArrayBuffer.isView(value)) {
    if (value instanceof DataView) return new DataView(value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength));
    return new value.constructor(value);
  }
  if (value instanceof ArrayBuffer) return value.slice(0);
  const copy = Array.isArray(value) ? [] : Object.create(Object.getPrototypeOf(value));
  seen.set(value, copy);
  for (const key of Reflect.ownKeys(value)) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if ('value' in descriptor) descriptor.value = deepClone(descriptor.value, seen);
    Object.defineProperty(copy, key, descriptor);
  }
  return copy;
}
