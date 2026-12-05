/**
 * Phosphor ikonlarını derleme zamanında tek bir TS kaydına aktarır.
 *
 * Çalışma zamanında node_modules içinden `import.meta.glob` ile binlerce SVG
 * çekmek paketi şişirdiği için, yalnız ihtiyaç duyulan ikonlar burada
 * `phosphorIcons.ts` dosyasına gömülür. Kaynak lisansı MIT'tir.
 *
 * Kullanım: node scripts/extract-phosphor-icons.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const assetDir = resolve(root, 'node_modules/@phosphor-icons/core/assets/regular');
const target = resolve(root, 'src/services/hybridStudio/assets/phosphorIcons.ts');

const ICONS = [
  'star',
  'pencil-simple',
  'book-open-text',
  'calculator',
  'clock',
  'map-pin',
  'puzzle-piece',
  'lightbulb',
  'trophy',
  'backpack',
  'paint-brush',
  'magnifying-glass',
  'ruler',
  'scales',
  'leaf',
  'globe-hemisphere-east',
];

const entries = [];
for (const name of ICONS) {
  try {
    const svg = readFileSync(resolve(assetDir, `${name}.svg`), 'utf8').trim();
    entries.push([name, svg]);
  } catch {
    console.warn(`[phosphor] atlandı (bulunamadı): ${name}`);
  }
}

const lines = [
  '/**',
  ' * Phosphor ikon kaydı — `@phosphor-icons/core` (MIT) regular setinden',
  ' * `scripts/extract-phosphor-icons.mjs` ile üretildi. Elle düzenlemeyin.',
  ' */',
  '',
  'export const PHOSPHOR_ICON_NAMES = [',
  ...entries.map(([name]) => `  '${name}',`),
  '] as const;',
  '',
  'export type PhosphorIconName = (typeof PHOSPHOR_ICON_NAMES)[number];',
  '',
  'export const PHOSPHOR_ICONS: Record<string, string> = {',
  ...entries.map(([name, svg]) => `  ${JSON.stringify(name)}: ${JSON.stringify(svg)},`),
  '};',
  '',
];

mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, lines.join('\n'), 'utf8');
console.log(`[phosphor] ${entries.length} ikon yazıldı → ${target}`);
