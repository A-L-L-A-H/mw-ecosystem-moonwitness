#!/usr/bin/env node
// sh-run.mjs - runs a POSIX shell script portably (Linux/macOS bash, Windows Git Bash).
//
// Usage: node scripts/sh-run.mjs <script.sh> [args...]
//
// The script is first syntax-checked with `bash -n`; if that passes it is executed
// with the given arguments. Deploy scripts target Linux VPS hosts, so on Windows
// we deliberately use Git Bash rather than WSL's bash.exe shim.

import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const [script, ...args] = process.argv.slice(2);
if (!script) {
  console.error('Usage: node scripts/sh-run.mjs <script.sh> [args...]');
  process.exit(2);
}

const scriptPath = resolve(process.cwd(), script);
if (!existsSync(scriptPath)) {
  console.error(`[sh-run] script not found: ${script}`);
  process.exit(1);
}

function findBash() {
  if (process.platform !== 'win32') return 'bash';
  const candidates = [
    process.env.GIT_BASH,
    'C:\\Program Files\\Git\\bin\\bash.exe',
    'C:\\Program Files (x86)\\Git\\bin\\bash.exe',
  ].filter(Boolean);
  return candidates.find(p => existsSync(p)) || null;
}

const bash = findBash();
if (!bash) {
  console.error('[sh-run] bash not found (install Git for Windows or set GIT_BASH)');
  process.exit(1);
}

const syntax = spawnSync(bash, ['-n', scriptPath], { stdio: 'inherit' });
if (syntax.status !== 0) {
  console.error(`[sh-run] syntax check failed: ${script}`);
  process.exit(syntax.status ?? 1);
}

const run = spawnSync(bash, [scriptPath, ...args], {
  stdio: 'inherit',
  cwd: process.cwd(),
  env: { ...process.env, MW_REPO_ROOT: process.cwd() },
});
process.exit(run.status ?? 1);
