#!/usr/bin/env node
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const ROOT = process.cwd();

try {
  const before = readFileSync(`${ROOT}/src/styles/theme-bridge.css`, 'utf8');
  execSync('node scripts/generate-theme-bridge.mjs', { cwd: ROOT, stdio: 'pipe' });
  const after = readFileSync(`${ROOT}/src/styles/theme-bridge.css`, 'utf8');
  if (before !== after) {
    console.error('[pre-commit] theme-bridge.css is out of date. Run: npm run generate:theme-bridge');
    process.exit(1);
  }
  console.log('[pre-commit] theme-bridge.css is up to date.');
} catch (e) {
  console.error('[pre-commit] Error:', e.message);
  process.exit(1);
}
