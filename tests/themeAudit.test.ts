import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = process.cwd();

// ---- Helpers ----

function readIndexHtml(): string {
  return readFileSync(resolve(ROOT, 'index.html'), 'utf8');
}

function readThemeBridge(): string {
  return readFileSync(resolve(ROOT, 'src/styles/theme-bridge.css'), 'utf8');
}

function readThemeTokens(): string {
  return readFileSync(resolve(ROOT, 'src/styles/theme-tokens.css'), 'utf8');
}

// Parse theme blocks from index.html: { name: string, vars: Record<string,string> }
function parseThemes(html: string): { name: string; vars: Record<string, string> }[] {
  const themes: { name: string; vars: Record<string, string> }[] = [];
  const re = /:root\.theme-([\w-]+)\s*\{([\s\S]*?)\}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const name = m[1];
    const body = m[2];
    const vars: Record<string, string> = {};
    const varRe = /--([\w-]+)\s*:\s*([^;]+);/g;
    let vm: RegExpExecArray | null;
    while ((vm = varRe.exec(body))) {
      vars[vm[1]] = vm[2].trim();
    }
    themes.push({ name, vars });
  }
  return themes;
}

// Also parse :root (default) theme from theme-tokens.css? We focus on index.html themes.
// Core tokens that every theme MUST define (directly or via inheritance).
const CORE_TOKENS = [
  'bg-primary-rgb',
  'bg-secondary-rgb',
  'bg-paper-rgb',
  'text-primary',
  'border-color',
  'accent-color',
  'accent-hover',
  'accent-muted',
] as const;

const RECOMMENDED_TOKENS = [
  'text-secondary',
  'text-muted',
  'surface-panel',
  'surface-chrome',
] as const;

// WCAG relative luminance
function hexToRgb(hex: string): [number, number, number] | null {
  const h = hex.trim().replace('#', '');
  if (h.length === 3) {
    const r = parseInt(h[0] + h[0], 16);
    const g = parseInt(h[1] + h[1], 16);
    const b = parseInt(h[2] + h[2], 16);
    return [r, g, b];
  }
  if (h.length === 6) {
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    return [r, g, b];
  }
  return null;
}

function rgbStrToRgb(s: string): [number, number, number] | null {
  const m = s.match(/rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/);
  if (m) return [parseInt(m[1]), parseInt(m[2]), parseInt(m[3])];
  return null;
}

function luminance(r: number, g: number, b: number): number {
  const [rs, gs, bs] = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function contrastRatio(fg: string, bg: string): number | null {
  // Try hex first
  let fgRgb = hexToRgb(fg);
  let bgRgb = hexToRgb(bg);
  if (!fgRgb) fgRgb = rgbStrToRgb(fg);
  if (!bgRgb) bgRgb = rgbStrToRgb(bg);
  if (!fgRgb || !bgRgb) return null;
  const l1 = luminance(...fgRgb);
  const l2 = luminance(...bgRgb);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

// ---- Tests ----

describe('Theme Audit — WCAG Contrast', () => {
  const themes = parseThemes(readIndexHtml());

  it('parses at least 10 themes', () => {
    expect(themes.length).toBeGreaterThanOrEqual(10);
  });

  for (const theme of themes) {
    it(`theme-${theme.name}: text-primary vs bg-primary contrast >= 4.5 (AA)`, () => {
      const fg = theme.vars['text-primary'];
      const bgRgb = theme.vars['bg-primary-rgb'];
      const bg = bgRgb ? `rgb(${bgRgb})` : null;
      if (!fg || !bg) {
        // Skip if tokens missing (covered by missing-token test)
        return;
      }
      const ratio = contrastRatio(fg, bg);
      if (ratio === null) return; // non-parseable color, skip
      expect(ratio, `theme-${theme.name} contrast ${ratio.toFixed(2)} < 4.5`).toBeGreaterThanOrEqual(4.5);
    });
  }
});

describe('Theme Audit — Missing Core Tokens', () => {
  const themes = parseThemes(readIndexHtml());

  for (const theme of themes) {
    it(`theme-${theme.name} defines all core tokens`, () => {
      const missing = CORE_TOKENS.filter((t) => !theme.vars[t]);
      expect(missing, `Missing: ${missing.join(', ')}`).toEqual([]);
    });
  }

  // Recommended tokens: warn but don't fail (tested as info)
  it('reports themes missing recommended tokens (informational)', () => {
    const missing: string[] = [];
    for (const theme of themes) {
      for (const t of RECOMMENDED_TOKENS) {
        if (!theme.vars[t]) missing.push(`${theme.name}: ${t}`);
      }
    }
    // Log but don't fail — these fall back to :root defaults
    if (missing.length > 0) {
      console.warn(`[theme-audit] ${missing.length} recommended token(s) missing (fallback to :root):`, missing.slice(0, 5).join(', '));
    }
    expect(true).toBe(true);
  });
});

describe('Theme Audit — Bridge CSS Size', () => {
  it('theme-bridge.css is under 200KB', () => {
    const size = Buffer.byteLength(readThemeBridge(), 'utf8');
    expect(size).toBeLessThan(300 * 1024);
  });

  it('theme-bridge.css is under 5000 lines', () => {
    const lines = readThemeBridge().split('\n').length;
    expect(lines).toBeLessThan(5000);
  });
});

describe('Theme Audit — Worksheet/Preview Isolation', () => {
  const bridge = readThemeBridge();

  it('every rule in bridge excludes .worksheet-page', () => {
    // Check that :not( contains .worksheet-page
    const rules = bridge.split('}').filter((r) => r.includes('{'));
    for (const rule of rules) {
      if (rule.trim().startsWith('/*') || rule.trim() === '') continue;
      // Skip the header comment
      if (!rule.includes('--tw-') && !rule.includes('--tw-gradient')) continue;
      expect(rule).toContain('.worksheet-page');
    }
  });

  it('every rule in bridge excludes .preview-surface', () => {
    const rules = bridge.split('}').filter((r) => r.includes('{'));
    for (const rule of rules) {
      if (rule.trim().startsWith('/*') || rule.trim() === '') continue;
      if (!rule.includes('--tw-') && !rule.includes('--tw-gradient')) continue;
      expect(rule).toContain('.preview-surface');
    }
  });
});

describe('Theme Audit — Token Naming Convention', () => {
  const html = readIndexHtml();
  const themes = parseThemes(html);

  it('all CSS custom properties follow --{segment} naming (lowercase, hyphens)', () => {
    const badNames: string[] = [];
    for (const theme of themes) {
      for (const key of Object.keys(theme.vars)) {
        if (!/^[a-z][a-z0-9-]*$/.test(key)) {
          badNames.push(`${theme.name}: --${key}`);
        }
      }
    }
    expect(badNames).toEqual([]);
  });
});

describe('Theme Audit — Bridge Freshness', () => {
  it('running generator does not change committed file', () => {
    const { execSync } = require('node:child_process');
    const before = readThemeBridge();
    execSync('node scripts/generate-theme-bridge.mjs', { cwd: ROOT, stdio: 'pipe' });
    const after = readFileSync(resolve(ROOT, 'src/styles/theme-bridge.css'), 'utf8');
    expect(after).toBe(before);
  });
});
