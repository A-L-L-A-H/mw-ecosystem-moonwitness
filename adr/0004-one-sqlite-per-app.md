# ADR-0004: One SQLite Database Per Application

**Status:** Accepted
**Date:** 2026-12-05
**Deciders:** Data Foundation, Blueprint Auditor, Foundation Architect

---

## Context

The MW ecosystem is split into many independently deployable applications: `api`, `jobs`, `com`, `billing`, `store`, `crm`, `support`, `marketing`, `charity`, `affiliate`, and a set of advisory/high-risk engines. A single shared database would create direct schema coupling, make tenant isolation harder to prove, and allow implicit cross-app joins that bypass service contracts. The approved blueprint §4.5 and §4.1 require each app to own its own SQLite database, schema, migrations, and tests, with `apps/api` limited to identity and authorization projection only.

---

## Decision

### 1. Database ownership

- Every application owns exactly one SQLite database file under its own app directory: `apps/<app>/db/app.sqlite`.
- The corresponding Compose volume is named `<app>-data` (for example `api-data`, `billing-data`, `jobs-data`).
- The owning application is the only writer. Backup processes mount the volume read-only; no other service gets write access.
- Shared migration logic is forbidden. `crates/mw-db` may contain helper templates that are copied into an app's `db/` directory, but the app owns and versions its own copy.
- No shared SQLite file, no cross-database foreign keys, and no direct reads from another app's database.

### 2. `apps/api` scope

`apps/api` is the identity and authority projection service only. It owns:

- users, sessions, organizations, memberships, roles, entitlements
- tenant and org identifiers used by other apps as opaque references
- audit records for identity and authorization decisions

It does **not** own application domain data (billing invoices, CRM deals, support tickets, charity ledger rows, etc.). Domain apps must not be turned into identity providers.

### 3. Cross-app communication

Cross-app interaction is allowed only through:

1. Signed loopback HTTP calls per ADR-0003 (tenant-scoped, allowlisted endpoints).
2. Versioned events using the CloudEvents-style envelope from ADR-0002.
3. Transactional outbox and immutable inbox dedup inside each app.

Cross-app references are opaque IDs plus a versioned projection/event. Examples: `tenant_id`, `org_id`, `membership_id`, `subscription_id`, `product_id`, `order_id`, `ticket_id`, `donation_id`, `citation_id`. A local app may cache a projection, but the owning app remains authoritative.

### 4. Per-app invariants

Every app database must enforce:

- Every tenant-owned row/event/job carries `tenant_id` or `org_id`.
- Tenant-scoped indexes exist on every tenant-owned table.
- All mutations use an `Idempotency-Key` (ADR-0002).
- Transactional outbox rows and immutable inbox dedup rows are local to the app.
- Migrations live under `apps/<app>/db/migrations/`, are ordered, and are tested with a fresh-database migration test.
- Backup/restore is per app using SQLite online backup or `VACUUM INTO`.

### 5. Data authority matrix

The authoritative mapping is blueprint §4.5:

| App | Volume | Owner / Writer |
|-----|--------|----------------|
| `api` | `api-data` | `apps/api` |
| `billing` | `billing-data` | `apps/billing` |
| `store` | `store-data` | `apps/store` |
| `crm` | `crm-data` | `apps/crm` |
| `support` | `support-data` | `apps/support` |
| `marketing` | `marketing-data` | `apps/marketing` |
| `jobs` | `jobs-data` | `apps/jobs` |
| `com` | `com-data` | `apps/com` |
| `charity` | `charity-data` | `apps/charity` |
| `affiliate` | `affiliate-data` | `apps/affiliate` |
| `safety` | `safety-data` | `apps/safety` |
| `compliance` | `compliance-data` | `apps/compliance` |
| `guardian` | `guardian-data` | `apps/guardian` |
| `authority-network` | `authority-data` | `apps/authority-network` |
| `security-engine` | `security-data` | `apps/security-engine` |
| `global-law` | `globallaw-data` | `apps/global-law` |
| `public-sector` | `publicsector-data` | `apps/public-sector` |
| `research` | `research-data` | `apps/research` |
| `cosmos` | `cosmos-data` | `apps/cosmos` |
| `myth-engine` | `myth-data` | `apps/myth-engine` |
| `scripture-verifier` | `scripture-data` | `apps/scripture-verifier` |
| `lab-engine` | `lab-data` | `apps/lab-engine` |
| `corpus` | `corpus-data` | `apps/corpus` |
| `analytics` | `analytics-data` | `apps/analytics` (read-only projections) |

---

## Consequences

### Positive

- Structural tenant isolation: a service cannot silently read another service's tables.
- Independent deployability: each app migrates and backs up on its own schedule.
- Clear authority: every row has exactly one owning service.
- Cross-app calls are explicit, signed, tenant-scoped, and auditable.

### Negative / Trade-offs

- No cross-app SQL joins; reporting must consume projections/events.
- More databases mean more backup/restore jobs and schema governance overhead.
- Eventual consistency requires idempotent handlers and visible retry/DLQ handling.

### Neutral / Risks

- Projection drift is possible if an app caches stale data; versioned events and projection versions mitigate this.
- Backup encryption and retention must be per app to avoid a single unsynchronized policy.

---

## Verification

This ADR is verified by:

1. `pwsh -c "if (-not (Test-Path 'adr/0004-one-sqlite-per-app.md')) { exit 1 }"` exits 0.
2. File contains Status=Accepted, Context, Decision, Consequences sections.
3. Decision states one SQLite DB per app, no shared DB, no cross-DB FK, no shared migration logic.
4. `apps/api` is limited to identity/membership/roles/tenant-policy.
5. Cross-app communication is limited to signed loopback + events/outbox.

---

## References

- Blueprint Foundation Plan, §4.1 (Monorepo Structure), §4.5 (Data Authority Matrix)
- ADR-0001: Monorepo Structure and Workspace Conventions
- ADR-0002: Canonical Headers and Envelopes
- ADR-0003: Signed Loopback HMAC Contract
- REJECT-1 and REJECT-4 resolutions (Auditor #153)
- WorkGraph Phase 0 task T014
