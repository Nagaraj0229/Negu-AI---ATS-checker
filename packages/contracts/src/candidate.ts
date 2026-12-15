import { z } from "zod";

export const FactCategorySchema = z.enum(["PERSONAL", "CONTACT", "SUMMARY", "EXPERIENCE", "SKILL",
  "EDUCATION", "PROJECT", "CERTIFICATION", "ACHIEVEMENT", "LANGUAGE", "LINK", "SECTION"]);
export const FactStatusSchema = z.enum(["UNVERIFIED", "USER_CONFIRMED", "USER_CORRECTED", "REJECTED"]);
export const FactInputSchema = z.object({
  category: FactCategorySchema,
  value: z.string().trim().min(1).max(4000),
  details: z.record(z.string(), z.string().max(4000)).default({}),
}).strict();
export const FactUpdateSchema = FactInputSchema.partial().strict();
export const ProfileUpdateSchema = z.object({ displayName: z.string().trim().max(160).nullable() }).strict();
export const VersionInputSchema = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(1000).default(""),
  text: z.string().max(2_000_000),
  factIds: z.array(z.string().min(1).max(100)).max(2000).default([]),
}).strict();
export const RestoreInputSchema = z.object({
  title: z.string().trim().min(1).max(160), description: z.string().trim().max(1000).default(""),
}).strict();
export const ActiveVersionSchema = z.object({ versionId: z.string().min(1).max(100) }).strict();
export type FactCategory = z.infer<typeof FactCategorySchema>;
export type FactStatus = z.infer<typeof FactStatusSchema>;
export type FactInput = z.infer<typeof FactInputSchema>;
export type VersionInput = z.infer<typeof VersionInputSchema>;
export type SnapshotFact = { id: string; category: FactCategory; value: string; details: Record<string,string>; status: FactStatus };
export type VersionContent = { text: string; facts: SnapshotFact[]; extractionId: string | null };
