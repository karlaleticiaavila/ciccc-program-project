import express from "express";
import {
  createEvidence,
  getEvidence,
  getEvidenceById,
  getEvidenceByMilestone,
  updateEvidence,
  deleteEvidence,
  getPublicEvidenceByMilestone
} from "../controllers/evidenceController.js";

import { authMiddleware } from "../middleware/authMiddleware.js";
import upload from "../middleware/upload.js";

const router = express.Router();

router.post("/", authMiddleware, upload.single("file"), createEvidence);

router.get("/", authMiddleware, getEvidence);

router.get(
  "/public/milestone/:milestoneId",
  getPublicEvidenceByMilestone
);

router.get(
  "/milestone/:milestoneId",
  authMiddleware, getEvidenceByMilestone
);

router.get("/:id", authMiddleware, getEvidenceById);

router.put("/:id", authMiddleware, updateEvidence);
router.delete("/:id", authMiddleware, deleteEvidence);

export default router;