import { describe, it, expect } from 'vitest';
import {
  applySinglePageBudget,
  SINGLE_PAGE_ITEM_BUDGET,
} from '../src/services/generators/singlePageBudget';

describe('SinglePageBudget', () => {
  it('varsayılan itemCount verilmediğinde aktivite bütçesinin defaultItems değerini atamalı', () => {
    const res = applySinglePageBudget('STORY_COMPREHENSION', {});
    expect(res.itemCount).toBe(SINGLE_PAGE_ITEM_BUDGET.STORY_COMPREHENSION.defaultItems);
  });

  it('bütçeyi aşan itemCount değerini maxItems sınırına çekmeli', () => {
    const res = applySinglePageBudget('FUTOSHIKI', { itemCount: 12 });
    expect(res.itemCount).toBe(4);
  });

  it('Görsel & Mekansal aktivitelerde maxSvgHeightPx sınırını eklemeli', () => {
    const res = applySinglePageBudget('GRID_DRAWING', { itemCount: 2 });
    expect(res.maxSvgHeightPx).toBe(420);
  });

  it('bilinmeyen aktivite tipinde güvenli varsayılan bütçeyi uygulamalı', () => {
    const res = applySinglePageBudget('UNKNOWN_ACTIVITY', { itemCount: 20 });
    expect(res.itemCount).toBe(8);
  });
});
