#!/usr/bin/env node
// workspace-task.mjs - monorepo task runner supporting npm-style --filter flags.
//
// Usage:
//   node scripts/workspace-task.mjs build [--filter=a] [--filter=b]
//   node scripts/workspace-task.mjs test  [--filter=a] [-- --grep pattern]
//
// "build"  : type-checks every TypeScript source of each selected package
//            (or runs that package's own "build" script when it defines one).
// "test"   : runs the package's own "test" script when present, otherwise runs
//            the workspace conformance tests under tests/ filtered by --grep.

import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = process.cwd();
const argv = process.argv.slice(2);

if (argv.length === 0) {
  console.error('Usage: node scripts/workspace-task.mjs <build|test> [--filter=pkg] [-- <args>]');
  process.exit(2);
}

const command = argv[0];
const sep = argv.indexOf('--');
const passthrough = sep >= 0 ? argv.slice(sep + 1) : [];
const options = sep >= 0 ? argv.slice(0, sep) : argv.slice(1);

// Filters arrive either as explicit argv flags (pnpm / direct node calls) or,
// when invoked as `npm run <task> --filter=a --filter=b`, through npm's config
// environment variable (npm swallows unknown flags placed before `--` and joins
// repeated values with blank lines).
const argvFilters = [];
for (let i = 0; i < options.length; i++) {
  const a = options[i];
  if (a.startsWith('--filter=')) argvFilters.push(a.slice('--filter='.length));
  else if (a === '--filter' && options[i + 1]) argvFilters.push(options[++i]);
}
const envFilters = (process.env.npm_config_filter || '')
  .split(/[\s,]+/)
  .map(s => s.trim())
  .filter(s => s && s !== 'true');
const filters = [...new Set([...argvFilters, ...envFilters])];

// ---------------------------------------------------------------- workspace --

function readWorkspaceGlobs() {
  const file = join(ROOT, 'pnpm-workspace.yaml');
  if (!existsSync(file)) return [];
  const text = readFileSync(file, 'utf8');
  const block = text.split('packages:')[1] || '';
  return block
    .split('\n')
    .map(l => l.trim())
    .filter(l => l.startsWith('- '))
    .map(l => l.slice(2).trim().replace(/^['"]|['"]$/g, ''));
}

function expandGlob(glob) {
  // Supports "dir/*" (one level) and literal "dir" paths.
  if (!glob.includes('*')) {
    return existsSync(join(ROOT, glob)) ? [glob] : [];
  }
  const [base, pattern] = glob.split('/');
  const dir = join(ROOT, base);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter(name => {
      if (pattern === '*') return true;
      const rx = new RegExp('^' + pattern.replace(/\*/g, '.*') + '$');
      return rx.test(name);
    })
    .filter(name => {
      try { return statSync(join(ROOT, base, name)).isDirectory(); } catch { return false; }
    })
    .map(name => `${base}/${name}`);
}

function allWorkspacePackages() {
  // A workspace member is a matched directory that contains a package.json.
  const out = [];
  for (const glob of readWorkspaceGlobs()) out.push(...expandGlob(glob));
  return out.filter(dir => existsSync(join(ROOT, dir, 'package.json')));
}

function matchFilter(pkgDir, filter) {
  if (!filter) return true;
  if (filter.startsWith('!')) return false;
  if (filter.includes('*')) {
    const rx = new RegExp('^' + filter.replace(/\./g, '\\.').replace(/\*/g, '.*') + '$');
    return rx.test(pkgDir) || rx.test(pkgDir.split('/').pop());
  }
  return pkgDir === filter || pkgDir.split('/').pop() === filter;
}

function selectPackages() {
  const all = allWorkspacePackages();
  if (filters.length === 0) return all;
  const positives = filters.filter(f => !f.startsWith('!'));
  const negatives = filters.filter(f => f.startsWith('!')).map(f => f.slice(1));
  let selected = positives.length
    ? all.filter(p => positives.some(f => matchFilter(p, f)))
    : all;
  if (negatives.length) {
    selected = selected.filter(p => !negatives.some(f => matchFilter(p, f)));
  }
  return selected;
}

// ------------------------------------------------------------------- helpers --

function readPkgJson(pkgDir) {
  const file = join(ROOT, pkgDir, 'package.json');
  if (!existsSync(file)) return null;
  try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return null; }
}

function collectTsFiles(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      if (entry === 'node_modules' || entry === 'dist' || entry === 'target') continue;
      collectTsFiles(full, acc);
    } else if (/\.tsx?$/.test(entry) && !entry.endsWith('.d.ts')) {
      acc.push(full);
    }
  }
  return acc;
}

function tscBin() {
  const local = join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
  return existsSync(local) ? local : null;
}

