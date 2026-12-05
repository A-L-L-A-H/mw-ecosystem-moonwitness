# `@moonwitness/plan-taskos` — MW Blueprint Foundation (Flash-Ready · 58 Micro-Tasks)

- **Plan ID:** `mw-blueprint`
- **ADR:** `.plan/mw-blueprint/ADR-001-mw-blueprint.md`
- **Total Micro-Tasks:** `58` (`T01`–`T58`)
- **Target Branch:** `main`
- **Merkle Root:** `0000000000000000...`

---

## 1. Disjoint File Ownership & Dependency DAG (Zero Overlap Guarantee)

| Wave | Playbook | Tasks | Exclusive File Ownership | Depends On |
|---|---|---|---|---|
| **W0** | `.plan/mw-blueprint/waves/W0.json` + `` | `T001`, `T002`, `T003`, `T004`, `T005`, `T006`, `T007`, `T008`, `T009`, `T010`, `T011`, `T012`, `T013`, `T014`, `T015`, `T016`, `T017`, `T018`, `T019`, `T020` | `package.json`, `Cargo.toml`, `tsconfig.base.json`, `rust-toolchain.toml`, `.github/workflows/ci.yml`, `contracts/openapi/3.1/README.md`, `contracts/asyncapi/3/README.md`, `contracts/json-schema/README.md`, `packages/contracts-ts/src/index.ts`, `crates/mw-contracts/src/lib.rs`, `packages/policy-gates/src/types.ts`, `crates/mw-common/src/lib.rs`, `crates/mw-events/src/lib.rs`, `crates/mw-policy/src/lib.rs`, `adr/0001-monorepo-structure.md`, `adr/0002-headers-envelopes.md`, `adr/0003-signed-loopback.md`, `adr/0004-one-sqlite-per-app.md`, `adr/0005-docker-compose-baseline.md`, `adr/0006-socket-proxy-deny-all.md`, `adr/0007-radius-private-udp.md`, `adr/0008-secrets-management.md`, `adr/0009-high-risk-no-go.md`, `decisions/resolved/D14-retention.md`, `decisions/resolved/D15-safety-sla.md`, `decisions/resolved/D16-guardian-urls.md`, `decisions/resolved/D17-authority-pdp.md`, `decisions/resolved/D18-lab-authority.md`, `decisions/resolved/D19-cosmos-licenses.md`, `decisions/resolved/D20-myth-interfaith.md`, `decisions/resolved/D21-scripture-editions.md`, `decisions/resolved/D22-research-grades.md`, `decisions/resolved/D23-corpus-rights.md`, `decisions/resolved/D24-charity-jurisdiction.md`, `decisions/resolved/D25-security-consent.md`, `decisions/resolved/D26-publicsector-constitution.md` |  |
| **W2** | `.plan/mw-blueprint/waves/W2.json` + `.plan/mw-blueprint/specs/W2.md` | `T121`, `T122`, `T123`, `T124`, `T125`, `T126`, `T127`, `T128`, `T129`, `T130`, `T131`, `T132`, `T133`, `T134` | `apps/cloud-agent/package.json`, `apps/cloud-agent/src/proxy.ts`, `apps/cloud-agent/src/docker/start.ts`, `apps/cloud-agent/src/docker/stop.ts`, `apps/cloud-agent/src/docker/restart.ts`, `apps/cloud-agent/src/docker/logs.ts`, `apps/cloud-agent/src/docker/status.ts`, `apps/isp-server/Cargo.toml`, `apps/isp-server/src/radius/server.rs`, `apps/isp-server/src/radius/handler.rs`, `apps/isp-server/src/radius/nas-allowlist.rs`, `apps/isp-server/src/radius/anti-replay.rs`, `apps/isp-server/src/routes/internal/accounting.rs`, `apps/coding-agent/package.json`, `apps/coding-agent/src/git/workspace.ts`, `apps/coding-agent/src/git/job.ts`, `apps/coding-agent/src/routes/internal/git.ts`, `apps/ai-gateway/package.json`, `apps/ai-gateway/src/router.ts`, `apps/ai-gateway/src/providers/base.ts`, `deploy/compose/apps/cloud-agent.compose.yaml`, `deploy/compose/apps/isp-server.compose.yaml`, `deploy/compose/apps/coding-agent.compose.yaml`, `deploy/compose/apps/ai-gateway.compose.yaml`, `deploy/compose/socket-proxy/docker-compose.yml`, `deploy/compose/socket-proxy/authz-policy.json`, `deploy/scripts/verify-radius.sh`, `deploy/compose/staging.compose.yaml`, `deploy/.env.staging`, `deploy/scripts/deploy.sh`, `deploy/compose/production.compose.yaml`, `deploy/.env.production`, `deploy/scripts/backup.sh`, `deploy/scripts/restore.sh`, `deploy/scripts/verify-runtime.sh` | `W1` |
| **W3** | `.plan/mw-blueprint/waves/W3.json` + `.plan/mw-blueprint/specs/W3.md` | `T141`, `T142`, `T143`, `T144`, `T145`, `T146`, `T147` | `apps/billing/package.json`, `apps/billing/src/plans.ts`, `apps/billing/src/invoices.ts`, `apps/billing/src/payments.ts`, `apps/billing/src/refunds.ts`, `apps/billing/src/dunning.ts`, `apps/billing/src/ledger.ts`, `apps/billing/db/migrations/0001_plans.sql`, `apps/billing/db/migrations/0002_subscriptions.sql`, `apps/billing/db/migrations/0003_invoices.sql`, `apps/billing/db/migrations/0004_payments.sql`, `apps/store/package.json`, `apps/store/src/catalog.ts`, `apps/store/src/orders.ts`, `apps/store/src/inventory.ts`, `apps/store/db/migrations/0001_catalog.sql`, `apps/store/db/migrations/0002_orders.sql`, `contracts/openapi/3.1/billing.yaml`, `contracts/openapi/3.1/store.yaml`, `contracts/asyncapi/3/billing.yaml`, `contracts/asyncapi/3/store.yaml`, `apps/billing/src/payments/sandbox.ts`, `apps/billing/src/tax/ppn.ts`, `apps/billing/src/tax/pph.ts` | `W2` |
| **W4** | `.plan/mw-blueprint/waves/W4.json` + `.plan/mw-blueprint/specs/W4.md` | `T151`, `T152`, `T153`, `T154`, `T155`, `T156` | `apps/portal/package.json`, `apps/portal/app/page.tsx`, `apps/portal/components/layout.tsx`, `apps/command-center/package.json`, `apps/command-center/app/dashboard/page.tsx`, `apps/docs/package.json`, `apps/docs/content/getting-started.mdx`, `apps/ai-gateway/src/cutover.ts`, `tests/mvp-smoke.test.mjs`, `apps/brand/NAME_DECISION.md`, `apps/brand/TRADEMARK_SEARCH.md`, `apps/brand/DOMAIN_ACQUISITION.md` | `W3` |
| **W5** | `.plan/mw-blueprint/waves/W5.json` + `.plan/mw-blueprint/specs/W5.md` | `T201`, `T202`, `T203` | `apps/crm/package.json`, `apps/support/package.json`, `apps/marketing/package.json`, `apps/webhooks/package.json`, `apps/integrations/package.json`, `apps/affiliate/package.json`, `apps/charity/package.json`, `apps/compliance/package.json`, `apps/monitoring/package.json`, `apps/alerts/package.json`, `apps/incidents/package.json`, `apps/probes/package.json`, `apps/analytics/package.json`, `apps/radar/package.json` | `W4` |
| **W6** | `.plan/mw-blueprint/waves/W6.json` + `.plan/mw-blueprint/specs/W6.md` | `T301`, `T302`, `T303`, `T304`, `T305` | `apps/corpus/package.json`, `apps/research/package.json`, `apps/scripture-verifier/package.json`, `apps/authority-network/package.json`, `apps/safety/package.json`, `apps/guardian/package.json`, `apps/security-engine/package.json`, `apps/global-law/package.json`, `apps/public-sector/package.json`, `apps/cosmos/package.json`, `apps/myth-engine/package.json`, `apps/lab-engine/package.json` | `W4` |
| **W7** | `.plan/mw-blueprint/waves/W7.json` + `.plan/mw-blueprint/specs/W7.md` | `T401`, `T402` | `deploy/observability/monitoring.yaml`, `deploy/observability/alerts.yaml`, `deploy/observability/incidents.yaml`, `deploy/observability/probes.yaml`, `deploy/observability/analytics.yaml`, `deploy/observability/radar.yaml`, `tests/observability-tenant-negative.test.mjs` | `W4` |
| **W8** | `.plan/mw-blueprint/waves/W8.json` + `.plan/mw-blueprint/specs/W8.md` | `T501` | `triggers/paid-pilots.md`, `triggers/arr-scaleout.md` | `W7` |

