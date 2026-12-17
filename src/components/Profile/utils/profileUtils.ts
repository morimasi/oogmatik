/**
 * profileUtils — Profil modüllerinin paylaştığı saf yardımcılar.
 *
 * Buradaki fonksiyonlar React'ten bağımsızdır; davranışları
 * tests/profileModules.smoke.test.ts ile doğrulanır.
 */
import type { SavedAssessment, Student } from '../../../types';
import { sanitizeAssessmentForSharing } from '../../../services/assessmentShareUtils';

export interface SavedAnalysisView {
  name: string;
  sortBy: 'date' | 'score' | 'student';
  filterStudent: string;
}

const SORT_KEYS: SavedAnalysisView['sortBy'][] = ['date', 'score', 'student'];

const isSortKey = (value: unknown): value is SavedAnalysisView['sortBy'] =>
  typeof value === 'string' && (SORT_KEYS as string[]).includes(value);

/** Bozuk/eski localStorage içeriğini çökmeden SavedAnalysisView[]'e çevirir. */
export const parseSavedViews = (raw: string | null): SavedAnalysisView[] => {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
      .map((item) => ({
        name: typeof item.name === 'string' ? item.name : '',
        sortBy: isSortKey(item.sortBy) ? item.sortBy : 'date',
        filterStudent: typeof item.filterStudent === 'string' ? item.filterStudent : '',
      }))
      .filter((item) => item.name.trim().length > 0);
  } catch {
    return [];
  }
};

export const serializeSavedViews = (views: SavedAnalysisView[]): string =>
  JSON.stringify(
    views
      .filter((view) => view.name.trim().length > 0)
      .map((view) => ({
        name: view.name.trim(),
        sortBy: isSortKey(view.sortBy) ? view.sortBy : 'date',
        filterStudent: view.filterStudent ?? '',
      }))
  );

const normalize = (value: unknown): string =>
  typeof value === 'string' ? value.toLocaleLowerCase('tr-TR') : '';

const diagnosisList = (student: Student): string[] => {
  const raw = (student as unknown as { diagnosis?: unknown }).diagnosis;
  if (Array.isArray(raw)) return raw.filter((item): item is string => typeof item === 'string');
  if (typeof raw === 'string' && raw.trim()) return [raw];
  return [];
};

/**
 * Öğrenci listesini arama metni ve tanı rozetine göre filtreler.
 * Eksik alanlar (grade/name/diagnosis) çökme yerine eşleşmez sayılır.
 */
export const filterStudents = (
  students: Student[],
  query: string,
  diagFilter: string
): Student[] => {
  const q = normalize(query).trim();
  const filter = diagFilter && diagFilter !== 'all' ? diagFilter.toLowerCase() : '';

  return students.filter((student) => {
    const diagnosis = diagnosisList(student);
    const profile = normalize((student as unknown as { learningProfile?: unknown }).learningProfile);

    const matchesSearch =
      q.length === 0 ||
      normalize(student.name).includes(q) ||
      normalize(student.grade).includes(q) ||
      diagnosis.some((item) => normalize(item).includes(q));

    const matchesFilter =
      filter.length === 0 ||
      diagnosis.some((item) => normalize(item).includes(filter)) ||
      profile.includes(filter);

    return matchesSearch && matchesFilter;
  });
};

/** KVKK veri indirmesinde dışa aktarılan kullanıcı alanları (izin listesi). */
export const PROFILE_EXPORT_FIELDS = [
  'id',
  'name',
  'email',
  'role',
  'profession',
  'institution',
  'phone',
  'bio',
  'avatar',
  'createdAt',
] as const;

export interface ProfileExportPayload {
  schemaVersion: '1.0';
  generatedAt: string;
  note: string;
  user: Record<string, unknown>;
  counts: { assessments: number; worksheets: number; curriculums: number };
  data: {
    assessments: unknown[];
    worksheets: unknown[];
    curriculums: unknown[];
  };
}

const asRecord = (value: unknown): Record<string, unknown> | null =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;

const pickStringFields = (source: Record<string, unknown>, fields: string[]): Record<string, unknown> => {
  const result: Record<string, unknown> = {};
  for (const field of fields) {
    if (typeof source[field] === 'string') result[field] = source[field];
  }
  return result;
};

const buildAssessmentExport = (value: unknown): Record<string, unknown> => {
  const assessment = asRecord(value);
  if (!assessment) return {};
  const result = pickStringFields(assessment, ['createdAt', 'grade']);
  if (typeof assessment.age === 'number' && Number.isFinite(assessment.age)) result.age = assessment.age;
  const report = asRecord(assessment.report);
  const rawScores = asRecord(report?.scores);
  if (rawScores) {
    result.scores = Object.fromEntries(
      Object.entries(rawScores).filter(([, score]) => typeof score === 'number' && Number.isFinite(score))
    );
  }
  return result;
};

