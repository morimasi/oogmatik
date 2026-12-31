import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

vi.mock('../src/hooks/useAdminStats', () => ({
  useAdminStats: () => ({
    stats: {
      totalUsers: 4,
      activeUsers: 3,
      totalWorksheets: 2,
      exportsToday: 1,
      exportsThisWeek: 2,
    },
    loading: false,
    error: null,
    productionTrend: [
      { date: '2026-12-29', value: 1, label: '12-29' },
      { date: '2026-12-30', value: 2, label: '12-30' },
    ],
    worksheetAnalytics: [
      { id: 'g-1', date: '2026-12-30', count: 2, templateName: 'Okuma' },
    ],
    categoryBreakdown: [{ title: 'Okuma', count: 2 }],
    refresh: () => undefined,
    lastUpdatedAt: '2026-12-30T10:00:00.000Z',
  }),
}));

import { AdminAnalytics } from '../src/components/AdminDashboard/AdminAnalytics';
import { ADMIN_TABS } from '../src/types/admin';

describe('AdminAnalytics (gerçek veri)', () => {
  it('uses real metrics and contains no simulated content', () => {
    const html = renderToStaticMarkup(
      <AdminAnalytics
        stats={[
          {
            activityId: 'MATH_PUZZLE' as never,
            title: 'Matematik Bulmaca',
            generationCount: 5,
            lastGenerated: '2026-12-30T10:00:00.000Z',
            avgCompletionTime: 12,
          },
        ]}
        totalUsers={4}
      />
    );

    expect(html).toContain('Platform Özeti');
    expect(html).toContain('Raporu İndir');
    expect(html).toContain('Matematik Bulmaca');
    expect(html).not.toContain('temsilî');
    expect(html).not.toContain('%98');
    expect(html).not.toContain('Ahmet Y.');
  });

  it('includes every supported admin tab in the shared tab list', () => {
    expect(ADMIN_TABS).toContain('vision_approvals');
    expect(new Set(ADMIN_TABS).size).toBe(ADMIN_TABS.length);
  });
});
