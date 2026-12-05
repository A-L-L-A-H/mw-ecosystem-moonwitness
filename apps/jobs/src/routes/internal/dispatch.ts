import type { JobQueue } from "../../queue.ts";

export interface DispatchRequest {
  tenantId: string;
  type: string;
  payload: Record<string, unknown>;
  idempotencyKey: string;
}

export const internalDispatchRoute = "POST /internal/v1/jobs/dispatch";

export function dispatchJob(
  queue: JobQueue,
  request: DispatchRequest,
  id: string,
): { ok: true; data: { id: string } } {
  if (!request.tenantId || !request.type || !request.idempotencyKey) {
    throw new Error("ERR_VALIDATION");
  }
  queue.enqueue({
    id,
    tenantId: request.tenantId,
    type: request.type,
    payload: request.payload,
    idempotencyKey: request.idempotencyKey,
  });
  return { ok: true, data: { id } };
}
