import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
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
    const script = await app.inject({ method: "GET", url: "/assets/control-panel.js" });

    expect(page.statusCode).toBe(200);
    expect(page.headers["content-type"]).toContain("text/html");
    expect(page.body).toContain("COMMAND DECK");
    expect(page.body).toContain("CGN AI Pipeline");
    expect(page.body).toContain("LIVE LOG STREAM");
    expect(stylesheet.statusCode).toBe(200);
    expect(stylesheet.headers["content-type"]).toContain("text/css");
    expect(neonStylesheet.statusCode).toBe(200);
    expect(neonStylesheet.headers["content-type"]).toContain("text/css");
    expect(logo.statusCode).toBe(200);
    expect(logo.headers["content-type"]).toContain("image/jpeg");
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
