# MW Control Panel Architecture

## Workspace

The repository is a monorepo with npm workspaces:

- `apps/agent`: Rust LocoRS application using SeaORM for SQLite persistence and privileged host operations.
- `apps/api`: Fastify control API that authenticates browser/API requests and communicates with the loopback agent.
- `apps/web`: Next.js UI that calls `apps/api` and never executes host commands or opens SQLite directly.

## Runtime

- The Next.js web application renders the control panel and calls Fastify routes through the configured API origin.
- Fastify is the application control API. It validates control requests, sessions, resource names, and service operations before forwarding authorized operations.
- The Rust LocoRS agent owns SQLite persistence through SeaORM entities and migrations. It listens only on `127.0.0.1:3091`.
- The Fastify API and Rust agent share `MW_AGENT_SECRET`. Agent requests include `X-MW-Agent-Token`; the agent rejects missing or mismatched secrets.
- No Next.js or Fastify process opens SQLite directly. SQLite access belongs exclusively to the LocoRS/SeaORM agent.

## Trust boundary

The public web panel never executes host commands. Next.js sends browser operations to Fastify. Fastify validates the session and operation, forwards the operation to loopback, and returns the result. The LocoRS agent validates the operation again, owns the SeaORM transaction and audit record, executes it, and returns structured JSON.

Docker Compose service operations use argument arrays. Subprocess APIs receive executable, arguments, and environment separately and must not use `shell=true`, shell interpolation, or shell command strings. Compose paths and service names are allowlisted and validated before invocation.

systemd operations are restricted to an allowlist containing exactly:

- `code-server.service`
- `bifrost`

The agent must not accept arbitrary unit names.

## Service operations

The Fastify API exposes add, edit, delete, restart, status, and log operations for Next.js. The LocoRS agent exposes the corresponding loopback operations and maintains service and deployment records through SeaORM.

## Cloudflare Tunnel

Cloudflare must use a named tunnel with remote configuration enabled. The tunnel UUID is supplied by `CF_TUNNEL_ID`; the tunnel is configured remotely and not by a checked-in credentials file.

The public hostname in `PANEL_PUBLIC_URL` is represented as a DNS CNAME record and must be marked `proxied: true`. The catch-all ingress rule is last and routes unmatched traffic to `http_status:404`.

## Security controls

- Panel sign-in uses `PANEL_USERNAME` and `PANEL_PASSWORD`.
- Sessions use `PANEL_SESSION_SECRET` and have a server-side expiration.
- Secrets are loaded from environment variables and are never returned by API responses or written to audit records.
- All mutating operations produce an `audit_log` record.
- Loopback binding and the agent secret prevent unrelated local or internet callers from invoking the agent.
