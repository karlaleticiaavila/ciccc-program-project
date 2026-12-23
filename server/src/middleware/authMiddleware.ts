import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { isValidObjectId } from "mongoose";
import User from "../models/User.js";

export interface AuthenticatedRequest extends Request {
  user?: { userId: string; role: "user" | "mentor" | "recruiter" };
}

export const authMiddleware = async (
  req: AuthenticatedRequest, res: Response, next: NextFunction
): Promise<void> => {
  try {
    const secret = process.env.JWT_SECRET;
    const header = req.headers.authorization;
    if (!secret || !header?.startsWith("Bearer ")) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }
    const decoded = jwt.verify(header.slice(7), secret, { algorithms: ["HS256"] });
    if (typeof decoded === "string" || typeof decoded.userId !== "string" ||
        !isValidObjectId(decoded.userId)) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }
    const user = await User.findById(decoded.userId).select("role");
    if (!user) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }
    req.user = { userId: user.id, role: user.role };
    next();
  } catch {
    res.status(401).json({ message: "Unauthorized" });
  }
};

export const requireMentor = (
  req: AuthenticatedRequest, res: Response, next: NextFunction
): void => {
  if (req.user?.role !== "mentor") {
    res.status(403).json({ message: "Mentor access required" });
    return;
  }
  next();
};
