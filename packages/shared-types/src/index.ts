import { z } from "zod";

export const projectStatuses = ["active", "paused", "archived"] as const;
export const artifactTypes = [
  "character_sheet",
  "prompt",
  "palette",
  "script",
  "audio",
  "video",
  "image",
  "manifest"
] as const;
export const jobStatuses = [
  "queued",
  "running",
  "succeeded",
  "failed",
  "dead_letter"
] as const;
export const platforms = ["tiktok", "reels", "shorts", "facebook", "line"] as const;

export const ProjectSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().min(1).max(100),
  name: z.string().min(1).max(200),
  status: z.enum(projectStatuses),
  config: z.record(z.unknown()).default({})
});

export const ArtifactSchema = z.object({
  id: z.string().uuid().optional(),
  project_id: z.string().uuid(),
  artifact_type: z.enum(artifactTypes),
  key: z.string().min(1).max(500),
  version: z.number().int().positive().optional(),
  sha256: z.string().regex(/^[a-f0-9]{64}$/i),
  storage_url: z.string().url().refine(
    (value) => /^https?:\/\//i.test(value),
    "storage_url must use http or https"
  ),
  metadata: z.record(z.unknown()).default({})
});

export const JobSchema = z.object({
  id: z.string().uuid().optional(),
  project_id: z.string().uuid(),
  job_type: z.string().min(1).max(100),
  idempotency_key: z.string().min(1).max(500),
  status: z.enum(jobStatuses).default("queued"),
  payload: z.record(z.unknown()).default({}),
  result: z.record(z.unknown()).nullable().optional(),
  error_message: z.string().nullable().optional(),
  retry_count: z.number().int().nonnegative().default(0),
  callback_url: z.string().url().optional()
});

export const JobCreateSchema = JobSchema.pick({
  job_type: true,
  idempotency_key: true,
  payload: true,
  callback_url: true
}).extend({
  project_slug: z.string().min(1).max(100)
});

export const JobCallbackSchema = z.object({
  job_id: z.string().uuid(),
  status: z.enum(["succeeded", "failed"]),
  result: z.record(z.unknown()).optional(),
  error_message: z.string().max(4000).optional()
}).refine(
  (callback) => callback.status !== "failed" || Boolean(callback.error_message),
  { message: "error_message is required when a job fails", path: ["error_message"] }
);

export const WebhookHeadersSchema = z.object({
  "x-cgn-signature": z.string().min(1)
});

export type Project = z.infer<typeof ProjectSchema>;
export type Artifact = z.infer<typeof ArtifactSchema>;
export type Job = z.infer<typeof JobSchema>;
export type JobCreate = z.infer<typeof JobCreateSchema>;
export type JobCallback = z.infer<typeof JobCallbackSchema>;
