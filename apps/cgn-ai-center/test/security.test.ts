import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ArtifactSchema } from "@cgn/shared-types";
import { createApp } from "../src/app.js";
import { signWebhookBody, verifyWebhookSignature } from "../src/security.js";

describe("webhook signature verification", () => {
  const body = '{"job_id":"test"}';
  const secret = "local-test-secret";

  it("accepts a valid signature for the exact body", () => {
    expect(verifyWebhookSignature(body, signWebhookBody(body, secret), secret)).toBe(true);
  });

  it("rejects a missing, malformed, or mismatched signature", () => {
    expect(verifyWebhookSignature(body, undefined, secret)).toBe(false);
    expect(verifyWebhookSignature(body, "not-a-signature", secret)).toBe(false);
    expect(verifyWebhookSignature(`${body} `, signWebhookBody(body, secret), secret)).toBe(false);
  });
});

describe("artifact storage URLs", () => {
  const artifact = {
    project_id: "00000000-0000-4000-8000-000000000001",
    artifact_type: "image",
    key: "image/sample",
    sha256: "a".repeat(64),
    storage_url: "https://storage.example.com/image.png"
  };

  it("accepts HTTP(S) storage URLs and rejects executable URL schemes", () => {
    expect(ArtifactSchema.safeParse(artifact).success).toBe(true);
    expect(ArtifactSchema.safeParse({ ...artifact, storage_url: "javascript:alert(1)" }).success).toBe(false);
  });
});

describe("control panel routes", () => {
  const app = createApp({
    supabase: {} as SupabaseClient,
    webhookSecret: "webhook-secret",
    n8nWebhookUrl: "http://localhost:5678/webhook/test",
    n8nWebhookSecret: "n8n-secret"
  });

  it("serves the dashboard and its static assets", async () => {
    const page = await app.inject({ method: "GET", url: "/" });
    const stylesheet = await app.inject({ method: "GET", url: "/assets/control-panel.css" });
    const neonStylesheet = await app.inject({ method: "GET", url: "/assets/cgn-neon.css" });
    const logo = await app.inject({ method: "GET", url: "/assets/cgn-logo.jpg" });
    const workflowImage = await app.inject({ method: "GET", url: "/assets/workflow-architecture.jpg" });
    const script = await app.inject({ method: "GET", url: "/assets/control-panel.js" });

    expect(page.statusCode).toBe(200);
    expect(page.headers["content-type"]).toContain("text/html");
    expect(page.body).toContain("COMMAND DECK");
    expect(page.body).toContain("CGN AI Pipeline");
    expect(page.body).toContain("RECENT JOB EVENTS");
    expect(page.body).toContain("page-workflow");
    expect(page.body).toContain("artifact-register-button");
    expect(stylesheet.statusCode).toBe(200);
    expect(stylesheet.headers["content-type"]).toContain("text/css");
    expect(neonStylesheet.statusCode).toBe(200);
    expect(neonStylesheet.headers["content-type"]).toContain("text/css");
    expect(logo.statusCode).toBe(200);
    expect(logo.headers["content-type"]).toContain("image/jpeg");
    expect(workflowImage.statusCode).toBe(200);
    expect(workflowImage.headers["content-type"]).toContain("image/jpeg");
    expect(script.statusCode).toBe(200);
    expect(script.headers["content-type"]).toContain("javascript");
  });

  it("serves the Thai deployment guide", async () => {
    const response = await app.inject({ method: "GET", url: "/docs/UPLOAD_GUIDE_TH.md" });

    expect(response.statusCode).toBe(200);
    expect(response.body).toContain("Supabase");
    expect(response.body).toContain("Google Drive");
  });
});
