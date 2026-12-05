import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = new URL("../", import.meta.url);
const projectPath = (path) => new URL(path, ROOT);
const textFile = (path) => readFileSync(projectPath(path), "utf8");

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HOST_LABEL_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/;

function validHostname(value) {
  if (typeof value !== "string" || value.length === 0 || value.length > 253) return false;
  if (value.includes("*") || /^\d+(?:\.\d+){3}$/.test(value)) return false;
  const labels = value.split(".");
  return labels.length >= 2 && labels.every((label) => HOST_LABEL_RE.test(label));
}

function walk(directory, predicate) {
  const found = [];
  if (!existsSync(directory)) return found;
  for (const entry of readdirSync(directory)) {
    const full = join(directory, entry);
    if (/^(node_modules|\.git|\.next|dist|build|tests|docs)$/.test(entry)) continue;
    const stat = statSync(full);
    if (stat.isDirectory()) found.push(...walk(full, predicate));
    else if (predicate(full)) found.push(full);
  }
  return found;
}

function sourceText() {
  const root = new URL("../", import.meta.url);
  const base = decodeURIComponent(root.pathname).replace(/^\//, "");
  const files = walk(base, (file) => /\.(?:[cm]?js|mjs|ts|tsx|jsx|rs|ya?ml|json|sh|toml)$/i.test(file));
  return files.map((file) => ({ file: relative(base, file), text: readFileSync(file, "utf8") }));
}

test("slug must be lowercase, dash-separated, and at most 63 characters", () => {
  for (const slug of ["code-server", "a", "bifrost", "123", "x".repeat(63)]) {
    assert.equal(SLUG_RE.test(slug) && slug.length <= 63, true, `expected valid slug: ${slug}`);
  }
  for (const slug of ["", "CodeServer", "-code", "code-", "code--server", "code_server", "a".repeat(64), "équipe"]) {
    assert.equal(SLUG_RE.test(slug) && slug.length <= 63, false, `expected invalid slug: ${slug}`);
  }

  const dataModel = textFile("docs/DATA_MODEL.md");
  assert.match(dataModel, /\^\[a-z0-9\]\+/);
  assert.match(dataModel, /max 63 characters/);
});

test("hostname uses DNS label rules and rejects IPs and wildcards", () => {
  for (const hostname of ["panel.example.com", "code-server.example.net", "a.b", "A-B.example.com"] ) {
    assert.equal(validHostname(hostname), true, `expected valid hostname: ${hostname}`);
  }
  for (const hostname of ["", "127.0.0.1", "*.example.com", "-bad.example.com", "bad-.example.com", "bad!name.example.com", "example"]) {
    assert.equal(validHostname(hostname), false, `expected invalid hostname: ${hostname}`);
  }

  const contract = textFile("docs/API_CONTRACT.md");
  assert.match(contract, /hostname.*lowercase or case-insensitive DNS hostname/i);
  assert.match(contract, /no IP address or wildcard/i);
});

test("port is an integer in the inclusive range 1..65535", () => {
  const validPort = (value) => Number.isInteger(value) && value >= 1 && value <= 65535;
  for (const port of [1, 3000, 65535]) assert.equal(validPort(port), true);
  for (const port of [0, 65536, -1, 3000.5, "3000", null, undefined]) assert.equal(validPort(port), false);
  assert.match(textFile("docs/API_CONTRACT.md"), /integer in the range `1\.\.65535`/);
});

test("Docker Compose subprocesses use argument arrays and forbid shell interpolation", () => {
  const architecture = textFile("docs/ARCHITECTURE.md");
  const contract = textFile("docs/API_CONTRACT.md");
  assert.match(architecture, /argument arrays/i);
  assert.match(architecture, /must not use `shell=true`, shell interpolation, or shell command strings/i);

  assert.match(contract, /Shell interpolation is forbidden/i);
  assert.match(contract, /must not set `shell=true`/i);

  for (const { file, text } of sourceText()) {
    assert.doesNotMatch(text, /\bshell\s*[:=]\s*(?:true|["'`]true)/i, `${file} enables shell execution`);
    assert.doesNotMatch(text, /(?:exec|spawn|run)\s*\([^\n]*`[^`]*\$\{/i, `${file} interpolates a shell command`);
  }
});

test("agent secret is shared by environment and cannot be exposed", () => {
  const architecture = textFile("docs/ARCHITECTURE.md");
  const contract = textFile("docs/API_CONTRACT.md");
  const env = textFile(".env.example");

  assert.match(architecture, /MW_AGENT_SECRET/);
  assert.match(architecture, /X-MW-Agent-Token/);
  assert.match(contract, /X-MW-Agent-Token: <MW_AGENT_SECRET>/);
  assert.match(contract, /Missing or mismatched secrets receive `401 Unauthorized`|exact shared secret receives `401 Unauthorized`/i);
  assert.match(contract, /never exposes environment secrets(?: in response bodies)?/i);

  assert.match(env, /^MW_AGENT_SECRET=$/m);
});

test("agent binds only to loopback port 3091", () => {
  const architecture = textFile("docs/ARCHITECTURE.md");
  const contract = textFile("docs/API_CONTRACT.md");
  assert.match(architecture, /127\.0\.0\.1:3091/);
  assert.match(contract, /127\.0\.0\.1:3091/);

  for (const { file, text } of sourceText()) {
    assert.doesNotMatch(text, /(?:0\.0\.0\.0|::):3091/, `${file} exposes agent port outside loopback`);
  }
});

test("catch-all Cloudflare ingress rule is last and returns 404", () => {
  const architecture = textFile("docs/ARCHITECTURE.md");
  assert.match(architecture, /catch-all ingress rule is last/i);
  assert.match(architecture, /http_status:404/);

  for (const { file, text } of sourceText()) {
    if (/cloudflare|tunnel|ingress/i.test(file) || /catch-all|http_status/i.test(text)) {
      const catchAll = text.search(/(?:catch-all|http_status)/i);
      assert.notEqual(catchAll, -1, `${file} is missing the catch-all ingress contract`);
      assert.doesNotMatch(text, /http_status:\s*(?!404\b)[0-9]+/i, `${file} uses a non-404 catch-all status`);
    }
  }
});

test("public hostname CNAME is proxied", () => {
  const architecture = textFile("docs/ARCHITECTURE.md");
  assert.match(architecture, /PANEL_PUBLIC_URL/);
  assert.match(architecture, /DNS CNAME record/);
  assert.match(architecture, /proxied:\s*true/i);

  for (const { file, text } of sourceText()) {
    if (/cloudflare|cname|dns/i.test(file) || /PANEL_PUBLIC_URL|proxied/i.test(text)) {
      assert.doesNotMatch(text, /proxied\s*[:=]\s*(?:false|["']false["'])/i, `${file} disables proxying`);
    }
  }
});
