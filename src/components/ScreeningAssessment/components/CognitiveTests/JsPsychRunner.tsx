import React, { useEffect, useRef, useState } from 'react';
import type { CognitiveDomain, SubTestResult } from '../../../../types';

export interface StimulusTrial {
  id: string;
  stimulus: string;
  color?: string;
  correctKey: string;
  choices: string[];
}

interface JsPsychRunnerProps {
  domain: CognitiveDomain;
  title: string;
  trials: StimulusTrial[];
  onComplete: (result: SubTestResult) => void;
}

/**
 * React re-render gecikmesinden izole, performance.now() tabanlı
 * milisaniye hassasiyetinde uyaran ve tepki süresi (RT) koşucusu.
 */
export const JsPsychRunner: React.FC<JsPsychRunnerProps> = ({
  domain,
  title,
  trials,
  onComplete,
}) => {
  const [trialIndex, setTrialIndex] = useState(0);
  const startTimeRef = useRef<number>(performance.now());
  const recordsRef = useRef<Array<{ rt: number; correct: boolean }>>([]);

  useEffect(() => {
    startTimeRef.current = performance.now();
  }, [trialIndex]);

  const handleResponse = (key: string) => {
    const rt = Math.round(performance.now() - startTimeRef.current);
    const current = trials[trialIndex];
    if (!current) return;

    const correct = key.toLowerCase() === current.correctKey.toLowerCase();
    recordsRef.current.push({ rt, correct });

    if (trialIndex < trials.length - 1) {
      setTrialIndex((prev) => prev + 1);
    } else {
      const total = recordsRef.current.length;
      const correctCount = recordsRef.current.filter((r) => r.correct).length;
      const avgRt =
        total > 0
          ? Math.round(recordsRef.current.reduce((acc, r) => acc + r.rt, 0) / total)
          : 0;
      const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;

      onComplete({
        testId: domain,
        name: title,
        score: accuracy,
        rawScore: correctCount,
        totalItems: total,
        avgReactionTime: avgRt,
        accuracy,
        status: 'completed',
        timestamp: Date.now(),
      });
    }
  };

  const currentTrial = trials[trialIndex];
  if (!currentTrial) return null;

  return (
    <div className="flex flex-col items-center justify-center p-8 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-paper)] space-y-6">
      <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
        {title} · {trialIndex + 1} / {trials.length}
      </div>
      <div
        className="text-4xl font-bold select-none py-8"
        style={{ color: currentTrial.color ?? 'var(--text-primary)' }}
      >
        {currentTrial.stimulus}
      </div>
      <div className="flex gap-3">
        {currentTrial.choices.map((choice) => (
          <button
            key={choice}
            type="button"
            onClick={() => handleResponse(choice)}
            className="px-6 py-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] hover:scale-105 transition-transform font-semibold"
          >
            {choice}
          </button>
        ))}
      </div>
    </div>
  );
};
