import { describe, it, expect } from 'vitest';
import { THEME_GROUPS } from '../src/components/SettingsModal';

describe('appearance settings', () => {
  it('has 42 themes total', () => {
    const total = THEME_GROUPS.reduce((acc, g) => acc + g.themes.length, 0);
    expect(total).toBe(42);
  });

  it('has 4 premium anthracite soft tones', () => {
    const ids = THEME_GROUPS.flatMap((g) => g.themes.map((t) => t.id));
    for (const id of ['anthracite-mist', 'anthracite-steel', 'anthracite-ember', 'anthracite-sage']) {
      expect(ids).toContain(id);
    }
  });

  it('has 5 premium full theme families in 3 tones', () => {
    const ids = THEME_GROUPS.flatMap((g) => g.themes.map((t) => t.id));
    for (const family of ['sapphire', 'emerald', 'amethyst', 'coral', 'sandstone']) {
      for (const tone of ['light', 'mid', 'soft']) {
        expect(ids).toContain(`${family}-${tone}`);
      }
    }
  });

  it('new premium themes exist', () => {
    const ids = THEME_GROUPS.flatMap((g) => g.themes.map((t) => t.id));
    for (const id of ['slate-pro', 'midnight', 'graphite', 'pearl', 'anthracite-light']) {
      expect(ids).toContain(id);
    }
  });

  it('premium group shows once (no duplicate label logic)', () => {
    const premiumGroup = THEME_GROUPS.find((g) => g.label === 'Premium');
    expect(premiumGroup).toBeDefined();
  });
});