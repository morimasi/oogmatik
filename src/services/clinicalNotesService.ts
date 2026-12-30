/**
 * Klinik notlar için güvenli normalizasyon, filtre/sayfalama ve anonim dışa aktarma.
 * Bilinmeyen kategori/öncelik değerleri çökme yerine güvenli varsayılana düşer.
 */

import { anonymizeStudentId } from './aiTelemetryService';
import {
  buildIsolatedDocument,
  escapeHtml,
  formatTrDate,
  KVKK_EXPORT_META,
} from './studentExportService';

export type ClinicalNoteCategory = 'baseline' | 'progress' | 'goal';
export type ClinicalNotePriority = 'low' | 'medium' | 'high';

export interface ClinicalNoteRecord {
  id: string;
  studentId?: string;
  category: ClinicalNoteCategory;
  date: string;
  title: string;
  content: string;
  author: string;
  tags: string[];
  priority: ClinicalNotePriority;
  updatedAt?: string;
  updatedBy?: string;
}

export const CATEGORY_LABELS: Record<ClinicalNoteCategory, string> = {
  baseline: 'Başlangıç',
  progress: 'İlerleme',
  goal: 'Hedefler',
};

export const PRIORITY_LABELS: Record<ClinicalNotePriority, string> = {
  low: 'Düşük',
  medium: 'Orta',
  high: 'Yüksek',
};

const CATEGORIES: readonly ClinicalNoteCategory[] = ['baseline', 'progress', 'goal'];
const PRIORITIES: readonly ClinicalNotePriority[] = ['low', 'medium', 'high'];

const isCategory = (value: unknown): value is ClinicalNoteCategory =>
  typeof value === 'string' && (CATEGORIES as readonly string[]).includes(value);
const isPriority = (value: unknown): value is ClinicalNotePriority =>
  typeof value === 'string' && (PRIORITIES as readonly string[]).includes(value);
const isString = (value: unknown): value is string => typeof value === 'string';

const normalizeCategory = (value: unknown): ClinicalNoteCategory =>
  isCategory(value) ? value : 'progress';
const normalizePriority = (value: unknown): ClinicalNotePriority =>
  isPriority(value) ? value : 'medium';

const toIsoDate = (value: unknown): string => {
  if (typeof value === 'string') {
    return Number.isNaN(new Date(value).getTime()) ? new Date().toISOString() : value;
  }
  if (value && typeof value === 'object' && 'toDate' in value) {
    const toDate = (value as { toDate?: unknown }).toDate;
    if (typeof toDate === 'function') {
      const date = (toDate as () => Date).call(value);
      if (date instanceof Date && !Number.isNaN(date.getTime())) return date.toISOString();
    }
  }
  return new Date().toISOString();
};

/** Firestore dokümanını çökmeden ClinicalNoteRecord'a çevirir. */
export const normalizeClinicalNote = (raw: unknown, id: string): ClinicalNoteRecord => {
  const data = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    id,
    studentId: isString(data.studentId) ? data.studentId : undefined,
    category: normalizeCategory(data.category),
    date: toIsoDate(data.date),
    title: isString(data.title) ? data.title : '',
    content: isString(data.content) ? data.content : '',
    author: isString(data.author) && data.author ? data.author : 'Bilinmeyen',
    tags: Array.isArray(data.tags) ? data.tags.filter(isString) : [],
    priority: normalizePriority(data.priority),
    updatedAt: isString(data.updatedAt) ? data.updatedAt : undefined,
    updatedBy: isString(data.updatedBy) ? data.updatedBy : undefined,
  };
};

export interface ClinicalNoteFilters {
  category: ClinicalNoteCategory | 'all';
  priority: ClinicalNotePriority | 'all';
  tag: string | 'all';
  query: string;
}

const sortNewestFirst = (notes: ClinicalNoteRecord[]): ClinicalNoteRecord[] =>
  [...notes].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

