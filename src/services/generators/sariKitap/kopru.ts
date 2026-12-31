/**
 * AI Generator for KÖPRÜ (Bridge Reading) Module
 * Unique content generation with generationSeed
 */

import { generateWithSchema } from '../../geminiClient.js';
import { GeneratorOptions } from '../../../types.js';
import { getSariKitapPromptTopic } from './shared';

export const generateKopruFromAI = async (options: GeneratorOptions): Promise<Record<string, unknown>[]> => {
    const { difficulty, worksheetCount, ageGroup } = options;
    const topic = getSariKitapPromptTopic(options as Record<string, unknown>);
    
    // UNIQUE CONTENT GENERATION
    const generationSeed = Date.now() + Math.random();
    
    const prompt = `
    "${difficulty}" seviyesinde, '${topic}' temalı KÖPRÜ okuma materyali üret.
    
    ⚠️ KRİTİK: HER ÜRETİMDE BENZERSİZ İÇERİK!
    - Rastgelelik tohumu: ${generationSeed}
    - Farklı kelime grupları, farklı köprüler
    - Yaş grubu: ${ageGroup || '8-10 yaş'}
    
    KÖPRÜ NEDİR?
    - Kelimeler veya heceler arasında köprüler gösterilir
    - Akıcı okuma ve kelime gruplarını birleştirme becerisini geliştirir
    - Görsel izleme ve okuma hızını artırır
    
    GÖREV:
    1. Yaşa uygun 120-250 kelimelik özgün metin yaz
    2. Kelimeler arası köprüleme yap
    3. Köprü yüksekliği ve stilini belirle
    
    ${worksheetCount || 1} adet üret.
    `;
    
    const singleSchema = {
        type: 'OBJECT',
        properties: {
            title: { type: 'STRING', description: 'Etkinlik başlığı' },
            instruction: { type: 'STRING', description: 'Öğrenciye verilen yönerge' },
            text: { type: 'STRING', description: 'Köprülü okuma metni' },
            wordGroups: {
                type: 'ARRAY',
                description: 'Köprülü kelime grupları',
                items: {
                    type: 'OBJECT',
                    properties: {
                        words: { type: 'ARRAY', description: 'Grup içindeki kelimeler', items: { type: 'STRING' } },
                        hasBridge: { type: 'BOOLEAN', description: 'Köprü içeriyor mu?' },
                        bridgeHeight: { type: 'NUMBER', description: 'Köprü yüksekliği (birim)' }
                    },
                    required: ['words', 'hasBridge']
                }
            },
            bridgePlacement: { type: 'STRING', description: 'Köprü yerleşim düzeyi', enum: ['kelime', 'hece'] },
            bridgeStyle: { type: 'STRING', description: 'Köprü görsel stili', enum: ['yay', 'düz', 'noktalı'] }
        },
        required: ['title', 'instruction', 'text', 'wordGroups']
    };
    
    const schema = { type: 'ARRAY', items: singleSchema };
    return generateWithSchema(prompt, schema) as unknown as Promise<Record<string, unknown>[]>;
};
