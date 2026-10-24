import jwt from "jsonwebtoken";
import Admin from "../models/Admin.js";

export const authenticate = async (req, res, next) => {
  let payload;
  try {
    const [scheme, token] = (req.get("authorization") || "").split(" ");
    if (scheme !== "Bearer" || !token) return res.status(401).json({ message: "Authentication required" });
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
  } catch (error) {
    return res.status(401).json({ message: error.name === "TokenExpiredError" ? "Token expired" : "Invalid token" });
  }
  try {
    const actor = await Admin.findById(payload.sub).select("name email role").lean();
    if (!actor) return res.status(401).json({ message: "Account no longer exists" });
    req.actor = actor;
    next();
  } catch (error) {
    next(error);
  }
};
