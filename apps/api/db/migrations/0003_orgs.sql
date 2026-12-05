-- T102: organizations
CREATE TABLE IF NOT EXISTS orgs (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  name TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_orgs_tenant_id ON orgs(tenant_id);
