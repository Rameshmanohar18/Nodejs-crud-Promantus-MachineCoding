import { fileTypeFromBuffer } from "file-type";
import sharp from "sharp";
import path from "node:path";
import { mkdir } from "node:fs/promises";
import { randomUUID } from "node:crypto";

const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

export const processAvatar = async (buffer) => {
  const detected = await fileTypeFromBuffer(buffer);
  if (!detected || !allowedTypes.has(detected.mime)) {
    const error = new Error("Upload a valid JPEG, PNG, or WebP image");
    error.statusCode = 400;
    throw error;
  }
  const outputDir = path.resolve(process.env.UPLOAD_DIR || "uploads", "avatars");
  await mkdir(outputDir, { recursive: true });
  const base = randomUUID();
  const avatarName = `${base}-avatar.webp`;
  const fullName = `${base}-full.webp`;
  await Promise.all([
    sharp(buffer, { limitInputPixels: 40_000_000 }).rotate().resize(150, 150, { fit: "cover", withoutEnlargement: true }).webp({ quality: 75 }).toFile(path.join(outputDir, avatarName)),
    sharp(buffer, { limitInputPixels: 40_000_000 }).rotate().resize(800, 800, { fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toFile(path.join(outputDir, fullName)),
  ]);
  return { avatar: `/uploads/avatars/${avatarName}`, full: `/uploads/avatars/${fullName}` };
};
