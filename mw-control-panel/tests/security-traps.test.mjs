import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = decodeURIComponent(new URL("../", import.meta.url).pathname).replace(/^\//, "");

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

function sourceFiles() {
  return walk(ROOT, (file) => /\.(?:[cm]?js|mjs|ts|tsx|jsx|rs|py|go|sh|ya?ml|json|toml)$/i.test(file));
}

function sourceText(file) {
  return readFileSync(file, "utf8");
}

test("no credentials or private keys are committed to source", () => {
  const forbiddenPatterns = [
    /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/,
    /(?:PANEL_PASSWORD|PANEL_SESSION_SECRET|MW_AGENT_SECRET|CF_API_TOKEN|CF_ACCOUNT_ID|CF_ZONE_ID|CF_TUNNEL_ID)\s*[:=]\s*["'][^"'\r\n]{8,}["']/i,
    /(?:sk-[A-Za-z0-9]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|AIza[A-Za-z0-9_-]{30,})/,
  ];

  for (const file of sourceFiles()) {
    const text = sourceText(file);
    for (const pattern of forbiddenPatterns) {
      assert.doesNotMatch(text, pattern, `${relative(ROOT, file)} contains credential material matching ${pattern}`);
    }
  }

  if (existsSync(join(ROOT, ".env"))) {
    const env = readFileSync(join(ROOT, ".env"), "utf8");
    assert.equal(/^(?!\s*(?:#|$)).+\S+=\S+/m.test(env), false, ".env must not contain a configured secret in a source tree");
  }
});

test("environment template is placeholder-only for secrets", () => {
  const envPath = join(ROOT, ".env.example");
  assert.equal(existsSync(envPath), true);
  const env = readFileSync(envPath, "utf8");
  for (const key of ["PANEL_PASSWORD", "PANEL_SESSION_SECRET", "MW_AGENT_SECRET", "CF_API_TOKEN", "CF_ACCOUNT_ID", "CF_ZONE_ID", "CF_TUNNEL_ID"]) {
    assert.match(env, new RegExp(`^${key}=$`, "m"), `${key} must have an empty placeholder`);
  }
});

test("loopback agent and catch-all tunnel contracts remain secret-free", () => {
  const architecture = readFileSync(join(ROOT, "docs", "ARCHITECTURE.md"), "utf8");
  const api = readFileSync(join(ROOT, "docs", "API_CONTRACT.md"), "utf8");

  assert.match(architecture, /127\.0\.0\.1:3091/);
  assert.doesNotMatch(architecture, /(?:password|secret|token)\s*[:=]\s*["'][^"']+["']/i);
  assert.doesNotMatch(api, /(?:MW_AGENT_SECRET)\s*[:=]\s*["'][^"']+["']/i);
});

test("dangerous shell and arbitrary host execution patterns are absent", () => {
  for (const file of sourceFiles()) {
    const text = sourceText(file);
    assert.doesNotMatch(text, /(?:child_process|subprocess)[\s\S]{0,300}(?:shell\s*[:=]\s*true|["']bash["']|["']sh["'])/i, `${relative(ROOT, file)} appears to enable shell execution`);
    assert.doesNotMatch(text, /(?:exec|spawn|run)\s*\([^\n]*\$\{[^}]+\}/i, `${relative(ROOT, file)} appears to interpolate host commands`);
  }
});
