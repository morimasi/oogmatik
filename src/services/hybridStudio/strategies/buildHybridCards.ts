import type { HybridObjectSpec } from '../../../components/hybrid-editor/types/editor.types';
import {
  A4_HEIGHT,
  CONTENT_HEIGHT,
  CONTENT_WIDTH,
  PAGE_MARGIN,
  PALETTE,
  PageFlow,
  createCircleSpec,
  createLineSpec,
  createRectSpec,
  createTextSpec,
  wrapText,
} from '../layout';

/**
 * Ortak Kart / Soru-Cevap Üreticisi.
 *
 * 5N1K, çoktan seçmeli, boşluk doldurma, mantık hataları gibi yapılar tek bir
 * taşınabilir kart grubuna dönüşür. Kart; numara balonu, soru metni, şıklar ve
 * cevap satırlarından oluşur. Tüm parçalar ayrı ayrı seçilip düzenlenebilir.
 *
 * Kural #0: öğrenci nüshasında **cevap asla basılmaz**. Gelen veride `answer`
 * alanı olsa bile üretime alınmaz.
 */

export interface CardInput {
  prompt: string;
  options?: string[];
  /** Açık uçlu cevap için çizgi sayısı. */
  lines?: number;
  label?: string;
}

const PROMPT_SIZE = 13.5;
const OPTION_SIZE = 11.5;
const LINE_HEIGHT = 19;

const safeText = (value: unknown): string =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';

export const buildCardSpecs = (
  flow: PageFlow,
  cards: CardInput[],
  options: { startIndex?: number } = {}
): number => {
  let total = 0;
  const meta = flow.generatorMeta;
  cards.forEach((card, index) => {
    const prompt = safeText(card.prompt);
    const choices = (card.options ?? []).map(safeText).filter(Boolean).slice(0, 4);
    if (!prompt && !choices.length) return;

    const number = (options.startIndex ?? 1) + index;
    const promptLines = wrapText(prompt || '—', PROMPT_SIZE, CONTENT_WIDTH - 64);
    const optionsHeight = choices.length * (LINE_HEIGHT + 3);
    const requestedLines = Math.max(0, Math.min(card.lines ?? (choices.length ? 0 : 2), 4));
    const answerHeight = requestedLines * (LINE_HEIGHT + 4);

    let cardHeight = 20 + promptLines.length * LINE_HEIGHT + optionsHeight + answerHeight;
    // Tek kart sayfadan büyükse cevap alanı kırpılır (asla taşma yok).
    if (cardHeight > CONTENT_HEIGHT) {
      cardHeight = Math.min(cardHeight, CONTENT_HEIGHT - 8);
    }
    flow.ensure(cardHeight + 12);

    const left = PAGE_MARGIN.left;
    const top = flow.y;
    const specs: HybridObjectSpec[] = [];

    specs.push(
      createRectSpec(flow.nextId('card'), {
        left,
        top,
        width: CONTENT_WIDTH,
        height: cardHeight,
        fill: PALETTE.paper,
        stroke: PALETTE.line,
        strokeWidth: 1.5,
        rx: 14,
        meta,
      })
    );

    // Numara balonu
    specs.push(
      createCircleSpec(flow.nextId('card-badge'), {
        left: left + 14,
        top: top + 14,
        radius: 12,
        fill: PALETTE.accentSoft,
        stroke: PALETTE.accent,
        strokeWidth: 1.5,
        meta,
      })
    );
    specs.push(
      createTextSpec(flow.nextId('card-number'), {
        text: String(number),
        left: left + 14,
        top: top + 17,
        width: 24,
        fontSize: 12,
        bold: true,
        fill: PALETTE.accent,
        align: 'center',
        meta,
      })
    );

    if (card.label) {
      specs.push(
        createTextSpec(flow.nextId('card-label'), {
          text: card.label.toUpperCase(),
          left: left + 36,
          top: top + 8,
          width: CONTENT_WIDTH - 60,
          fontSize: 8,
          bold: true,
          fill: PALETTE.muted,
          meta,
        })
      );
    }

    let cursor = top + (card.label ? 24 : 16);
    specs.push(
      createTextSpec(flow.nextId('card-prompt'), {
        text: promptLines.join('\n'),
        left: left + 36,
        top: cursor,
        width: CONTENT_WIDTH - 60,
        fontSize: PROMPT_SIZE,
        fill: PALETTE.ink,
        bold: true,
        lineHeight: 1.4,
        meta,
      })
    );
    cursor += promptLines.length * LINE_HEIGHT;

    choices.forEach((choice, choiceIndex) => {
      const optionTop = cursor + 3;
      specs.push(
        createCircleSpec(flow.nextId('card-option-dot'), {
          left: left + 42,
          top: optionTop + 3,
          radius: 8,
          fill: PALETTE.paper,
          stroke: PALETTE.gridLine,
          strokeWidth: 1,
          meta,
        })
      );
      specs.push(
        createTextSpec(flow.nextId('card-option-letter'), {
          text: String.fromCharCode(65 + choiceIndex),
          left: left + 42,
          top: optionTop + 5,
          width: 16,
          fontSize: 9,
          bold: true,
          fill: PALETTE.muted,
          align: 'center',
          meta,
        })
      );
      specs.push(
        createTextSpec(flow.nextId('card-option'), {
          text: choice,
          left: left + 64,
          top: optionTop,
          width: CONTENT_WIDTH - 90,
          fontSize: OPTION_SIZE,
          fill: PALETTE.body,
          meta,
        })
      );
      cursor += LINE_HEIGHT + 3;
    });

    for (let line = 0; line < requestedLines; line += 1) {
      const lineY = cursor + 14 + line * (LINE_HEIGHT + 4);
      if (lineY > top + cardHeight - 12) break;
      specs.push(
        createLineSpec(flow.nextId('card-answer-line'), {
          x1: left + 40,
          y1: lineY,
          x2: left + CONTENT_WIDTH - 24,
          y2: lineY,
          stroke: PALETTE.line,
          strokeWidth: 1,
          dash: [6, 4],
          meta,
        })
      );
    }

    flow.addObjects(specs, cardHeight);
    flow.spacer(12);
    total += cardHeight + 12;
  });
  return total;
};

/**
 * Cevap satırları için yardımcı: sayfada kalan boşluğu hesaplar.
 * (Kart üreticisi kendi içinde yönetir; dışarıdan planlama için kullanılır.)
 */
export const remainingCardSpace = (flow: PageFlow): number =>
  Math.max(0, A4_HEIGHT - PAGE_MARGIN.bottom - flow.y);
