-- T102: roles
CREATE TABLE IF NOT EXISTS roles (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  name TEXT NOT NULL,
  permissions TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_roles_tenant_id ON roles(tenant_id);
