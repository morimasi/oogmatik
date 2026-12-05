import Hypher from 'hypher';
import turkishPatterns from 'hyphenation.tr';

/**
 * Türkçe heceleme — `hypher` + `hyphenation.tr` TeX desenleri.
 *
 * `Hyphenopoly` tarayıcıda WASM + Web Worker kullanır; headless üretim ve
 * jsdom testleri için uygun değildir. `hypher` saf JavaScript'tir ve aynı
 * desenleri senkron uygular.
 *
 * Sözleşme:
 * - Girdi kelimesi görüntülendiği gibi korunur (büyük/küçük harf, noktalama).
 * - Hece dizisi her zaman en az bir öğe döndürür; motor hata verirse kelime
 *   bölünmez (asla içerik kaybı yok).
 */

const hyphenator = new Hypher(turkishPatterns);

const WORD_PATTERN = /[\p{L}]+/gu;

export const hyphenateTr = (word: string): string[] => {
  const clean = (word ?? '').trim();
  if (!clean) return [];
  try {
    const parts = hyphenator.hyphenate(clean);
    if (!parts.length) return [clean];
    return parts;
  } catch {
    return [clean];
  }
};

/** Cümledeki her kelimenin hecelerini, kelime sırasını koruyarak döndürür. */
export const hyphenateSentence = (text: string): string[][] => {
  const words = (text ?? '').split(/\s+/).filter(Boolean);
  return words.map((word) => hyphenateTr(word));
};

/**
 * Metni hece parçalarına ayırır; kelime dışı karakterler (boşluk, noktalama)
 * ayrı `plain` parçalar olarak korunur. Düzen motoru bu listeyi akıtır.
 */
export interface SyllableSegment {
  text: string;
  /** Aynı kelimenin heceleri aynı indeksi paylaşır. */
  wordIndex: number;
  isWord: boolean;
}

export const splitSyllableSegments = (text: string): SyllableSegment[] => {
  const segments: SyllableSegment[] = [];
  let wordIndex = -1;
  const source = text ?? '';
  let lastIndex = 0;

  const pushPlain = (value: string): void => {
    if (!value) return;
    segments.push({ text: value, wordIndex: -1, isWord: false });
  };

  source.replace(WORD_PATTERN, (match, offset: number) => {
    pushPlain(source.slice(lastIndex, offset));
    wordIndex += 1;
    hyphenateTr(match).forEach((syllable) => {
      segments.push({ text: syllable, wordIndex, isWord: true });
    });
    lastIndex = offset + match.length;
    return match;
  });

  pushPlain(source.slice(lastIndex));
  return segments;
};
