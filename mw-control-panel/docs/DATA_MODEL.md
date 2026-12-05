# SQLite Data Model

The Rust LocoRS application owns SQLite persistence with SeaORM. `apps/api` and `apps/web` perform no direct database reads or writes.

## `services`

Stores the configured service catalog.

| Column | Type | Notes |
|---|---|---|
| `id` | INTEGER PRIMARY KEY AUTOINCREMENT | Stable row identifier |
| `slug` | TEXT NOT NULL UNIQUE | Regex: `^[a-z0-9]+(?:-[a-z0-9]+)*$`, max 63 characters |
| `name` | TEXT NOT NULL | Display name |
| `hostname` | TEXT NOT NULL UNIQUE | Validated DNS hostname |
| `port` | INTEGER NOT NULL | Integer from 1 through 65535 |
| `compose_file` | TEXT | Validated absolute or application-relative Compose path |
| `systemd_unit` | TEXT | One of `code-server.service`, `bifrost`, or NULL |
| `enabled` | INTEGER NOT NULL DEFAULT 1 | SQLite boolean: 0 or 1 |
| `created_at` | TEXT NOT NULL | ISO-8601 UTC timestamp |
| `updated_at` | TEXT NOT NULL | ISO-8601 UTC timestamp |

A row must not assign an arbitrary systemd unit.

## `deployments`

Tracks service deployment or operation attempts.

| Column | Type | Notes |
|---|---|---|
| `id` | INTEGER PRIMARY KEY AUTOINCREMENT | Stable row identifier |
| `service_id` | INTEGER NOT NULL | Foreign key to `services(id)` |
| `action` | TEXT NOT NULL | One of add, edit, delete, restart, or redeploy |
| `status` | TEXT NOT NULL | One of pending, running, success, or failed |
| `details` | TEXT | Optional structured, secret-free details |
| `created_at` | TEXT NOT NULL | ISO-8601 UTC timestamp |
| `finished_at` | TEXT | ISO-8601 UTC timestamp |

The foreign key has `ON DELETE CASCADE` or a comparable explicit retention policy.

## `audit_log`

Records authenticated mutations and security-relevant actions.

| Column | Type | Notes |
|---|---|---|
| `id` | INTEGER PRIMARY KEY AUTOINCREMENT | Stable row identifier |
| `actor` | TEXT NOT NULL | Authenticated actor or `system` |
| `action` | TEXT NOT NULL | Operation, for example add, edit, delete, restart |
| `target_type` | TEXT NOT NULL | Usually `service` |
| `target_id` | TEXT | Slug or numeric service identifier |
| `result` | TEXT NOT NULL | `success` or `failure` |
| `metadata` | TEXT | JSON object containing no secret values |
| `created_at` | TEXT NOT NULL | ISO-8601 UTC timestamp |

## `settings`

Stores non-secret runtime settings and feature configuration.

| Column | Type | Notes |
|---|---|---|
| `key` | TEXT PRIMARY KEY | Stable setting name |
| `value` | TEXT NOT NULL | Setting value; secrets belong in environment variables only |
| `updated_at` | TEXT NOT NULL | ISO-8601 UTC timestamp |

## Validation invariants

- Slugs are globally unique and match `^[a-z0-9]+(?:-[a-z0-9]+)*$`.
- Hostnames are DNS names, not IP addresses or wildcard patterns.
- Ports are integers between 1 and 65535.
- Secret values are never persisted in any table.
- Systemd unit values are restricted to `code-server.service` and `bifrost`.
