import React, { useEffect, useState } from 'react';
import {
  AdvancedStudent,
  IEPGoal,
  IEPPlan,
  StudentCognitiveInsight,
} from '../../../types/student-advanced';
import { RadarChart } from '../../RadarChart';
import { logInfo, logError } from '../../../utils/logger';
import { toAppError } from '../../../utils/AppError';
import { aiStudentService, CognitiveProfileResult } from '../../../services/aiStudentService';
import { createSmartGoal } from '../../../services/smartGoalGenerator';
import { useToastStore } from '../../../store/useToastStore';
import { EmptyState } from '../shared/EmptyState';
import { IEPGoalsPanel } from './bep/IEPGoalsPanel';

interface SuggestedGoal {
  title: string;
  description: string;
  category?: string;
  successCriteria?: string;
  priority?: string;
}

interface IEPModuleProps {
  student: AdvancedStudent;
  onUpdate?: (updatedIEP: IEPPlan) => void | Promise<void>;
  onSaveAIInsight?: (insight: StudentCognitiveInsight) => Promise<void> | void;
}

const GOAL_CATEGORIES: IEPGoal['category'][] = ['academic', 'behavioral', 'social', 'motor', 'speech'];
const GOAL_PRIORITIES: IEPGoal['priority'][] = ['high', 'medium', 'low'];

const toStoredInsight = (result: CognitiveProfileResult): StudentCognitiveInsight => ({
  summary: result.summary || '',
  radarData: (result.radarData ?? []).map((item) => ({
    label: item.subject || item.label || item.skill || '',
    value: Number(item.value ?? item.score ?? 0),
  })),
  strengths: (result.strengths ?? []).map((item) => item.label),
  challenges: result.challenges ?? [],
  suggestedIEPGoals: result.suggestedIEPGoals ?? [],
  generatedAt: new Date().toISOString(),
});

