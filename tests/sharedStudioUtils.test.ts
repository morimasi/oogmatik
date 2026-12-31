import { describe, expect, it } from 'vitest';
import {
  buildSharedStudioItems,
  collectSharedSenders,
  computeSharedStudioStats,
  filterSharedStudioItems,
  sortSharedStudioItems,
} from '../src/components/sharedStudio/sharedStudioUtils';
import {
  isSharedRead,
  loadSharedReadState,
  saveSharedReadState,
  sharedReadEntryKey,
  withSharedRead,
} from '../src/components/sharedStudio/sharedReadState';
import type { SavedAssessment, SavedWorksheet } from '../src/types';

const worksheet = (overrides: Partial<SavedWorksheet>): SavedWorksheet => ({
  id: 'ws-1',
  userId: 'owner-1',
  name: 'Hece Avı',
  activityType: 'MATCHING' as SavedWorksheet['activityType'],
  worksheetData: [{ title: 'sayfa 1' } as SavedWorksheet['worksheetData'][number]],
  createdAt: '2026-02-01T10:00:00.000Z',
  icon: 'fa-solid fa-file',
  category: { id: 'reading', title: 'Okuma' },
  sharedBy: 'owner-1',
  sharedByName: 'Ayşe Öğretmen',
  sharedWith: ['me'],
  ...overrides,
});

const assessment = (overrides: Partial<SavedAssessment>): SavedAssessment => ({
  id: 'as-1',
  userId: 'owner-1',
  studentName: 'Anonim Öğrenci',
  gender: 'Kız',
  age: 8,
  grade: '3. Sınıf',
  createdAt: '2026-03-01T10:00:00.000Z',
  report: { overallSummary: '', scores: {}, chartData: [] } as unknown as SavedAssessment['report'],
  sharedBy: 'owner-2',
  sharedByName: 'Uzman',
  sharedWith: 'me',
  ...overrides,
});

const items = buildSharedStudioItems(
  [
    worksheet({}),
    worksheet({
      id: 'ws-2',
      name: 'Fasikül Çalışması',
      category: { id: 'fascicle', title: 'Fasikül' },
      sharedByName: 'Mehmet Öğretmen',
      createdAt: '2026-01-01T10:00:00.000Z',
      sharedMessage: 'Grup çalışması için',
    }),
  ],
  [assessment({})],
  (type) => (type === 'MATCHING' as any ? 'Eşleştirme' : String(type))
);

describe('sharedStudioUtils', () => {
  it('materyal ve raporları tek listede etiketleriyle birleştirir', () => {
    expect(items).toHaveLength(3);
    const fascicle = items.find((item) => item.id === 'ws-2');
    expect(fascicle?.isFascicle).toBe(true);
    expect(fascicle?.subtitle).toBe('Özel Eğitim Fasikülü');
    const report = items.find((item) => item.type === 'assessment');
    expect(report?.title).toBe('Bilişsel Değerlendirme Raporu');
    expect(report?.subtitle).toBe('3. Sınıf · 8 yaş');
    expect(report?.senderName).toBe('Uzman');
  });

  it('sekmeye, gönderene ve aramaya göre filtreler', () => {
    expect(filterSharedStudioItems(items, { tab: 'materials' })).toHaveLength(2);
    expect(filterSharedStudioItems(items, { tab: 'reports' })).toHaveLength(1);
    expect(filterSharedStudioItems(items, { sender: 'Mehmet Öğretmen' })).toHaveLength(1);
    expect(filterSharedStudioItems(items, { query: 'hece' })).toHaveLength(1);
    expect(filterSharedStudioItems(items, { query: 'grup çalışması' })).toHaveLength(1);
    expect(filterSharedStudioItems(items, { query: 'yok' })).toHaveLength(0);
  });

  it('en yeni ve en eski sıralamasını doğru yapar', () => {
    expect(sortSharedStudioItems(items, 'newest').map((item) => item.id)).toEqual([
      'as-1',
      'ws-1',
      'ws-2',
    ]);
    expect(sortSharedStudioItems(items, 'oldest')[0].id).toBe('ws-2');
  });

  it('istatistikleri ve paylaşan listesini hesaplar', () => {
    const stats = computeSharedStudioStats(items, {});
    expect(stats).toEqual({ total: 3, materials: 2, reports: 1, senders: 3, unread: 3 });
    expect(collectSharedSenders(items)).toEqual(['Ayşe Öğretmen', 'Mehmet Öğretmen', 'Uzman']);
    const read = withSharedRead({}, 'worksheet', 'ws-1', '2026-04-01T00:00:00.000Z');
    expect(isSharedRead(read, 'worksheet', 'ws-1')).toBe(true);
    expect(isSharedRead(read, 'worksheet', 'ws-2')).toBe(false);
    expect(sharedReadEntryKey('assessment', 'as-1')).toBe('assessment:as-1');
    expect(computeSharedStudioStats(items, read).unread).toBe(2);
  });

  it('okundu durumunu kullanıcı depolamasına yazar', () => {
    const memory = new Map<string, string>();
    const original = globalThis.localStorage;
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => memory.get(key) ?? null,
        setItem: (key: string, value: string) => memory.set(key, value),
      },
    });
    try {
      saveSharedReadState('user-1', { 'worksheet:ws-1': '2026-04-01T00:00:00.000Z' });
      expect(loadSharedReadState('user-1')).toEqual({ 'worksheet:ws-1': '2026-04-01T00:00:00.000Z' });
      expect(loadSharedReadState(undefined)).toEqual({});
    } finally {
      Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: original });
    }
  });
});
