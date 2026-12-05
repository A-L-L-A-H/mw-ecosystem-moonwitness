export interface DatabaseHandle {
  name: string;
  path: string;
}

export function openDatabase(tenantId: string): DatabaseHandle {
  if (!tenantId) {
    throw new Error("ERR_VALIDATION: tenantId is required");
  }
  return {
    name: "api",
    path: `apps/api/db/app.sqlite?tenant=${encodeURIComponent(tenantId)}`,
  };
}
