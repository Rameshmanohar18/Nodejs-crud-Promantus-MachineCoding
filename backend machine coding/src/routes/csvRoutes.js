import { Router } from "express";
import { uploadCsv } from "../middleware/uploadCsv.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeRole } from "../middleware/authorizeRole.js";
import { exportUsersCsv, importUsersCsv } from "../services/csvService.js";

const router = Router();
router.use(authenticate, authorizeRole("Admin", "SuperAdmin"));
router.post("/import", uploadCsv.single("file"), async (req, res, next) => {
  if (!req.file) return res.status(400).json({ message: "CSV file is required in field 'file'" });
  try {
    res.status(200).json(await importUsersCsv(req.file.path));
  } catch (error) {
    next(error);
  }
});
router.get("/export", async (_req, res, next) => {
  try { await exportUsersCsv(res); } catch (error) { next(error); }
});
export default router;
