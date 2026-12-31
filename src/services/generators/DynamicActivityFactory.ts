import { lazy } from 'react';
import { ActivityType } from '../../types/activity';
import { GeneratorMapping } from './registry';

// Vite import.meta.glob ile var olan modülleri güvenli bir şekilde haritalandırıyoruz.
// Bu sayede Rollup derleme esnasında olmayan dosyalar için invalid module ID hatası vermez.
const generatorModules = import.meta.glob<{ [key: string]: Record<string, unknown> }>('../../modules/activities/*/generators.ts');
const offlineModules = import.meta.glob<{ [key: string]: Record<string, unknown> }>('../../modules/activities/*/offlineGenerators.ts');
const uiModules = import.meta.glob<{ [key: string]: Record<string, unknown> }>('../../modules/activities/*/ui/WorksheetUI.tsx');

/**
 * DynamicActivityFactory: Otonom üretilen ve statik registry'de olmayan modülleri 
 * runtime'da çözümleyen ve yükleyen fabrika.
 */
export class DynamicActivityFactory {
    /**
     * Bir activityType için jeneratör eşleşmesini dinamik olarak döndürür.
     */
    static async getMapping(type: ActivityType): Promise<GeneratorMapping | null> {
        const slug = type.toLowerCase().replace(/_/g, '-');
        const genKey = `../../modules/activities/${slug}/generators.ts`;
        const offKey = `../../modules/activities/${slug}/offlineGenerators.ts`;

        if (!generatorModules[genKey]) {
            return null;
        }

        try {
            const generators = (await generatorModules[genKey]()) as unknown as Record<string, (...args: unknown[]) => unknown>;
            const offline = offlineModules[offKey] ? (await offlineModules[offKey]()) as unknown as Record<string, (...args: unknown[]) => unknown> : null;

            return {
                ai: (options) => Promise.resolve(generators[`generate${type}FromAI`]?.(options)),
                offline: (options) => Promise.resolve(offline?.[`generateOffline${type}`]?.(options))
            };
        } catch  {
            return null;
        }
    }

    /**
     * UI Bileşenini lazy load ile döndürür.
     */
    static getComponent(type: string) {
        const slug = type.toLowerCase().replace(/_/g, '-');
        const uiKey = `../../modules/activities/${slug}/ui/WorksheetUI.tsx`;

        if (uiModules[uiKey]) {
            return lazy(async () => {
                const m = await uiModules[uiKey]();
                const mm = m as Record<string, unknown>;
                const comp = (mm.default || mm.HarfBaglamaSheet || mm.LetterConnectSheet || m) as React.ComponentType<Record<string, unknown>>;
                return { default: comp };
            });
        }

        return lazy(async () => {
            const Fallback = await import('../../components/SheetRenderer');
            const C = Fallback as unknown as { default?: React.ComponentType<Record<string, unknown>>; SheetRenderer?: React.ComponentType<Record<string, unknown>> };
            return { default: (C.default || C.SheetRenderer || Fallback) as React.ComponentType<Record<string, unknown>> };        });
    }
}