---

## 2. Global Micro-Task Checklist

### Wave W0 — Wave 0 (`.plan/mw-blueprint/waves/W0.json`)

- [x] **T001** — Initialize pnpm workspace and Cargo workspace
- [x] **T002** — Create root tsconfig and rust-toolchain
- [x] **T003** — Add CI workflow with proposed scripts
- [x] **T004** — Create contracts directories
- [x] **T005** — Generate Zod/TS types from contracts
- [x] **T006** — Generate Rust DTOs from contracts
- [x] **T007** — Create policy-gates shared types
- [x] **T008** — Create mw-common Rust crate
- [x] **T009** — Create mw-events Rust crate
- [x] **T010** — Create mw-policy evaluation traits
- [x] **T011** — Write ADR-0001 monorepo structure and workspace conventions
- [x] **T012** — Write ADR-0002 canonical headers and envelopes
- [x] **T013** — Write ADR-0003 signed loopback HMAC contract
- [x] **T014** — Write ADR-0004 one SQLite per app no shared DB
- [x] **T015** — Write ADR-0005 Docker Compose baseline centralized root
- [x] **T016** — Write ADR-0006 socket proxy deny-all policy
- [x] **T017** — Write ADR-0007 RADIUS UDP private interface only
- [x] **T018** — Write ADR-0008 secrets management 0600 env files
- [x] **T019** — Write ADR-0009 high-risk engines NO-GO plus gate tokens
- [ ] **T020** — Resolve open decisions D14 through D26

