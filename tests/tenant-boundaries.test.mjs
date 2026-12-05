// T113: tenant-boundary negative tests.
// Asserts that cross-tenant access is rejected and tenant scoping is enforced
// by the shared helpers under apps/ (no external dependencies).

import test from "node:test";
import assert from "node:assert/strict";

import { requireAuth, hasRole } from "../apps/api/src/lib/auth.ts";
import { deriveTenantContext } from "../apps/api/src/middleware/tenant.ts";
import { getTenantContext } from "../apps/api/src/routes/internal/tenant.ts";

const authA = {
  user: { id: "u1", tenantId: "tenant-a", roles: ["admin"] },
  tenantId: "tenant-a",
};
const authB = {
  user: { id: "u2", tenantId: "tenant-b", roles: ["viewer"] },
  tenantId: "tenant-b",
};

test("requireAuth rejects missing context", () => {
  assert.throws(() => requireAuth(undefined), /ERR_UNAUTHENTICATED/);
});

test("deriveTenantContext rejects mismatched tenant", () => {
  const spoofed = { ...authA, tenantId: "tenant-b" };
  assert.throws(() => deriveTenantContext(spoofed), /ERR_TENANT_ISOLATION/);
});

test("deriveTenantContext accepts matching tenant", () => {
  const ctx = deriveTenantContext(authA);
  assert.equal(ctx.tenantId, "tenant-a");
  assert.equal(ctx.actor, "user:u1");
});

test("getTenantContext rejects cross-tenant projection", () => {
  assert.throws(() => getTenantContext("tenant-b", authA, "req-1", "trace-1"), /ERR_TENANT_ISOLATION/);
});

test("getTenantContext returns authorized projection", () => {
  const res = getTenantContext("tenant-a", authA, "req-1", "trace-1");
  assert.equal(res.ok, true);
  assert.equal(res.data.tenantId, "tenant-a");
  assert.deepEqual(res.data.roles, ["admin"]);
});

test("roles do not leak across tenants", () => {
  assert.equal(hasRole(authA, "admin"), true);
  assert.equal(hasRole(authB, "admin"), false);
});