export const filterAndSortNotes = (
  notes: ClinicalNoteRecord[],
  filters: ClinicalNoteFilters
): ClinicalNoteRecord[] => {
  const q = filters.query.trim().toLowerCase();
  const matchesQuery = (note: ClinicalNoteRecord): boolean =>
    !q ||
    note.title.toLowerCase().includes(q) ||
    note.content.toLowerCase().includes(q) ||
    note.author.toLowerCase().includes(q) ||
    note.tags.some((tag) => tag.toLowerCase().includes(q));
  const matches = notes.filter(
    (note) =>
      (filters.category === 'all' || note.category === filters.category) &&
      (filters.priority === 'all' || note.priority === filters.priority) &&
      (filters.tag === 'all' || note.tags.includes(filters.tag)) &&
      matchesQuery(note)
  );
  return sortNewestFirst(matches);
};

export const paginateNotes = (
  notes: ClinicalNoteRecord[],
  page: number,
  pageSize: number
): { items: ClinicalNoteRecord[]; safePage: number; totalPages: number } => {
  const totalPages = Math.max(1, Math.ceil(notes.length / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;
  return { items: notes.slice(start, start + pageSize), safePage, totalPages };
};

export const collectNoteTags = (notes: ClinicalNoteRecord[]): string[] =>
  Array.from(new Set(notes.flatMap((note) => note.tags))).sort((a, b) => a.localeCompare(b, 'tr'));

export interface AnonymizedClinicalNotesExport {
  generatedAt: string;
  studentRef: string;
  noteCount: number;
  kvkk: typeof KVKK_EXPORT_META;
  notes: Array<{
    date: string;
    category: ClinicalNoteCategory;
    priority: ClinicalNotePriority;
    title: string;
    content: string;
    tags: string[];
    author: string;
  }>;
}

export const buildAnonymizedClinicalNotesExport = (
  notes: ClinicalNoteRecord[],
  studentId: string
): AnonymizedClinicalNotesExport => {
  const sorted = sortNewestFirst(notes);
  return {
    generatedAt: new Date().toISOString(),
    studentRef: anonymizeStudentId(studentId),
    noteCount: sorted.length,
    kvkk: KVKK_EXPORT_META,
    notes: sorted.map(({ date, category, priority, title, content, tags, author }) => ({
      date,
      category,
      priority,
      title,
      content,
      tags,
      author,
    })),
  };
};

export const buildClinicalNotesHtml = (
  notes: ClinicalNoteRecord[],
  studentId: string
): string => {
  const studentRef = anonymizeStudentId(studentId);
  const sorted = sortNewestFirst(notes);
  const body = sorted
    .map((note) => {
      const tags = note.tags.map((tag) => `#${escapeHtml(tag)}`).join(' ');
      return `<div style="margin-bottom:4mm;border:1px solid #cbd5e1;border-radius:3mm;padding:3mm;">
        <div class="meta" style="margin-bottom:1mm;">
          ${escapeHtml(formatTrDate(note.date))} &middot; ${escapeHtml(CATEGORY_LABELS[note.category])} &middot;
          ${escapeHtml(PRIORITY_LABELS[note.priority])} &middot; ${escapeHtml(note.author)}
        </div>
        <h2 style="margin:0 0 1mm;font-size:12pt;">${escapeHtml(note.title || 'Başlıksız not')}</h2>
        <p style="margin:0;white-space:pre-line;">${escapeHtml(note.content)}</p>
        ${tags ? `<div class="meta" style="margin:1mm 0 0;">${tags}</div>` : ''}
      </div>`;
    })
    .join('');

  return buildIsolatedDocument(
    `Klinik Notlar — ${studentRef}`,
    `<h1>Klinik Notlar</h1>
     <p class="meta">${escapeHtml(studentRef)} &middot; ${sorted.length} not &middot; Tarih: ${escapeHtml(
       formatTrDate(new Date())
     )}</p>
     ${body || '<p>Klinik not kaydı bulunmuyor.</p>'}`
  );
};
