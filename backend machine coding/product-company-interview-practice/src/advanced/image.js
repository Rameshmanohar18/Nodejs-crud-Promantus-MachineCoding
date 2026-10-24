import sharp from 'sharp';

export async function processImage(buffer, outputDirectory, id) {
  const metadata = await sharp(buffer, { limitInputPixels: 40_000_000 }).metadata();
  if (!['jpeg', 'png', 'webp'].includes(metadata.format)) throw Object.assign(new Error('Unsupported image type'), { status: 415 });
  const output = `${outputDirectory}/${id}.webp`;
  await sharp(buffer).rotate().resize({ width: 1200, height: 1200, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toFile(output);
  return { path: output, format: 'webp', width: metadata.width, height: metadata.height };
}
