# ADR-0006: Socket Proxy Deny-All Policy

**Status:** Accepted
**Date:** 2026-12-05
**Deciders:** Runtime Foundation, Blueprint Auditor, Foundation Architect

---

## Context

`cloud-agent` and `coding-agent` need limited Docker visibility for operational tasks, but mounting the host Docker socket directly into an agent would grant root-equivalent control over the host. That would violate the centralized runtime topology (ADR-0005), the signed loopback allowlist (ADR-0003), and the REJECT-6 removal of arbitrary Docker/systemd/workspace operations. A narrowly scoped Docker socket proxy is required so agents can perform only explicitly approved actions.

---

## Decision

### 1. Placement

- `docker-socket-proxy` runs only on the `agent-private` network.
- It is not attached to `edge-bridge`, `internal`, `radius-private`, or `backup`.
- Agents reach it only through signed loopback calls to `cloud-agent` endpoints allowed by ADR-0003.
- No container other than the socket proxy receives direct Docker socket access.

### 2. Allowlist (default deny)

Only these Docker API capabilities are enabled:

- `_ping`
- `version`
- `info`
- `containers/list`
- `containers/inspect`
- `containers/logs`
- `containers/start`
- `containers/stop`
- `containers/restart`
- `images/list`
- `images/inspect`

All other endpoints are denied by default.

### 3. Explicit deny list

The following are always denied:

- `build`
- `networks`
- `volumes`
- `secrets`
- `configs`
- `exec`
- `create`
- `delete`
- `system`
- `nodes`
- `swarm`
- `tasks`
- `services`

### 4. Interaction with signed loopback

- Only `POST /internal/v1/docker/{action}` with `{action}` ∈ `start|stop|restart|logs|status` is exposed through `cloud-agent`.
- The proxy capability `containers/*` supports those actions. `status` maps to `containers/inspect` or `containers/list`, never to arbitrary API paths.
- Every call carries the HMAC v1 headers from ADR-0003 and is audited.
- The caller's `X-MW-Service` and `X-MW-Tenant` must be authorized for the target container. A tenant may not control another tenant's container.

### 5. Runtime posture

- Proxy runs non-root with `cap_drop: ALL` and `no-new-privileges: true`.
- Proxy configuration is reviewed in `deploy/compose/apps/cloud-agent.compose.yaml` and checked by `tests/network-boundary.test.mjs`.
- Any new allowlist entry requires an ADR amendment and a negative test proving the previous default-deny behavior still holds.

---

## Consequences

### Positive

- Agents cannot create, delete, exec into, or inspect secrets/configs through Docker.
- Host compromise via Docker socket is materially reduced.
- Allowlist is small enough to audit mechanically.

### Negative / Trade-offs

- Some operational workflows become impossible without human/control-plane intervention.
- New container capabilities require an ADR change and test updates.

### Neutral / Risks

- A misconfigured proxy could still expose denied endpoints; CI must assert the configuration and network attachment.

---

## Verification

This ADR is verified by:

1. `pwsh -c "if (-not (Test-Path 'adr/0006-socket-proxy-deny-all.md')) { exit 1 }"` exits 0.
2. File contains Status=Accepted, Context, Decision, Consequences sections.
3. Allowlist and deny list match blueprint §4.4.
4. Proxy is attached only to `agent-private`.
5. REJECT-6 removals are preserved.

---

## References

- Blueprint Foundation Plan, §4.4 (Docker/Compose Runtime Baseline), §4.3 (Signed Loopback)
- ADR-0003: Signed Loopback HMAC Contract
- ADR-0005: Docker Compose Runtime Baseline
- REJECT-6 resolution (Auditor #153)
- WorkGraph Phase 0 task T016
