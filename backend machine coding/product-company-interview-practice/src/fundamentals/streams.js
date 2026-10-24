import { createReadStream, createWriteStream } from 'node:fs';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';

export async function processFile(inputPath, outputPath, transformChunk = (chunk) => chunk.toString().toUpperCase()) {
  const transform = new Transform({
    transform(chunk, _encoding, callback) {
      try { callback(null, transformChunk(chunk)); } catch (error) { callback(error); }
    },
  });
  await pipeline(createReadStream(inputPath), transform, createWriteStream(outputPath));
}
