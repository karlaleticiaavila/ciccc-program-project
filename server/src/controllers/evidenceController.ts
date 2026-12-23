import { Response } from "express";
import type { AuthenticatedRequest } from "../middleware/authMiddleware.js";
import { isValidObjectId } from "mongoose";
import { Readable } from "stream";
import Evidence from "../models/Evidence.js";
import cloudinary from "../config/cloudinary.js";
import Milestone from "../models/Milestone.js";

function validUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try { return ["https:", "http:"].includes(new URL(value).protocol); }
  catch { return false; }
}

async function ownedEvidence(req: AuthenticatedRequest) {
  if (!req.user || !isValidObjectId(req.params.id)) return null;
  const evidence = await Evidence.findById(req.params.id);
  if (!evidence || !await Milestone.exists({ _id: evidence.milestoneId, userId: req.user.userId })) return null;
  return evidence;
}

export const createEvidence = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  let uploaded: { publicId: string; resourceType: "image" | "video" | "raw" } | undefined;
  try {
    const { title, type, url, description, milestoneId } = req.body;
    if (!req.user || typeof milestoneId !== "string" || !isValidObjectId(milestoneId) ||
        !await Milestone.exists({ _id: milestoneId, userId: req.user.userId })) {
      res.status(404).json({ message: "Milestone not found" });
      return;
    }
    if (typeof title !== "string" || !title.trim() ||
        !["image", "certificate", "link", "github", "video", "document"].includes(type) ||
        (description !== undefined && typeof description !== "string") ||
        (!req.file && !validUrl(url))) {
      res.status(400).json({ message: "Invalid evidence data" });
      return;
    }

    let finalUrl = url;
    let publicId: string | undefined;
    let resourceType: "image" | "video" | "raw" | undefined;
    let format: string | undefined;
    let originalFilename: string | undefined;
    let bytes: number | undefined;
    let mimeType: string | undefined;

    if (req.file) {
      const uploadResult = await new Promise<any>((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          {
            folder: "who-are-you-becoming/evidence",
            resource_type: "auto",
          },
          (error, result) => {
            if (error) {
              reject(error);
              return;
            }

            resolve(result);
          }
        );

        Readable.from(req.file!.buffer).pipe(uploadStream);
      });

      finalUrl = uploadResult.secure_url;
      publicId = uploadResult.public_id;
      resourceType = uploadResult.resource_type;
      if (publicId && resourceType) uploaded = { publicId, resourceType };
      format = uploadResult.format;
      originalFilename =
        uploadResult.original_filename || req.file.originalname;
      bytes = uploadResult.bytes;
      mimeType = req.file.mimetype;
    }

    if (!finalUrl) {
      res.status(400).json({
        message: "Evidence requires either a URL or a file",
      });
      return;
    }

    const evidence = await Evidence.create({
      title,
      type,
      url: finalUrl,
      description,
      milestoneId,
      publicId,
      resourceType,
      format,
      originalFilename,
      bytes,
      mimeType,
    });

    uploaded = undefined;
    res.status(201).json({
      message: "Evidence created successfully",
      evidence,
    });
  } catch (error) {
    if (uploaded) {
      try { await cloudinary.uploader.destroy(uploaded.publicId, { resource_type: uploaded.resourceType }); }
      catch { console.error("Evidence upload cleanup failed"); }
    }
    console.error("Error creating evidence");

    res.status(500).json({
      message: "Error creating evidence",
    });
  }
};
export const getEvidence = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const owned = await Milestone.find({ userId: req.user!.userId }).select("_id");
    const evidence = await Evidence.find({ milestoneId: { $in: owned.map(item => item._id) } });

    res.status(200).json(evidence);
  } catch (error) {
    res.status(500).json({
      message: "Error getting evidence",
    });
  }
};


export const getEvidenceById = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const evidence = await ownedEvidence(req);

    if (!evidence) {
      res.status(404).json({
        message: "Evidence not found",
      });
      return;
    }

    res.status(200).json(evidence);
  } catch (error) {
    res.status(500).json({
      message: "Error getting evidence",
    });
  }
};

export const updateEvidence = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const existing = await ownedEvidence(req);
    if (!existing) {
      res.status(404).json({ message: "Evidence not found" });
      return;
    }
    const updates: Record<string, string> = {};
    for (const key of ["title", "description", "url", "type"]) {
      const value = req.body[key];
      if (value === undefined) continue;
      if (typeof value !== "string" || (key === "url" && (!validUrl(value) || existing.publicId)) ||
          (key === "type" && !["image", "certificate", "link", "github", "video", "document"].includes(value))) {
        res.status(400).json({ message: "Invalid evidence update" });
        return;
      }
      updates[key] = value;
    }
    const evidence = await Evidence.findOneAndUpdate(
      { _id: existing._id, milestoneId: existing.milestoneId }, { $set: updates },
      { new: true, runValidators: true }
    );

    if (!evidence) {
      res.status(404).json({
        message: "Evidence not found",
      });
      return;
    }

    res.status(200).json({
      message: "Evidence updated successfully",
      evidence,
    });
  } catch (error) {
    res.status(500).json({
      message: "Error updating evidence",
    });
  }
};
export const deleteEvidence = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const evidence = await ownedEvidence(req);

    if (!evidence) {
      res.status(404).json({
        message: "Evidence not found",
      });
      return;
    }

    if (evidence.publicId && evidence.resourceType) {
      await cloudinary.uploader.destroy(evidence.publicId, {
        resource_type: evidence.resourceType,
      });
    }

    await Evidence.findByIdAndDelete(req.params.id);

    res.status(200).json({
      message: "Evidence deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting evidence:", error);

    res.status(500).json({
      message: "Error deleting evidence",
    });
  }
};
export const getEvidenceByMilestone = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.user || !await Milestone.exists({ _id: req.params.milestoneId, userId: req.user.userId })) {
      res.status(404).json({ message: "Milestone not found" });
      return;
    }
    const evidence = await Evidence.find({ milestoneId: req.params.milestoneId });

    res.status(200).json(evidence);
  } catch (error) {
    res.status(500).json({
      message: "Error fetching evidence by milestone",
    });
  }
};

export const getPublicEvidenceByMilestone = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const milestone = await Milestone.findOne({
      _id: req.params.milestoneId,
      isPublic: true,
    });

    if (!milestone) {
      res.status(404).json({
        message: "Public milestone not found",
      });
      return;
    }

    const evidence = await Evidence.find({
      milestoneId: milestone._id,
    });

    res.status(200).json(evidence);
  } catch (error) {
    console.error(
      "Error fetching public evidence:",
      error
    );

    res.status(500).json({
      message: "Error fetching public evidence",
    });
  }
};