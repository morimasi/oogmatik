import React, { useMemo, useState } from 'react';
import { SavedAssessment } from '../../../types';
import { IEPGoal } from '../../../types/student-advanced';
import { RadarChart } from '../../RadarChart';
import { LineChart, DataPoint } from '../../LineChart';
import { analyzeStudentProgress } from '../../../services/psychometricAnalytics';
import { useToastStore } from '../../../store/useToastStore';
import { StudentModal } from '../shared/StudentModal';
import { EmptyState } from '../shared/EmptyState';
import { ModuleHeader } from '../shared/ModuleHeader';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../../../services/firebaseClient';
import { logError } from '../../../utils/logger';
import { toAppError } from '../../../utils/AppError';
import {
  ANALYTICS_PERIOD_LABELS,
  AnalyticsPeriod,
  buildAnalyticsReportHtml,
  buildAnonymizedAnalyticsExport,
  buildTrendSeries,
  filterAssessmentsByPeriod,
  normalizeAssessment,
  sortAssessmentsDesc,
} from '../../../services/studentAnalyticsService';
import { downloadFile, printHtmlDocument } from '../../../services/studentExportService';

interface AnalyticsModuleProps {
  studentId: string;
  assessments: SavedAssessment[];
  goals?: IEPGoal[];
}

const SCORE_LABELS: Record<string, string> = {
  phonological: 'Fonolojik',
  spatial: 'Görsel',
  attention: 'Dikkat',
  memory: 'Bellek',
  logic: 'Mantık',
  visualSearch: 'G. Arama',
  reading: 'Okuma',
};

const LINE_COLORS: Record<string, string> = {
  attention: '#818cf8',
  spatial: '#fbbf24',
  phonological: '#34d399',
  memory: '#f472b6',
  logic: '#a78bfa',
  reading: '#60a5fa',
  average: '#0d9488',
};

