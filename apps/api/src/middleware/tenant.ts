import type { AuthContext } from "../lib/auth.ts";

export interface TenantContext {
  tenantId: string;
  orgId?: string;
  actor?: string;
  roles: string[];
}

export function deriveTenantContext(context: AuthContext): TenantContext {
  if (context.tenantId !== context.user.tenantId) {
    throw new Error("ERR_TENANT_ISOLATION");
  }
  return {
    tenantId: context.tenantId,
    actor: `user:${context.user.id}`,
    roles: [...context.user.roles],
  };
}
