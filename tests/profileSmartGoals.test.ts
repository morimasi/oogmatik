import { describe, expect, it } from 'vitest';
import {
  createSmartBepGoal,
  normalizeCurriculumBepGoals,
} from '../src/components/Profile/utils/planGoalUtils';

describe('profile BEP SMART goals', () => {
  it('requires all SMART fields before creating a goal', () => {
    expect(createSmartBepGoal({
      objective: 'Metin okuma',
      measurableIndicator: '4/5 doğru',
      supportStrategies: 'Hece kartları',
      relevance: '',
      targetDate: '2027-01-30',
    })).toBeNull();
  });

  it('creates a normalized goal and preserves legacy string goals for display', () => {
    const goal = createSmartBepGoal({
      objective: 'Öğrenci 100 kelimelik metni akıcı okur.',
      measurableIndicator: 'Dakikada en az 80 kelime, 5 denemenin 4’ünde.',
      supportStrategies: 'Ön izleme\nTekrarlı okuma',
      relevance: 'Sınıf düzeyindeki metinleri bağımsız okuyabilmesi için.',
      targetDate: '2027-01-30',
    });

    expect(goal).toMatchObject({
      objective: 'Öğrenci 100 kelimelik metni akıcı okur.',
      measurableIndicator: 'Dakikada en az 80 kelime, 5 denemenin 4’ünde.',
      supportStrategies: ['Ön izleme', 'Tekrarlı okuma'],
      relevance: 'Sınıf düzeyindeki metinleri bağımsız okuyabilmesi için.',
      targetDate: '2027-01-30',
      progress: 'not_started',
    });

    expect(normalizeCurriculumBepGoals([
      'Eski hedef metni',
      { objective: 'Yeni hedef', progress: 'completed', supportStrategies: ['İpucu'] },
    ])).toMatchObject([
      { objective: 'Eski hedef metni', progress: 'not_started', measurableIndicator: '' },
      { objective: 'Yeni hedef', progress: 'achieved', supportStrategies: ['İpucu'] },
    ]);
  });
});
