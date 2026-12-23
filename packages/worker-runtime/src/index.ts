import { createHmac } from "node:crypto";
import type { JobCallback } from "@cgn/shared-types";

export async function runJob<TPayload extends Record<string, unknown>, TResult extends Record<string, unknown>>(
  jobId: string,
  payload: TPayload,
  processor: (payload: TPayload) => Promise<TResult>,
  options: {
    callbackUrl: string;
    webhookSecret: string;
  }
): Promise<TResult> {
  let callback: JobCallback;
  try {
    const result = await processor(payload);
    callback = { job_id: jobId, status: "succeeded", result };
    await postCallback(options.callbackUrl, callback, options.webhookSecret);
    return result;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Worker failed with a non-Error value";
    callback = { job_id: jobId, status: "failed", error_message: message };
    await postCallback(options.callbackUrl, callback, options.webhookSecret);
    throw error;
  }
}

async function postCallback(
  callbackUrl: string,
  payload: JobCallback,
  secret: string
): Promise<void> {
  const body = JSON.stringify(payload);
  const signature = createHmac("sha256", secret).update(body).digest("hex");
  const response = await fetch(callbackUrl, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-cgn-signature": signature
    },
    body
  });
  if (!response.ok) {
    throw new Error(`Job callback failed with HTTP ${response.status}`);
  }
}
