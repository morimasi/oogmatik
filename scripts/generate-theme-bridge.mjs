#!/usr/bin/env node
/**
 * BDMIND — Sabit renk sınıfları → tema token köprüsü üreticisi
 *
 * `src/` altındaki .ts/.tsx dosyalarını tarar, Tailwind renk yardımcı sınıflarını
 * (zinc, gray, slate, ..., red aileleri) tema CSS token'larına bağlayan
 * `src/styles/theme-bridge.css` dosyasını yeniden üretir.
 *
 * Kullanım:
 *   npm run generate:theme-bridge
 *   node scripts/generate-theme-bridge.mjs
 *
 * Notlar:
 *   - Proje kökünden (veya herhangi bir dizinden) çalıştırılabilir.
 *   - Yazdırma (.worksheet-page) ve ön izleme (.preview-surface) yüzeyleri
 *     bridge seçicilerinden `:not(...)` ile hariç tutulur.
 *   - Üretilen dosya elle düzenlenmemelidir; değişiklikler bu betikte yapılmalıdır.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(ROOT, 'src');
const OUT_FILE = path.join(ROOT, 'src', 'styles', 'theme-bridge.css');

const files = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(tsx|ts)$/.test(e.name)) files.push(p);
  }
})(SRC_DIR);

const NEUTRAL = new Set(['zinc', 'gray', 'slate', 'neutral', 'stone']);
const ACCENT = new Set(['indigo', 'violet', 'purple', 'fuchsia', 'pink', 'blue', 'sky', 'cyan', 'teal']);
const SEMANTIC = { emerald: 'success', green: 'success', lime: 'success', amber: 'warning', yellow: 'warning', orange: 'warning', rose: 'danger', red: 'danger' };
const FAM = 'zinc|gray|slate|neutral|stone|indigo|violet|purple|fuchsia|pink|blue|sky|cyan|teal|emerald|green|lime|amber|yellow|orange|rose|red';
const UTIL = 'bg|text|border(?:-[trblxy])?|ring|divide|from|to|via|fill|stroke|outline|placeholder|decoration|accent|caret|shadow';
const re = new RegExp('(?<![A-Za-z0-9-])((?:[a-z0-9-]+:)*)(!?)((' + UTIL + ')-(?:' + FAM + ')-[0-9]{2,3}(?:/[0-9]{1,3})?)(?![A-Za-z0-9-])', 'g');

const tokens = new Set();
for (const f of files) {
  const s = fs.readFileSync(f, 'utf8');
  let m;
  re.lastIndex = 0;
  while ((m = re.exec(s))) {
    if (m[2]) continue; // important (!) önekli sınıflar atlanır
    const variants = m[1] ? m[1].split(':').filter(Boolean) : [];
    tokens.add((variants.length ? variants.join(':') + ':' : '') + m[3]);
  }
}

const VH = {
  dark: { p: '.dark ', s: '' }, hover: { p: '', s: ':hover' }, focus: { p: '', s: ':focus' }, 'focus-visible': { p: '', s: ':focus-visible' },
  active: { p: '', s: ':active' }, disabled: { p: '', s: ':disabled' }, 'group-hover': { p: '.group:hover ', s: '' }, 'group-focus': { p: '.group:focus ', s: '' },
  checked: { p: '', s: ':checked' }, first: { p: '', s: ':first-child' }, last: { p: '', s: ':last-child' }, odd: { p: '', s: ':nth-child(odd)' }, even: { p: '', s: ':nth-child(even)' },
};
const EXCL = ':not(.worksheet-page, .worksheet-page *, .preview-surface, .preview-surface *)';
const mix = (base, pct) => `color-mix(in srgb, ${base} ${pct}%, transparent)`;

function resolve(util, family, shade, alpha) {
  if (NEUTRAL.has(family)) {
    if (util === 'bg' || util === 'from' || util === 'to' || util === 'via' || util === 'shadow') {
      if (shade <= 50) return alpha ? mix('var(--bg-primary)', alpha) : 'var(--bg-primary)';
      if (shade <= 200) return alpha ? mix('var(--bg-secondary)', alpha) : 'var(--bg-secondary)';
      return alpha ? mix('var(--surface-panel)', alpha) : 'var(--surface-panel)';
    }
    if (util === 'text') {
      if (shade >= 800) return alpha ? mix('var(--text-primary)', alpha) : 'var(--text-primary)';
      if (shade >= 600) return alpha ? mix('var(--text-secondary)', alpha) : 'var(--text-secondary)';
      return alpha ? mix('var(--text-muted)', alpha) : 'var(--text-muted)';
    }
    return alpha ? mix('var(--border-color)', alpha) : 'var(--border-color)';
  }
  const base = ACCENT.has(family) ? 'var(--accent-color)' : `var(--${SEMANTIC[family]}-color)`;
  if (util === 'text' || util === 'placeholder' || util === 'decoration') {
    if (shade <= 300) return `color-mix(in srgb, ${base} 72%, var(--text-primary))`;
    if (alpha) return mix(base, alpha);
    return shade >= 800 ? `color-mix(in srgb, ${base} 82%, var(--text-primary))` : base;
  }
  if (shade <= 50) return alpha ? mix(base, alpha) : `color-mix(in srgb, ${base} 10%, transparent)`;
  if (shade <= 100) return alpha ? mix(base, alpha) : `color-mix(in srgb, ${base} 16%, transparent)`;
  if (shade <= 200) return alpha ? mix(base, alpha) : `color-mix(in srgb, ${base} 26%, transparent)`;
  if (shade <= 300) return alpha ? mix(base, alpha) : `color-mix(in srgb, ${base} 40%, transparent)`;
  if (shade <= 400) return alpha ? mix(base, alpha) : `color-mix(in srgb, ${base} 65%, transparent)`;
  if (alpha) return mix(base, alpha);
  if (shade >= 800) return `color-mix(in srgb, ${base} 82%, var(--text-primary))`;
  return base;
}

const props = {
  bg: 'background-color', text: 'color', border: 'border-color', 'border-t': 'border-top-color', 'border-r': 'border-right-color',
  'border-b': 'border-bottom-color', 'border-l': 'border-left-color', 'border-x': 'border-left-color; border-right-color', 'border-y': 'border-top-color; border-bottom-color',
  divide: 'border-color', ring: '--tw-ring-color', outline: 'outline-color', fill: 'fill', stroke: 'stroke',
  decoration: 'text-decoration-color', accent: 'accent-color', caret: 'caret-color', shadow: '--tw-shadow-color',
};

const groups = new Map();
function add(_key, selector, decl) {
  const g = decl;
  if (!groups.has(g)) groups.set(g, []);
  groups.get(g).push(selector);
}

for (const key of [...tokens].sort()) {
  const parts = key.split(':');
  const token = parts.pop();
  const variants = parts;
  let prefix = '', suffix = '', ok = true;
  for (const v of variants) { const h = VH[v]; if (!h) { ok = false; break; } prefix += h.p; suffix += h.s; }
  if (!ok) continue;
  const tm = token.match(/^((?:bg|text|border(?:-[trblxy])?|ring|divide|from|to|via|fill|stroke|outline|placeholder|decoration|accent|caret|shadow))-([a-z]+)-(\d+)(?:\/(\d+))?$/);
  if (!tm) continue;
  const util = tm[1], family = tm[2], shade = Number(tm[3]), alpha = tm[4] ? Number(tm[4]) : null;
  const sel = `${prefix}[class~="${key}"]${suffix}`;
  if (util === 'placeholder') {
    groups.has('') || groups.set('', []);
    const g = 'PLACEHOLDER::' + resolve('text', family, shade, alpha);
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(sel + '::placeholder' + EXCL);
    continue;
  }
  if (util === 'from' || util === 'to' || util === 'via') {
    const val = resolve('bg', family, shade, alpha);
    const g = util === 'from'
      ? `--tw-gradient-from: ${val} var(--tw-gradient-from-position); --tw-gradient-to: transparent var(--tw-gradient-to-position); --tw-gradient-stops: var(--tw-gradient-from), var(--tw-gradient-to);`
      : util === 'to'
      ? `--tw-gradient-to: ${val} var(--tw-gradient-to-position);`
      : `--tw-gradient-to: transparent var(--tw-gradient-to-position); --tw-gradient-stops: var(--tw-gradient-from), ${val} var(--tw-gradient-via-position), var(--tw-gradient-to);`;
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(sel + EXCL);
    continue;
  }
  let prop = props[util];
  if (!prop) continue;
  const val = resolve(util === 'shadow' ? 'bg' : util, family, shade, alpha);
  let decl;
  if (util.startsWith('border-') && util.length > 6) {
    const side = util.split('-')[1];
    const map = { t: 'border-top-color', r: 'border-right-color', b: 'border-bottom-color', l: 'border-left-color', x: 'border-left-color; border-right-color', y: 'border-top-color; border-bottom-color' };
    decl = map[side].split('; ').map(function (p) { return p + ': ' + val + ';'; }).join(' ');
  } else {
    decl = `${prop}: ${val};`;
  }
  if (!groups.has(decl)) groups.set(decl, []);
  groups.get(decl).push(sel + EXCL);
}

const out = [];
out.push('/* ================================================================');
out.push(' * BDMIND — Sabit renk sınıfları → tema token köprüsü (otomatik üretilir)');
out.push(' * Tailwind renk ailelerini tema token\'larına bağlar.');
out.push(' * Yazdırma (.worksheet-page) ve ön izleme (.preview-surface) hariçtir.');
out.push(' * ================================================================ */');
out.push('');
let ruleCount = 0;
for (const [decl, sels] of [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
  if (!sels.length) continue;
  // seçicileri 6'lı gruplar halinde yaz
  for (let i = 0; i < sels.length; i += 6) {
    const chunk = sels.slice(i, i + 6);
    out.push(chunk.join(',\n') + ' {\n  ' + decl.split('; ').filter(Boolean).join(';\n  ') + ';\n}');
    ruleCount++;
  }
}
// Tarihsel son işlem: çift ;; temizle ve PLACEHOLDER:: -> color:
let css = out.join('\n') + '\n';
css = css.replace(/;;/g, ';');
css = css.replace(/PLACEHOLDER::/g, 'color: ');
fs.writeFileSync(OUT_FILE, css);
console.log('tokens:', tokens.size, 'rules:', ruleCount, '->', path.relative(ROOT, OUT_FILE));
