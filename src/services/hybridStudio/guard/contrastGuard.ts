import { colord, extend } from 'colord';
import a11yPlugin from 'colord/plugins/a11y';
import { PALETTE } from '../layout';

/**
 * WCAG AA kontrast koruması.
 *
 * Öğretmen veya AI bir kartın zemin rengini değiştirdiğinde metin okunamaz
 * hale gelebilir. Üreticiler bu kapıdan geçer: oran 4.5'in altındaysa metin
 * rengi yüksek kontrastlı adaya çekilir; hiçbiri yetmezse zemin %8 koyulaşır
 * veya açılır (en fazla 3 deneme).
 */

extend([a11yPlugin]);

export const WCAG_AA_NORMAL = 4.5;

export const contrastRatio = (foreground: string, background: string): number => {
  const ratio = colord(foreground).contrast(background);
  return Number.isFinite(ratio) ? Math.round(ratio * 100) / 100 : 1;
};

export interface ContrastResult {
  text: string;
  background: string;
  ratio: number;
  adjusted: boolean;
}

const shift = (color: string, amount: number): string =>
  amount < 0 ? colord(color).darken(Math.abs(amount)).toHex() : colord(color).lighten(amount).toHex();

export const ensureContrast = (
  background: string,
  preferredText: string,
  candidates: readonly string[] = [PALETTE.ink, PALETTE.paper, PALETTE.body, '#FFFFFF']
): ContrastResult => {
  const safeBackground = colord(background).isValid() ? background : PALETTE.paper;
  const safeText = colord(preferredText).isValid() ? preferredText : PALETTE.ink;

  let ratio = contrastRatio(safeText, safeBackground);
  if (ratio >= WCAG_AA_NORMAL) {
    return { text: safeText, background: safeBackground, ratio, adjusted: false };
  }

  for (const candidate of candidates) {
    if (!colord(candidate).isValid()) continue;
    const candidateRatio = contrastRatio(candidate, safeBackground);
    if (candidateRatio >= WCAG_AA_NORMAL) {
      return { text: candidate, background: safeBackground, ratio: candidateRatio, adjusted: true };
    }
  }

  // Hiçbir aday yetmedi: zemini kademeli olarak koyulaştır/açıkla.
  const luminance = colord(safeBackground).luminance();
  const direction = luminance > 0.5 ? -0.08 : 0.08;
  let nextBackground = safeBackground;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    nextBackground = shift(nextBackground, direction);
    ratio = contrastRatio(safeText, nextBackground);
    if (ratio >= WCAG_AA_NORMAL) {
      return { text: safeText, background: nextBackground, ratio, adjusted: true };
    }
  }

  const fallbackText = luminance > 0.5 ? PALETTE.ink : PALETTE.paper;
  ratio = contrastRatio(fallbackText, nextBackground);
  return { text: fallbackText, background: nextBackground, ratio, adjusted: true };
};
