import { Router } from "express";
import Joi from "joi";
import bcrypt from "bcryptjs";
import Admin from "../models/Admin.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeRole } from "../middleware/authorizeRole.js";

const router = Router();
const createAdminSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),
  email: Joi.string().trim().lowercase().email({ tlds: { allow: false } }).required(),
  password: Joi.string().min(12).max(128).required(),
});
router.use(authenticate, authorizeRole("SuperAdmin"));

router.post("/", async (req, res, next) => {
  try {
    const { error, value } = createAdminSchema.validate(req.body, { abortEarly: false, stripUnknown: true });
    if (error) return res.status(400).json({ message: error.details.map((item) => item.message).join("; ") });
    const { password, ...profile } = value;
    const admin = await Admin.create({
      ...profile,
      passwordHash: await bcrypt.hash(password, 12),
      role: "Admin",
    });
    res.status(201).json({ id: admin.id, name: admin.name, email: admin.email, role: admin.role });
  } catch (error) { next(error); }
});

router.patch("/:id/promote", async (req, res, next) => {
  try {
    const admin = await Admin.findOneAndUpdate(
      { _id: req.params.id, role: "Admin" },
      { $set: { role: "SuperAdmin" } },
      { new: true, runValidators: true, projection: { passwordHash: 0 } }
    );
    if (!admin) return res.status(404).json({ message: "Admin not found or already promoted" });
    res.json({ id: admin.id, name: admin.name, email: admin.email, role: admin.role });
  } catch (error) { next(error); }
});

export default router;