const buildWorksheetExport = (value: unknown): Record<string, unknown> => {
  const worksheet = asRecord(value);
  return worksheet ? pickStringFields(worksheet, ['activityType', 'createdAt']) : {};
};

const buildCurriculumExport = (value: unknown): Record<string, unknown> => {
  const curriculum = asRecord(value);
  if (!curriculum) return {};
  const result = pickStringFields(curriculum, ['grade', 'createdAt', 'status']);
  return result;
};

/**
 * Kullanıcının kendi verisini dışa aktarmak için izin listesiyle süzülmüş
 * bir paket üretir. Öğrenci kimlikleri, serbest metin raporları ve içerik gövdeleri
 * pakete alınmaz; değerlendirme skorları yalnızca anonim kayıt metadatasıyla verilir.
 */
export const buildProfileExport = (input: {
  user: Record<string, unknown>;
  assessments: unknown[];
  worksheets: unknown[];
  curriculums: unknown[];
  generatedAt?: string;
}): ProfileExportPayload => {
  const user: Record<string, unknown> = {};
  for (const field of PROFILE_EXPORT_FIELDS) {
    if (field in input.user) user[field] = input.user[field];
  }

  return {
    schemaVersion: '1.0',
    generatedAt: input.generatedAt ?? new Date().toISOString(),
    note: 'Bu dosya KVKK kapsamında kullanıcının kendi verisini içerir; üçüncü kişilerle paylaşılmamalıdır.',
    user,
    counts: {
      assessments: input.assessments.length,
      worksheets: input.worksheets.length,
      curriculums: input.curriculums.length,
    },
    data: {
      assessments: input.assessments.map(buildAssessmentExport),
      worksheets: input.worksheets.map(buildWorksheetExport),
      curriculums: input.curriculums.map(buildCurriculumExport),
    },
  };
};

/**
 * Rapor notlarını "önek::metin" biçiminde tek kayıtta tutar.
 * Aynı önek için eski kayıt silinir, yenisi eklenir; değer boşsa yalnız silinir.
 * Böylece sil+ekle sırası bozulmaz ve tek Firestore yazımı olur.
 */
export const upsertPrefixedNote = (
  notes: string[],
  prefix: string,
  value: string | null
): string[] => {
  const key = `${prefix}::`;
  const withoutOld = notes.filter((note) => !note.startsWith(key));
  const text = value?.trim() ?? '';
  if (!text) return withoutOld;
  return [...withoutOld, `${key}${text}`];
};

export const escapeHtml = (value: unknown): string =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export const buildAssessmentPdfHtml = (assessment: SavedAssessment): string => {
  const safeAssessment = sanitizeAssessmentForSharing(assessment);
  const date = new Date(assessment.createdAt).toLocaleDateString('tr-TR');
  const scoreRows = Object.entries(safeAssessment.report.scores ?? {})
    .filter(([, value]) => Number.isFinite(value))
    .map(([key, value]) => `
      <tr>
        <td style="padding:8px;border:1px solid #cbd5e1;font-weight:bold">${escapeHtml(key.toUpperCase())}</td>
        <td style="padding:8px;border:1px solid #cbd5e1">%${escapeHtml(value)}</td>
      </tr>
    `).join('');

  return `
    <div style="padding:30px;font-family:Lexend,sans-serif;background:#fff;color:#111;width:210mm">
      <h1 style="font-size:20px;font-weight:900;margin-bottom:5px">bdmind Değerlendirme Raporu</h1>
      <p style="font-size:12px;color:#666;margin-bottom:20px">
        Öğrenci: Anonim Öğrenci · Yaş: ${escapeHtml(safeAssessment.age)} · Sınıf: ${escapeHtml(safeAssessment.grade)} · Tarih: ${escapeHtml(date)}
      </p>
      <div style="margin-bottom:20px;padding:15px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px">
        <h3 style="font-size:14px;font-weight:800;margin-bottom:10px">Özet Değerlendirme</h3>
        <p style="font-size:12px;line-height:1.6">${escapeHtml(safeAssessment.report.overallSummary || 'Tarama detayları başarıyla kaydedildi.')}</p>
      </div>
      <h3 style="font-size:14px;font-weight:800;margin-bottom:10px">Skorlar</h3>
      <table style="width:100%;border-collapse:collapse;font-size:12px;margin-bottom:20px">
        <thead><tr style="background:#f1f5f9;text-align:left"><th style="padding:8px;border:1px solid #cbd5e1">Alan</th><th style="padding:8px;border:1px solid #cbd5e1">Skor</th></tr></thead>
        <tbody>${scoreRows}</tbody>
      </table>
    </div>
  `;
};

/** Tarayıcıda JSON indirme başlatır; ortam desteklemiyorsa false döner. */
export const downloadJsonFile = (fileName: string, payload: unknown): boolean => {
  if (typeof document === 'undefined' || typeof URL.createObjectURL !== 'function') return false;
  try {
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return true;
  } catch {
    return false;
  }
};
