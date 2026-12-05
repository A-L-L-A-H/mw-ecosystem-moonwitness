import { createHmac, timingSafeEqual } from "node:crypto";

export interface LoopbackHeaders {
  signature: string;
  timestamp: string;
  nonce: string;
  service: string;
  tenant: string;
}

const REPLAY_WINDOW_SECONDS = 300;

function canonicalString(
  method: string,
  path: string,
  tenantId: string,
  timestamp: string,
  nonce: string,
  service: string,
  bodyHash: string,
): string {
  return [
    "v1",
    method.toUpperCase(),
    path,
    tenantId,
    timestamp,
    nonce,
    service,
    bodyHash,
  ].join("\n");
}

export function verifyLoopbackSignature(
  secret: string,
  headers: LoopbackHeaders,
  method: string,
  path: string,
  body: string,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): boolean {
  const ts = Number(headers.timestamp);
  if (!Number.isFinite(ts) || Math.abs(nowSeconds - ts) > REPLAY_WINDOW_SECONDS) {
    return false;
  }
  if (!/^v1=[0-9a-f]{64}$/.test(headers.signature)) {
    return false;
  }
  const bodyHash = createHmac("sha256", "").update(body).digest("hex");
  const expected = createHmac("sha256", secret)
    .update(canonicalString(method, path, headers.tenant, headers.timestamp, headers.nonce, headers.service, bodyHash))
    .digest("hex");
  const provided = headers.signature.slice(3);
  const expectedBuf = Buffer.from(expected, "hex");
  const providedBuf = Buffer.from(provided, "hex");
  return expectedBuf.length === providedBuf.length && timingSafeEqual(expectedBuf, providedBuf);
}

export const loopbackHeaderNames = [
  "X-MW-Signature",
  "X-MW-Timestamp",
  "X-MW-Nonce",
  "X-MW-Service",
  "X-MW-Tenant",
] as const;
