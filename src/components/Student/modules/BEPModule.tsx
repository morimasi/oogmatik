import React, { useCallback, useMemo, useState } from 'react';
import { AdvancedStudent, IEPGoal, IEPPlan } from '../../../types/student-advanced';
import {
  BepComplianceReport,
  evaluateSmartGoal,
  scorePlanSmartness,
  validateBEPCompliance,
} from '../../../services/smartGoalGenerator';
import { buildCognitiveProfile, summarizeCognitiveProfile } from '../../../services/cognitiveProfileService';
import {
  AcademicReport,
  downloadReport,
  exportReportToHtml,
  generateAcademicReport,
} from '../../../services/academicReportService';
import { anonymizeStudentId } from '../../../services/aiTelemetryService';
import { printHtmlDocument } from '../../../services/studentExportService';
import { useToastStore } from '../../../store/useToastStore';
import { EmptyState } from '../shared/EmptyState';
import { ModuleHeader } from '../shared/ModuleHeader';

type BepTab = 'report' | 'cognitive' | 'export';

interface BEPModuleProps {
  student: AdvancedStudent;
  /** Geriye dönük uyumluluk için; hedef yönetimi BEP / IEP sekmesindedir. */
  onUpdate?: (updatedIep: IEPPlan) => void | Promise<void>;
}

const TABS: { id: BepTab; label: string; icon: string }[] = [
  { id: 'report', label: 'Rapor Özeti', icon: 'fa-file-lines' },
  { id: 'cognitive', label: 'Bilişsel Göstergeler', icon: 'fa-brain' },
  { id: 'export', label: 'Uyum & Dışa Aktar', icon: 'fa-file-export' },
];

const CATEGORY_LABELS: Record<IEPGoal['category'], string> = {
  academic: 'Akademik',
  behavioral: 'Davranışsal',
  social: 'Sosyal',
  motor: 'Motor',
  speech: 'Dil / Konuşma',
};

const PRIORITY_LABELS: Record<IEPGoal['priority'], string> = {
  high: 'Yüksek',
  medium: 'Orta',
  low: 'Düşük',
};

const STATUS_LABELS: Record<IEPGoal['status'], string> = {
  not_started: 'Başlanmadı',
  in_progress: 'Devam ediyor',
  achieved: 'Tamamlandı',
  deferred: 'Ertelendi',
  needs_revision: 'Revizyon gerekli',
};

const SEVERITY_STYLES: Record<'error' | 'warning', string> = {
  error: 'bg-rose-500/5 text-rose-600 border-rose-500/20 dark:text-rose-400',
  warning: 'bg-amber-500/5 text-amber-600 border-amber-500/20 dark:text-amber-400',
};

const ProgressBar: React.FC<{ value: number; tone?: string }> = ({
  value,
  tone = 'bg-[var(--accent-color)]',
}) => (
  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-secondary)]">
    <div
      className={`h-full rounded-full transition-all duration-500 ${tone}`}
      style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
    />
  </div>
);

