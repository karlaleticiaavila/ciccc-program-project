import "dotenv/config";

import express, { Request, Response, NextFunction } from "express";
import multer from "multer";
import cors from "cors";
import http from "http";
import { Server } from "socket.io";

import { connectDB } from "./config/database.js";
import userRoutes from "./routes/userRoutes.js";
import milestoneRoutes from "./routes/milestoneRoutes.js";
import evidenceRoutes from "./routes/evidenceRoutes.js";
import feedbackRoutes from "./routes/feedbackRoutes.js";

const app = express();
const server = http.createServer(app);

const CLIENT_URL =
  process.env.CLIENT_URL || "http://localhost:3000";

export const io = new Server(server, {
  cors: {
    origin: CLIENT_URL,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    credentials: true,
  },
});

app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
  })
);

app.use(express.json());

app.use("/api/users", userRoutes);
app.use("/api/milestones", milestoneRoutes);
app.use("/api/evidence", evidenceRoutes);
app.use("/api/feedback", feedbackRoutes);

app.use((error: unknown, _req: Request, res: Response, next: NextFunction) => {
  if (res.headersSent) return next(error);
  if (error instanceof multer.MulterError) {
    return res.status(error.code === "LIMIT_FILE_SIZE" ? 413 : 400).json({ message: "Invalid upload" });
  }
  if (error instanceof Error && error.message.startsWith("Unsupported file type")) {
    return res.status(400).json({ message: "Unsupported file type" });
  }
  return res.status(500).json({ message: "Unexpected server error" });
});

app.get("/", (_req: Request, res: Response) => {
  res.send("Who Are You Becoming API 🚀");
});

io.on("connection", (socket) => {
  console.log(`User connected: ${socket.id}`);

  socket.on("disconnect", () => {
    console.log(`User disconnected: ${socket.id}`);
  });
});

const PORT = process.env.PORT || 5000;

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error("JWT_SECRET must be at least 32 characters");
}
await connectDB();
server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});