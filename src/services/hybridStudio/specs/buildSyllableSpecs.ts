import type { HybridObjectSpec } from '../../../components/hybrid-editor/types/editor.types';
import {
  CONTENT_WIDTH,
  PAGE_MARGIN,
  PALETTE,
  PageFlow,
  SERIES_COLORS,
  createTextSpec,
  measureTextWidth,
} from '../layout';
import { hyphenateTr } from '../algorithms/hyphenation';

/**
 * Heceleme → Fabric spec (disleksi desteği).
 *
 * Her hece ayrı `Textbox`'tır: öğretmen tek heceyi taşıyabilir, rengini
 * değiştirebilir. Renkler `SERIES_COLORS` (WCAG AA) arasından döner.
 */

export interface SyllableSpecInput {
  text: string;
  colorize?: boolean;
  fontSize?: number;
  caption?: string;
}

export interface SyllableSpecResult {
  height: number;
  lines: number;
}

interface WordLayout {
  syllables: string[];
  colorIndex: number;
}

export const buildSyllableSpecs = (
  flow: PageFlow,
  input: SyllableSpecInput
): SyllableSpecResult => {
  const content = (input.text ?? '').trim();
  const fontSize = Math.max(11, Math.min(28, input.fontSize ?? 15));
  const lineHeight = fontSize * 1.7;
  const words = content.split(/\s+/).filter(Boolean);
  if (!words.length) return { height: 0, lines: 0 };

  const spaceWidth = measureTextWidth(' ', fontSize) + 4;
  const layouts: WordLayout[] = words.map((word, index) => ({
    syllables: hyphenateTr(word),
    colorIndex: index,
  }));

  // Satırları önceden hesapla: yükseklik `ensure` için gerekli.
  const lines: Array<Array<{ layout: WordLayout; width: number }>> = [];
  let currentLine: Array<{ layout: WordLayout; width: number }> = [];
  let currentWidth = 0;

  layouts.forEach((layout) => {
    const width = layout.syllables.reduce(
      (sum, syllable) => sum + measureTextWidth(syllable, fontSize) + 2,
      0
    );
    if (currentLine.length && currentWidth + spaceWidth + width > CONTENT_WIDTH) {
      lines.push(currentLine);
      currentLine = [];
      currentWidth = 0;
    }
    currentLine.push({ layout, width });
    currentWidth += (currentLine.length > 1 ? spaceWidth : 0) + width;
  });
  if (currentLine.length) lines.push(currentLine);

  const captionHeight = input.caption ? 22 : 0;
  const totalHeight = captionHeight + lines.length * lineHeight + 10;
  flow.ensure(totalHeight);

  const specs: HybridObjectSpec[] = [];
  const meta = { ...flow.generatorMeta, sourceField: 'syllables' };
  let top = flow.y;

  if (input.caption) {
    specs.push(
      createTextSpec(flow.nextId('syllable-caption'), {
        text: input.caption,
        left: PAGE_MARGIN.left,
        top,
        width: CONTENT_WIDTH,
        fontSize: 11,
        bold: true,
        fill: PALETTE.muted,
        meta,
        kind: 'syllable-caption',
      })
    );
    top += captionHeight;
  }

  lines.forEach((line) => {
    let x = PAGE_MARGIN.left;
    line.forEach((entry) => {
      entry.layout.syllables.forEach((syllable) => {
        const width = measureTextWidth(syllable, fontSize) + 2;
        specs.push(
          createTextSpec(flow.nextId('syllable-token'), {
            text: syllable,
            left: x,
            top: top + (lineHeight - fontSize * 1.35) / 2,
            width,
            fontSize,
            fill: input.colorize === false
              ? PALETTE.ink
              : SERIES_COLORS[entry.layout.colorIndex % SERIES_COLORS.length],
            meta,
            kind: 'syllable-token',
          })
        );
        x += width;
      });
      x += spaceWidth;
    });
    top += lineHeight;
  });

  flow.addObjects(specs, totalHeight);
  flow.spacer(6);

  return { height: totalHeight, lines: lines.length };
};
