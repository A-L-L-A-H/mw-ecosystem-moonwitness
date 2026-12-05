import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = decodeURIComponent(new URL("../", import.meta.url).pathname).replace(/^\//, "");

function text(path) {
  return readFileSync(join(ROOT, path), "utf8");
}

function walk(directory) {
  const files = [];
  if (!existsSync(directory)) return files;
  for (const entry of readdirSync(directory)) {
    const full = join(directory, entry);
    if (/^(node_modules|\.git|\.next|dist|build)$/.test(entry)) continue;
    const stat = statSync(full);
    if (stat.isDirectory()) files.push(...walk(full));
    else files.push(full);
  }
  return files;
}

test("root package declares the three required workspaces", () => {
  const pkg = JSON.parse(text("package.json"));
  assert.deepEqual(pkg.workspaces, ["apps/agent", "apps/api", "apps/web"]);
});

test("agent, API, and web workspace directories exist", () => {
  for (const workspace of ["apps/agent", "apps/api", "apps/web"]) {
    assert.equal(existsSync(join(ROOT, workspace)), true, `${workspace} must exist`);
  }
});

test("architecture assigns SQLite only to the Rust agent", () => {
  const architecture = text("docs/ARCHITECTURE.md");
  assert.match(architecture, /apps\/agent.*LocoRS.*SeaORM/i);
  assert.match(architecture, /apps\/api.*Fastify/i);
  assert.match(architecture, /apps\/web.*Next\.js/i);
  assert.match(architecture, /SQLite access belongs exclusively to the LocoRS\/SeaORM agent/i);
});

test("web and API contain no direct SQLite or obsolete database dependencies", () => {
  for (const workspace of ["apps/web", "apps/api"]) {
    if (!existsSync(join(ROOT, workspace))) continue;
    const files = walk(join(ROOT, workspace));
    for (const file of files) {
      if (!/\.(?:[cm]?js|mjs|ts|tsx|jsx|json|toml)$/i.test(file)) continue;
      const content = readFileSync(file, "utf8");
      assert.doesNotMatch(content, /(?:better-sqlite3|PocketBase|pocketbase)/i, `${file} contains a direct database dependency`);
    }
  }
});

test("named tunnel and catch-all ingress contracts are represented in the monorepo docs", () => {
  const architecture = text("docs/ARCHITECTURE.md");
  assert.match(architecture, /CF_TUNNEL_ID/);
  assert.match(architecture, /catch-all ingress rule is last/i);
  assert.match(architecture, /http_status:404/);
  assert.match(architecture, /proxied: true/i);
});
