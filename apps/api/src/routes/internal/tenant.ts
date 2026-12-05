import type { AuthContext } from "../../lib/auth.ts";

export interface TenantContextResponse {
  ok: true;
  data: {
    tenantId: string;
    orgId?: string;
    roles: string[];
  };
  request_id: string;
  trace_id: string;
}

export function getTenantContext(
  tenantId: string,
  auth: AuthContext,
  requestId: string,
  traceId: string,
): TenantContextResponse {
  if (auth.tenantId !== tenantId) {
    throw new Error("ERR_TENANT_ISOLATION");
  }
  return {
    ok: true,
    data: {
      tenantId,
      orgId: auth.user.tenantId,
      roles: [...auth.user.roles],
    },
    request_id: requestId,
    trace_id: traceId,
  };
}

export const internalTenantRoute = "GET /internal/v1/tenant/{id}/context";
