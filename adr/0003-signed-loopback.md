# ADR-0003: Signed Loopback HMAC Contract

**Status:** Accepted
**Date:** 2026-12-05
**Deciders:** Contract Ledger, Blueprint Auditor, Foundation Architect

---

## Context

MW applications are deployed as separate services with independent SQLite databases. A small number of internal endpoints must cross an application boundary (for example, `apps/api` projecting tenant context to a domain app, or `apps/jobs` dispatching a tenant-scoped job). Because these endpoints can trigger side effects or expose identity data, they must not rely on network locality alone: any process that reaches the private network must still prove which service, tenant, and request it represents.

The approved blueprint §4.3 defines a deny-all internal surface with a short allowlist and a signed-loopback protocol. This ADR records the canonical HMAC contract, header set, replay protection, and allowed endpoints. It also removes the unsafe capabilities that were explicitly rejected in REJECT-6: arbitrary Docker control, systemd control, and unbounded workspace operations.

---

## Decision

### 1. Transport and trust boundary

- Signed loopback calls are allowed only over loopback or a private Docker network (`internal`, `agent-private`, or `radius-private`). They must never be exposed on `edge-bridge`.
- The receiving service binds internal endpoints to the private interface only and rejects requests arriving from public or unrecognized networks.
- Default posture is **deny-all**. Only the endpoint table in this ADR is allowed. Any new internal endpoint requires a new ADR or an approved amendment to this table.
- The shared HMAC secret is a 0600 runtime env value (`MW_AGENT_SECRET` or a per-service equivalent). Secrets are never stored in Git; only `.env.example` placeholders are committed.

### 2. HMAC v1 canonical string

The signer and verifier must compute the same exact byte string:

```text
v1
{method}
{canonical-path-with-sorted-query}
{tenant_id}
{timestamp-seconds}
{nonce}
{service-id}
{sha256_hex(body)}
```

Rules:

- `method` is the uppercase HTTP method (`GET`, `POST`, etc.).
- `canonical-path-with-sorted-query` is the URL path plus query parameters sorted lexicographically by key, then by value, with deterministic encoding.
- `tenant_id` is the server-derived tenant identifier for the request; it is never accepted from an untrusted client header for authorization.
- `timestamp-seconds` is Unix time in whole seconds.
- `nonce` is a base64url-encoded 32-byte random value, unique per request.
- `service-id` is the calling application name (for example `billing`, `jobs`, `api`).
- `sha256_hex(body)` is lowercase hexadecimal SHA-256 of the raw request body. For an empty body use `sha256("")`.

Signature:

```text
X-MW-Signature: v1=<hex>
```

where `<hex>` is lowercase hexadecimal `HMAC-SHA256(shared_secret, canonical_string)`.

### 3. Required internal headers

| Header | Format | Required | Purpose |
|--------|--------|----------|---------|
| `X-MW-Signature` | `v1=<hex>` | Yes | HMAC v1 signature over the canonical string |
| `X-MW-Timestamp` | Unix seconds | Yes | Replay-window check |
| `X-MW-Nonce` | `base64url(32 bytes)` | Yes | Per-request replay uniqueness |
| `X-MW-Service` | `<app-name>` | Yes | Declared calling service ID |
| `X-MW-Tenant` | `<tenant_id>` | Yes | Tenant scope of the call |
| `traceparent` / `correlation_id` | W3C / UUID | Yes | End-to-end tracing per ADR-0002 |

`tenant_id`/`org_id`, actor, role, and idempotency headers follow ADR-0002. Internal-only headers are stripped at the edge and must never be accepted from an external client.

### 4. Verification algorithm

The receiving service must:

1. Reject if the request is not on loopback/private transport.
2. Reject if the endpoint is not in the allowlist below.
3. Reject if any required header is missing or malformed.
4. Reject if `abs(now_seconds - X-MW-Timestamp) > 300` (5-minute replay window).
5. Reject if the `(service-id, nonce)` pair was seen before (in-memory or persisted dedup, scoped by tenant).
6. Recompute the canonical string and HMAC using a constant-time comparison; reject on mismatch.
7. Confirm `X-MW-Service` and `X-MW-Tenant` are authorized for that endpoint.
8. Attach a server-derived tenant context to the request. Do not trust client-supplied `tenant_id` for the resulting authorization decision.
9. Emit an audit log with service, tenant, endpoint, timestamp, nonce, signature result, and trace/correlation IDs. Audit records are immutable and retain traceability without logging secret material.

Failures return the standard error envelope from ADR-0002 with `ERR_UNAUTHENTICATED` (401) or `ERR_UNAUTHORIZED` (403).

### 5. Allowed internal endpoints (deny-all default)

| App | Endpoint | Purpose | Constraints |
|-----|----------|---------|-------------|
| `cloud-agent` | `POST /internal/v1/docker/{action}` | Allowlisted container control | `{action}` ∈ `start\|stop\|restart\|logs\|status` only; routed through socket proxy; no build/create/delete/exec |
| `isp-server` | `POST /internal/v1/radius/accounting` | NAS-verified accounting | NAS allowlist + per-NAS secret + anti-replay |
| `coding-agent` | `POST /internal/v1/git/jobs` | Approved git jobs | Approved remotes only; bounded workspaces; no arbitrary shell |
| `jobs` | `POST /internal/v1/jobs/dispatch` | Tenant-scoped job dispatch | Idempotency key required; tenant-scoped queue |
| `api` | `GET /internal/v1/tenant/{id}/context` | Identity projection only | Server-derived tenant context; no cross-tenant escalation |

**Explicitly removed per REJECT-6:** systemd control, arbitrary Docker API commands, unbounded workspace operations, and any wildcard internal route.

---

## Consequences

### Positive

- Private-network access alone is insufficient; callers must prove service identity, tenant scope, and freshness.
- Replay window and nonce dedup prevent captured signed requests from being reused.
- Deny-all allowlist keeps the internal attack surface small and reviewable.
- Canonical signing rules are deterministic across TypeScript and Rust services.
- Audit logging makes internal calls attributable without exposing secrets.

### Negative / Trade-offs

- Every caller must have the shared secret and implement canonicalization exactly; mismatches produce 401s that require careful debugging.
- Nonce dedup requires shared or per-service state and a retention policy.
- 5-minute clock skew tolerance requires reasonably synchronized hosts/containers.

### Neutral / Risks

- Header stripping at the edge is a hard dependency; if misconfigured, internal headers could be spoofed externally.
- New internal endpoints are intentionally expensive to add (ADR amendment) to prevent scope creep.

---

## Verification

This ADR is verified by:

1. `pwsh -c "if (-not (Test-Path 'adr/0003-signed-loopback.md')) { exit 1 }"` exits 0.
2. File contains Status=Accepted, Context, Decision, Consequences sections.
3. Canonical string contains all eight v1 fields in order.
4. Header table includes `X-MW-Signature`, `X-MW-Timestamp`, `X-MW-Nonce`, `X-MW-Service`, `X-MW-Tenant`.
5. Allowlist contains exactly the five approved endpoints and records REJECT-6 removals.

---

## References

- Blueprint Foundation Plan, §4.3 (Signed Loopback Contract), §4.2 (Canonical Headers & Envelopes)
- ADR-0002: Canonical Headers and Envelopes
- REJECT-6 resolution (Auditor #153)
- WorkGraph Phase 0 task T013
