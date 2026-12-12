import type { SavedAssessment, SavedWorksheet } from '../../types';
import { isSharedRead } from './sharedReadState';

export type SharedStudioTab = 'all' | 'materials' | 'reports';
export type SharedStudioSort = 'newest' | 'oldest' | 'name' | 'sender';

export interface SharedStudioItem {
  id: string;
  type: 'worksheet' | 'assessment';
  title: string;
  subtitle: string;
  activityTitle: string;
  senderId?: string;
  senderName: string;
  createdAt: string;
  categoryTitle: string;
  pageCount: number;
  message?: string;
  isFascicle: boolean;
  worksheet?: SavedWorksheet;
  assessment?: SavedAssessment;
}

export interface SharedStudioFilters {
  query?: string;
  sender?: string;
  tab?: SharedStudioTab;
}

export interface SharedStudioStats {
  total: number;
  materials: number;
  reports: number;
  senders: number;
  unread: number;
}

const safeDate = (value: string | undefined): number => {
  const time = new Date(value ?? '').getTime();
  return Number.isFinite(time) ? time : 0;
};

export const buildSharedStudioItems = (
  worksheets: SavedWorksheet[],
  assessments: SavedAssessment[],
  resolveActivityTitle: (type: SavedWorksheet['activityType']) => string
): SharedStudioItem[] => {
  const materialItems: SharedStudioItem[] = worksheets.map((worksheet) => {
    const isFascicle =
      worksheet.category?.id === 'fascicle' || (worksheet.name || '').toLowerCase().includes('fasikül');
    return {
      id: worksheet.id,
      type: 'worksheet',
      title: worksheet.name || 'Adsız Eğitim Materyali',
      subtitle: isFascicle ? 'Özel Eğitim Fasikülü' : worksheet.category?.title || 'Çalışma Kâğıdı',
      activityTitle: resolveActivityTitle(worksheet.activityType),
      senderId: worksheet.sharedBy,
      senderName: worksheet.sharedByName?.trim() || 'Öğretmen',
      createdAt: worksheet.createdAt,
      categoryTitle: worksheet.category?.title || 'Kategorisiz',
      pageCount: Array.isArray(worksheet.worksheetData) ? Math.max(1, worksheet.worksheetData.length) : 1,
      message: worksheet.sharedMessage,
      isFascicle,
      worksheet,
    };
  });

  const reportItems: SharedStudioItem[] = assessments.map((assessment) => ({
    id: assessment.id,
    type: 'assessment',
    title: 'Bilişsel Değerlendirme Raporu',
    subtitle: [assessment.grade, Number.isFinite(assessment.age) ? `${assessment.age} yaş` : null]
      .filter(Boolean)
      .join(' · '),
    activityTitle: 'Değerlendirme Raporu',
    senderId: assessment.sharedBy,
    senderName: assessment.sharedByName?.trim() || 'Uzman',
    createdAt: assessment.createdAt,
    categoryTitle: 'Değerlendirme',
    pageCount: 1,
    message: assessment.sharedMessage,
    isFascicle: false,
    assessment,
  }));

  return [...materialItems, ...reportItems];
};

export const filterSharedStudioItems = (
  items: SharedStudioItem[],
  { query = '', sender = 'all', tab = 'all' }: SharedStudioFilters
): SharedStudioItem[] => {
  const normalizedQuery = query.trim().toLocaleLowerCase('tr-TR');
  return items.filter((item) => {
    if (tab === 'materials' && item.type !== 'worksheet') return false;
    if (tab === 'reports' && item.type !== 'assessment') return false;
    if (sender !== 'all' && item.senderName !== sender) return false;
    if (!normalizedQuery) return true;
    return [item.title, item.subtitle, item.activityTitle, item.senderName, item.message ?? '']
      .some((field) => field.toLocaleLowerCase('tr-TR').includes(normalizedQuery));
  });
};

export const sortSharedStudioItems = (
  items: SharedStudioItem[],
  sort: SharedStudioSort
): SharedStudioItem[] => {
  const sorted = [...items];
  switch (sort) {
    case 'oldest':
      return sorted.sort((a, b) => safeDate(a.createdAt) - safeDate(b.createdAt));
    case 'name':
      return sorted.sort((a, b) => a.title.localeCompare(b.title, 'tr'));
    case 'sender':
      return sorted.sort((a, b) => a.senderName.localeCompare(b.senderName, 'tr'));
    case 'newest':
    default:
      return sorted.sort((a, b) => safeDate(b.createdAt) - safeDate(a.createdAt));
  }
};

export const computeSharedStudioStats = (
  items: SharedStudioItem[],
  readState: Record<string, string>
): SharedStudioStats => ({
  total: items.length,
  materials: items.filter((item) => item.type === 'worksheet').length,
  reports: items.filter((item) => item.type === 'assessment').length,
  senders: new Set(items.map((item) => item.senderName).filter(Boolean)).size,
  unread: items.filter((item) => !isSharedRead(readState, item.type, item.id)).length,
});

export const collectSharedSenders = (items: SharedStudioItem[]): string[] =>
  Array.from(new Set(items.map((item) => item.senderName).filter(Boolean))).sort((a, b) =>
    a.localeCompare(b, 'tr')
  );

export const formatSharedDate = (value: string | undefined): string => {
  const date = new Date(value ?? '');
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric' });
};
