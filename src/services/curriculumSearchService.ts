import { create, insert, search, type Orama } from '@orama/orama';
import { ACTIVITIES } from '../constants.js';
import { AppError } from '../utils/AppError.js';

export interface CurriculumSearchDoc {
    id: string;
    title: string;
    description: string;
    category: string;
    kind: 'activity' | 'kazanim';
}

const searchSchema = {
    id: 'string',
    title: 'string',
    description: 'string',
    category: 'string',
    kind: 'string',
} as const;

let dbInstance: Orama<typeof searchSchema> | null = null;

/**
 * Orama tabanlı sıfır-bağımlılıklı hibrit müfredat & aktivite arama indeksini başlatır.
 */
async function getSearchIndex(): Promise<Orama<typeof searchSchema>> {
    if (dbInstance) return dbInstance;

    const db = await create({ schema: searchSchema });

    for (const act of ACTIVITIES) {
        await insert(db, {
            id: String(act.id),
            title: act.title,
            description: act.description ?? '',
            category: String((act as { category?: string }).category ?? 'general'),
            kind: 'activity',
        });
    }

    dbInstance = db;
    return db;
}

/**
 * Müfredat aktiviteleri ve kazanımlar arasında yazım hatasına dayanıklı hızlı arama yapar.
 */
export async function searchCurriculumItems(
    query: string,
    limit: number = 12
): Promise<CurriculumSearchDoc[]> {
    try {
        const trimmed = query.trim();
        if (!trimmed) {
            return ACTIVITIES.slice(0, limit).map((act) => ({
                id: String(act.id),
                title: act.title,
                description: act.description ?? '',
                category: String((act as { category?: string }).category ?? 'general'),
                kind: 'activity',
            }));
        }

        const db = await getSearchIndex();
        const result = await search(db, {
            term: trimmed,
            tolerance: 1,
            limit,
        });

        return result.hits.map((hit) => ({
            id: String(hit.document.id),
            title: String(hit.document.title),
            description: String(hit.document.description),
            category: String(hit.document.category),
            kind: (hit.document.kind === 'kazanim' ? 'kazanim' : 'activity'),
        }));
    } catch (error) {
        throw new AppError(
            'Müfredat arama indeksi çalıştırılamadı.',
            'CURRICULUM_SEARCH_ERROR',
            500,
            { cause: String(error) }
        );
    }
}