export const AnalyticsModule: React.FC<AnalyticsModuleProps> = ({
  studentId,
  assessments,
  goals = [],
}: AnalyticsModuleProps) => {
  const toast = useToastStore();
  const [period, setPeriod] = useState<AnalyticsPeriod>('all');
  const [selectedAssessment, setSelectedAssessment] = useState<SavedAssessment | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [goalDraft, setGoalDraft] = useState<string>('');
  const [savingGoal, setSavingGoal] = useState(false);
  const [goalOverrides, setGoalOverrides] = useState<Record<string, { id: string; title: string }>>({});

  const filtered = useMemo(
    () => filterAssessmentsByPeriod(assessments, period),
    [assessments, period]
  );
  const sortedDesc = useMemo(() => sortAssessmentsDesc(filtered), [filtered]);
  const trend = useMemo(() => buildTrendSeries(filtered), [filtered]);

  const normalizedDesc = useMemo(() => sortedDesc.map(normalizeAssessment), [sortedDesc]);
  const latestNormalized = normalizedDesc[0];
  const firstNormalized = normalizedDesc[normalizedDesc.length - 1];

  const trendData: DataPoint[] = trend.points.map((point) => ({
    date: point.dateLabel,
    average: point.average,
    ...point.scores,
  }));

  const averageSeries = trend.points.map((point) => point.average);
  const progressSummary = analyzeStudentProgress(averageSeries);

  const scoreKeys = latestNormalized
    ? Object.keys(latestNormalized.scores)
    : trend.keys;

  const getImprovement = (key: string): number => {
    if (!latestNormalized || !firstNormalized) return 0;
    const first = firstNormalized.scores[key] ?? 0;
    const latest = latestNormalized.scores[key] ?? 0;
    return Math.round((latest - first) * 10) / 10;
  };

  const selectedNormalized = selectedAssessment ? normalizeAssessment(selectedAssessment) : null;
  const selectedLink =
    (selectedAssessment &&
      (goalOverrides[selectedAssessment.id] ?? {
        id: selectedNormalized?.linkedGoalId,
        title: selectedNormalized?.linkedGoalTitle,
      })) ||
    null;

  const openDetail = (assessment: SavedAssessment) => {
    const normalized = normalizeAssessment(assessment);
    setSelectedAssessment(assessment);
    setGoalDraft(goalOverrides[assessment.id]?.id ?? normalized.linkedGoalId ?? '');
    setShowDetail(true);
  };

  const handlePrint = () => {
    if (filtered.length === 0) {
      toast.error('Yazdırılacak değerlendirme yok.');
      return;
    }
    const payload = buildAnonymizedAnalyticsExport(filtered, studentId, period);
    const ok = printHtmlDocument(buildAnalyticsReportHtml(payload));
    if (!ok) toast.error('Yazdırma başlatılamadı.');
  };

  const handleDownload = () => {
    if (filtered.length === 0) {
      toast.error('İndirilecek değerlendirme yok.');
      return;
    }
    const payload = buildAnonymizedAnalyticsExport(filtered, studentId, period);
    const ok = downloadFile(
      `analiz-${payload.studentRef}.json`,
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8'
    );
    if (ok) toast.success('Anonim analiz raporu indirildi.');
    else toast.error('İndirme bu ortamda desteklenmiyor.');
  };

  const handleShare = async () => {
    if (filtered.length === 0) {
      toast.error('Paylaşılacak değerlendirme yok.');
      return;
    }
    const payload = buildAnonymizedAnalyticsExport(filtered, studentId, period);
    const summary = `Analiz Raporu — ${payload.studentRef} — ${payload.assessmentCount} değerlendirme (${ANALYTICS_PERIOD_LABELS[period]}). Anonim özet; ad ve tanı bilgisi içermez.`;
    try {
      await navigator.clipboard.writeText(summary);
      toast.success('Anonim analiz özeti panoya kopyalandı.');
    } catch {
      toast.error('Panoya kopyalanamadı.');
    }
  };

  const handlePrintDetail = () => {
    if (!selectedAssessment) return;
    const payload = buildAnonymizedAnalyticsExport([selectedAssessment], studentId, 'all');
    const ok = printHtmlDocument(buildAnalyticsReportHtml(payload));
    if (!ok) toast.error('Yazdırma başlatılamadı.');
  };

  const handleDownloadDetail = () => {
    if (!selectedAssessment) return;
    const payload = buildAnonymizedAnalyticsExport([selectedAssessment], studentId, 'all');
    const ok = downloadFile(
      `analiz-${payload.studentRef}.json`,
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8'
    );
    if (ok) toast.success('Anonim değerlendirme raporu indirildi.');
    else toast.error('İndirme bu ortamda desteklenmiyor.');
  };

  const handleLinkGoal = async () => {
    if (!selectedAssessment) return;
    const goal = goals.find((item) => item.id === goalDraft);
    const linkedGoalId = goal?.id;
    const linkedGoalTitle = goal?.title;
    setSavingGoal(true);
    try {
      await updateDoc(doc(db, 'saved_assessments', selectedAssessment.id), {
        linkedGoalId: linkedGoalId ?? null,
        linkedGoalTitle: linkedGoalTitle ?? null,
      });
      setGoalOverrides((prev) => ({
        ...prev,
        [selectedAssessment.id]: { id: linkedGoalId ?? '', title: linkedGoalTitle ?? '' },
      }));
      toast.success(goal ? 'Değerlendirme BEP hedefine kanıt olarak bağlandı.' : 'Hedef bağlantısı kaldırıldı.');
    } catch (error) {
      logError(toAppError(error), { context: 'AnalyticsModule handleLinkGoal' });
      toast.error('Hedef bağlantısı kaydedilemedi.');
    } finally {
      setSavingGoal(false);
    }
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      <ModuleHeader
        title="Analiz"
        icon="fa-solid fa-chart-line"
        subtitle={`${filtered.length} değerlendirme raporu · ${ANALYTICS_PERIOD_LABELS[period]}`}
        actions={
          <>
            <button
              onClick={handlePrint}
              disabled={filtered.length === 0}
              className="w-8 h-8 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--accent-color)] transition-all disabled:opacity-40"
              title="Yazdır"
              aria-label="Analiz raporunu yazdır"
            >
              <i className="fa-solid fa-print text-[11px]"></i>
            </button>
            <button
              onClick={handleDownload}
              disabled={filtered.length === 0}
              className="w-8 h-8 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--accent-color)] transition-all disabled:opacity-40"
              title="Anonim JSON İndir"
              aria-label="Anonim analiz raporunu indir"
            >
              <i className="fa-solid fa-download text-[11px]"></i>
            </button>
            <button
              onClick={handleShare}
              disabled={filtered.length === 0}
              className="w-8 h-8 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--accent-color)] transition-all disabled:opacity-40"
              title="Anonim Özeti Paylaş"
              aria-label="Anonim analiz özetini panoya kopyala"
            >
              <i className="fa-solid fa-share-nodes text-[11px]"></i>
            </button>
          </>
        }
      />

      {/* Dönem filtresi */}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Dönem filtresi">
        {(Object.keys(ANALYTICS_PERIOD_LABELS) as AnalyticsPeriod[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setPeriod(key)}
            aria-pressed={period === key}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider border transition-all ${
              period === key
                ? 'bg-[var(--accent-color)] text-white border-[var(--accent-color)]'
                : 'bg-[var(--bg-secondary)] text-[var(--text-muted)] border-[var(--border-color)] hover:text-[var(--text-primary)]'
            }`}
          >
            {ANALYTICS_PERIOD_LABELS[key]}
          </button>
        ))}
      </div>

      {assessments.length === 0 ? (
        <EmptyState
          icon="fa-solid fa-brain"
          title="Henüz değerlendirme yok"
          description="Bu öğrenci için kayıtlı bir değerlendirme raporu bulunmuyor. Değerlendirme tamamlandığında analizler burada görünür."
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="fa-solid fa-calendar-xmark"
          title="Bu dönemde değerlendirme yok"
          description="Seçilen dönemde kayıt bulunmuyor. Farklı bir dönem seçin veya tümünü görüntüleyin."
        />
      ) : (
        <>
          {/* Gelişim Özeti */}
          {latestNormalized && firstNormalized && latestNormalized.id !== firstNormalized.id && (
            <div className="bg-gradient-to-br from-[var(--accent-color)]/10 to-emerald-500/10 border border-[var(--accent-color)]/20 rounded-xl p-4">
              <h4 className="font-bold text-xs text-[var(--accent-color)] uppercase tracking-tight mb-3 flex items-center gap-2">
                <i className="fa-solid fa-arrow-trend-up text-xs"></i>
                Gelişim Özeti
              </h4>
              <div className="grid grid-cols-3 gap-3">
                {scoreKeys.map((key) => {
                  const improvement = getImprovement(key);
                  return (
                    <div key={key} className="text-center">
                      <span className="text-[11px] font-medium text-[var(--text-muted)] uppercase">
                        {SCORE_LABELS[key] ?? key}
                      </span>
                      <p
                        className={`text-lg font-bold leading-none mt-1 tabular-nums ${
                          improvement > 0
                            ? 'text-emerald-500'
                            : improvement < 0
                              ? 'text-rose-500'
                              : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {improvement > 0 ? '+' : ''}
                        {improvement}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Gerçek puan serisi grafiği */}
          <div className="bg-[var(--bg-paper)] border border-[var(--border-color)] rounded-xl p-4">
            <h4 className="font-bold text-xs text-[var(--text-primary)] uppercase tracking-tight mb-3 flex items-center gap-2">
              <i className="fa-solid fa-chart-line text-[var(--accent-color)] text-xs"></i>
              Gelişim Trendi
            </h4>
            {trendData.length > 1 ? (
              <div className="h-48">
                <LineChart
                  data={trendData}
                  lines={[
                    { key: 'average', color: LINE_COLORS.average, label: 'Ortalama Puan' },
                    ...trend.keys.map((key) => ({
                      key,
                      color: LINE_COLORS[key] ?? '#818cf8',
                      label: SCORE_LABELS[key] ?? key,
                    })),
                  ]}
                />
              </div>
            ) : (
              <p className="text-[11px] text-[var(--text-muted)] text-center py-8">
                Trend için en az 2 değerlendirme gerekli.
              </p>
            )}
          </div>

          {/* Gerçek serilerden özet */}
          {averageSeries.length > 0 && (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2 text-[11px] font-medium">
                <span className="px-2.5 py-1 rounded-full bg-[var(--accent-muted)] text-[var(--accent-color)]">
                  Ortalama Puan: {progressSummary.mean}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-[var(--bg-secondary)] text-[var(--text-secondary)]">
                  Değişim Eğimi: {progressSummary.trendSlope > 0 ? '+' : ''}
                  {progressSummary.trendSlope} (
                  {progressSummary.trendDirection === 'improving'
                    ? 'gelişiyor'
                    : progressSummary.trendDirection === 'needs_support'
                      ? 'destek gerekli'
                      : 'sabit'}
                  )
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-muted)]">
                Bu seriler yalnızca kayıtlı değerlendirme puanlarından hesaplanır; norm tabanlı klinik ölçüm değildir.
              </p>
            </div>
          )}

          {/* Değerlendirme Geçmişi */}
          <div className="space-y-2">
            <h4 className="font-bold text-xs text-[var(--text-primary)] uppercase tracking-tight">
              Değerlendirme Geçmişi
            </h4>
            {normalizedDesc.map((item, index) => {
              const link = goalOverrides[item.id] ?? {
                id: item.linkedGoalId,
                title: item.linkedGoalTitle,
              };
              return (
                <button
                  type="button"
                  key={item.id}
                  className="w-full text-left bg-[var(--bg-paper)] border border-[var(--border-color)] rounded-xl p-3 transition-all hover:border-[var(--accent-color)]/30 cursor-pointer group"
                  onClick={() => {
                    const raw = sortedDesc[index];
                    if (raw) openDetail(raw);
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className="w-8 h-8 bg-[var(--accent-muted)] text-[var(--accent-color)] rounded-lg flex items-center justify-center shrink-0">
                        <span className="text-[11px] font-bold tabular-nums">{index + 1}</span>
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-bold text-xs text-[var(--text-primary)] uppercase">
                            {item.createdAt
                              ? new Date(item.createdAt).toLocaleDateString('tr-TR', {
                                  day: 'numeric',
                                  month: 'long',
                                  year: 'numeric',
                                })
                              : 'Tarih yok'}
                          </h4>
                          {link?.title && (
                            <span className="text-[11px] font-medium text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                              Hedef: {link.title}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[var(--text-muted)] mt-1 line-clamp-2">
                          {item.overallSummary || 'Özet bulunamadı.'}
                        </p>
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {item.chartData.slice(0, 4).map((d, j) => (
                            <span
                              key={j}
                              className="text-[11px] font-medium text-[var(--text-muted)] bg-[var(--bg-secondary)] px-1.5 py-0.5 rounded"
                            >
                              {d.label}: {d.value}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <i className="fa-solid fa-chevron-right text-[var(--text-muted)] text-[11px] mt-1 opacity-0 group-hover:opacity-100 transition-opacity"></i>
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* Detay Modalı */}
      <StudentModal
        open={showDetail && !!selectedAssessment}
        onClose={() => setShowDetail(false)}
        title="Değerlendirme Detayı"
        subtitle={
          selectedNormalized?.createdAt
            ? new Date(selectedNormalized.createdAt).toLocaleDateString('tr-TR', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })
            : undefined
        }
        icon="fa-solid fa-brain"
        size="lg"
        footer={
          selectedAssessment ? (
            <>
              <button
                onClick={handlePrintDetail}
                className="flex-1 py-2 bg-[var(--bg-secondary)] text-[var(--text-secondary)] rounded-xl text-[11px] font-medium uppercase hover:bg-[var(--accent-muted)] hover:text-[var(--accent-color)] transition-all flex items-center justify-center gap-1.5"
              >
                <i className="fa-solid fa-print text-xs"></i> Yazdır
              </button>
              <button
                onClick={handleDownloadDetail}
                className="flex-1 py-2 bg-[var(--accent-color)] text-white rounded-xl text-[11px] font-medium uppercase hover:opacity-90 transition-all flex items-center justify-center gap-1.5"
              >
                <i className="fa-solid fa-download text-xs"></i> İndir
              </button>
            </>
          ) : null
        }
      >
        {selectedAssessment && selectedNormalized && (
          <div className="space-y-4">
            <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">
              {selectedNormalized.overallSummary || 'Özet bulunamadı.'}
            </p>

            <div className="bg-[var(--bg-secondary)] rounded-xl p-4">
              <h4 className="font-bold text-[11px] text-[var(--text-primary)] uppercase mb-3">Beceri Matrisi</h4>
              {selectedNormalized.chartData.length > 0 ? (
                <div className="h-56">
                  <RadarChart data={selectedNormalized.chartData} />
                </div>
              ) : (
                <p className="text-[11px] text-[var(--text-muted)]">Grafik verisi bulunmuyor.</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 bg-emerald-500/5 border border-emerald-500/10 rounded-xl">
                <h4 className="font-bold text-[11px] text-emerald-600 uppercase mb-2 flex items-center gap-1.5">
                  <i className="fa-solid fa-check-circle text-xs"></i> Güçlü Yönler
                </h4>
                {selectedNormalized.strengths.length > 0 ? (
                  <ul className="space-y-1">
                    {selectedNormalized.strengths.map((s, i) => (
                      <li key={i} className="text-[12px] text-[var(--text-secondary)] flex items-start gap-1.5">
                        <span className="w-1 h-1 bg-emerald-500 rounded-full mt-1.5 shrink-0"></span>
                        {s}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[11px] text-[var(--text-muted)]">Kayıt yok.</p>
                )}
              </div>
              <div className="p-3 bg-amber-500/5 border border-amber-500/10 rounded-xl">
                <h4 className="font-bold text-[11px] text-amber-600 uppercase mb-2 flex items-center gap-1.5">
                  <i className="fa-solid fa-triangle-exclamation text-xs"></i> Destek Alanları
                </h4>
                {selectedNormalized.weaknesses.length > 0 ? (
                  <ul className="space-y-1">
                    {selectedNormalized.weaknesses.map((w, i) => (
                      <li key={i} className="text-[12px] text-[var(--text-secondary)] flex items-start gap-1.5">
                        <span className="w-1 h-1 bg-amber-500 rounded-full mt-1.5 shrink-0"></span>
                        {w}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[11px] text-[var(--text-muted)]">Kayıt yok.</p>
                )}
              </div>
            </div>

            <div className="p-3 bg-[var(--bg-secondary)] rounded-xl">
              <h4 className="font-bold text-[11px] text-[var(--text-primary)] uppercase mb-2 flex items-center gap-1.5">
                <i className="fa-solid fa-route text-[var(--accent-color)] text-xs"></i> Önerilen Yol Haritası
              </h4>
              {selectedNormalized.roadmap.length > 0 ? (
                <div className="space-y-2">
                  {selectedNormalized.roadmap.map((r, i) => (
                    <div key={i} className="flex items-start gap-2 p-2 bg-[var(--bg-paper)] rounded-lg">
                      <i className="fa-solid fa-bullseye text-[var(--accent-color)] text-xs mt-0.5"></i>
                      <div>
                        <p className="text-[12px] font-medium text-[var(--text-primary)]">{r.activityId}</p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          {r.reason} — {r.frequency}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-[var(--text-muted)]">Öneri kaydı yok.</p>
              )}
            </div>

            {/* Değerlendirme ↔ BEP hedefi bağlantısı */}
            <div className="p-3 bg-[var(--bg-paper)] border border-[var(--border-color)] rounded-xl">
              <h4 className="font-bold text-[11px] text-[var(--text-primary)] uppercase mb-2 flex items-center gap-1.5">
                <i className="fa-solid fa-link text-[var(--accent-color)] text-xs"></i> BEP Hedefi Bağlantısı
              </h4>
              <p className="text-[11px] text-[var(--text-muted)] mb-2">
                {selectedLink?.title
                  ? `Bu değerlendirme "${selectedLink.title}" hedefine kanıt olarak bağlı.`
                  : 'Bu değerlendirmeyi kanıt olduğu BEP hedefine bağlayın.'}
              </p>
              {goals.length > 0 ? (
                <div className="flex flex-col sm:flex-row gap-2">
                  <select
                    value={goalDraft}
                    onChange={(e) => setGoalDraft(e.target.value)}
                    aria-label="BEP hedefi seç"
                    className="flex-1 px-3 py-2 rounded-lg text-[12px] bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
                  >
                    <option value="">Bağlantı yok</option>
                    {goals.map((goal) => (
                      <option key={goal.id} value={goal.id}>
                        {goal.title}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleLinkGoal}
                    disabled={savingGoal}
                    className="px-4 py-2 rounded-lg bg-[var(--accent-color)] text-white text-[11px] font-bold uppercase tracking-wider disabled:opacity-50"
                  >
                    {savingGoal ? 'Kaydediliyor...' : 'Bağla'}
                  </button>
                </div>
              ) : (
                <p className="text-[11px] text-[var(--text-muted)]">
                  Önce BEP / IEP sekmesinden bir hedef ekleyin.
                </p>
              )}
            </div>
          </div>
        )}
      </StudentModal>
    </div>
  );
};
