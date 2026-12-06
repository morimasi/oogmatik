import * as ss from 'simple-statistics';

export interface PsychometricSummary {
  mean: number;
  standardDeviation: number;
  latestZScore: number;
  trendSlope: number;
  trendDirection: 'improving' | 'stable' | 'needs_support';
}

/**
 * Öğrencinin zaman serisi performans verilerinden (okuma hızı, doğruluk vb.)
 * z-skoru ve doğrusal regresyon trendi hesaplar.
 */
export function analyzeStudentProgress(scores: number[]): PsychometricSummary {
  if (scores.length === 0) {
    return {
      mean: 0,
      standardDeviation: 0,
      latestZScore: 0,
      trendSlope: 0,
      trendDirection: 'stable',
    };
  }

  const mean = ss.mean(scores);
  const standardDeviation = scores.length > 1 ? ss.standardDeviation(scores) : 0;
  const latest = scores[scores.length - 1];
  const latestZScore =
    standardDeviation > 0 ? Number(((latest - mean) / standardDeviation).toFixed(2)) : 0;

  let trendSlope = 0;
  if (scores.length >= 2) {
    const pairs: [number, number][] = scores.map((val, idx) => [idx, val]);
    const regression = ss.linearRegression(pairs);
    trendSlope = Number(regression.m.toFixed(2));
  }

  const trendDirection: PsychometricSummary['trendDirection'] =
    trendSlope > 0.5 ? 'improving' : trendSlope < -0.5 ? 'needs_support' : 'stable';

  return {
    mean: Number(mean.toFixed(2)),
    standardDeviation: Number(standardDeviation.toFixed(2)),
    latestZScore,
    trendSlope,
    trendDirection,
  };
}
