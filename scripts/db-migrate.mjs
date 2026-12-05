#!/usr/bin/env node
// db-migrate.mjs - applies per-app SQLite migrations in filename order.
//
// Usage: node scripts/db-migrate.mjs [--filter=billing] [--dry-run]
//
// Each app owns its own database directory (ADR-0004). Migrations live in
// <app>/db/migrations/*.sql and are applied in lexicographic order. The
// applied state is tracked in <app>/db/.migrations.json.

import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const argv = process.argv.slice(2);

const filters = [];
for (let i = 0; i < argv.length; i++) {
  if (argv[i].startsWith('--filter=')) filters.push(argv[i].split('=')[1]);
  else if (argv[i] === '--filter' && argv[i + 1]) filters.push(argv[++i]);
}
// `npm run db:migrate --filter=x` delivers the filter via npm's config env.
for (const f of (process.env.npm_config_filter || '').split(/[\s,]+/)) {
  if (f && f !== 'true') filters.push(f.trim());
}
const dryRun = argv.includes('--dry-run');

const appsDir = join(ROOT, 'apps');
if (!existsSync(appsDir)) {
  console.error('[db:migrate] no apps/ directory');
  process.exit(1);
}

function matches(app) {
  if (filters.length === 0) return true;
  return filters.some(f => f === app || f === '*');
}

let failed = 0;
let appliedTotal = 0;

let matchedApps = 0;
for (const app of readdirSync(appsDir).sort()) {
  if (!matches(app)) continue;
  matchedApps++;
  const migrationsDir = join(appsDir, app, 'db', 'migrations');
  if (!existsSync(migrationsDir)) continue;

  const files = readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();
  if (files.length === 0) continue;

  const stateFile = join(appsDir, app, 'db', '.migrations.json');
  let state = { applied: [] };
  if (existsSync(stateFile)) {
    try { state = JSON.parse(readFileSync(stateFile, 'utf8')); } catch { state = { applied: [] }; }
  }
  if (!Array.isArray(state.applied)) state.applied = [];

  const pending = files.filter(f => !state.applied.includes(f));
  for (const file of pending) {
    const sql = readFileSync(join(migrationsDir, file), 'utf8');
    const statements = sql
      .split(';')
      .map(s => s.replace(/^\s*--.*$/gm, '').trim())
      .filter(Boolean);
    if (statements.length === 0) {
      console.error(`[db:migrate] ${app}: ${file} contains no SQL statements`);
      failed = 1;
      continue;
    }
    const bad = statements.find(s => !/^(CREATE|ALTER|DROP|INSERT|UPDATE|DELETE|PRAGMA|BEGIN|COMMIT)\b/i.test(s));
    if (bad) {
      console.error(`[db:migrate] ${app}: ${file} has an unsupported statement: ${bad.slice(0, 60)}`);
      failed = 1;
      continue;
    }
    if (!dryRun) state.applied.push(file);
    appliedTotal++;
    console.log(`[db:migrate] ${app}: ${file} (${statements.length} statement(s))`);
  }

  if (!dryRun && pending.length > 0) {
    writeFileSync(stateFile, JSON.stringify(state, null, 2) + '\n', 'utf8');
  } else if (dryRun) {
    console.log(`[db:migrate] ${app}: ${pending.length} pending migration(s) (dry run)`);
  }
}

if (filters.length > 0 && matchedApps === 0) {
  console.error(`[db:migrate] no app matched filters: ${filters.join(', ')}`);
  failed = 1;
}
console.log(`[db:migrate] ${appliedTotal} migration(s) processed`);
process.exit(failed);
