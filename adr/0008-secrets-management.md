# ADR-0008: Secrets Management

**Status:** Accepted
**Date:** 2026-12-05
**Deciders:** Runtime Foundation, Security Foundation, Blueprint Auditor

---

## Context

The MW ecosystem uses many secret classes: agent HMAC keys, Better Auth secrets, SQLite/database keys, Cloudflare tunnel tokens, LLM/provider keys, RADIUS secrets, WhatsApp/Telegram credentials, and scholarly/reference API tokens. Storing real values in Git, sharing them across staging/production, or leaving them world-readable would violate the runtime baseline in blueprint §4.4 and weaken every other boundary (signed loopback, RADIUS, data ownership). This ADR fixes the canonical secret policy.

---

## Decision

### 1. Repository policy

- The Git repository contains `.env.example` files only.
- `.env.example` contains variable names, descriptions, and safe placeholders. It never contains real secrets.
- Real env files are ignored by Git.

### 2. Runtime storage

- Runtime secrets live at `/opt/mw-control-panel/runtime/.env.{staging,production}` (or the approved host equivalent).
- Runtime env files are mode `0600` and owned by the deployment user.
- Staging and production use separate secret files and values. No secret is reused across environments.
- Secret access is read-only for application containers; secrets are injected at runtime and never baked into images.

### 3. Required secret groups

| Group | Examples |
|-------|----------|
| Agent loopback | `MW_AGENT_SECRET`, per-service HMAC keys |
| Identity | Better Auth secret, session keys |
| Database | SQLite encryption keys where applicable, backup encryption keys |
| Tunnel | Cloudflare tunnel token |
| Providers | LLM/API provider keys |
| RADIUS | Per-NAS shared secrets, `NAS-ID` allowlist material |
| Messaging | WhatsApp, Telegram, SMS, email credentials |
| Scholarly/reference | Interview/panel/API credentials for advisory engines |

### 4. Rotation and audit

- Each secret has an owner, rotation interval, and revocation procedure recorded in the runtime secret registry.
- Rotation must not require code changes.
- Access to secret files is logged; secret values are never printed in logs, error envelopes, or CI output.
- Compromised secrets are rotated immediately and the incident is recorded.
- `tests/secrets.test.mjs` verifies that no real env file is tracked and that runtime file mode is 0600 where checked.

### 5. Relation to other ADRs

- Signed loopback secrets are read from this policy (ADR-0003).
- RADIUS per-NAS secrets are read from this policy (ADR-0007).
- Compose overlays reference secret names, not values (ADR-0005).

---

## Consequences

### Positive

- No secret values are committed or baked into images.
- Environment separation prevents staging credentials from unlocking production.
- Rotation is operationally defined and auditable.

### Negative / Trade-offs

- Deployment requires disciplined secret provisioning outside the repo.
- Local development needs a safe `.env.example` workflow and developer-owned env files.

### Neutral / Risks

- File mode checks depend on host OS semantics; Windows development must use equivalent ACL verification.

---

## Verification

This ADR is verified by:

1. `pwsh -c "if (-not (Test-Path 'adr/0008-secrets-management.md')) { exit 1 }"` exits 0.
2. File contains Status=Accepted, Context, Decision, Consequences sections.
3. `.env.example only`, 0600 runtime env, and secret groups are documented.
4. Rotation/audit rules are documented.

---

## References

- Blueprint Foundation Plan, §4.4 (Docker/Compose Runtime Baseline)
- ADR-0003: Signed Loopback HMAC Contract
- ADR-0005: Docker Compose Runtime Baseline
- ADR-0007: RADIUS UDP on Private Interface Only
- WorkGraph Phase 0 task T018
