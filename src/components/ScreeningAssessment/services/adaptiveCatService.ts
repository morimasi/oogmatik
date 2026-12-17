export interface CatItem {
  id: string;
  /** Ayırt edicilik parametresi (a) */
  discrimination: number;
  /** Zorluk parametresi (b), tipik olarak -3 ile +3 arası */
  difficulty: number;
  /** Şansla doğru bilme parametresi (c) */
  guessing?: number;
}

export interface CatResponseRecord {
  item: CatItem;
  isCorrect: boolean;
}

export interface CatState {
  theta: number;
  seMeasurement: number;
  administeredCount: number;
  shouldStop: boolean;
}

/**
 * 3-Parametreli Lojistik Model (3PL IRT) doğru cevap olasılığı.
 */
export function irtProbability(theta: number, item: CatItem): number {
  const a = item.discrimination;
  const b = item.difficulty;
  const c = item.guessing ?? 0;
  const expVal = Math.exp(-a * (theta - b));
  return c + (1 - c) / (1 + expVal);
}

/**
 * Fisher Bilgi Fonksiyonu: Belirli bir theta düzeyinde maddenin sağladığı bilgi.
 */
export function itemInformation(theta: number, item: CatItem): number {
  const a = item.discrimination;
  const c = item.guessing ?? 0;
  const p = irtProbability(theta, item);
  const q = 1 - p;
  if (p <= c || q <= 0) return 0;
  const num = a * a * Math.pow(p - c, 2) * q;
  const den = Math.pow(1 - c, 2) * p;
  return den > 0 ? num / den : 0;
}

/**
 * Maximum Fisher Information (MFI) ile bir sonraki en bilgilendirici maddeyi seçer.
 */
export function selectNextItem(
  itemBank: CatItem[],
  administeredIds: ReadonlySet<string>,
  currentTheta: number
): CatItem | null {
  let bestItem: CatItem | null = null;
  let maxInfo = -1;

  for (const item of itemBank) {
    if (administeredIds.has(item.id)) continue;
    const info = itemInformation(currentTheta, item);
    if (info > maxInfo) {
      maxInfo = info;
      bestItem = item;
    }
  }

  return bestItem;
}

/**
 * EAP (Expected A Posteriori) ile yetenek (theta) ve standart hata (SE) kestirimi.
 */
export function estimateAbilityEAP(
  responses: CatResponseRecord[],
  seThreshold = 0.35,
  minItems = 5,
  maxItems = 15
): CatState {
  if (responses.length === 0) {
    return { theta: 0, seMeasurement: 1, administeredCount: 0, shouldStop: false };
  }

  // -4 ile +4 arasında 41 noktalı Gauss-Hermite benzeri ızgara integrasyonu
  const gridPoints = 41;
  const minT = -4;
  const maxT = 4;
  const step = (maxT - minT) / (gridPoints - 1);

  let weightSum = 0;
  let weightedThetaSum = 0;
  const posteriors: { t: number; w: number }[] = [];

  for (let i = 0; i < gridPoints; i++) {
    const t = minT + i * step;
    // Standart normal prior N(0,1)
    let logLikelihood = -0.5 * t * t;

    for (const rec of responses) {
      const p = Math.max(1e-6, Math.min(1 - 1e-6, irtProbability(t, rec.item)));
      logLikelihood += rec.isCorrect ? Math.log(p) : Math.log(1 - p);
    }

    const w = Math.exp(logLikelihood);
    posteriors.push({ t, w });
    weightSum += w;
    weightedThetaSum += t * w;
  }

  const theta = weightSum > 0 ? weightedThetaSum / weightSum : 0;
  let variance = 0;
  for (const p of posteriors) {
    const normW = weightSum > 0 ? p.w / weightSum : 0;
    variance += normW * Math.pow(p.t - theta, 2);
  }

  const seMeasurement = Number(Math.sqrt(Math.max(0.01, variance)).toFixed(3));
  const roundedTheta = Number(theta.toFixed(3));
  const count = responses.length;
  const shouldStop = count >= maxItems || (count >= minItems && seMeasurement <= seThreshold);

  return {
    theta: roundedTheta,
    seMeasurement,
    administeredCount: count,
    shouldStop,
  };
}
