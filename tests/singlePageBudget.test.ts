import { describe, it, expect } from 'vitest';
import {
  applySinglePageBudget,
  SINGLE_PAGE_ITEM_BUDGET,
} from '../src/services/generators/singlePageBudget';

describe('SinglePageBudget', () => {
  it('varsayılan itemCount verilmediğinde aktivite bütçesinin defaultItems değerini atamalı', () => {
    const res = applySinglePageBudget('STORY_COMPREHENSION', {});
    expect( (res as any).itemCount).toBe(SINGLE_PAGE_ITEM_BUDGET.STORY_COMPREHENSION.defaultItems);
  });

  it('kullanıcının seçtiği itemCount değerini sayfa bütçesi aşsa da korumalı', () => {
    const res = applySinglePageBudget('FUTOSHIKI', { itemCount: 12 });
    expect( (res as any).itemCount).toBe(12);
  });

  it('Harita Dedektifi için seçilen soru sayısını korumalı', () => {
    const res = applySinglePageBudget('MAP_INSTRUCTION', { itemCount: 10 });
    expect( (res as any).itemCount).toBe(10);
  });

  it('Görsel & Mekansal aktivitelerde maxSvgHeightPx sınırını eklemeli', () => {
    const res = applySinglePageBudget('GRID_DRAWING', { itemCount: 2 });
    expect( (res as any).maxSvgHeightPx).toBe(420);
  });

  it('bilinmeyen aktivite tipinde de kullanıcının seçtiği sayıyı korumalı', () => {
    const res = applySinglePageBudget('UNKNOWN_ACTIVITY', { itemCount: 20 });
    expect( (res as any).itemCount).toBe(20);
  });
});
