-- T106: inbox
CREATE TABLE IF NOT EXISTS inbox_events (
  tenant_id TEXT NOT NULL,
  event_id TEXT NOT NULL,
  received_at TEXT NOT NULL,
  PRIMARY KEY (tenant_id, event_id)
);
CREATE INDEX IF NOT EXISTS idx_inbox_tenant_id ON inbox_events(tenant_id);
