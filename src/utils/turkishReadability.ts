/**
 * Türkçe Heceleme, Ateşman Okunabilirlik Skoru ve Biyonik Okuma Yardımcıları
 * Disleksi/DEHB dostu ZPD (Yakınsal Gelişim Alanı) denetimi için sıfır bağımlılıklı motor.
 */

const TR_VOWELS = 'aeıioöuüAEIİOÖUÜ';
const TR_CONSONANTS = 'bcçdfgğhjklmnprsştvyzBCÇDFGĞHJKLMNPRSŞTVYZ';

export interface ReadabilityReport {
  wordCount: number;
  sentenceCount: number;
  syllableCount: number;
  avgWordsPerSentence: number;
  avgSyllablesPerWord: number;
  atesmanScore: number;
  levelLabel: 'Çok Kolay' | 'Kolay' | 'Orta' | 'Zor' | 'Çok Zor';
  zpdMatch: boolean;
}

export interface BionicToken {
  bold: string;
  normal: string;
}

/**
 * Tek bir Türkçe kelimeyi C*VC*? kuralına göre hecelerine ayırır.
 */
export function syllabifyTurkishWord(word: string): string[] {
  const clean = word.trim();
  if (!clean) return [];

  const vowelIndices: number[] = [];
  for (let i = 0; i < clean.length; i++) {
    if (TR_VOWELS.includes(clean[i])) {
      vowelIndices.push(i);
    }
  }

  if (vowelIndices.length <= 1) {
    return [clean];
  }

  const syllables: string[] = [];
  let start = 0;

  for (let v = 0; v < vowelIndices.length - 1; v++) {
    const currentVowel = vowelIndices[v];
    const nextVowel = vowelIndices[v + 1];
    const consonantsBetween = nextVowel - currentVowel - 1;

    let splitAt: number;
    if (consonantsBetween === 0) {
      splitAt = nextVowel;
    } else if (consonantsBetween === 1) {
      splitAt = nextVowel - 1;
    } else {
      splitAt = nextVowel - 1;
    }

    // Ünsüz kümesi kontrolü: sadece geçerli Türkçe harfler
    if (splitAt > start && TR_CONSONANTS.includes(clean[splitAt - 1]) === false && consonantsBetween > 1) {
      splitAt = currentVowel + 1;
    }

    syllables.push(clean.slice(start, splitAt));
    start = splitAt;
  }

  syllables.push(clean.slice(start));
  return syllables.filter((s) => s.length > 0);
}

/**
 * Verilen Türkçe metindeki toplam hece sayısını hesaplar.
 */
export function countTurkishSyllables(text: string): number {
  const words = text
    .replace(/[^\p{L}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 0);

  return words.reduce((sum, word) => sum + Math.max(1, syllabifyTurkishWord(word).length), 0);
}

/**
 * Ateşman (1997) Türkçe Okunabilirlik Formülü:
 * Puan = 198.825 - 40.175 * (Hece/Kelime) - 2.610 * (Kelime/Cümle)
 */
export function evaluateTurkishReadability(text: string, targetGrade = 4): ReadabilityReport {
  const trimmed = text.trim();
  if (!trimmed) {
    return {
      wordCount: 0,
      sentenceCount: 0,
      syllableCount: 0,
      avgWordsPerSentence: 0,
      avgSyllablesPerWord: 0,
      atesmanScore: 100,
      levelLabel: 'Çok Kolay',
      zpdMatch: true,
    };
  }

  const words = trimmed
    .replace(/[^\p{L}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 0);

  const sentences = trimmed
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  const wordCount = Math.max(1, words.length);
  const sentenceCount = Math.max(1, sentences.length);
  const syllableCount = countTurkishSyllables(trimmed);

  const avgWordsPerSentence = Number((wordCount / sentenceCount).toFixed(2));
  const avgSyllablesPerWord = Number((syllableCount / wordCount).toFixed(2));

  const rawScore = 198.825 - 40.175 * avgSyllablesPerWord - 2.61 * avgWordsPerSentence;
  const atesmanScore = Math.max(0, Math.min(100, Math.round(rawScore)));

  let levelLabel: ReadabilityReport['levelLabel'] = 'Orta';
  if (atesmanScore >= 90) levelLabel = 'Çok Kolay';
  else if (atesmanScore >= 70) levelLabel = 'Kolay';
  else if (atesmanScore >= 50) levelLabel = 'Orta';
  else if (atesmanScore >= 30) levelLabel = 'Zor';
  else levelLabel = 'Çok Zor';

  // Sınıf seviyesine göre ZPD uygunluğu (1-4. sınıf >= 65, 5-8. sınıf >= 45)
  const minExpected = targetGrade <= 4 ? 65 : 45;
  const zpdMatch = atesmanScore >= minExpected;

  return {
    wordCount,
    sentenceCount,
    syllableCount,
    avgWordsPerSentence,
    avgSyllablesPerWord,
    atesmanScore,
    levelLabel,
    zpdMatch,
  };
}

/**
 * Biyonik Okuma: Kelimenin ilk %40-50'lik kısmını sabitleme noktası olarak ayırır.
 */
export function formatBionicWord(word: string): BionicToken {
  const trimmed = word.trim();
  if (trimmed.length <= 1) {
    return { bold: trimmed, normal: '' };
  }

  let pivot = Math.ceil(trimmed.length / 2);
  if (trimmed.length === 3) pivot = 2;
  if (trimmed.length > 5) pivot = Math.ceil(trimmed.length * 0.4);

  return {
    bold: trimmed.slice(0, pivot),
    normal: trimmed.slice(pivot),
  };
}
