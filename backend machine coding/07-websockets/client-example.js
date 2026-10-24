import "dotenv/config";
import { io } from "socket.io-client";

if (!process.env.ACCESS_TOKEN) throw new Error("Set ACCESS_TOKEN to an Admin/SuperAdmin JWT");
const socket = io(process.env.API_URL || "http://localhost:3001", {
  auth: { token: process.env.ACCESS_TOKEN },
  reconnection: true,
});

socket.on("connect", () => console.info("Connected", socket.id));
socket.on("connect_error", (error) => console.error("Connection rejected:", error.message));
socket.on("user:created", (data) => console.info("User created:", data));
socket.on("user:status_changed", (data) => console.info("User changed:", data));
socket.on("system:metrics", (data) => console.info("System metrics:", data));

const stop = () => socket.close();
process.once("SIGINT", stop);
process.once("SIGTERM", stop);
