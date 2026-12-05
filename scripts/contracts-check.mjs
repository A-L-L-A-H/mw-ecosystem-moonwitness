#!/usr/bin/env node
// contracts-check.mjs - validates the contract artifacts on disk.
//
// Usage: node scripts/contracts-check.mjs [--openapi a b] [--asyncapi a b] [--json-schema a b]
//
// Without flags every contract directory is validated. With flags only the
// named contracts are validated (an unknown name is an error).

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const argv = process.argv.slice(2);

function collect(flag) {
  const names = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === flag) {
      while (i + 1 < argv.length && !argv[i + 1].startsWith('--')) names.push(argv[++i]);
    } else if (argv[i].startsWith(flag + '=')) {
      argv[i].slice(flag.length + 1).split(',').forEach(n => n && names.push(n));
    }
  }
  return names;
}

const openapi = collect('--openapi');
const asyncapi = collect('--asyncapi');
const jsonSchema = collect('--json-schema');

const hasFilters = openapi.length || asyncapi.length || jsonSchema.length;

function yamlHasKeys(file, keys) {
  const text = readFileSync(file, 'utf8');
  return keys.every(k => new RegExp('^\\s*' + k + '\\s*:', 'm').test(text));
}

function checkOpenapi(name) {
  const file = join(ROOT, 'contracts', 'openapi', '3.1', `${name}.yaml`);
  if (!existsSync(file)) {
    console.error(`[contracts] missing OpenAPI contract: ${name}`);
    return false;
  }
  if (!yamlHasKeys(file, ['openapi', 'info', 'paths'])) {
    console.error(`[contracts] ${name}.yaml is not a valid OpenAPI 3.1 document`);
    return false;
  }
  console.log(`[contracts] openapi/${name}.yaml ok`);
  return true;
}

function checkAsyncapi(name) {
  const file = join(ROOT, 'contracts', 'asyncapi', '3', `${name}.yaml`);
  if (!existsSync(file)) {
    console.error(`[contracts] missing AsyncAPI contract: ${name}`);
    return false;
  }
  if (!yamlHasKeys(file, ['asyncapi', 'info', 'channels'])) {
    console.error(`[contracts] ${name}.yaml is not a valid AsyncAPI 3 document`);
    return false;
  }
  console.log(`[contracts] asyncapi/${name}.yaml ok`);
  return true;
}

function checkJsonSchema(name) {
  const base = join(ROOT, 'contracts', 'json-schema', name);
  if (!existsSync(base)) {
    console.error(`[contracts] missing JSON Schema directory: ${name}`);
    return false;
  }
  const files = readdirSync(base).filter(f => f.endsWith('.json'));
  if (files.length === 0) {
    console.error(`[contracts] no JSON Schema files under ${name}`);
    return false;
  }
  for (const file of files) {
    try {
      JSON.parse(readFileSync(join(base, file), 'utf8'));
    } catch (err) {
      console.error(`[contracts] invalid JSON in ${name}/${file}: ${err.message}`);
      return false;
    }
  }
  console.log(`[contracts] json-schema/${name} ok`);
  return true;
}

let ok = true;

if (hasFilters) {
  openapi.forEach(n => { if (!checkOpenapi(n)) ok = false; });
  asyncapi.forEach(n => { if (!checkAsyncapi(n)) ok = false; });
  jsonSchema.forEach(n => { if (!checkJsonSchema(n)) ok = false; });
} else {
  const oaDir = join(ROOT, 'contracts', 'openapi', '3.1');
  if (existsSync(oaDir)) {
    readdirSync(oaDir).filter(f => f.endsWith('.yaml'))
      .forEach(f => { if (!checkOpenapi(f.replace(/\.yaml$/, ''))) ok = false; });
  }
  const asDir = join(ROOT, 'contracts', 'asyncapi', '3');
  if (existsSync(asDir)) {
    readdirSync(asDir).filter(f => f.endsWith('.yaml'))
      .forEach(f => { if (!checkAsyncapi(f.replace(/\.yaml$/, ''))) ok = false; });
  }
  const jsDir = join(ROOT, 'contracts', 'json-schema');
  if (existsSync(jsDir)) {
    readdirSync(jsDir).filter(d => {
      try { return statSync(join(jsDir, d)).isDirectory(); } catch { return false; }
    }).forEach(d => { if (!checkJsonSchema(d)) ok = false; });
  }
}

process.exit(ok ? 0 : 1);
