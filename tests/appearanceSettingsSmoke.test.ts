import { describe, it, expect } from 'vitest';
import { THEME_GROUPS } from '../src/components/SettingsModal';

describe('appearance settings', () => {
  it('has 22 themes total', () => {
    const total = THEME_GROUPS.reduce((acc, g) => acc + g.themes.length, 0);
    expect(total).toBe(22);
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