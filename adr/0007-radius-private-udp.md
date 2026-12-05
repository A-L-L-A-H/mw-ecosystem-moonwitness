# ADR-0007: RADIUS UDP on Private Interface Only

**Status:** Accepted
**Date:** 2026-12-05
**Deciders:** Runtime Foundation, ISP Foundation, Blueprint Auditor

---

## Context

`apps/isp-server` handles RADIUS authentication and accounting over UDP 1812/1813. RADIUS traffic includes shared secrets and identity/accounting attributes, so it must not be reachable from the public edge or from unrelated internal services. The approved blueprint §4.4 requires RADIUS to be bound to a private interface, restricted to an allowlist of NAS devices, and isolated on the `radius-private` network.

---

## Decision

### 1. Network and bind

- RADIUS UDP 1812 (authentication) and 1813 (accounting) bind only to a private interface inside the `radius-private` network.
- `isp-server` does not join `edge-bridge`.
- No service other than `isp-server` and explicitly approved NAS endpoints may reach `radius-private`.
- The RADIUS healthcheck includes a UDP mock probe on the private interface.

### 2. NAS allowlist and secrets

- Each NAS is identified by a stable `NAS-ID` and source IP allowlist.
- Each NAS has its own RADIUS shared secret stored as a runtime secret (0600 env file), never in Git.
- Requests from unknown IPs or unknown NAS-IDs are rejected before full RADIUS processing.
- Per-NAS secrets are rotated independently.

### 3. Accounting path

- RADIUS accounting events are forwarded only through the signed loopback endpoint `POST /internal/v1/radius/accounting` per ADR-0003.
- The loopback call requires `X-MW-Service`, `X-MW-Tenant`, timestamp, nonce, and HMAC signature.
- Anti-replay uses the ADR-0003 5-minute window plus nonce dedup.
- Accounting records are written only to `apps/isp-server/db/app.sqlite` per ADR-0004.

### 4. Firewall and observability

- Host/firewall rules default-deny UDP 1812/1813 and allow only listed NAS IPs on the private interface.
- Logs record NAS-ID, source IP, result code, timestamp, and trace/correlation ID.
- RADIUS shared secrets are never logged.
- Negative tests must prove that public-interface packets and unknown NAS packets are dropped.

---

## Consequences

### Positive

- RADIUS secrets and accounting data stay off the public edge.
- Per-NAS identity enables selective rotation and revocation.
- Signed loopback prevents unrelated internal services from injecting accounting events.

### Negative / Trade-offs

- NAS onboarding requires IP/secret/NAS-ID provisioning before traffic works.
- Firewall changes must be coordinated with NAS network changes.

### Neutral / Risks

- UDP source spoofing is mitigated by IP allowlist and shared secrets; continuous monitoring is still required.

---

## Verification

This ADR is verified by:

1. `pwsh -c "if (-not (Test-Path 'adr/0007-radius-private-udp.md')) { exit 1 }"` exits 0.
2. File contains Status=Accepted, Context, Decision, Consequences sections.
3. UDP 1812/1813 private-interface binding is documented.
4. NAS allowlist + per-NAS secret + anti-replay are documented.
5. Signed loopback accounting endpoint is documented.

---

## References

- Blueprint Foundation Plan, §4.4 (Docker/Compose Runtime Baseline)
- ADR-0003: Signed Loopback HMAC Contract
- ADR-0004: One SQLite Database Per Application
- ADR-0005: Docker Compose Runtime Baseline
- WorkGraph Phase 0 task T017
