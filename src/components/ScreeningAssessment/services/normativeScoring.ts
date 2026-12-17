export type NormAgeBand = '5-7' | '8-10' | '11-13' | '14+';

export interface DomainNorm {
  mean: number;
  sd: number;
}

export interface NormativeScoreResult {
  rawScore: number;
  zScore: number;
  percentile: number;
  ageBand: NormAgeBand;
  clinicalBand: 'above_average' | 'average' | 'borderline' | 'risk';
}

const AGE_BAND_NORMS: Record<NormAgeBand, Record<string, DomainNorm>> = {
  '5-7': {
    default: { mean: 62, sd: 14 },
    selective_attention: { mean: 58, sd: 15 },
    processing_speed: { mean: 60, sd: 14 },
    working_memory: { mean: 56, sd: 15 },
  },
  '8-10': {
    default: { mean: 70, sd: 13 },
    selective_attention: { mean: 68, sd: 14 },
    processing_speed: { mean: 69, sd: 13 },
    working_memory: { mean: 66, sd: 14 },
  },
  '11-13': {
    default: { mean: 76, sd: 12 },
    selective_attention: { mean: 75, sd: 12 },
    processing_speed: { mean: 76, sd: 12 },
    working_memory: { mean: 73, sd: 13 },
  },
  '14+': {
    default: { mean: 82, sd: 11 },
    selective_attention: { mean: 81, sd: 11 },
    processing_speed: { mean: 82, sd: 11 },
    working_memory: { mean: 80, sd: 12 },
  },
};

export function resolveAgeBand(age: number): NormAgeBand {
  if (age <= 7) return '5-7';
  if (age <= 10) return '8-10';
  if (age <= 13) return '11-13';
  return '14+';
}

/**
 * Standart normal dağılım kümülatif olasılık yaklaşımı (Abramowitz & Stegun 26.2.17).
 */
function normalCdf(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const prob =
    d *
    t *
    (0.3193815 +
      t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - prob : prob;
}

/**
 * Ham skoru yaş grubuna göre z-skoru ve persentile dönüştürür.
 */
export function calculateNormativeScore(
  rawScore: number,
  age: number,
  domainId: string = 'default'
): NormativeScoreResult {
  const clamped = Math.max(0, Math.min(100, rawScore));
  const ageBand = resolveAgeBand(age);
  const bandNorms = AGE_BAND_NORMS[ageBand];
  const norm = bandNorms[domainId] ?? bandNorms.default;

  const zScore = Number(((clamped - norm.mean) / norm.sd).toFixed(2));
  const percentile = Math.max(1, Math.min(99, Math.round(normalCdf(zScore) * 100)));

  let clinicalBand: NormativeScoreResult['clinicalBand'] = 'average';
  if (zScore >= 1.0) clinicalBand = 'above_average';
  else if (zScore <= -1.5) clinicalBand = 'risk';
  else if (zScore <= -0.75) clinicalBand = 'borderline';

  return {
    rawScore: clamped,
    zScore,
    percentile,
    ageBand,
    clinicalBand,
  };
}
