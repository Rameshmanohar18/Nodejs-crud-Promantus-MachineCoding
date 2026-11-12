import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import Admin from "../models/Admin.js";

export const attachSocketServer = (httpServer) => {
  const io = new Server(httpServer, { cors: { origin: process.env.WEB_ORIGIN?.split(",") || [], credentials: true } });
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error("Authentication required"));
      const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
      const actor = await Admin.findById(payload.sub).select("role").lean();
      if (!actor || !["Admin", "SuperAdmin"].includes(actor.role)) return next(new Error("Admin access required"));
      socket.data.actor = { id: String(payload.sub), role: a  ctor.role };
      next();
    } catch {
      next(new Error("Invalid authentication token"));
    }
  });
  io.on("connection", (socket) => socket.join("admin-room"));
  return io;
};

export const emitAdminEvent = (io, event, payload) => io?.to("admin-room").emit(event, payload);
