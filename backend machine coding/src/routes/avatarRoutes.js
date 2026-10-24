import { Router } from "express";
import User from "../models/User.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeRole } from "../middleware/authorizeRole.js";
import { uploadAvatar } from "../middleware/uploadAvatar.js";
import { processAvatar } from "../services/imageService.js";
import { invalidateUserLists } from "../services/userCache.js";

const router = Router();
router.post("/:id", authenticate, authorizeRole("Admin", "SuperAdmin"), uploadAvatar.single("avatar"), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: "Avatar image is required" });
    const images = await processAvatar(req.file.buffer);
    const user = await User.findOneAndUpdate(
      { _id: req.params.id, isDeleted: false },
      { $set: { avatar: images.avatar } },
      { new: true }
    );
    if (!user) return res.status(404).json({ message: "User not found" });
    await invalidateUserLists();
    res.status(200).json(images);
  } catch (error) { next(error); }
});
export default router;
