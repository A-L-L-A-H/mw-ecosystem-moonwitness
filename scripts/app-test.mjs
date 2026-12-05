#!/usr/bin/env node
// app-test.mjs - runs the app's local test suite.
//
// Test files are discovered as:
//   <app>/tests/*.test.mjs
//   <app>/src/**/*.test.mjs
//
// A `--grep <pattern>` argument restricts execution to test files whose source
// contains the pattern (matching the plan's verification convention).

import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const APP = process.cwd();
const argv = process.argv.slice(2);

let pattern = null;
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === '--grep' && argv[i + 1]) pattern = argv[i + 1];
  else if (argv[i].startsWith('--grep=')) pattern = argv[i].split('=')[1];
}

function collect(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (['node_modules', 'dist', 'build', 'target'].includes(entry)) continue;
      collect(full, acc);
    } else if (entry.endsWith('.test.mjs')) {
      acc.push(full);
    }
  }
  return acc;
}

const files = collect(join(APP, 'tests')).concat(collect(join(APP, 'src')));
if (files.length === 0) {
  console.log('[test] no test files found for this app');
  process.exit(0);
}

let failed = 0;
let executed = 0;
for (const file of files) {
  const source = readFileSync(file, 'utf8');
  if (pattern && !source.includes(pattern)) continue;
  executed++;
  const res = spawnSync(process.execPath, [file], { cwd: APP, stdio: 'inherit' });
  if (res.status !== 0) {
    console.error(`[test] FAILED ${file.slice(APP.length + 1)}`);
    failed = 1;
  } else {
    console.log(`[test] passed ${file.slice(APP.length + 1)}`);
  }
}

if (executed === 0) {
  console.error(`[test] no test file matched pattern: ${pattern}`);
  process.exit(1);
}

console.log(`[test] ${executed} test file(s) executed`);
process.exit(failed);
