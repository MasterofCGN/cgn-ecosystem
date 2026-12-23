import { createHmac, timingSafeEqual } from "node:crypto";
import { readFile } from "node:fs/promises";
import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from "fastify";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  ArtifactSchema,
  JobCallbackSchema,
  JobCreateSchema
} from "@cgn/shared-types";
import { registerArtifact, searchArtifacts } from "@cgn/artifact-hub";
import { verifyWebhookSignature } from "./security.js";

declare module "fastify" {
  interface FastifyRequest {
    rawBody: Buffer;
  }
}

interface AppOptions {
  supabase: SupabaseClient;
  webhookSecret: string;
  n8nWebhookUrl: string;
  n8nWebhookSecret: string;
  lineChannelAccessToken?: string;
  lineUserId?: string;
  bearerToken?: string;
}

function isEqualSecret(supplied: string, expected: string): boolean {
  const suppliedBytes = Buffer.from(supplied);
  const expectedBytes = Buffer.from(expected);
  return suppliedBytes.length === expectedBytes.length &&
    timingSafeEqual(suppliedBytes, expectedBytes);
}

function signPayload(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

function parseMetadataFilter(value: string | undefined): Record<string, unknown> | undefined {
  if (!value) return undefined;
  const parsed: unknown = JSON.parse(value);
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error("metadata must be a JSON object");
  }
  return parsed as Record<string, unknown>;
}

const controlPanelRoot = new URL("../../control-panel/public/", import.meta.url);

