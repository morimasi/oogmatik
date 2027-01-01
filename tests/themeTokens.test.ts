import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { THEME_GROUPS } from '../src/components/SettingsModal';

const read = (rel: string) => readFileSync(resolve(process.cwd(), rel), 'utf8');

const CORE_TOKENS = [
  '--bg-primary',
  '--surface-panel',
  '--accent-color',
  '--text-primary',
  '--text-secondary',
  '--text-muted',
  '--border-color',
] as const;

type ThemeBlock = { selector: string; body: string };

function parseBlocks(text: string): ThemeBlock[] {
  const blocks: ThemeBlock[] = [];
  const re = /(^|\n)([^\n{]*\.theme-[a-z0-9-]+[^\n{]*)\{/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const selector = m[2].trim();
    const openIndex = text.indexOf('{', m.index + m[0].length - 1);
    let depth = 0;
    let j = openIndex;
    for (; j < text.length; j++) {
      if (text[j] === '{') depth++;
      else if (text[j] === '}') {
        depth--;
        if (depth === 0) {
          j++;
          break;
        }
      }
    }
    const body = text.slice(openIndex + 1, j - 1);
    blocks.push({ selector, body });
  }
  return blocks;
}

describe('theme tokens — her temanın çekirdek CSS tokenları', () => {
  const cssSources = [
    read('src/styles/theme-tokens.css'),
    read('src/styles/theme-oled.css'),
  ];

  const allBlocks: ThemeBlock[] = cssSources.flatMap(parseBlocks);

  const byTheme = new Map<string, string>();
  for (const block of allBlocks) {
    const match = block.selector.match(/theme-([a-z0-9-]+)/);
    if (!match) continue;
    const id = match[1];
    byTheme.set(id, (byTheme.get(id) ?? '') + block.body + '\n');
  }

  const themeIds = THEME_GROUPS.flatMap((g) => g.themes.map((t) => t.id));

  it('SettingsModal ile CSS kaynakları aynı 42 temayı kapsar', () => {
    expect(themeIds).toHaveLength(42);
    for (const id of themeIds) {
      expect(byTheme.has(id), `CSS'te tema bloğu bulunamadı: ${id}`).toBe(true);
    }
  });

  for (const id of themeIds) {
    it(`${id} çekirdek tokenları tanımlar`, () => {
      const body = byTheme.get(id) ?? '';
      for (const token of CORE_TOKENS) {
        expect(
          new RegExp(token.replace(/-/g, '\\-') + '\\s*:').test(body),
          `${id} teması ${token} tokenını tanımlamıyor`,
        ).toBe(true);
      }
    });
  }
});