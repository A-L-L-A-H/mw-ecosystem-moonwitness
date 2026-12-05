# ADR-0001: Monorepo Structure and Workspace Conventions

**Status:** Accepted
**Date:** 2026-12-05
**Deciders:** Foundation Architect, Blueprint Auditor

---

## Context

The MW ecosystem requires a monorepo structure that supports both TypeScript (pnpm workspaces) and Rust (Cargo workspaces) while enforcing strict tenant isolation, independent SQLite databases per application, and a centralized deployment topology. The blueprint plan (§4.1, §4.4) defines the canonical repository layout and mandates the following invariants:

- Each application owns its own `db/` directory with migrations and schema — **no shared migration logic**
- Shared TypeScript types live in `packages/contracts-ts` (Zod/TS types only)
- Shared Rust types live in `crates/mw-contracts` (Rust DTOs only)
- `crates/mw-db` provides helper functions **copied per-app**, not a shared dependency
- Every atomic task in the WorkGraph gets an explicit `owner_file`
- Centralized Docker/Compose root at `deploy/compose/` with per-app service fragments

---

## Decision

### Repository Layout

```
/ (repo root)
├── Cargo.toml                          # Root Cargo workspace (Rust)
├── package.json                        # pnpm workspace root (TypeScript)
├── pnpm-workspace.yaml                 # pnpm workspace config
├── rust-toolchain.toml                 # Pinned Rust toolchain
├── tsconfig.base.json                  # Base TypeScript config
├── apps/                               # Applications (one dir per app)
│   ├── api/                            # Identity, auth, orgs, roles, entitlements, audit
│   ├── portal/                         # Customer/admin portal (React/Next.js)
│   ├── command-center/                 # Internal ops console
│   ├── cloud-agent/                    # Docker socket proxy consumer, infra automation
│   ├── isp-server/                     # RADIUS (UDP 1812/1813), accounting, NAS mgmt
│   ├── coding-agent/                   # Git workspaces, bounded jobs
│   ├── ai-gateway/                     # LLM routing, provider abstraction
│   ├── jobs/                           # Durable job queue, outbox/inbox, scheduling
│   ├── com/                            # Email/SMS/Push/WhatsApp/Telegram delivery
│   ├── docs/                           # Documentation site
│   ├── billing/                        # Plans, prices, subscriptions, invoices, tax, payments, refunds, dunning, settlement ledger
│   ├── store/                          # Product catalog, orders, inventory, fulfillment
│   ├── crm/                            # Leads, contacts, deals, pipelines
│   ├── support/                        # Tickets, SLA, knowledge base
│   ├── marketing/                      # Campaigns, segments, automation
│   ├── webhooks/                       # Event delivery, retry, DLQ
│   ├── integrations/                   # Third-party connectors
│   ├── brand/                          # Design tokens, asset pipeline (NO-GO MVP until G0)
│   ├── analytics/                      # Read-only, post-MVP (NO-GO MVP)
│   ├── monitoring/                     # Post-MVP observability
│   ├── alerts/                         # Post-MVP
│   ├── incidents/                      # Post-MVP
│   ├── probes/                         # Post-MVP
│   ├── radar/                          # DB-less read-only dashboard, post-MVP
│   ├── safety/                         # ADVISORY-ONLY, NO-GO MVP
│   ├── compliance/                     # Halal/haram, riba, prayer, scholarly review
│   ├── guardian/                       # Intake only, NO-GO MVP
│   ├── authority-network/              # Opt-in verified identity, NO-GO MVP
│   ├── security-engine/                # Scoped scans, NO-GO MVP
│   ├── global-law/                     # Advisory citations, NO-GO MVP
│   ├── public-sector/                  # Public records only, NO-GO MVP
│   ├── research/                       # Evidence grading, NO-GO MVP
│   ├── cosmos/                         # Licensed catalogs, education, NO-GO MVP
│   ├── myth-engine/                    # Comparative briefs, NO-GO MVP
│   ├── scripture-verifier/             # Exact quotes only, NO-GO MVP
│   ├── lab-engine/                     # Protocol registry, NO-GO MVP
│   ├── corpus/                         # Versioned docs/ontology/embeddings
│   ├── charity/                        # Donations, allocations, receipts, zakat projections
│   └── affiliate/                      # Referrals, commissions, payouts
├── packages/                           # Shared TypeScript packages (types only)
│   ├── contracts-ts/                   # Zod/TS types from OpenAPI/AsyncAPI/JSON Schema
│   ├── policy-gates/                   # Shared policy *types* (not enforcement logic)
│   ├── ui-core/                        # Shared React components, design tokens
│   ├── rocksoul-core/                  # Ported from rocksoul-world
│   ├── rocksoul-life/                  # Ported from rocksoul-world
│   ├── antikythera-time/               # Temporal ontology (Rust crate + WASM)
│   └── skills/                         # Ported from hermes-agent
├── crates/                             # Shared Rust crates
│   ├── mw-common/                      # Shared Rust: tracing, config, error, crypto
│   ├── mw-contracts/                   # Rust DTOs from contracts
│   ├── mw-events/                      # Event envelope, CloudEvents mapping
│   ├── mw-policy/                      # Policy evaluation *traits* (not app-specific logic)
│   └── mw-db/                          # SQLite helpers (per-app copy, NOT shared package)
├── contracts/                          # Contract definitions (source of truth)
│   ├── openapi/3.1/                    # Service contracts (generated → source of truth)
│   ├── asyncapi/3/                     # Event contracts
│   └── json-schema/                    # Payload schemas
├── deploy/
│   └── compose/                        # Centralized Compose root
│       ├── base.compose.yaml
│       ├── networks.compose.yaml
│       ├── volumes.compose.yaml
│       ├── staging.compose.yaml
│       ├── production.compose.yaml
│       └── apps/*.compose.yaml         # Per-app service fragments
├── policy/
│   └── tests/                          # Conformance tests per high-risk app
├── adr/                                # Architecture Decision Records (0001–0009+)
├── tests/
│   ├── tenant-boundaries.test.mjs
│   ├── idempotency.test.mjs
│   ├── outbox-inbox.test.mjs
│   ├── migration.test.mjs
│   ├── backup-restore.test.mjs
│   ├── network-boundary.test.mjs
│   ├── secrets.test.mjs
│   └── policy/no-go.test.mjs
└── scripts/
    ├── deploy.sh
    ├── rollback.sh
    ├── backup.sh
    ├── restore.sh
    ├── healthcheck.sh
    ├── verify-runtime.sh
    └── verify-secrets.sh
```