export const IEPModule: React.FC<IEPModuleProps> = ({ student, onUpdate, onSaveAIInsight }) => {
  const toast = useToastStore();
  const [activeTab, setActiveTab] = useState<'dashboard' | 'goals' | 'analysis'>('dashboard');
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<StudentCognitiveInsight | null>(
    student.aiProfile?.cognitiveInsight ?? null
  );
  const [goals, setGoals] = useState<IEPGoal[]>(student.iep?.goals || []);

  // Dışarıdan gelen BEP güncellemelerini ekrana yansıt
  useEffect(() => {
    setGoals(student.iep?.goals || []);
  }, [student.iep?.goals]);

  // Kayıtlı AI analizini öğrenci profilinden oku
  useEffect(() => {
    setAiResult(student.aiProfile?.cognitiveInsight ?? null);
  }, [student.aiProfile?.cognitiveInsight]);

  const basePlan: IEPPlan = student.iep ?? {
    id: `iep-${student.id}`,
    studentId: student.id,
    startDate: new Date().toISOString(),
    endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
    diagnosis: [],
    strengths: [],
    needs: [],
    goals: [],
    accommodations: [],
    teamMembers: [],
    status: 'draft',
    lastUpdated: new Date().toISOString(),
  };

  const persistGoals = async (nextGoals: IEPGoal[], previousGoals: IEPGoal[]): Promise<void> => {
    setGoals(nextGoals);
    if (!onUpdate) return;
    try {
      await Promise.resolve(
        onUpdate({ ...basePlan, goals: nextGoals, lastUpdated: new Date().toISOString() })
      );
    } catch (error) {
      setGoals(previousGoals);
      logError(toAppError(error), { context: 'IEPModule persistGoals' });
      throw error;
    }
  };

  const averageProgress =
    goals.length > 0 ? Math.round(goals.reduce((acc, g) => acc + g.progress, 0) / goals.length) : 0;
  const achievedGoals = goals.filter((g) => g.status === 'achieved').length;
  const inProgressGoals = goals.filter((g) => g.status === 'in_progress').length;

  const handleApplySuggestedGoal = async (suggested: SuggestedGoal) => {
    if (goals.some((goal) => goal.title === suggested.title)) {
      toast.error('Bu hedef plana zaten ekli.');
      return;
    }
    const category = GOAL_CATEGORIES.includes(suggested.category as IEPGoal['category'])
      ? (suggested.category as IEPGoal['category'])
      : 'academic';
    const priority = GOAL_PRIORITIES.includes(suggested.priority as IEPGoal['priority'])
      ? (suggested.priority as IEPGoal['priority'])
      : 'medium';
    const newIEPGoal = createSmartGoal({
      title: suggested.title,
      description: suggested.description,
      category,
      priority,
      baselineDescription: 'AI önerisi ile başlangıç gözlemi planlandı.',
      successCriteria: suggested.successCriteria || undefined,
    });
    const previous = goals;
    const updated = [...goals, newIEPGoal];
    try {
      await persistGoals(updated, previous);
      logInfo('AI önerisi plana eklendi: ' + suggested.title);
      toast.success('Hedef BEP planına eklendi.');
    } catch {
      toast.error('Hedef plana eklenemedi. Lütfen tekrar deneyin.');
    }
  };

  const handleGenerateAIInsight = async () => {
    setIsGeneratingAI(true);
    setAiError(null);
    try {
      const response = await aiStudentService.generateCognitiveInsight(student);
      const stored = toStoredInsight(response);
      const isEmpty =
        !stored.summary.trim() &&
        stored.radarData.length === 0 &&
        stored.strengths.length === 0 &&
        stored.challenges.length === 0;
      if (isEmpty) {
        setAiError('AI analizi boş yanıt döndürdü. Lütfen tekrar deneyin.');
        return;
      }
      setAiResult(stored);
      if (onSaveAIInsight) {
        await Promise.resolve(onSaveAIInsight(stored));
      }
      toast.success('AI bilişsel analizi tamamlandı ve kaydedildi.');
      logInfo('AI Bilişsel Analiz tamamlandı.');
    } catch (error) {
      logError(toAppError(error), { context: 'IEPModule handleGenerateAIInsight' });
      setAiError('AI analizi alınamadı. Bağlantınızı kontrol edip tekrar deneyin.');
      toast.error('AI analizi alınamadı.');
    } finally {
      setIsGeneratingAI(false);
    }
  };

  const TabButton = ({
    id,
    icon,
    label,
  }: {
    id: 'dashboard' | 'goals' | 'analysis';
    icon: string;
    label: string;
  }) => (
    <button
      type="button"
      onClick={() => setActiveTab(id)}
      aria-pressed={activeTab === id}
      className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all whitespace-nowrap border ${
        activeTab === id
          ? 'bg-[var(--accent-color)] text-white border-[var(--accent-color)] shadow-sm'
          : 'bg-[var(--bg-paper)] text-[var(--text-muted)] hover:text-[var(--text-primary)] border-[var(--border-color)]'
      }`}
    >
      <i className={`fa-solid ${icon} text-[11px]`} aria-hidden="true" />
      {label}
    </button>
  );

  return (
    <div className="h-full flex flex-col bg-[var(--bg-primary)] relative">
      <div className="flex gap-2 mb-4 overflow-x-auto pb-1 no-scrollbar">
        <TabButton id="dashboard" icon="fa-grid-2" label="BEP Paneli" />
        <TabButton id="goals" icon="fa-bullseye-arrow" label="SMART Hedefler" />
        <TabButton id="analysis" icon="fa-brain-circuit" label="Bilişsel Profil" />
      </div>

      <div className="flex-1">
        {activeTab === 'dashboard' && (
          <div className="space-y-4 animate-in fade-in duration-300">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 bg-gradient-to-br from-[var(--accent-color)] to-indigo-800 text-white p-5 rounded-2xl shadow-sm">
                <h3 className="text-base font-black uppercase tracking-tight mb-4">
                  Genel BEP Performansı
                </h3>
                <div className="flex flex-col sm:flex-row items-center gap-6">
                  <div className="relative w-32 h-32 flex items-center justify-center shrink-0">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 160 160" aria-hidden="true">
                      <circle cx="80" cy="80" r="70" fill="none" stroke="currentColor" strokeWidth="12" className="text-white/10" />
                      <circle
                        cx="80"
                        cy="80"
                        r="70"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="12"
                        strokeDasharray={440}
                        strokeDashoffset={440 - (440 * averageProgress) / 100}
                        className="text-white transition-all duration-700"
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-2xl font-black tabular-nums">%{averageProgress}</span>
                    </div>
                  </div>
                  <div className="flex-1 grid grid-cols-3 gap-3 w-full">
                    <div className="p-3 bg-white/10 rounded-xl border border-white/10 text-center">
                      <span className="block text-xl font-black tabular-nums">{goals.length}</span>
                      <span className="text-[11px] uppercase opacity-80">Hedef</span>
                    </div>
                    <div className="p-3 bg-white/10 rounded-xl border border-white/10 text-center">
                      <span className="block text-xl font-black tabular-nums">{achievedGoals}</span>
                      <span className="text-[11px] uppercase opacity-80">Tamam</span>
                    </div>
                    <div className="p-3 bg-white/10 rounded-xl border border-white/10 text-center">
                      <span className="block text-xl font-black tabular-nums">{inProgressGoals}</span>
                      <span className="text-[11px] uppercase opacity-80">Süren</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-[var(--bg-paper)] p-5 rounded-2xl border border-[var(--border-color)]">
                <h3 className="text-sm font-black uppercase tracking-tight text-[var(--text-primary)] mb-3">
                  Hedef Özeti
                </h3>
                <div className="space-y-2">
                  <div className="p-3 bg-[var(--bg-secondary)] rounded-xl flex justify-between items-center">
                    <span className="text-[11px] font-bold text-[var(--text-muted)] uppercase">Ortalama İlerleme</span>
                    <span className="text-base font-black tabular-nums text-[var(--text-primary)]">%{averageProgress}</span>
                  </div>
                  <div className="p-3 bg-[var(--bg-secondary)] rounded-xl flex justify-between items-center">
                    <span className="text-[11px] font-bold text-[var(--text-muted)] uppercase">Tamamlanan Hedef</span>
                    <span className="text-base font-black tabular-nums text-emerald-600">{achievedGoals}</span>
                  </div>
                  <div className="p-3 bg-[var(--bg-secondary)] rounded-xl flex justify-between items-center">
                    <span className="text-[11px] font-bold text-[var(--text-muted)] uppercase">Süren Hedef</span>
                    <span className="text-base font-black tabular-nums text-amber-600">{inProgressGoals}</span>
                  </div>
                  {goals.length === 0 && (
                    <p className="text-[11px] text-[var(--text-muted)] font-medium text-center pt-1">
                      Henüz BEP hedefi eklenmedi. SMART Hedefler sekmesinden ekleyebilirsiniz.
                    </p>
                  )}
                </div>
                <p className="mt-3 text-[11px] text-[var(--text-muted)]">
                  Akademik rapor, uyum denetimi ve dışa aktarma için üstteki "BEP Raporu" sekmesini kullanın.
                </p>
              </div>
            </div>

            {goals.length === 0 && (
              <EmptyState
                icon="fa-solid fa-bullseye"
                title="Henüz BEP hedefi yok"
                description="SMART Hedefler sekmesinden ilk hedefi ekleyin veya Bilişsel Profil sekmesindeki AI önerilerini plana ekleyin."
                action={
                  <button
                    type="button"
                    onClick={() => setActiveTab('goals')}
                    className="px-4 py-2 rounded-xl bg-[var(--accent-color)] text-white text-[11px] font-bold uppercase tracking-wider"
                  >
                    Hedef Ekle
                  </button>
                }
              />
            )}
          </div>
        )}

        {activeTab === 'goals' && (
          <div className="animate-in fade-in duration-300">
            <IEPGoalsPanel goals={goals} onPersist={persistGoals} />
          </div>
        )}

        {activeTab === 'analysis' && (
          <div className="animate-in fade-in duration-300 space-y-4">
            <div className="bg-gradient-to-br from-amber-500 to-amber-700 p-5 rounded-2xl text-white flex flex-col sm:flex-row gap-4 sm:items-center">
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center text-xl shrink-0">
                <i className="fa-solid fa-microchip-ai" aria-hidden="true"></i>
              </div>
              <div className="flex-1">
                <h3 className="text-base font-black uppercase tracking-tight mb-1">
                  Pedagojik Analiz Motoru
                </h3>
                <p className="text-amber-50 text-[12px] font-medium opacity-90">
                  {aiResult
                    ? `AI bilişsel profil analizi kayıtlı (${new Date(aiResult.generatedAt).toLocaleDateString('tr-TR')}).`
                    : 'Öğrencinin performans verilerini analiz etmek için motoru başlatın.'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleGenerateAIInsight}
                disabled={isGeneratingAI}
                className="px-4 py-2.5 bg-white text-amber-700 rounded-xl text-[11px] font-black uppercase tracking-wider shadow transition-all disabled:opacity-50 shrink-0"
              >
                {isGeneratingAI ? (
                  <><i className="fa-solid fa-sync fa-spin mr-1.5"></i>Analiz ediliyor...</>
                ) : aiResult ? (
                  'YENİDEN ANALİZ ET'
                ) : (
                  'AI ANALİZİ BAŞLAT'
                )}
              </button>
            </div>

            {aiError && (
              <div
                role="alert"
                className="rounded-2xl border border-rose-500/20 bg-rose-500/5 p-4 flex flex-col sm:flex-row sm:items-center gap-3"
              >
                <i className="fa-solid fa-triangle-exclamation text-rose-500" aria-hidden="true"></i>
                <p className="flex-1 text-[12px] font-semibold text-rose-600 dark:text-rose-400">{aiError}</p>
                <button
                  type="button"
                  onClick={handleGenerateAIInsight}
                  disabled={isGeneratingAI}
                  className="px-3 py-2 rounded-xl bg-rose-600 text-white text-[11px] font-bold uppercase tracking-wider disabled:opacity-50"
                >
                  Tekrar Dene
                </button>
              </div>
            )}

            {!aiResult && !aiError && !isGeneratingAI && (
              <EmptyState
                icon="fa-solid fa-brain"
                title="Bilişsel profil analizi yok"
                description="AI analizini başlatın. Sonuç öğrenci profiline kaydedilir ve sonraki açılışlarda buradan okunur."
              />
            )}

            {aiResult && (
              <>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="bg-[var(--bg-paper)] p-5 rounded-2xl border border-[var(--border-color)] flex flex-col items-center">
                    <h4 className="text-[11px] font-black uppercase tracking-widest text-[var(--text-muted)] self-start mb-3">
                      Bilişsel Radar
                    </h4>
                    {aiResult.radarData.length > 0 ? (
                      <div className="w-full h-72">
                        <RadarChart data={aiResult.radarData} />
                      </div>
                    ) : (
                      <p className="text-[11px] text-[var(--text-muted)] py-8">Radar verisi bulunmuyor.</p>
                    )}
                  </div>
                  <div className="space-y-3">
                    <div className="bg-emerald-500/5 p-4 rounded-2xl border border-emerald-500/15">
                      <h5 className="text-[11px] font-black text-emerald-600 uppercase tracking-wider mb-2">
                        Güçlü Yönler
                      </h5>
                      {aiResult.strengths.length > 0 ? (
                        <ul className="space-y-1.5">
                          {aiResult.strengths.map((item, i) => (
                            <li key={i} className="text-[12px] font-medium text-[var(--text-secondary)] flex items-start gap-2">
                              <i className="fa-solid fa-check text-emerald-500 mt-1 text-[11px]" aria-hidden="true"></i> {item}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-[11px] text-[var(--text-muted)]">Kayıt yok.</p>
                      )}
                    </div>
                    <div className="bg-amber-500/5 p-4 rounded-2xl border border-amber-500/15">
                      <h5 className="text-[11px] font-black text-amber-600 uppercase tracking-wider mb-2">
                        Gelişim Alanları
                      </h5>
                      {aiResult.challenges.length > 0 ? (
                        <ul className="space-y-1.5">
                          {aiResult.challenges.map((item, i) => (
                            <li key={i} className="text-[12px] font-medium text-[var(--text-secondary)] flex items-start gap-2">
                              <i className="fa-solid fa-triangle-exclamation text-amber-500 mt-1 text-[11px]" aria-hidden="true"></i> {item}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-[11px] text-[var(--text-muted)]">Kayıt yok.</p>
                      )}
                    </div>
                    {aiResult.summary && (
                      <div className="bg-[var(--bg-secondary)] p-4 rounded-2xl">
                        <h5 className="text-[11px] font-black text-[var(--text-secondary)] uppercase tracking-wider mb-1">
                          Özet
                        </h5>
                        <p className="text-[12px] font-medium text-[var(--text-secondary)] leading-relaxed">
                          {aiResult.summary}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {aiResult.suggestedIEPGoals && aiResult.suggestedIEPGoals.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-black uppercase tracking-tight flex items-center gap-2 text-[var(--accent-color)]">
                      <i className="fa-solid fa-sparkles" aria-hidden="true"></i> AI Önerilen SMART Hedefler
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {aiResult.suggestedIEPGoals.map((goal, i) => (
                        <div
                          key={i}
                          className="bg-[var(--bg-paper)] border border-[var(--border-color)] p-4 rounded-2xl flex flex-col justify-between gap-3"
                        >
                          <div>
                            <div className="flex justify-between items-start gap-2 mb-2">
                              <h5 className="font-black text-[13px] text-[var(--text-primary)]">{goal.title}</h5>
                              <span className="px-2 py-0.5 bg-[var(--bg-secondary)] text-[11px] font-bold uppercase rounded shrink-0">
                                {goal.category}
                              </span>
                            </div>
                            <p className="text-[12px] text-[var(--text-secondary)] leading-relaxed mb-2">
                              {goal.description}
                            </p>
                            <div className="bg-[var(--bg-secondary)] p-2.5 rounded-xl">
                              <p className="text-[11px] font-black text-[var(--accent-color)] uppercase mb-0.5">
                                Başarı Kriteri
                              </p>
                              <p className="text-[11px] font-medium text-[var(--text-secondary)]">{goal.successCriteria}</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleApplySuggestedGoal(goal)}
                            className="w-full py-2.5 bg-[var(--accent-color)] hover:opacity-90 text-white rounded-xl text-[11px] font-black uppercase tracking-wider transition-all"
                          >
                            BU HEDEFİ PLANA EKLE
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
