#!/usr/bin/env node
// app-build.mjs - type-checks the TypeScript sources of the app in the current
// working directory. Run from an app package root: `node ../../scripts/app-build.mjs`.

import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const APP = process.cwd();

function collect(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (['node_modules', 'dist', 'build', 'target'].includes(entry)) continue;
      collect(full, acc);
    } else if (/\.tsx?$/.test(entry) && !entry.endsWith('.d.ts')) {
      acc.push(full);
    }
  }
  return acc;
}

const files = collect(join(APP, 'src'));
if (files.length === 0) {
  console.log('[build] no TypeScript sources; nothing to compile');
  process.exit(0);
}

const tsc = join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
if (!existsSync(tsc)) {
  console.error('[build] typescript is not installed at the workspace root');
  process.exit(1);
}

const res = spawnSync(process.execPath, [
  tsc,
  '--noEmit', '--skipLibCheck',
  '--target', 'ES2022',
  '--module', 'ESNext',
  '--moduleResolution', 'bundler',
  '--jsx', 'react-jsx',
  '--resolveJsonModule',
  '--esModuleInterop',
  '--strict',
  '--verbatimModuleSyntax',
  '--allowImportingTsExtensions',
  '--erasableSyntaxOnly',
  '--types', 'node',
  ...files,
], { cwd: APP, stdio: 'inherit' });

process.exit(res.status === null ? 1 : res.status);