### Workspace Configuration

**pnpm Workspace (`pnpm-workspace.yaml`):**
```yaml
packages:
  - apps/*
  - packages/*
  - crates/*
  - deploy/*
  - tests/*
  - contracts/*
  - adr/*
  - decisions/*
  - triggers/*
```

**Cargo Workspace (`Cargo.toml`):**
```toml
[workspace]
resolver = "2"
members = ["crates/*"]

[workspace.package]
version = "0.0.0"
edition = "2021"
license = "MIT OR Apache-2.0"
```

### Key Conventions

| Convention | Rule |
|------------|------|
| **One app = one directory** | Every application lives under `apps/<name>/` with its own `package.json` (TS) or `Cargo.toml` (Rust) |
| **App owns its DB** | Each app has `apps/<name>/db/` with `schema/current.sql`, `migrations/`, and tests — no shared migration logic |
| **Shared packages = types only** | `packages/contracts-ts` and `crates/mw-contracts` contain only Zod interfaces / Rust structs — no behavior |
| **`crates/mw-db` is copy-per-app** | Helper functions are vendored into each app's `db/` directory, not a shared dependency |
| **Centralized Compose** | All Docker Compose files live under `deploy/compose/`; per-app fragments under `deploy/compose/apps/*.compose.yaml` |
| **Contracts as source of truth** | OpenAPI 3.1, AsyncAPI 3, JSON Schema under `contracts/` generate types for both TS and Rust |
| **ADR numbering** | Sequential `adr/NNNN-title.md` with Status, Context, Decision, Consequences sections |
| **Owner files** | Every WorkGraph task declares explicit `owner_file` paths for write isolation |

---

## Consequences

### Positive

- **Clear ownership boundaries** — each app is a self-contained unit with its own database, migrations, and tests
- **Polyglot-friendly** — pnpm and Cargo workspaces coexist without conflict; shared types generated from contracts
- **Deploy-time composition** — centralized Compose root enables environment-specific overrides (staging/production) while keeping per-app service definitions modular
- **Auditability** — ADRs, contracts, and decisions are first-class directory citizens; WorkGraph `owner_file` mapping enables mechanical verification
- **No shared DB coupling** — tenant isolation is structural, not convention; cross-app references are versioned projection IDs only

### Negative / Trade-offs

- **Repository size** — monorepo grows with every app; requires tooling (pnpm filter, Cargo workspace) for selective builds
- **Generated type sync** — `contracts/` changes require regeneration in both `packages/contracts-ts` and `crates/mw-contracts`; CI must enforce parity
- **`mw-db` vendoring** — copying helpers per-app avoids shared dependency drift but requires a sync mechanism (script or template) for bug fixes
- **Initial boilerplate** — new apps need `db/`, migrations, Compose fragment, contract entries — mitigated by a scaffold script (future task)

### Neutral / Risks

- **Tooling lock-in** — pnpm and Cargo workspace features are used heavily; migration away would be costly
- **Contract drift risk** — if generation is not enforced in CI, TS and Rust types can diverge from OpenAPI/AsyncAPI source
- **Compose fragment explosion** — many apps = many `apps/*.compose.yaml` files; naming discipline and linting required

---

## Verification

The ADR is verified by:
1. `plan-taskos recall ADR-0001` — returns this ADR content
2. Directory structure matches the layout above
3. `pnpm install && cargo check --workspace` succeed
4. `docker compose -f deploy/compose/base.compose.yaml config -q` exits 0

---

## References

- Blueprint Foundation Plan, §4.1 (Monorepo Structure), §4.4 (Docker/Compose Runtime Baseline)
- REJECT-1, REJECT-4, REJECT-8 resolutions (Auditor #153)
- WorkGraph Phase 0 tasks T001, T011