export function createApp(options: AppOptions): FastifyInstance {
  const app = Fastify({
    logger: { level: process.env.LOG_LEVEL ?? "info" }
  });

  app.removeContentTypeParser("application/json");
  app.addContentTypeParser(
    "application/json",
    { parseAs: "buffer" },
    (request, body, done) => {
      request.rawBody = Buffer.isBuffer(body) ? body : Buffer.from(body);
      try {
        done(null, JSON.parse(body.toString("utf8")) as unknown);
      } catch (error) {
        done(error as Error);
      }
    }
  );

  app.get("/", async (_request, reply) => {
    const html = await readFile(new URL("index.html", controlPanelRoot));
    return reply.type("text/html; charset=utf-8").send(html);
  });
  app.get("/assets/control-panel.css", async (_request, reply) => {
    const css = await readFile(new URL("control-panel.css", controlPanelRoot));
    return reply.type("text/css; charset=utf-8").send(css);
  });
  app.get("/assets/control-panel.js", async (_request, reply) => {
    const javascript = await readFile(new URL("control-panel.js", controlPanelRoot));
    return reply.type("application/javascript; charset=utf-8").send(javascript);
  });
  app.get("/assets/cgn-neon.css", async (_request, reply) => {
    const css = await readFile(new URL("cgn-neon.css", controlPanelRoot));
    return reply.type("text/css; charset=utf-8").send(css);
  });
  app.get("/assets/cgn-logo.jpg", async (_request, reply) => {
    const logo = await readFile(new URL("cgn-logo.jpg", controlPanelRoot));
    return reply.type("image/jpeg").send(logo);
  });
  app.get("/assets/workflow-architecture.jpg", async (_request, reply) => {
    const image = await readFile(new URL("workflow-architecture.jpg", controlPanelRoot));
    return reply.type("image/jpeg").send(image);
  });
  app.get("/docs/UPLOAD_GUIDE_TH.md", async (_request, reply) => {
    const guide = await readFile(new URL("../../../docs/UPLOAD_GUIDE_TH.md", import.meta.url));
    return reply.type("text/markdown; charset=utf-8").send(guide);
  });

  const requireBearerAuth = async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    const authorization = request.headers.authorization;
    const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) {
      await reply.code(401).send({ error: "Bearer token required" });
      return;
    }

    if (options.bearerToken && isEqualSecret(token, options.bearerToken)) return;
    const { data, error } = await options.supabase.auth.getUser(token);
    if (error || !data.user) {
      await reply.code(401).send({ error: "Invalid bearer token" });
    }
  };

  app.get("/health", async (_request, reply) => {
    const { error } = await options.supabase.from("projects").select("id").limit(1);
    if (error) {
      return reply.code(503).send({ status: "unavailable", database: "unavailable" });
    }
    return { status: "ok", database: "ok" };
  });

  app.get("/api/v1/projects", { preHandler: requireBearerAuth }, async (_request, reply) => {
    const { data, error } = await options.supabase
      .from("projects")
      .select("id,slug,name,status,config")
      .order("slug");
    if (error) {
      requestLogError(reply, "Could not list projects", error);
      return reply.code(500).send({ error: "Could not list projects" });
    }
    return { projects: data ?? [] };
  });

  app.get<{ Querystring: { status?: string; limit?: string } }>(
    "/api/v1/jobs",
    { preHandler: requireBearerAuth },
    async (request, reply) => {
      const requestedLimit = Number(request.query.limit ?? 20);
      if (!Number.isInteger(requestedLimit) || requestedLimit < 1 || requestedLimit > 100) {
        return reply.code(400).send({ error: "limit must be an integer from 1 to 100" });
      }
      const allowedStatuses = ["queued", "running", "succeeded", "failed", "dead_letter"];
      if (request.query.status && !allowedStatuses.includes(request.query.status)) {
        return reply.code(400).send({ error: "Invalid job status filter" });
      }
      let query = options.supabase
        .from("jobs")
        .select("id,project_id,job_type,idempotency_key,status,result,error_message,retry_count,created_at,updated_at,projects(slug,name)")
        .order("created_at", { ascending: false })
        .limit(requestedLimit);
      if (request.query.status) query = query.eq("status", request.query.status);
      const { data, error } = await query;
      if (error) {
        request.log.error({ err: error }, "Could not list jobs");
        return reply.code(500).send({ error: "Could not list jobs" });
      }
      return { jobs: data ?? [] };
    }
  );

  app.post("/api/v1/jobs", { preHandler: requireBearerAuth }, async (request, reply) => {
    const parsed = JobCreateSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Invalid job", details: parsed.error.flatten() });
    }
    const input = parsed.data;
    const { data: project, error: projectError } = await options.supabase
      .from("projects")
      .select("id,slug")
      .eq("slug", input.project_slug)
      .maybeSingle();
    if (projectError) {
      request.log.error({ err: projectError }, "Could not load project");
      return reply.code(500).send({ error: "Could not load project" });
    }
    if (!project) return reply.code(404).send({ error: "Project not found" });

    const { data: inserted, error: insertError } = await options.supabase
      .from("jobs")
      .insert({
        project_id: project.id,
        job_type: input.job_type,
        idempotency_key: input.idempotency_key,
        status: "queued",
        payload: input.payload,
        callback_url: input.callback_url ?? null
      })
      .select("id,status,idempotency_key,project_id")
      .maybeSingle();

    let job = inserted;
    if (insertError?.code === "23505") {
      const { data: existing, error: lookupError } = await options.supabase
        .from("jobs")
        .select("id,status,idempotency_key,project_id")
        .eq("idempotency_key", input.idempotency_key)
        .maybeSingle();
      if (lookupError) {
        request.log.error({ err: lookupError }, "Could not load idempotent job");
        return reply.code(500).send({ error: "Could not load existing job" });
      }
      job = existing;
    } else if (insertError) {
      request.log.error({ err: insertError }, "Could not create job");
      return reply.code(500).send({ error: "Could not create job" });
    }

    if (!job) return reply.code(500).send({ error: "Job was not created or found" });

    if (job.status === "queued") {
      const webhookPayload = JSON.stringify({
        job_id: job.id,
        project_id: job.project_id,
        project_slug: input.project_slug,
        job_type: input.job_type,
        idempotency_key: job.idempotency_key,
        payload: input.payload,
        callback_url: input.callback_url
      });
      const response = await fetch(options.n8nWebhookUrl, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-cgn-signature": signPayload(webhookPayload, options.n8nWebhookSecret)
        },
        body: webhookPayload
      });
      if (!response.ok) {
        request.log.error({ statusCode: response.status, jobId: job.id }, "n8n dispatch failed");
        return reply.code(502).send({ error: "Job was queued but n8n dispatch failed; retry with the same idempotency_key" });
      }
    }

    if (inserted) {
      const { error: auditError } = await options.supabase.from("audit_logs").insert({
        project_id: project.id,
        actor: "base44",
        action: "job.queued",
        entity_type: "job",
        entity_id: job.id,
        details: { idempotency_key: job.idempotency_key, job_type: input.job_type }
      });
      if (auditError) request.log.error({ err: auditError, jobId: job.id }, "Could not write job audit log");
    }

    return reply.code(202).send({
      job_id: job.id,
      status: job.status,
      idempotency_key: job.idempotency_key
    });
  });

  app.get<{ Params: { id: string } }>(
    "/api/v1/jobs/:id",
    { preHandler: requireBearerAuth },
    async (request, reply) => {
      const { data, error } = await options.supabase
        .from("jobs")
        .select("id,project_id,job_type,idempotency_key,status,payload,result,error_message,retry_count,callback_url,created_at,updated_at")
        .eq("id", request.params.id)
        .maybeSingle();
      if (error) {
        request.log.error({ err: error, jobId: request.params.id }, "Could not load job");
        return reply.code(500).send({ error: "Could not load job" });
      }
      if (!data) return reply.code(404).send({ error: "Job not found" });
      return data;
    }
  );

  app.post("/api/v1/webhooks/job-callback", async (request, reply) => {
    if (!verifyWebhookSignature(
      request.rawBody,
      Array.isArray(request.headers["x-cgn-signature"])
        ? request.headers["x-cgn-signature"][0]
        : request.headers["x-cgn-signature"],
      options.webhookSecret
    )) {
      return reply.code(401).send({ error: "Invalid webhook signature" });
    }

    const parsed = JobCallbackSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Invalid callback", details: parsed.error.flatten() });
    }

    const callback = parsed.data;
    const { data: job, error: jobError } = await options.supabase
      .from("jobs")
      .update({
        status: callback.status,
        result: callback.status === "succeeded" ? callback.result ?? {} : null,
        error_message: callback.status === "failed" ? callback.error_message : null
      })
      .eq("id", callback.job_id)
      .select("id,project_id")
      .maybeSingle();
    if (jobError) {
      request.log.error({ err: jobError, jobId: callback.job_id }, "Could not update job from callback");
      return reply.code(500).send({ error: "Could not update job" });
    }
    if (!job) return reply.code(404).send({ error: "Job not found" });

    const { error: auditError } = await options.supabase.from("audit_logs").insert({
      project_id: job.project_id,
      actor: "worker",
      action: `job.${callback.status}`,
      entity_type: "job",
      entity_id: job.id,
      details: {
        error_message: callback.error_message,
        result: callback.result
      }
    });
    if (auditError) {
      request.log.error({ err: auditError, jobId: job.id }, "Could not write callback audit log");
      return reply.code(500).send({ error: "Job updated but audit log write failed" });
    }

    if (callback.status === "failed" && options.lineChannelAccessToken && options.lineUserId) {
      const lineResponse = await fetch("https://api.line.me/v2/bot/message/push", {
        method: "POST",
        headers: {
          authorization: `Bearer ${options.lineChannelAccessToken}`,
          "content-type": "application/json"
        },
        body: JSON.stringify({
          to: options.lineUserId,
          messages: [{ type: "text", text: `CGN job ${job.id} failed: ${callback.error_message}` }]
        })
      });
      if (!lineResponse.ok) {
        request.log.error({ statusCode: lineResponse.status, jobId: job.id }, "LINE notification failed");
        return reply.code(502).send({ error: "Job callback saved but LINE notification failed" });
      }
    }

    return { job_id: job.id, status: callback.status };
  });

  app.get<{ Querystring: { project_id?: string; key?: string; metadata?: string; limit?: string } }>(
    "/api/v1/artifacts",
    { preHandler: requireBearerAuth },
    async (request, reply) => {
      let metadataFilter: Record<string, unknown> | undefined;
      try {
        metadataFilter = parseMetadataFilter(request.query.metadata);
      } catch (error) {
        return reply.code(400).send({ error: (error as Error).message });
      }
      const requestedLimit = Number(request.query.limit ?? 50);
      if (!Number.isInteger(requestedLimit) || requestedLimit < 1 || requestedLimit > 100) {
        return reply.code(400).send({ error: "limit must be an integer from 1 to 100" });
      }
      const { data, error } = await searchArtifacts(options.supabase, {
        projectId: request.query.project_id,
        key: request.query.key,
        metadata: metadataFilter,
        limit: requestedLimit
      });
      if (error) {
        request.log.error({ err: error }, "Could not search artifacts");
        return reply.code(500).send({ error: "Could not search artifacts" });
      }
      return { artifacts: data ?? [] };
    }
  );

  app.post("/api/v1/artifacts", { preHandler: requireBearerAuth }, async (request, reply) => {
    const parsed = ArtifactSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Invalid artifact", details: parsed.error.flatten() });
    }
    const artifact = parsed.data;
    const { data, error } = await registerArtifact(options.supabase, artifact);
    if (error) {
      request.log.error({ err: error }, "Could not register versioned artifact");
      return reply.code(error.code === "23505" ? 409 : 500).send({ error: "Could not register artifact; retry if a concurrent version was created" });
    }
    return reply.code(201).send(data);
  });

  return app;
}

function requestLogError(
  reply: FastifyReply,
  message: string,
  error: unknown
): void {
  reply.request.log.error({ err: error }, message);
}
