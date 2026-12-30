/**
 * Analiz modülü veri normalizasyonu ve anonim dışa aktarma.
 * Sahte/sabit metrik üretmez; yalnızca gerçek değerlendirme kayıtlarını kullanır.
 */

import { SavedAssessment } from '../types';
import { anonymizeStudentId } from './aiTelemetryService';
import { escapeHtml, formatTrDate, KVKK_EXPORT_META } from './studentExportService';

export type AnalyticsPeriod = '30d' | 'term' | 'all';

export const ANALYTICS_PERIOD_LABELS: Record<AnalyticsPeriod, string> = {
  '30d': 'Son 30 Gün',
  term: 'Bu Dönem (180 Gün)',
  all: 'Tümü',
};

export interface NormalizedRoadmapItem {
  activityId: string;
  reason: string;
  frequency: string;
}

export interface NormalizedChartItem {
  label: string;
  value: number;
  fullMark: number;
}

export interface NormalizedAssessment {
  id: string;
  createdAt: string;
  scores: Record<string, number>;
  overallSummary: string;
  strengths: string[];
  weaknesses: string[];
  roadmap: NormalizedRoadmapItem[];
  chartData: NormalizedChartItem[];
  linkedGoalId?: string;
  linkedGoalTitle?: string;
}

export interface TrendPoint {
  date: string;
  dateLabel: string;
  scores: Record<string, number>;
  average: number;
}

const toFiniteNumber = (value: unknown, fallback = 0): number => {
  const num = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(num) ? num : fallback;
};

const toStringArray = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];

const normalizeScores = (value: unknown): Record<string, number> => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return {};
  const result: Record<string, number> = {};
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    const num = typeof raw === 'number' ? raw : Number(raw);
    if (Number.isFinite(num)) result[key] = num;
  }
  return result;
};

/** Eski/eksik kayıtlarda çökmeden güvenli değerlendirme nesnesi üretir. */
export const normalizeAssessment = (raw: SavedAssessment): NormalizedAssessment => {
  const report = raw?.report;
  const analysis = report && typeof report.analysis === 'object' && report.analysis !== null ? report.analysis : undefined;
  const roadmapRaw = Array.isArray(report?.roadmap) ? report.roadmap : [];
  const chartRaw = Array.isArray(report?.chartData) ? report.chartData : [];

  return {
    id: typeof raw?.id === 'string' ? raw.id : 'unknown',
    createdAt: typeof raw?.createdAt === 'string' ? raw.createdAt : '',
    scores: normalizeScores(report?.scores),
    overallSummary: typeof report?.overallSummary === 'string' ? report.overallSummary : '',
    strengths: toStringArray(analysis?.strengths),
    weaknesses: toStringArray(analysis?.weaknesses),
    roadmap: roadmapRaw.map((item) => ({
      activityId: typeof item?.activityId === 'string' ? item.activityId : '',
      reason: typeof item?.reason === 'string' ? item.reason : '',
      frequency: typeof item?.frequency === 'string' ? item.frequency : '',
    })),
    chartData: chartRaw.map((item) => ({
      label: typeof item?.label === 'string' ? item.label : '',
      value: toFiniteNumber(item?.value),
      fullMark: toFiniteNumber(item?.fullMark, 100),
    })),
    linkedGoalId: typeof raw?.linkedGoalId === 'string' ? raw.linkedGoalId : undefined,
    linkedGoalTitle: typeof raw?.linkedGoalTitle === 'string' ? raw.linkedGoalTitle : undefined,
  };
};

