import React, { useCallback, useEffect, useRef, useState } from 'react';
import { IEPGoal } from '../../../../types/student-advanced';
import {
  completeSmartGoal,
  createSmartGoal,
  evaluateSmartGoal,
  withGoalProgress,
} from '../../../../services/smartGoalGenerator';
import { useToastStore } from '../../../../store/useToastStore';
import { StudentModal } from '../../shared/StudentModal';
import { ConfirmDialog } from '../../shared/ConfirmDialog';
import { EmptyState } from '../../shared/EmptyState';

export interface IEPGoalsPanelProps {
  goals: IEPGoal[];
  /** Başarısız kayıtta hata fırlatmalıdır; panel geri almayı yönetir. */
  onPersist: (nextGoals: IEPGoal[], previousGoals: IEPGoal[]) => Promise<void> | void;
}

interface GoalDraft {
  title: string;
  category: IEPGoal['category'];
  priority: IEPGoal['priority'];
  baselineValue: number;
  targetValue: number;
}

const EMPTY_DRAFT: GoalDraft = {
  title: '',
  category: 'academic',
  priority: 'medium',
  baselineValue: 40,
  targetValue: 70,
};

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

const PROGRESS_DEBOUNCE_MS = 600;

interface EditDraft {
  id: string;
  title: string;
  description: string;
  category: IEPGoal['category'];
  priority: IEPGoal['priority'];
  targetDate: string;
  baselineDescription: string;
  shortTermObjective: string;
  successCriteria: string;
  strategies: string;
  resources: string;
}

const toEditDraft = (goal: IEPGoal): EditDraft => ({
  id: goal.id,
  title: goal.title,
  description: goal.description,
  category: goal.category,
  priority: goal.priority,
  targetDate: goal.targetDate ? goal.targetDate.slice(0, 10) : '',
  baselineDescription: goal.baseline?.description ?? '',
  shortTermObjective: goal.shortTermObjective ?? '',
  successCriteria: goal.successCriteria ?? '',
  strategies: (goal.strategies ?? []).join(', '),
  resources: (goal.resources ?? []).join(', '),
});

const splitList = (value: string): string[] =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);

/**
 * BEP hedefleri için tek ortak yönetim paneli.
 * Ekleme, düzenleme, silme ve 600 ms debounce'lu ilerleme yazımı sağlar.
 */
