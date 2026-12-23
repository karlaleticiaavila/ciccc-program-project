import { Router } from "express";
import {
  createFeedback,
  getFeedbackByMilestone,
} from "../controllers/feedbackController.js";
import { authMiddleware, requireMentor } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/:milestoneId", getFeedbackByMilestone);

router.post("/", authMiddleware, requireMentor, createFeedback);

export default router;