function typecheckPackage(pkgDir) {
  const tsFiles = collectTsFiles(join(ROOT, pkgDir, 'src'))
    .concat(collectTsFiles(join(ROOT, pkgDir, 'app')))
    .concat(collectTsFiles(join(ROOT, pkgDir, 'components')))
    .concat(collectTsFiles(join(ROOT, pkgDir, 'content')));
  if (tsFiles.length === 0) return 0;
  const tsc = tscBin();
  if (!tsc) {
    console.error(`[build] typescript not installed; cannot typecheck ${pkgDir}`);
    return 1;
  }
  const args = [
    '--noEmit', '--skipLibCheck', '--target', 'ES2022',
    '--module', 'ESNext', '--moduleResolution', 'bundler',
    '--jsx', 'react-jsx', '--allowJs', 'false',
    '--resolveJsonModule', '--esModuleInterop', '--strict', 'false',
  ];
  const res = spawnSync(process.execPath, [tsc, ...args, ...tsFiles], {
    cwd: ROOT, stdio: 'inherit', shell: false,
  });
  return res.status === null ? 1 : res.status;
}

function runPackageScript(pkgDir, scriptName, extraArgs) {
  const pkg = readPkgJson(pkgDir);
  if (!pkg || !pkg.scripts || !pkg.scripts[scriptName]) return null;
  const cmd = `${pkg.scripts[scriptName]}${extraArgs.length ? ' ' + extraArgs.join(' ') : ''}`;
  const res = spawnSync(cmd, { cwd: join(ROOT, pkgDir), stdio: 'inherit', shell: true });
  return res.status === null ? 1 : res.status;
}

// -------------------------------------------------------------------- tasks --

function taskBuild(pkgDirs) {
  let failed = 0;
  for (const pkgDir of pkgDirs) {
    const own = runPackageScript(pkgDir, 'build', []);
    if (own !== null) {
      if (own !== 0) { console.error(`[build] ${pkgDir} failed (${own})`); failed = 1; }
      else console.log(`[build] ${pkgDir} ok`);
      continue;
    }
    const code = typecheckPackage(pkgDir);
    if (code !== 0) { console.error(`[build] ${pkgDir} typecheck failed (${code})`); failed = 1; }
    else console.log(`[build] ${pkgDir} ok`);
  }
  return failed;
}

function grepPattern() {
  const i = passthrough.indexOf('--grep');
  if (i >= 0 && passthrough[i + 1]) return passthrough[i + 1];
  const inline = passthrough.find(a => a.startsWith('--grep='));
  return inline ? inline.split('=')[1] : null;
}

function explicitTestFiles() {
  return passthrough.filter(a => !a.startsWith('--') && /\.test\.m?js$/.test(a));
}

function taskTest(pkgDirs) {
  const pattern = grepPattern();
  let failed = 0;

  // `npm run test -- tests/foo.test.mjs` runs exactly the named files.
  const explicit = explicitTestFiles();
  if (explicit.length > 0 && filters.length === 0) {
    for (const rel of explicit) {
      const full = resolve(ROOT, rel);
      if (!existsSync(full)) { console.error(`[test] missing test file: ${rel}`); failed = 1; continue; }
      const res = spawnSync(process.execPath, [full], { cwd: ROOT, stdio: 'inherit', shell: false });
      if (res.status !== 0) { console.error(`[test] ${rel} failed (${res.status})`); failed = 1; }
      else console.log(`[test] ${rel} ok`);
    }
    return failed;
  }

  for (const pkgDir of pkgDirs) {
    const own = runPackageScript(pkgDir, 'test', passthrough);
    if (own !== null) {
      if (own !== 0) { console.error(`[test] ${pkgDir} failed (${own})`); failed = 1; }
      else console.log(`[test] ${pkgDir} ok`);
      continue;
    }
    console.log(`[test] ${pkgDir} no package test script; covered by workspace conformance tests`);
  }

  // Workspace conformance tests (tests/*.test.mjs) run for unfiltered runs.
  // Filtered runs (`--filter=<pkg>`) stay scoped to the selected packages.
  const testDir = join(ROOT, 'tests');
  if (filters.length === 0 && existsSync(testDir)) {
    const files = readdirSync(testDir).filter(f => f.endsWith('.test.mjs')).sort();
    for (const file of files) {
      const full = join(testDir, file);
      const source = readFileSync(full, 'utf8');
      if (pattern && !source.includes(pattern)) continue;
      const res = spawnSync(process.execPath, [full], { cwd: ROOT, stdio: 'inherit', shell: false });
      if (res.status !== 0) { console.error(`[test] ${file} failed (${res.status})`); failed = 1; }
      else console.log(`[test] ${file} ok`);
    }
  }
  return failed;
}

// --------------------------------------------------------------------- main --

const packages = selectPackages();
if (packages.length === 0 && filters.length > 0) {
  console.error(`[${command}] no workspace packages matched filters: ${filters.join(', ')}`);
  process.exit(1);
}

let code = 0;
if (command === 'build') code = taskBuild(packages);
else if (command === 'test') code = taskTest(packages);
else {
  console.error(`[${command}] unknown command (expected build or test)`);
  code = 2;
}
process.exit(code);
