import { runJob as runWorkerJob } from "@cgn/worker-runtime";

export function runJob<TPayload extends Record<string, unknown>, TResult extends Record<string, unknown>>(
  jobId: string,
  payload: TPayload,
  generateConsistentCast: (payload: TPayload) => Promise<TResult>,
  callbackUrl: string,
  webhookSecret: string
): Promise<TResult> {
  return runWorkerJob(jobId, payload, generateConsistentCast, { callbackUrl, webhookSecret });
}
