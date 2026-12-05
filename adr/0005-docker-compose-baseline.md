# ADR-0005: Docker Compose Runtime Baseline

**Status:** Accepted
**Date:** 2026-12-05
**Deciders:** Runtime Foundation, Foundation Alignment, Blueprint Auditor

---

## Context

The MW ecosystem has many applications with different trust levels: public-facing, internal-only, agent/control-plane, RADIUS/ISP, backup, and advisory/high-risk engines. Without a single runtime topology, deployments drift: ports are accidentally published, networks overlap trust zones, volumes are shared incorrectly, or staging and production leakage occurs. The approved blueprint §4.4 establishes one centralized Compose root with per-app fragments, five network zones, per-app volumes, hardened images, health/readiness gates, backup/restore, and staging/production separation.

---

## Decision

### 1. Centralized Compose root

All Docker Compose definitions live under `deploy/compose/`:

```text
deploy/compose/
├── base.compose.yaml
├── networks.compose.yaml
├── volumes.compose.yaml
├── staging.compose.yaml
├── production.compose.yaml
└── apps/*.compose.yaml
```

- `base.compose.yaml` defines common image/runtime defaults.
- `networks.compose.yaml` defines the five network zones.
- `volumes.compose.yaml` defines named volumes.
- `apps/*.compose.yaml` defines per-app services only.
- `staging.compose.yaml` and `production.compose.yaml` are environment overlays.
- This is **one centralized Compose project root**, not one independent Compose project per app. Per-app fragments compose into the environment-specific project.

### 2. Network topology

| Network | Members | Purpose |
|---------|---------|---------|
| `edge-bridge` | `cloudflared` + explicit public origins only | Public ingress; no internal services |
| `internal` | `api`, `jobs`, `com`, `ai-gateway`, domain apps (`internal: true`) | Service-to-service traffic |
| `agent-private` | `api`/`jobs` ↔ `cloud-agent`/`coding-agent` + socket proxy only | Agent control plane; no edge |
| `radius-private` | `isp-server` + approved NAS UDP endpoints only | RADIUS 1812/1813 |
| `backup` | Backup runner + app volumes (read-only) | Backup/restore; no edge/agent access |

Networks are not cross-connected. A container joins only the networks it needs.

### 3. Volumes

- One named SQLite volume per app (`api-data`, `billing-data`, `store-data`, ...).
- Each volume is RW-mounted by exactly one app.
- Backup runners mount volumes read-only (`ro`).
- No app mounts another app's data volume RW.

### 4. Image and container hardening

- Multi-stage builds, digest-pinned base images, non-root UID.
- `cap_drop: ALL`, `no-new-privileges: true`.
- Lockfile-based builds.
- CI builds once with provenance; deploy uses immutable `sha256` digests.
- All containers define healthchecks with `start_period`, `timeout`, and `retries`.
- Readiness includes migration version.
- Tunnel must not mask 503 responses.
- RADIUS healthcheck includes a UDP mock check.

### 5. Staging and production separation

- Separate project names, paths, networks, volumes, secrets, tunnel hostnames, providers, and DNS.
- Staging uses synthetic data and fake providers.
- Production requires manual approval.
- A staging compromise must not grant access to production networks, volumes, secrets, or tunnel hostnames.

### 6. Backup, restore, and deploy gates

- Nightly SQLite online backup / `VACUUM INTO` per app.
- Retention: 14 days / 8 weeks / 12 months encrypted off-host.
- Monthly restore drill into a fresh Compose project.
- Deploy order: approve config → verify digests/snapshot → static gates → backup → pull immutable images → `compose config -q` → deploy with health gates → smoke suite → evidence.
- Rollback triggers: health failure, core 5xx, auth failure, proxy violation, RADIUS negative, corruption, or failed smoke.

---

## Consequences

### Positive

- One reviewable topology with explicit trust boundaries.
- Per-app volumes match ADR-0004 data ownership.
- Immutable digests and health gates reduce accidental regressions.
- Staging/prod isolation prevents credential and data bleed.

### Negative / Trade-offs

- Centralized Compose requires discipline when adding app fragments.
- More networks and healthchecks increase configuration complexity.
- Manual production approval slows releases intentionally.

### Neutral / Risks

- Tunnel/proxy misconfiguration can still mask upstream failures; smoke tests and 503 passthrough checks are mandatory.
- Backup volume permissions must be audited regularly to prevent unintended write access.

---

## Verification

This ADR is verified by:

1. `pwsh -c "if (-not (Test-Path 'adr/0005-docker-compose-baseline.md')) { exit 1 }"` exits 0.
2. File contains Status=Accepted, Context, Decision, Consequences sections.
3. Centralized Compose root and fragment paths are documented.
4. Five networks and per-app volume rules are documented.
5. Image hardening, health/readiness, backup/restore, and staging/prod separation are documented.

---

## References

- Blueprint Foundation Plan, §4.4 (Docker/Compose Runtime Baseline)
- ADR-0001: Monorepo Structure and Workspace Conventions
- ADR-0004: One SQLite Database Per Application
- WorkGraph Phase 0 task T015
