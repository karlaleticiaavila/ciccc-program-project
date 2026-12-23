import { Request, Response, NextFunction } from "express";
import { createHash, timingSafeEqual } from "node:crypto";

export function requireOAuthBridge(req: Request, res: Response, next: NextFunction): void {
  const secret = process.env.OAUTH_SYNC_SECRET;
  const provided = req.get("x-oauth-sync-secret");
  if (!secret || secret.length < 32 || !provided ||
      !timingSafeEqual(createHash("sha256").update(secret).digest(),
                       createHash("sha256").update(provided).digest())) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }
  next();
}
