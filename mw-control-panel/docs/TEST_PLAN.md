# Contract Trap Test Plan

The repository contract tests run directly under Node's built-in test runner.

## Required proof

```powershell
Set-Location z:\repo\mw-control-panel
node --test tests\*.test.mjs
```


## Covered invariants

- Slug format and maximum length.
- DNS hostname label format and rejection of IP/wildcard values.
- Integer port range `1..65535`.
- Docker Compose argument arrays, shell interpolation prohibition, and `shell=true` prohibition.
- Shared `MW_AGENT_SECRET` header contract and secret non-exposure.
- Rust agent loopback bind `127.0.0.1:3091`.
- Catch-all Cloudflare ingress ordering and `http_status:404`.
- Public hostname CNAME with `proxied: true`.
- No credentials or private-key material in source; `.env.example` remains placeholder-only.

The assertions are deterministic and require no live services or credentials.