### Wave W2 — Phase 1B Infrastructure Agents (`.plan/mw-blueprint/waves/W2.json`)

- [ ] **T121** — Scaffold apps/cloud-agent socket proxy client allowlisted only
- [ ] **T122** — Add cloud-agent Docker ops start stop restart logs status via proxy
- [ ] **T123** — Scaffold apps/isp-server RADIUS UDP 1812 1813 private interface
- [ ] **T124** — Add isp-server NAS allowlist per-NAS secret anti-replay
- [ ] **T125** — Add isp-server internal accounting endpoint NAS verified
- [ ] **T126** — Scaffold apps/coding-agent Git workspaces bounded jobs
- [ ] **T127** — Add coding-agent internal git jobs endpoint bounded remotes
- [ ] **T128** — Scaffold apps/ai-gateway LLM routing provider abstraction
- [ ] **T129** — Create Compose fragments for infra agents
- [ ] **T130** — Create socket proxy compose plus authz policy
- [ ] **T131** — Add RADIUS UDP firewall rules plus healthcheck
- [ ] **T132** — Create staging Compose plus env plus deploy script
- [ ] **T133** — Create production Compose plus env manual approval
- [ ] **T134** — Create backup restore scripts plus monthly drill

### Wave W3 — Phase 1C Billing Commerce (`.plan/mw-blueprint/waves/W3.json`)

- [ ] **T141** — Scaffold apps/billing plans prices subscriptions invoices tax payments refunds dunning settlement ledger
- [ ] **T142** — Create apps/billing migrations plus tenant-scoped indexes
- [ ] **T143** — Scaffold apps/store catalog orders inventory fulfillment
- [ ] **T144** — Create apps/store migrations plus tenant scoping
- [ ] **T145** — Write billing store OpenAPI plus AsyncAPI contracts
- [ ] **T146** — Add payment provider sandbox integration
- [ ] **T147** — Add tax invoice compliance Indonesia PPN PPh

### Wave W4 — Phase 1D Portal AI Cutover MVP Smoke (`.plan/mw-blueprint/waves/W4.json`)

- [ ] **T151** — Scaffold apps/portal React Next.js plus design tokens from ui-core
- [ ] **T152** — Scaffold apps/command-center internal ops console
- [ ] **T153** — Scaffold apps/docs documentation site
- [ ] **T154** — AI gateway cutover replace Bifrost code-server
- [ ] **T155** — Run MVP smoke suite api jobs com billing portal command-center docs
- [ ] **T156** — Brand G0 gate name decision trademark domain clearance

### Wave W5 — Phase 2 Creator Content Growth (`.plan/mw-blueprint/waves/W5.json`)

- [ ] **T201** — Scaffold apps crm support marketing webhooks integrations affiliate
- [ ] **T202** — Scaffold apps charity compliance advisory schemas only
- [ ] **T203** — Scaffold observability apps monitoring alerts incidents probes analytics radar

### Wave W6 — Phase 3 High-Risk Engines (`.plan/mw-blueprint/waves/W6.json`)

- [ ] **T301** — Scaffold corpus research scripture authority engines advisory only
- [ ] **T302** — Scaffold safety compliance guardian human-review rails
- [ ] **T303** — Scaffold security-engine global-law public-sector controlled audit legal
- [ ] **T304** — Scaffold charity cosmos bounded public value
- [ ] **T305** — Scaffold myth-engine lab-engine synthesis R&D last

### Wave W7 — Phase 4 Observability Post-MVP (`.plan/mw-blueprint/waves/W7.json`)

- [ ] **T401** — Deploy observability stack monitoring alerts incidents probes analytics radar
- [ ] **T402** — Add cross-tenant negative tests observability

### Wave W8 — Phase 5 Measured Scale-Out Triggers (`.plan/mw-blueprint/waves/W8.json`)

- [ ] **T501** — Define paid pilots scale-out trigger Rp 500M ARR

---

## 3. Execution Progress Ledger

| Wave | Task Range | Completed Tasks | Last Commit SHA | Latest Verification Evidence |
|---|---|---|---|---|
| W0 | `T001`–`T020` | `19 / 20` | — | — |
| W2 | `T121`–`T134` | `0 / 14` | — | — |
| W3 | `T141`–`T147` | `0 / 7` | — | — |
| W4 | `T151`–`T156` | `0 / 6` | — | — |
| W5 | `T201`–`T203` | `0 / 3` | — | — |
| W6 | `T301`–`T305` | `0 / 5` | — | — |
| W7 | `T401`–`T402` | `0 / 2` | — | — |
| W8 | `T501`–`T501` | `0 / 1` | — | — |
