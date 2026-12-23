export type EvidenceType = "image" | "certificate" | "link" | "github" | "video" | "document";

export interface Evidence {
  _id: string;
  title: string;
  type: EvidenceType;
  url: string;
  description?: string;
  milestoneId: string;
  resourceType?: string;
}