export const BEPModule: React.FC<BEPModuleProps> = ({ student }) => {
  const toast = useToastStore();
  const [activeTab, setActiveTab] = useState<BepTab>('report');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const plan: IEPPlan = student.iep;
  const goals: IEPGoal[] = useMemo(() => plan?.goals ?? [], [plan]);
  const studentRef = useMemo(() => anonymizeStudentId(student.id), [student.id]);

  const compliance: BepComplianceReport = useMemo(
    () => validateBEPCompliance({ ...plan, goals }),
    [plan, goals]
  );

  const cognitive = useMemo(() => buildCognitiveProfile(student), [student]);
  const report: AcademicReport = useMemo(() => generateAcademicReport(student), [student]);
  const planSmartScore = useMemo(() => scorePlanSmartness({ ...plan, goals }), [plan, goals]);

  const handleDownload = useCallback(
    (format: 'json' | 'html') => {
      const success = downloadReport(report, format);
      const message = success
        ? `${format === 'json' ? 'JSON' : 'HTML'} raporu indirildi.`
        : 'İndirme bu ortamda desteklenmiyor.';
      setStatusMessage(message);
      if (success) toast.success(message);
      else toast.error(message);
    },
    [report, toast]
  );

  const handlePrint = useCallback(() => {
    const ok = printHtmlDocument(exportReportToHtml(report));
    if (ok) {
      setStatusMessage('Yazdırma önizlemesi hazırlandı.');
    } else {
      setStatusMessage('Yazdırma bu ortamda başlatılamadı.');
      toast.error('Yazdırma bu ortamda başlatılamadı.');
    }
  }, [report, toast]);

  return (
    <div className="space-y-4">
      <header className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-paper)] p-4">
        <ModuleHeader
          title="BEP Raporu"
          icon="fa-solid fa-clipboard-user"
          subtitle={`${studentRef} · Sınıf ${student.grade || '-'} · Tanı koyucu dil kullanılmaz`}
          actions={
            <>
              <span className="rounded-lg border border-[var(--border-color)] px-2.5 py-1.5 text-[11px] font-black uppercase tracking-wider text-[var(--text-secondary)] tabular-nums">
                SMART {planSmartScore}/100
              </span>
              <span
                className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-black uppercase tracking-wider ${
                  compliance.compliant
                    ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-600'
                    : 'border-rose-500/20 bg-rose-500/10 text-rose-600'
                }`}
              >
                {compliance.compliant ? 'Uyumlu' : `${compliance.issues.length} uyarı`}
              </span>
            </>
          }
        />
        <p className="mt-3 text-[11px] text-[var(--text-muted)]">
          Hedef ekleme, düzenleme ve ilerleme yönetimi "BEP / IEP" sekmesinde yapılır. Bu sekme yalnızca rapor, uyum ve dışa aktarma içindir.
        </p>
      </header>

      <nav className="no-scrollbar flex gap-2 overflow-x-auto" aria-label="BEP rapor sekmeleri">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex shrink-0 items-center gap-2 rounded-xl border px-4 py-2.5 text-[11px] font-black uppercase tracking-wider transition-all ${
                isActive
                  ? 'border-[var(--accent-color)] bg-[var(--accent-color)] text-white shadow-sm'
                  : 'border-[var(--border-color)] bg-[var(--bg-paper)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
              aria-pressed={isActive}
            >
              <i className={`fa-solid ${tab.icon}`} aria-hidden="true" />
              {tab.label}
            </button>
          );
        })}
      </nav>

      {statusMessage && (
        <p
          role="status"
          className="rounded-xl border border-[var(--accent-color)]/20 bg-[var(--accent-muted)] px-3 py-2 text-[12px] font-semibold text-[var(--accent-color)]"
        >
          {statusMessage}
        </p>
      )}

      {activeTab === 'report' && (
        <section className="space-y-4">
          {/* Rapor kapağı — anonim referans */}
          <div className="rounded-2xl border border-[var(--border-color)] bg-gradient-to-br from-[var(--accent-color)]/10 to-transparent p-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h3 className="text-base font-black uppercase tracking-tight text-[var(--text-primary)]">
                  Akademik BEP Raporu
                </h3>
                <p className="text-[11px] font-medium text-[var(--text-muted)] mt-1">
                  Anonim Referans: {studentRef} · Rapor Tarihi: {new Date().toLocaleDateString('tr-TR')}
                </p>
              </div>
              <button
                type="button"
                onClick={handlePrint}
                className="px-4 py-2.5 rounded-xl bg-[var(--accent-color)] text-white text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-2 hover:opacity-90 transition-all self-start"
              >
                <i className="fa-solid fa-print" aria-hidden="true"></i> Yazdır / PDF
              </button>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: 'Genel Ortalama', value: report.gpa },
                { label: 'Devam Oranı', value: `%${report.attendanceRate}` },
                { label: 'BEP İlerlemesi', value: `%${report.iepGoalsProgress}` },
                { label: 'SMART Puanı', value: report.smartScore },
              ].map((card) => (
                <div
                  key={card.label}
                  className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-paper)] p-3"
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    {card.label}
                  </p>
                  <p className="mt-1 text-xl font-black tabular-nums text-[var(--text-primary)]">
                    {card.value}
                  </p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[11px] text-[var(--text-muted)]">
              {report.kvkk.notes[0]} Tanı bilgisi rapora yazılmaz.
            </p>
          </div>

          {/* BEP Hedef Özeti (salt okunur) */}
          <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-paper)] p-4">
            <h3 className="text-[11px] font-black uppercase tracking-widest text-[var(--text-muted)] mb-3">
              BEP Hedef Özeti ({goals.length})
            </h3>
            {goals.length === 0 ? (
              <EmptyState
                icon="fa-solid fa-bullseye"
                title="Rapor için hedef yok"
                description="Hedef eklemek için BEP / IEP sekmesindeki SMART Hedefler bölümünü kullanın."
              />
            ) : (
              <div className="space-y-2">
                {goals.map((goal) => {
                  const evaluation = evaluateSmartGoal(goal);
                  return (
                    <div key={goal.id} className="p-3 bg-[var(--bg-secondary)] rounded-xl">
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-bold text-[13px] text-[var(--text-primary)]">{goal.title}</p>
                          <div className="mt-1 flex flex-wrap gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                            <span>{CATEGORY_LABELS[goal.category] ?? goal.category}</span>
                            <span>·</span>
                            <span>{PRIORITY_LABELS[goal.priority] ?? goal.priority}</span>
                            <span>·</span>
                            <span>{STATUS_LABELS[goal.status] ?? goal.status}</span>
                            <span>·</span>
                            <span>SMART {evaluation.score}</span>
                          </div>
                        </div>
                        <span className="text-sm font-black tabular-nums text-[var(--accent-color)] shrink-0">
                          %{goal.progress}
                        </span>
                      </div>
                      <div className="mt-2">
                        <ProgressBar value={goal.progress} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Akademik Rapor tablosu */}
          <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-paper)] p-4">
            <h3 className="text-[11px] font-black uppercase tracking-widest text-[var(--text-muted)] mb-3">
              Ders Bazında Sonuçlar
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11px]">
                <thead>
                  <tr className="text-[11px] font-black uppercase tracking-widest text-[var(--text-muted)]">
                    <th className="py-2">Ders</th>
                    <th className="py-2">Ortalama</th>
                    <th className="py-2">Kayıt</th>
                    <th className="py-2">Eğilim</th>
                    <th className="py-2">Değerlendirme</th>
                  </tr>
                </thead>
                <tbody className="font-semibold text-[var(--text-secondary)]">
                  {report.subjects.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-4 text-center text-[var(--text-muted)]">
                        Not kaydı bulunmuyor.
                      </td>
                    </tr>
                  )}
                  {report.subjects.map((subject) => (
                    <tr key={subject.subject} className="border-t border-[var(--border-color)]">
                      <td className="py-2 font-black text-[var(--text-primary)]">{subject.subject}</td>
                      <td className="py-2 tabular-nums">{subject.average}</td>
                      <td className="py-2 tabular-nums">{subject.entryCount}</td>
                      <td className="py-2">
                        {subject.trend === 'up' ? 'Yükseliyor' : subject.trend === 'down' ? 'Düşüyor' : 'Sabit'}
                      </td>
                      <td className="py-2">{subject.comment}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {report.recommendations.length > 0 && (
            <div className="rounded-2xl border border-[var(--accent-color)]/20 bg-[var(--accent-muted)] p-4">
              <h3 className="text-[11px] font-black uppercase tracking-widest text-[var(--accent-color)] mb-2">
                Öneriler
              </h3>
              <ul className="space-y-1 text-[12px] font-medium text-[var(--text-secondary)] list-disc pl-5">
                {report.recommendations.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {activeTab === 'cognitive' && (
        <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-paper)] p-4">
          <h3 className="text-[11px] font-black uppercase tracking-widest text-[var(--text-muted)]">
            Bilişsel Göstergeler
          </h3>
          <p className="mt-2 text-[12px] font-medium text-[var(--text-secondary)]">
            {summarizeCognitiveProfile(cognitive)}
          </p>

          <div className="mt-4 space-y-3">
            {cognitive.indicators.map((indicator) => (
              <div key={indicator.key}>
                <div className="mb-1 flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-[var(--text-muted)]">
                  <span>{indicator.label}</span>
                  <span className="tabular-nums">%{indicator.value}</span>
                </div>
                <ProgressBar
                  value={indicator.value}
                  tone={indicator.value >= 70 ? 'bg-emerald-500' : indicator.value >= 50 ? 'bg-[var(--accent-color)]' : 'bg-rose-500'}
                />
                <p className="mt-1 text-[11px] font-medium text-[var(--text-muted)]">{indicator.description}</p>
              </div>
            ))}
          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
              <h4 className="text-[11px] font-black uppercase tracking-widest text-emerald-600 mb-2">
                Güçlü Alanlar
              </h4>
              <ul className="space-y-1 text-[12px] font-medium text-[var(--text-secondary)]">
                {cognitive.strengths.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
              <h4 className="text-[11px] font-black uppercase tracking-widest text-amber-600 mb-2">
                Destek Planlanacak Alanlar
              </h4>
              <ul className="space-y-1 text-[12px] font-medium text-[var(--text-secondary)]">
                {cognitive.areasForImprovement.length > 0 ? (
                  cognitive.areasForImprovement.map((item) => <li key={item}>{item}</li>)
                ) : (
                  <li>Belirgin bir destek alanı öne çıkmıyor.</li>
                )}
              </ul>
            </div>
          </div>

          <div className="mt-3 rounded-xl border border-[var(--border-color)] p-4">
            <h4 className="text-[11px] font-black uppercase tracking-widest text-[var(--text-muted)] mb-2">
              Önerilen Müdahaleler
            </h4>
            <ul className="space-y-1 text-[12px] font-medium text-[var(--text-secondary)]">
              {cognitive.recommendedInterventions.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <p className="mt-3 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Veri doluluğu %{cognitive.dataCompleteness} · Bu çıktı klinik değerlendirme veya tanı değildir.
          </p>
        </section>
      )}

      {activeTab === 'export' && (
        <section className="space-y-4">
          <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-paper)] p-4">
            <h3 className="text-[11px] font-black uppercase tracking-widest text-[var(--text-muted)]">
              Mevzuat ve Dil Uyumu
            </h3>
            <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-black uppercase tracking-wider">
              <span className="rounded-lg border border-[var(--border-color)] px-2.5 py-1.5 text-[var(--text-secondary)] tabular-nums">
                Uyum Puanı {compliance.score}/100
              </span>
              <span className="rounded-lg border border-[var(--border-color)] px-2.5 py-1.5 text-[var(--text-secondary)]">
                {compliance.issues.length} bulgu
              </span>
            </div>

            <ul className="mt-3 space-y-2">
              {compliance.issues.length === 0 && (
                <li className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-3 py-2.5 text-[12px] font-semibold text-emerald-700 dark:text-emerald-400">
                  Plan mevzuat ve dil kurallarına uygun görünüyor.
                </li>
              )}
              {compliance.issues.map((issue) => (
                <li
                  key={`${issue.code}-${issue.message}`}
                  className={`rounded-xl border px-3 py-2.5 text-[12px] font-semibold ${SEVERITY_STYLES[issue.severity]}`}
                >
                  {issue.message}
                </li>
              ))}
            </ul>

            {compliance.recommendations.length > 0 && (
              <ul className="mt-3 list-disc space-y-1 pl-5 text-[11px] font-medium text-[var(--text-muted)]">
                {compliance.recommendations.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-paper)] p-4">
            <h3 className="text-[11px] font-black uppercase tracking-widest text-[var(--text-muted)]">
              Raporu Dışa Aktar
            </h3>
            <p className="mt-2 text-[11px] font-medium text-[var(--text-muted)]">
              Rapor anonim referansla üretilir: {report.kvkk.excludedFields.join(', ')} alanları dışa aktarılmaz.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleDownload('json')}
                className="rounded-xl bg-[var(--accent-color)] px-4 py-2.5 text-[11px] font-black uppercase tracking-wider text-white transition hover:opacity-90"
              >
                JSON İndir
              </button>
              <button
                type="button"
                onClick={() => handleDownload('html')}
                className="rounded-xl bg-emerald-600 px-4 py-2.5 text-[11px] font-black uppercase tracking-wider text-white transition hover:bg-emerald-700"
              >
                HTML İndir
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="rounded-xl border border-[var(--border-color)] px-4 py-2.5 text-[11px] font-black uppercase tracking-wider text-[var(--text-secondary)] transition hover:bg-[var(--bg-secondary)]"
              >
                Yazdır / PDF
              </button>
            </div>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-[11px] font-medium text-[var(--text-muted)]">
              {report.kvkk.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
};

export default BEPModule;
