import { BoxMathData, BoxMathProblem, GeneratorOptions } from '../../types';
import { getRandomInt } from './helpers';

/**
 * Kutularla Matematik (Ters İşlem, Yerine Koyma, Kutu Birleştirme) Yerel Üretici
 */
export const generateOfflineBoxMath = async (options: GeneratorOptions): Promise<BoxMathData[]> => {
  const customParams = (options.customParams || {}) as Record<string, unknown>;
  const optsCustomSettings = (options.customSettings || {}) as Record<string, unknown>;
  const nested = (options.boxMath || customParams.boxMath || optsCustomSettings.boxMath || {}) as Record<string, unknown>;
  const difficulty = String(customParams.difficulty ?? options.difficulty ?? 'Orta');
  const pick = <T,>(key: string, fallback: T): T => {
    const sources: Record<string, unknown>[] = [customParams, options as Record<string, unknown>, optsCustomSettings, nested];
    for (const src of sources) {
      const val = src[key];
      if (val !== undefined && val !== null && val !== '') return val as T;
    }
    return fallback;
  };

  const worksheetCount = Math.max(1, Number(pick('worksheetCount', 1)) || 1);
  const itemCount = Math.max(4, Math.min(30, Number(pick('itemCount', 12)) || 12));
  const rawVariant = String(pick('variant', 'reverse')).toLocaleLowerCase('tr-TR');
  const variant = rawVariant === 'substitution' || rawVariant === 'simplification' ? rawVariant : 'reverse';
  const fontSizePreference = String(pick('fontSizePreference', 'medium'));
  const pages: BoxMathData[] = [];

  const getRanges = () => {
    switch (difficulty) {
      case 'Başlangıç':
        return { range: [1, 10], steps: 2, coeffRange: [1, 3] };
      case 'Zor':
        return { range: [5, 30], steps: 4, coeffRange: [1, 8] };
      case 'Uzman':
        return { range: [10, 50], steps: 6, coeffRange: [1, 12] };
      default:
        return { range: [1, 20], steps: 3, coeffRange: [1, 5] };
    }
  };

  const { range, steps, coeffRange } = getRanges();

  for (let p = 0; p < worksheetCount; p++) {
    const problems: BoxMathProblem[] = [];

    for (let i = 0; i < itemCount; i++) {
      const boxValue = getRandomInt(range[0], range[1]);
      let currentResult = 0;
      let boxCoeff = 0;
      let constSum = 0;
      const expressionParts: string[] = [];

      const numSteps = getRandomInt(2, steps);

      // Başlangıç terimi
      if (getRandomInt(0, 1) === 0) {
        const startConst = getRandomInt(1, 15);
        expressionParts.push(String(startConst));
        currentResult = startConst;
        constSum = startConst;
      } else {
        const coeff = getRandomInt(coeffRange[0], coeffRange[1]);
        expressionParts.push(`${coeff}x□`);
        currentResult = coeff * boxValue;
        boxCoeff = coeff;
      }

      for (let s = 1; s < numSteps; s++) {
        const allowSubtraction = getRandomInt(0, 1) === 0;
        if (getRandomInt(0, 1) === 0) {
          const val = getRandomInt(1, 15);
          if (allowSubtraction && constSum >= val) {
            expressionParts.push(`- ${val}`);
            currentResult -= val;
            constSum -= val;
          } else {
            expressionParts.push(`+ ${val}`);
            currentResult += val;
            constSum += val;
          }
        } else {
          const coeff = getRandomInt(coeffRange[0], coeffRange[1]);
          // Kutu katsayısı her zaman pozitif kalır (sadeleştirmede net ifade verir)
          expressionParts.push(`+ ${coeff}x□`);
          currentResult += coeff * boxValue;
          boxCoeff += coeff;
        }
      }

      const expression = expressionParts.join(' ');

      if (variant === 'reverse') {
        problems.push({
          id: `prob-${i}`,
          expression,
          targetValue: currentResult,
          answer: boxValue,
        });
      } else if (variant === 'substitution') {
        problems.push({
          id: `prob-${i}`,
          expression,
          givenValue: boxValue,
          answer: currentResult,
        });
      } else {
        // Simplification (Kutu Birleştirme): katsayı ve sabit birleştirilir
        const simplified = constSum > 0
          ? `${boxCoeff}x□ + ${constSum}`
          : `${boxCoeff}x□`;
        problems.push({
          id: `prob-${i}`,
          expression,
          givenValue: boxValue,
          answer: simplified,
          result: currentResult,
        });
      }
    }

    let title = 'Kutularla Matematik';
    let instruction = 'İşlemleri yap ve sonucu bul.';
    if (variant === 'reverse') {
      title = 'Kutularda Ters İşlem';
      instruction = 'Denklemi sağlayan kutu değerini (□) bulun.';
    } else if (variant === 'substitution') {
      title = 'Kutularla Yerine Koyma';
      instruction = 'Kutu yerine verilen sayıyı koyarak işlemin sonucunu bulun.';
    } else if (variant === 'simplification') {
      title = 'Kutu Birleştirme';
      instruction = 'İfadeyi sadeleştirerek kutu katsayısını ve sabit sayıyı birleştirin.';
    }

    pages.push({
      title,
      instruction,
      mode: variant as 'reverse' | 'substitution' | 'simplification',
      problems,
      fontSizePreference: fontSizePreference as 'small' | 'medium' | 'large',
      settings: { difficulty, itemCount, variant, fontSizePreference },
      pedagogicalNote: 'Kutu matematiği; ters işlem, yerine koyma ve cebirsel sadeleştirme becerisini güçlendirir.'
    } as BoxMathData & { activityType: string });
  }

  return pages;
};
