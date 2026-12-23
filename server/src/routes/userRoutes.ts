import express from "express";
import { requireOAuthBridge } from "../middleware/oauthBridge.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import {
  getUsers,
  syncGoogleUser,
  syncAppleUser,
  registerWithEmail,
  loginWithEmail,
} from "../controllers/userControllers.js";

const router = express.Router();


router.post("/sync", requireOAuthBridge, syncGoogleUser);

router.post("/sync-apple", requireOAuthBridge, syncAppleUser);

router.post("/register", registerWithEmail);

router.post("/login", loginWithEmail);

router.get("/", authMiddleware, getUsers);

export default router;