import crypto from "node:crypto";

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const HOST_LABEL_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/;
export const SYSTEMD_UNITS = new Set(["code-server.service", "bifrost"]);

export function validateSlug(value: unknown): value is string {
  return typeof value === "string" && value.length <= 63 && SLUG_RE.test(value);
}

export function validateHostname(value: unknown): value is string {
  if (typeof value !== "string" || value.length === 0 || value.length > 253) return false;
  if (/^\d+(?:\.\d+){3}$/.test(value) || value.includes("*")) return false;
  const labels = value.split(".");
  return labels.length >= 2 && labels.every((label) => HOST_LABEL_RE.test(label));
}

export function validatePort(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 1 && (value as number) <= 65535;
}

export function validateTunnelId(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export function validateZoneId(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{32}$/i.test(value);
}

export function validateApiToken(value: unknown): value is string {
  return typeof value === "string" && value.length >= 20 && value.length <= 256;
}

export function normalizeHostname(value: string): string {
  return value.toLowerCase().replace(/\.$/, "");
}

export function timingSafeEqual(a: string, b: string): boolean {
  const aa = Buffer.from(a);
  const bb = Buffer.from(b);
  return aa.length === bb.length && crypto.timingSafeEqual(aa, bb);
}

export function signSession(subject: string, secret: string, expiresAt: number): string {
  const payload = Buffer.from(JSON.stringify({ subject, expiresAt })).toString("base64url");
  const signature = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function verifySession(token: string, secret: string): { subject: string; expiresAt: number } | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const expected = crypto.createHmac("sha256", secret).update(parts[0]).digest("base64url");
  if (!timingSafeEqual(parts[1], expected)) return null;
  try {
    const value = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8")) as { subject?: unknown; expiresAt?: unknown };
    if (typeof value.subject !== "string" || typeof value.expiresAt !== "number" || value.expiresAt < Date.now()) return null;
    return { subject: value.subject, expiresAt: value.expiresAt };
  } catch {
    return null;
  }
}
