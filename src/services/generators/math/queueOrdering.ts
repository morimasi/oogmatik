/**
 * AI Generator for QUEUE ORDERING (Sıralama/Sıra Alma Becerisi) Module
 * Ultra-premium professional unique content generation with advanced customizable settings
 */

import { generateWithSchema } from '../../geminiClient.js';
import { GeneratorOptions } from '../../../types.js';

export const generateQueueOrderingFromAI = async (options: GeneratorOptions): Promise<Record<string, unknown>[]> => {
    const opts = options as Record<string, unknown>;
    const cp = ((opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>);
    const customSettings = ((opts.customSettings && typeof opts.customSettings === 'object' ? opts.customSettings : {}) as Record<string, unknown>);
    const nested = ((opts.queueOrdering && typeof opts.queueOrdering === 'object' ? opts.queueOrdering : {}) as Record<string, unknown>);
    // Öncelik: customParams > options (üst düzey) > customSettings > nested (queueOrdering)
    const pick = <T,>(key: string, fallback: T): T => {
        const sources: Record<string, unknown>[] = [cp, opts, customSettings, nested];
        for (const src of sources) {
            const val = src[key];
            if (val !== undefined && val !== null && val !== '') return val as T;
        }
        return fallback;
    };
    const topic = String(pick('topic', ''));
    const difficulty = String(pick('difficulty', 'medium'));
    const worksheetCount = Number(pick('worksheetCount', 1)) || 1;
    const ageGroup = String(pick('ageGroup', '8-10'));
    
    // UNIQUE CONTENT GENERATION
    const generationSeed = Date.now() + Math.random();
    
    const locationType = String(pick('locationType', 'school'));
    const rawLocations = pick('customLocations', [] as unknown);
    const customLocations = Array.isArray(rawLocations) ? rawLocations : [];
    const maxQueueSize = Number(pick('maxQueueSize', 10));
    const minQueueSize = Number(pick('minQueueSize', 5));
    const problemCount = Number(pick('problemCount', 4));
    
    // Ultra-premium theme and style options
    const theme = String(pick('theme', 'indigo'));
    const iconStyle = String(pick('iconStyle', 'emoji'));
    const layout = String(pick('layout', 'grid'));
    const visualDensity = String(pick('visualDensity', 'comfortable'));
    const fontSize = String(pick('fontSize', 'medium'));
    const cardStyle = String(pick('cardStyle', 'elevated'));
    const headerStyle = String(pick('headerStyle', 'gradient'));
    const highlightKeywords = pick<boolean>('highlightKeywords', true) !== false;
    const showScenario = pick<boolean>('showScenario', true) !== false;
    const showVisualClues = pick<boolean>('showVisualClues', true) !== false;
    const showPositionNumbers = pick<boolean>('showPositionNumbers', true) !== false;
    const customInstruction = String(pick('customInstruction', ''));
    
    const prompt = `
    "${difficulty}" zorluk seviyesinde, "${topic || locationType}" temalı SIRA ALMA BECERİSİ (QUEUE ORDERING) problemi üret.
    
    ⚠️ KRİTİK: HER ÜRETİMDE BENZERSİZ İÇERİK!
    - Rastgelelik tohumu: ${generationSeed}
    - Asla aynı senaryoları, isimleri veya sıralamaları tekrar etme
    - Yaş grubu: ${ageGroup || '8-10 yaş'}
    - Zorluk: ${difficulty || 'orta'}
    
    📍 LOKASYON AYARLARI:
    - Varsayılan lokasyon: ${locationType}
    - Özel lokasyonlar: ${customLocations.length > 0 ? JSON.stringify(customLocations) : 'Varsayılan lokasyonları kullan'}
    - Lokasyonlar: Okul, Otobüs Durağı, Market, Hastane, Sinema, Kütüphane
    
    🎯 ZORLUK SEVİYELERİ (Gerçek Zorluk):
    - easy (Kolay): 3-5 kişi, 1-2 ipucu, doğrudan sıralama
    - medium (Orta): 5-7 kişi, 2-3 ipucu, bir adım çıkarım gerektirir
    - hard (Zor): 7-9 kişi, 3-4 ipucu, çoklu çıkarım, karışık referanslar
    - expert (Uzman): 9-${maxQueueSize} kişi, 4-5 ipucu, karmaşık mantık, negatif ifadeler
    
    📝 SENARYO YAPISI:
    1. Lokasyon adı ve toplam kişi sayısı belirtilir
    2. Bazı kişilerin pozisyonları verilir (doğrudan veya dolaylı)
    3. Bir kişinin pozisyonu sorulur (cevap net olmalı)
    4. TÜM bilgiler tutarlı ve tek doğru cevap vermeli
    
    ✍️ İPUCU FORMATLARI:
    - Doğrudan: "Ömer 3. sırada"
    - Göreceli: "Nihanur, Ömer'den 2 sıra sonra"
    - Matematiksel: "Tarık, sondan 3. sırada"
    - Karşılaştırmalı: "Ertuğrul, Kayra'dan önce"
    - Negatif (expert): "Mete, 5. sırada değil"
    
    🎨 GÖRSEL TEM AYARLARI:
    - Tema: ${theme}
    - İkon Stili: ${iconStyle}
    - Düzen: ${layout}
    - Görsel Yoğunluk: ${visualDensity}
    - Font Boyutu: ${fontSize}
    - Kart Stili: ${cardStyle}
    - Başlık Stili: ${headerStyle}
    
    ⚙️ ÜRETİM PARAMETRELERİ:
    - Soru sayısı: ${problemCount} adet
    - Min kişi: ${minQueueSize}
    - Max kişi: ${maxQueueSize}
    - Görsel ipuçları: ${showVisualClues ? 'EVET' : 'HAYIR'}
    - Pozisyon numaraları: ${showPositionNumbers ? 'EVET' : 'HAYIR'}
    - Senaryo göster: ${showScenario ? 'EVET' : 'HAYIR'}
    - Anahtar kelimeleri vurgula: ${highlightKeywords ? 'EVET' : 'HAYIR'}
    ${customInstruction ? `Özel Talimat: ${customInstruction}` : ''}
    
    ${worksheetCount || 1} adet problem üret.
    `;
    
    const singleSchema = {
        type: 'OBJECT',
        properties: {
            id: { type: 'STRING' },
            locationType: { type: 'STRING', enum: ['school', 'bus', 'market', 'hospital', 'cinema', 'library'] },
            difficulty: { type: 'STRING', enum: ['easy', 'medium', 'hard', 'expert'] },
            problemCount: { type: 'INTEGER' },
            maxQueueSize: { type: 'INTEGER' },
            minQueueSize: { type: 'INTEGER' },
            // Premium settings
            theme: { type: 'STRING', enum: ['indigo', 'blue', 'purple', 'emerald', 'amber', 'rose'] },
            iconStyle: { type: 'STRING', enum: ['emoji', 'avatar', 'geometric', 'minimal'] },
            layout: { type: 'STRING', enum: ['grid', 'list', 'compact'] },
            visualDensity: { type: 'STRING', enum: ['comfortable', 'compact', 'ultra-compact'] },
            fontSize: { type: 'STRING', enum: ['small', 'medium', 'large', 'xlarge'] },
            cardStyle: { type: 'STRING', enum: ['flat', 'elevated', 'outlined'] },
            headerStyle: { type: 'STRING', enum: ['gradient', 'solid', 'minimal'] },
            highlightKeywords: { type: 'BOOLEAN' },
            showScenario: { type: 'BOOLEAN' },
            showVisualClues: { type: 'BOOLEAN' },
            showPositionNumbers: { type: 'BOOLEAN' },
            showAnswers: { type: 'BOOLEAN' },
            problems: {
                type: 'ARRAY',
                items: {
                    type: 'OBJECT',
                    properties: {
                        id: { type: 'STRING' },
                        locationId: { type: 'STRING' },
                        locationName: { type: 'STRING' },
                        totalPeople: { type: 'INTEGER' },
                        people: {
                            type: 'ARRAY',
                            items: {
                                type: 'OBJECT',
                                properties: {
                                    id: { type: 'STRING' },
                                    name: { type: 'STRING' },
                                    position: { type: 'INTEGER' },
                                    icon: { type: 'STRING' },
                                    clue: { type: 'STRING' }
                                },
                                required: ['id', 'name', 'position']
                            }
                        },
                        questionPerson: { type: 'STRING' },
                        questionText: { type: 'STRING' },
                        answer: { type: 'INTEGER' },
                        scenario: { type: 'STRING' },
                        difficulty: { type: 'STRING', enum: ['easy', 'medium', 'hard', 'expert'] },
                        steps: { type: 'INTEGER' }
                    },
                    required: ['id', 'locationName', 'totalPeople', 'people', 'questionPerson', 'questionText', 'answer', 'scenario', 'difficulty']
                }
            },
            steps: {
                type: 'ARRAY',
                items: {
                    type: 'OBJECT',
                    properties: {
                        stepNumber: { type: 'INTEGER' },
                        instruction: { type: 'STRING' },
                        hint: { type: 'STRING' }
                    },
                    required: ['stepNumber', 'instruction']
                }
            }
        },
        required: ['problems']
    };
    
    const schema = { type: 'ARRAY', items: singleSchema };
    return generateWithSchema(prompt, schema) as unknown as Promise<Record<string, unknown>[]>;
};
