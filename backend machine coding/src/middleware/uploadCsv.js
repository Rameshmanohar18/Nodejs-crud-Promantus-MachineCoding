import multer from "multer";
import path from "node:path";
import os from "node:os";
import { randomUUID } from "node:crypto";

export const uploadCsv = multer({
  storage: multer.diskStorage({
    destination: os.tmpdir(),
    filename: (_req, file, callback) => callback(null, `${randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: 50 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (path.extname(file.originalname).toLowerCase() !== ".csv") {
      const error = new Error("Only .csv files are accepted");
      error.statusCode = 400;
      return callback(error);
    }
    callback(null, true);
  },
});
