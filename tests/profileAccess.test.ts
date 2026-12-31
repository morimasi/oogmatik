import { describe, expect, it } from 'vitest';
import {
  buildProfileShareSnapshot,
  resolveAllowedTabs,
  resolveInitialTab,
} from '../src/components/Profile/utils/profileAccess';

describe('profileAccess', () => {
  it('salt-okunur profilde yalnızca Özet sekmesi açılır', () => {
    const tabs = resolveAllowedTabs('teacher', () => true, true);
    expect(tabs.map((tab) => tab.id)).toEqual(['overview']);
  });

  it('yetkisiz rol settings sekmesini göremez', () => {
    const tabs = resolveAllowedTabs('user', () => false, false);
    expect(tabs.map((tab) => tab.id)).not.toContain('settings');
    expect(tabs.map((tab) => tab.id)).toContain('overview');
  });

  it('kayıtlı yetkisiz sekme Özet sekmesine düşer', () => {
    expect(resolveInitialTab('settings', [{ id: 'overview' }] as never)).toBe('overview');
  });

  it('paylaşım özeti yalnızca toplu metrikleri taşır', () => {
    const snapshot = buildProfileShareSnapshot('overview', {
      user: null,
      isReadOnly: false,
      assessments: [],
      worksheets: [],
      curriculums: [],
      loading: false,
      stats: {
        totalStudents: 4,
        totalMaterials: 7,
        totalAssessments: 3,
        totalPlans: 2,
        avgScore: 81,
        monthlyNewStudents: 1,
        weeklyProduction: 2,
        streak: 1,
      },
      performanceTrends: null,
      refreshData: async () => {},
    });
    expect(Object.keys(snapshot.metrics)).not.toContain('studentName');
    expect(snapshot.metrics.totalStudents).toBe(4);
    expect(snapshot.metrics.averageAttention).toBe(81);
    expect(JSON.stringify(snapshot)).not.toContain('studentName');
  });
});