import { describe, it, expect } from 'vitest';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

describe('theme-bridge.css güncel kalma kontrolü', () => {
  it('üretici çalıştırılınca committed dosya değişmez', () => {
    const file = resolve(process.cwd(), 'src/styles/theme-bridge.css');
    const before = readFileSync(file, 'utf8');
    execSync('node scripts/generate-theme-bridge.mjs', { cwd: process.cwd(), stdio: 'pipe' });
    const after = readFileSync(file, 'utf8');
    expect(after, 'theme-bridge.css üretici çıktısıyla eşleşmiyor — npm run generate:theme-bridge çalıştırın').toBe(before);
  });
});
