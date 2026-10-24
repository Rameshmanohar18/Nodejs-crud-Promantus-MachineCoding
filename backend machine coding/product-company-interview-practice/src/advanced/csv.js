import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';

export function batchTransform({ batchSize = 1000, validate, insertMany }) {
  let batch = [];
  return new Transform({ objectMode: true, transform(row, _encoding, callback) {
    batch.push(row);
    if (batch.length < batchSize) return callback();
    const current = batch; batch = [];
    Promise.resolve(insertMany(current.filter(validate))).then(() => callback(), callback);
  }, flush(callback) {
    Promise.resolve(insertMany(batch.filter(validate))).then(() => callback(), callback);
  } });
}

export async function importRows(readable, parser, batcher, sink) {
  await pipeline(readable, parser, batcher, sink);
}

export function csvEscape(value) {
  const text = value == null ? '' : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function toCsvRow(document, columns) {
  return `${columns.map((column) => csvEscape(document[column])).join(',')}\r\n`;
}