export const IEPGoalsPanel: React.FC<IEPGoalsPanelProps> = ({ goals, onPersist }) => {
  const toast = useToastStore();
  const [localGoals, setLocalGoals] = useState<IEPGoal[]>(goals);
  const [draft, setDraft] = useState<GoalDraft>(EMPTY_DRAFT);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [editingGoal, setEditingGoal] = useState<EditDraft | null>(null);
  const [goalToDelete, setGoalToDelete] = useState<IEPGoal | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const localGoalsRef = useRef(localGoals);
  const pendingRef = useRef(false);
  const pendingGoalsRef = useRef<IEPGoal[] | null>(null);
  const previousGoalsRef = useRef<IEPGoal[] | null>(null);
  const timerRef = useRef<number | null>(null);

  localGoalsRef.current = localGoals;

  useEffect(() => {
    if (!pendingRef.current) {
      setLocalGoals(goals);
      localGoalsRef.current = goals;
    }
  }, [goals]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const persistImmediate = useCallback(
    async (nextGoals: IEPGoal[], previousGoals: IEPGoal[], successMessage: string): Promise<boolean> => {
      setLocalGoals(nextGoals);
      localGoalsRef.current = nextGoals;
      try {
        await Promise.resolve(onPersist(nextGoals, previousGoals));
        setStatusMessage(successMessage);
        return true;
      } catch {
        setLocalGoals(previousGoals);
        localGoalsRef.current = previousGoals;
        setStatusMessage('Kaydedilemedi; önceki duruma dönüldü.');
        toast.error('BEP hedefleri kaydedilemedi. Lütfen tekrar deneyin.');
        return false;
      }
    },
    [onPersist, toast]
  );

  const flushProgress = useCallback(async () => {
    timerRef.current = null;
    if (!pendingRef.current) return;
    const nextGoals = pendingGoalsRef.current ?? localGoalsRef.current;
    const previousGoals = previousGoalsRef.current ?? goals;
    pendingRef.current = false;
    pendingGoalsRef.current = null;
    previousGoalsRef.current = null;
    try {
      await Promise.resolve(onPersist(nextGoals, previousGoals));
      setStatusMessage('İlerleme kaydedildi.');
    } catch {
      setLocalGoals(previousGoals);
      localGoalsRef.current = previousGoals;
      setStatusMessage('İlerleme kaydedilemedi; önceki değere dönüldü.');
      toast.error('İlerleme kaydedilemedi. Lütfen tekrar deneyin.');
    }
  }, [goals, onPersist, toast]);

  const handleProgressInput = (goalId: string, progress: number) => {
    const currentGoals = localGoalsRef.current;
    if (!pendingRef.current) {
      previousGoalsRef.current = currentGoals;
      pendingRef.current = true;
    }
    const nextGoals = currentGoals.map((goal) =>
      goal.id === goalId ? withGoalProgress(goal, progress) : goal
    );
    pendingGoalsRef.current = nextGoals;
    setLocalGoals(nextGoals);
    localGoalsRef.current = nextGoals;

    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      void flushProgress();
    }, PROGRESS_DEBOUNCE_MS);
  };

  const handleAddGoal = async () => {
    if (draft.title.trim().length < 8) {
      setStatusMessage('Hedef başlığı en az 8 karakter olmalı.');
      return;
    }
    const nextGoal = createSmartGoal({
      title: draft.title,
      category: draft.category,
      priority: draft.priority,
      baselineValue: draft.baselineValue,
      targetValue: draft.targetValue,
    });
    const ok = await persistImmediate(
      [...localGoalsRef.current, nextGoal],
      localGoalsRef.current,
      'Hedef eklendi ve SMART alanları otomatik dolduruldu.'
    );
    if (ok) {
      setDraft(EMPTY_DRAFT);
      toast.success('Hedef eklendi.');
    }
  };

  const handleDeleteGoal = async () => {
    if (!goalToDelete) return;
    const previous = localGoalsRef.current;
    const next = previous.filter((goal) => goal.id !== goalToDelete.id);
    setGoalToDelete(null);
    const ok = await persistImmediate(next, previous, 'Hedef kaldırıldı.');
    if (ok) toast.success('Hedef kaldırıldı.');
  };

  const handleSaveEdit = async () => {
    if (!editingGoal) return;
    const title = editingGoal.title.trim();
    if (title.length < 8) {
      setStatusMessage('Hedef başlığı en az 8 karakter olmalı.');
      return;
    }
    const previous = localGoalsRef.current;
    const next = previous.map((goal) =>
      goal.id === editingGoal.id
        ? {
            ...goal,
            title,
            description: editingGoal.description.trim(),
            category: editingGoal.category,
            priority: editingGoal.priority,
            targetDate: editingGoal.targetDate
              ? new Date(editingGoal.targetDate).toISOString()
              : goal.targetDate,
            baseline: {
              ...goal.baseline,
              description: editingGoal.baselineDescription.trim(),
            },
            shortTermObjective: editingGoal.shortTermObjective.trim(),
            successCriteria: editingGoal.successCriteria.trim(),
            strategies: splitList(editingGoal.strategies),
            resources: splitList(editingGoal.resources),
          }
        : goal
    );
    setIsSaving(true);
    const ok = await persistImmediate(next, previous, 'Hedef güncellendi.');
    setIsSaving(false);
    if (ok) {
      setEditingGoal(null);
      toast.success('Hedef güncellendi.');
    }
  };

  const handleCompleteSmartFields = async () => {
    const previous = localGoalsRef.current;
    const next = previous.map(completeSmartGoal);
    const ok = await persistImmediate(
      next,
      previous,
      'Eksik SMART alanları pedagojik varsayılanlarla tamamlandı.'
    );
    if (ok) toast.success('SMART alanları tamamlandı.');
  };

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-paper)] p-4">
        <h3 className="mb-3 text-[11px] font-black uppercase tracking-widest text-[var(--text-muted)]">
          Yeni SMART Hedef
        </h3>
        <div className="grid gap-3 md:grid-cols-2">
          <label className="md:col-span-2 text-[11px] font-black uppercase tracking-widest text-[var(--text-muted)]">
            Hedef başlığı
            <input
              value={draft.title}
              onChange={(event) => setDraft({ ...draft, title: event.target.value })}
              placeholder="Örn. Dakikada okunan doğru kelime sayısını artırma"
              className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2.5 text-[13px] font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
            />
          </label>

          <label className="text-[11px] font-black uppercase tracking-widest text-[var(--text-muted)]">
            Alan
            <select
              value={draft.category}
              onChange={(event) =>
                setDraft({ ...draft, category: event.target.value as IEPGoal['category'] })
              }
              className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2.5 text-[13px] font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
            >
              {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          <label className="text-[11px] font-black uppercase tracking-widest text-[var(--text-muted)]">
            Öncelik
            <select
              value={draft.priority}
              onChange={(event) =>
                setDraft({ ...draft, priority: event.target.value as IEPGoal['priority'] })
              }
              className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2.5 text-[13px] font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
            >
              {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          <label className="text-[11px] font-black uppercase tracking-widest text-[var(--text-muted)]">
            Başlangıç düzeyi ({draft.baselineValue})
            <input
              type="range"
              min={0}
              max={100}
              value={draft.baselineValue}
              onChange={(event) => setDraft({ ...draft, baselineValue: Number(event.target.value) })}
              className="mt-2 w-full accent-indigo-600"
            />
          </label>

          <label className="text-[11px] font-black uppercase tracking-widest text-[var(--text-muted)]">
            Hedef düzey ({draft.targetValue})
            <input
              type="range"
              min={0}
              max={100}
              value={draft.targetValue}
              onChange={(event) => setDraft({ ...draft, targetValue: Number(event.target.value) })}
              className="mt-2 w-full accent-emerald-600"
            />
          </label>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleAddGoal}
            disabled={isSaving}
            className="rounded-xl bg-[var(--accent-color)] px-4 py-2.5 text-[11px] font-black uppercase tracking-widest text-white transition hover:opacity-90 disabled:opacity-50"
          >
            Hedef Ekle
          </button>
          <button
            type="button"
            onClick={handleCompleteSmartFields}
            disabled={localGoals.length === 0 || isSaving}
            className="rounded-xl border border-[var(--border-color)] px-4 py-2.5 text-[11px] font-black uppercase tracking-widest text-[var(--text-secondary)] transition hover:bg-[var(--bg-secondary)] disabled:opacity-40"
          >
            Eksik SMART Alanlarını Tamamla
          </button>
        </div>
      </section>

      {statusMessage && (
        <p
          role="status"
          className="rounded-xl border border-[var(--accent-color)]/20 bg-[var(--accent-muted)] px-3 py-2 text-[12px] font-semibold text-[var(--accent-color)]"
        >
          {statusMessage}
        </p>
      )}

      {localGoals.length === 0 ? (
        <EmptyState
          icon="fa-solid fa-bullseye"
          title="Henüz BEP hedefi yok"
          description="Yukarıdaki formdan ilk SMART hedefi ekleyin. Hedefler öğrencinin BEP planıyla senkronize tutulur."
        />
      ) : (
        <div className="space-y-3">
          {localGoals.map((goal) => {
            const evaluation = evaluateSmartGoal(goal);
            return (
              <article
                key={goal.id}
                className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-paper)] p-4"
              >
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div className="flex-1 min-w-0">
                    <h4 className="text-[13px] font-black text-[var(--text-primary)]">{goal.title}</h4>
                    {goal.successCriteria && (
                      <p className="mt-1 text-[11px] font-medium text-[var(--text-muted)]">
                        {goal.successCriteria}
                      </p>
                    )}
                    <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      <span className="rounded-lg bg-[var(--bg-secondary)] px-2 py-1">
                        {CATEGORY_LABELS[goal.category] ?? goal.category}
                      </span>
                      <span className="rounded-lg bg-[var(--bg-secondary)] px-2 py-1">
                        {PRIORITY_LABELS[goal.priority] ?? goal.priority}
                      </span>
                      <span className="rounded-lg bg-[var(--bg-secondary)] px-2 py-1">
                        {STATUS_LABELS[goal.status] ?? goal.status}
                      </span>
                      <span
                        className={`rounded-lg px-2 py-1 ${
                          evaluation.score >= 80
                            ? 'bg-emerald-500/10 text-emerald-600'
                            : 'bg-amber-500/10 text-amber-600'
                        }`}
                      >
                        SMART {evaluation.score}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 self-start">
                    <button
                      type="button"
                      onClick={() => setEditingGoal(toEditDraft(goal))}
                      aria-label={`${goal.title} hedefini düzenle`}
                      className="rounded-xl p-2 text-[var(--accent-color)] transition hover:bg-[var(--accent-muted)]"
                    >
                      <i className="fa-solid fa-pen" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setGoalToDelete(goal)}
                      aria-label={`${goal.title} hedefini sil`}
                      className="rounded-xl p-2 text-rose-500 transition hover:bg-rose-500/10"
                    >
                      <i className="fa-solid fa-trash" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="mb-1 flex items-center justify-between text-[11px] font-black uppercase tracking-widest text-[var(--text-muted)]">
                    <span>İlerleme</span>
                    <span className="tabular-nums">%{goal.progress}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-secondary)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent-color)] transition-all duration-300"
                      style={{ width: `${Math.min(100, Math.max(0, goal.progress))}%` }}
                    />
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={goal.progress}
                    aria-label={`${goal.title} ilerleme oranı`}
                    onChange={(event) => handleProgressInput(goal.id, Number(event.target.value))}
                    className="mt-2 w-full accent-indigo-600"
                  />
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Hedef düzenleme modalı */}
      <StudentModal
        open={!!editingGoal}
        onClose={() => (!isSaving ? setEditingGoal(null) : undefined)}
        title="Hedefi Düzenle"
        icon="fa-solid fa-bullseye"
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditingGoal(null)}
              disabled={isSaving}
              className="px-4 py-2 rounded-xl text-[11px] font-bold uppercase text-[var(--text-muted)] hover:bg-[var(--bg-secondary)] disabled:opacity-50"
            >
              İptal
            </button>
            <button
              type="button"
              onClick={handleSaveEdit}
              disabled={isSaving}
              className="px-5 py-2 rounded-xl bg-[var(--accent-color)] text-white text-[11px] font-bold uppercase disabled:opacity-50"
            >
              {isSaving ? 'Kaydediliyor...' : 'Kaydet'}
            </button>
          </>
        }
      >
        {editingGoal && (
          <div className="space-y-3">
            <label className="block text-[11px] font-bold uppercase text-[var(--text-muted)]">
              Başlık
              <input
                value={editingGoal.title}
                onChange={(event) => setEditingGoal({ ...editingGoal, title: event.target.value })}
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2.5 text-[13px] text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
              />
            </label>
            <label className="block text-[11px] font-bold uppercase text-[var(--text-muted)]">
              Açıklama
              <textarea
                value={editingGoal.description}
                onChange={(event) => setEditingGoal({ ...editingGoal, description: event.target.value })}
                rows={2}
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2.5 text-[13px] text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
              />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block text-[11px] font-bold uppercase text-[var(--text-muted)]">
                Alan
                <select
                  value={editingGoal.category}
                  onChange={(event) =>
                    setEditingGoal({ ...editingGoal, category: event.target.value as IEPGoal['category'] })
                  }
                  className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2.5 text-[13px] text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
                >
                  {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>
              <label className="block text-[11px] font-bold uppercase text-[var(--text-muted)]">
                Öncelik
                <select
                  value={editingGoal.priority}
                  onChange={(event) =>
                    setEditingGoal({ ...editingGoal, priority: event.target.value as IEPGoal['priority'] })
                  }
                  className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2.5 text-[13px] text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
                >
                  {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>
              <label className="block text-[11px] font-bold uppercase text-[var(--text-muted)]">
                Hedef Tarihi
                <input
                  type="date"
                  value={editingGoal.targetDate}
                  onChange={(event) => setEditingGoal({ ...editingGoal, targetDate: event.target.value })}
                  className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2.5 text-[13px] text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
                />
              </label>
            </div>
            <label className="block text-[11px] font-bold uppercase text-[var(--text-muted)]">
              Başlangıç Düzeyi Açıklaması
              <input
                value={editingGoal.baselineDescription}
                onChange={(event) =>
                  setEditingGoal({ ...editingGoal, baselineDescription: event.target.value })
                }
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2.5 text-[13px] text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
              />
            </label>
            <label className="block text-[11px] font-bold uppercase text-[var(--text-muted)]">
              Kısa Vadeli Hedef
              <input
                value={editingGoal.shortTermObjective}
                onChange={(event) =>
                  setEditingGoal({ ...editingGoal, shortTermObjective: event.target.value })
                }
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2.5 text-[13px] text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
              />
            </label>
            <label className="block text-[11px] font-bold uppercase text-[var(--text-muted)]">
              Başarı Kriteri
              <input
                value={editingGoal.successCriteria}
                onChange={(event) =>
                  setEditingGoal({ ...editingGoal, successCriteria: event.target.value })
                }
                className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2.5 text-[13px] text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
              />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block text-[11px] font-bold uppercase text-[var(--text-muted)]">
                Stratejiler (virgülle ayırın)
                <input
                  value={editingGoal.strategies}
                  onChange={(event) => setEditingGoal({ ...editingGoal, strategies: event.target.value })}
                  className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2.5 text-[13px] text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
                />
              </label>
              <label className="block text-[11px] font-bold uppercase text-[var(--text-muted)]">
                Kaynaklar (virgülle ayırın)
                <input
                  value={editingGoal.resources}
                  onChange={(event) => setEditingGoal({ ...editingGoal, resources: event.target.value })}
                  className="mt-1 w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2.5 text-[13px] text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
                />
              </label>
            </div>
          </div>
        )}
      </StudentModal>

      <ConfirmDialog
        open={!!goalToDelete}
        title="Hedefi Sil"
        description={
          goalToDelete
            ? `"${goalToDelete.title}" hedefi BEP planından kaldırılacak. Bu işlem geri alınamaz.`
            : ''
        }
        confirmLabel="Sil"
        onConfirm={handleDeleteGoal}
        onCancel={() => setGoalToDelete(null)}
      />
    </div>
  );
};
