export interface ReadingFluencyError {
  expected: string;
  actual: string;
  index: number;
}

export interface ReadingFluencyResult {
  wcpm: number;
  accuracyRate: number;
  totalWords: number;
  correctWords: number;
  pauseCount: number;
  errors: ReadingFluencyError[];
}

function normalizeWord(word: string): string {
  return word
    .toLocaleLowerCase('tr-TR')
    .replace(/[^\p{L}\p{N}]/gu, '');
}

/**
 * Hedef metin ile okunan (transkribe edilen) metni karşılaştırarak
 * WCPM (dakikada doğru kelime), doğruluk oranı ve hata listesi üretir.
 */
export function evaluateReadingFluency(
  targetText: string,
  transcribedText: string,
  durationSeconds: number,
  pauseCount = 0
): ReadingFluencyResult {
  const targetWords = targetText.split(/\s+/).map(normalizeWord).filter(Boolean);
  const spokenWords = transcribedText.split(/\s+/).map(normalizeWord).filter(Boolean);

  if (targetWords.length === 0 || durationSeconds <= 0) {
    return {
      wcpm: 0,
      accuracyRate: 0,
      totalWords: targetWords.length,
      correctWords: 0,
      pauseCount,
      errors: [],
    };
  }

  let correctWords = 0;
  const errors: ReadingFluencyError[] = [];

  targetWords.forEach((expected, index) => {
    const actual = spokenWords[index] ?? '[atlandı]';
    if (actual === expected) {
      correctWords += 1;
    } else {
      errors.push({ expected, actual, index });
    }
  });

  const minutes = durationSeconds / 60;
  const wcpm = Math.round(correctWords / minutes);
  const accuracyRate = Number(((correctWords / targetWords.length) * 100).toFixed(1));

  return {
    wcpm,
    accuracyRate,
    totalWords: targetWords.length,
    correctWords,
    pauseCount,
    errors,
  };
}
