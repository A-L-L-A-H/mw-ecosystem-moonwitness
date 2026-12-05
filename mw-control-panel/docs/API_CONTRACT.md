# API Contract

## Applications

- `apps/web` is Next.js and contains UI and browser-facing server integration only.
- `apps/api` is Fastify and owns HTTP session validation plus forwarding to the loopback agent.
- `apps/agent` is Rust LocoRS with SeaORM and owns SQLite and privileged host operations.

## Authentication

Control API routes require an authenticated session. Password comparison and session secrets are server-side.

Loopback agent requests use:

```text
X-MW-Agent-Token: <MW_AGENT_SECRET>
```

The LocoRS agent listens on `127.0.0.1:3091`. Missing or mismatched secrets receive `401 Unauthorized`.

## Fastify control endpoints

All paths are relative to the Fastify API origin unless prefixed through the Next.js integration.

### Add service

```http
POST /api/services
Content-Type: application/json
```

Creates a service record and deployment record through the loopback agent.

### Edit service

```http
PATCH /api/services/:slug
Content-Type: application/json
```

Updates an existing service. `:slug` must match the service identifier and may not be changed through this endpoint.

### Delete service

```http
DELETE /api/services/:slug
```

Deletes the service and performs the corresponding host operation.

### Restart service

```http
POST /api/services/:slug/restart
```

Requests a restart through the loopback agent.

### Status

```http
GET /api/services/:slug/status
```

Returns the current status reported by the loopback agent.

### Logs

```http
GET /api/services/:slug/logs
```

Returns the bounded service log reported by the loopback agent.

The collection endpoint `GET /api/services` returns all services.

## Resource validation

- `slug`: `^[a-z0-9]+(?:-[a-z0-9]+)*$`, maximum 63 characters.
- `hostname`: lowercase or case-insensitive DNS hostname; labels match `^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$`; no IP address or wildcard.
- `port`: integer in the range `1..65535`.

## Docker Compose operations

Fastify sends only validated slugs to the Rust agent. The LocoRS agent invokes Docker Compose with an argument array:

```text
docker compose -f <validated compose file> <operation> <validated service>
```

Shell interpolation is forbidden. The implementation must not set `shell=true`.

## systemd operations

Before restart or status operations, the agent validates the unit as exactly:

- `code-server.service`
- `bifrost`

## LocoRS loopback agent contract

The Rust LocoRS agent has a loopback-only HTTP API:

- binds to `127.0.0.1:3091` only;
- validates `X-MW-Agent-Token` on every route;
- validates operation names and resource identifiers;
- owns SeaORM entities, migrations, and SQLite transactions;
- writes `audit_log` entries for mutating operations;
- never exposes environment secrets;
- returns structured JSON errors with no command or shell text.

## Response format

Success responses use JSON. Errors use a JSON object containing `error` and, where useful, `code`. Mutating operations are persisted and audited by the agent.
