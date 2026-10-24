import { randomUUID } from "node:crypto";
import { logger } from "./logger.js";

export const requestIdMiddleware = (req, res, next) => {
  const supplied = req.get("x-request-id");
  req.id = supplied && /^[\w.-]{1,100}$/.test(supplied) ? supplied : randomUUID();
  req.log = logger.child({ requestId: req.id });
  res.setHeader("x-request-id", req.id);
  next();
};