export const sortAssessmentsDesc = (assessments: SavedAssessment[]): SavedAssessment[] =>
  [...assessments].sort(
    (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  );

/** Dönem filtresi: son 30 gün, bu dönem (180 gün) veya tümü. */
export const filterAssessmentsByPeriod = (
  assessments: SavedAssessment[],
  period: AnalyticsPeriod,
  now: Date = new Date()
): SavedAssessment[] => {
  if (period === 'all') return [...assessments];
  const days = period === '30d' ? 30 : 180;
  const cutoff = now.getTime() - days * 24 * 60 * 60 * 1000;
  return assessments.filter((assessment) => {
    const time = new Date(assessment.createdAt || 0).getTime();
    return Number.isFinite(time) && time >= cutoff;
  });
};

/** Gerçek puanlardan artan sıralı trend noktaları üretir. */
export const buildTrendSeries = (assessments: SavedAssessment[]): { keys: string[]; points: TrendPoint[] } => {
  const sortedAsc = [...assessments].sort(
    (a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime()
  );
  const normalized = sortedAsc.map(normalizeAssessment);
  const keys = Array.from(new Set(normalized.flatMap((item) => Object.keys(item.scores))));

  const points = normalized.map((item) => {
    const values = Object.values(item.scores);
    const average =
      values.length > 0 ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : 0;
    const date = new Date(item.createdAt);
    const dateLabel = Number.isNaN(date.getTime())
      ? '-'
      : date.toLocaleDateString('tr-TR', { month: 'short', day: 'numeric' });
    return { date: item.createdAt, dateLabel, scores: item.scores, average };
  });

  return { keys, points };
};

export interface AnonymousAnalyticsExport {
  generatedAt: string;
  studentRef: string;
  period: AnalyticsPeriod;
  assessmentCount: number;
  kvkk: { anonymized: true; note: string };
  assessments: Array<{
    date: string;
    scores: Record<string, number>;
    summary: string;
    strengths: string[];
    weaknesses: string[];
    linkedGoalTitle?: string;
  }>;
}

/** KGKK Madde 6: öğrenci adı/ID'si olmadan, OGR- hash referansıyla dışa aktarma verisi. */
export const buildAnonymizedAnalyticsExport = (
  assessments: SavedAssessment[],
  studentId: string,
  period: AnalyticsPeriod = 'all'
): AnonymousAnalyticsExport => {
  const normalized = sortAssessmentsDesc(assessments).map(normalizeAssessment);
  return {
    generatedAt: new Date().toISOString(),
    studentRef: anonymizeStudentId(studentId),
    period,
    assessmentCount: normalized.length,
    kvkk: KVKK_EXPORT_META,
    assessments: normalized.map((item) => ({
      date: item.createdAt,
      scores: item.scores,
      summary: item.overallSummary,
      strengths: item.strengths,
      weaknesses: item.weaknesses,
      linkedGoalTitle: item.linkedGoalTitle,
    })),
  };
};

/** İzole yazdırma için A4, Lexend ve anonim HTML raporu. */
export const buildAnalyticsReportHtml = (payload: AnonymousAnalyticsExport): string => {
  const rows = payload.assessments
    .map((item) => {
      const scores = Object.entries(item.scores)
        .map(([key, value]) => `${escapeHtml(key)}: ${value}`)
        .join(', ');
      return `<tr>
        <td>${escapeHtml(formatTrDate(item.date))}</td>
        <td>${escapeHtml(scores || '-')}</td>
        <td>${escapeHtml(item.summary)}</td>
        <td>${escapeHtml(item.linkedGoalTitle || '-')}</td>
      </tr>`;
    })
    .join('');

  return `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8" />
<title>Analiz Raporu — ${escapeHtml(payload.studentRef)}</title>
<style>
  @page { size: A4; margin: 16mm; }
  body { font-family: Lexend, 'Segoe UI', sans-serif; color: #1e293b; font-size: 11pt; }
  h1 { font-size: 16pt; margin: 0 0 4mm; }
  .meta { font-size: 9pt; color: #475569; margin-bottom: 6mm; }
  table { width: 100%; border-collapse: collapse; }
  th, td { border: 1px solid #cbd5e1; padding: 2mm; text-align: left; font-size: 9.5pt; vertical-align: top; }
  th { background: #f1f5f9; }
  .footer { margin-top: 6mm; font-size: 8pt; color: #64748b; border-top: 1px solid #cbd5e1; padding-top: 2mm; }
</style>
</head>
<body>
  <h1>Analiz Raporu</h1>
  <p class="meta">
    ${escapeHtml(payload.studentRef)} &middot; ${escapeHtml(ANALYTICS_PERIOD_LABELS[payload.period])} &middot;
    ${payload.assessmentCount} değerlendirme &middot; Tarih: ${escapeHtml(formatTrDate(payload.generatedAt))}
  </p>
  <table>
    <thead><tr><th>Tarih</th><th>Puanlar</th><th>Özet</th><th>Bağlı BEP Hedefi</th></tr></thead>
    <tbody>${rows || '<tr><td colspan="4">Değerlendirme kaydı bulunmuyor.</td></tr>'}</tbody>
  </table>
  <div class="footer">${escapeHtml(payload.kvkk.note)}</div>
</body>
</html>`;
};
