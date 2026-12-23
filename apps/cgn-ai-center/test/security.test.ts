import { describe, expect, it } from "vitest";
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
