import jwt from "jsonwebtoken";
import Admin from "../Model/admin.js";
import asyncHandler from "../Utils/asyncHandler.js";
import AppError from "../Utils/AppError.js";

const protectAdmin = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    throw new AppError("Authentication token is required", 401);
  }

  let decoded;
  try {
    decoded = jwt.verify(authHeader.slice("Bearer ".length), process.env.JWT_SECRET);
  } catch (error) {
    throw new AppError(
      error.name === "TokenExpiredError" ? "Token expired, please refresh" : "Invalid token",
      401
    );
  }

  const admin = await Admin.findById(decoded.id).select("-password");
  if (!admin) {
    throw new AppError("Admin not found", 401);
  }

  req.admin = admin;
  next();
});

export default protectAdmin;
