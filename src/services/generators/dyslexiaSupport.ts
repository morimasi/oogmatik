
import { generateWithSchema } from '../geminiClient.js';
import { GeneratorOptions, LetterVisualMatchingData, SyllableMasterLabData, Student } from '../../types.js';
import { getDyslexiaPrompt } from './prompts.js';

// Comprehensive Syllable Master Lab - UPDATED FOR COMPACT MODE (NO IMAGES)
export const generateSyllableMasterLabFromAI = async (options: GeneratorOptions): Promise<SyllableMasterLabData[]> => {
    const { _worksheetCount, difficulty = 'Orta', itemCount, topic, variant = 'split', case: letterCase, syllableRange = '2-3' } = options as Record<string, unknown>;

    const specifics = `
    - ÇALIŞMA MODU: ${variant} (split, combine, complete, rainbow, scrambled)
    - KONU: ${topic || 'Karma'}
    - HARF TİPİ: ${letterCase === 'upper' ? 'BÜYÜK' : 'küçük'}
    - ADET: ${itemCount || 32} kelime (A4 sayfasını boş yer kalmayacak şekilde yoğun ve kompakt doldur).
    - HECE SAYISI: ${syllableRange} heceli kelimeler kullan.
    - ZORLUK: ${difficulty}.
    
    ÖNEMLİ KURALLAR:
    1. GÖRSEL KULLANMA: Bu etkinlik sadece metin tabanlıdır, kesinlikle görsel/imagePrompt üretme.
    2. SAYFA DOLULUĞU: Bir sayfaya sığabilecek maksimum sayıda (en az ${itemCount || 32}) öğe üret.
    3. TÜRKÇE HECELEME: Kelimeleri hecelerken kesinlikle Türk Dil Kurumu (TDK) kurallarına uy. 
       ÖRN: "ilköğretim" -> il-köğ-re-tim DEĞİL, il-kö-re-tim (yanlış), doğrusu: il-köğ-re-tim. 
       DİKKAT: İki ünlü arasındaki tek ünsüz sağdaki heceye geçer.
    4. RAINBOW RENKLERİ: Her hece için farklı, yüksek kontrastlı hex kodları üret.
    `;

    const prompt = getDyslexiaPrompt("Hece Ustası Laboratuvarı (Yüksek Yoğunluklu)", difficulty as string, specifics, options.studentContext as unknown as Student | undefined);

    const singleSchema = {
        type: 'OBJECT',
        properties: {
            title: { type: 'STRING', description: 'Etkinlik başlığı' },
            instruction: { type: 'STRING', description: 'Öğrenciye yönelik yönerge' },
            mode: { type: 'STRING', description: 'Çalışma modu (split/combine/vb.)' },
            items: {
                type: 'ARRAY', description: 'Hece kelime öğeleri',
                items: {
                    type: 'OBJECT',
                    properties: {
                        word: { type: 'STRING', description: 'Tam kelime' },
                        syllables: { type: 'ARRAY', items: { type: 'STRING' }, description: 'Hece listesi' },
                        missingIndex: { type: 'INTEGER', description: 'Eksik hece indeksi', nullable: true },
                        scrambledIndices: { type: 'ARRAY', items: { type: 'INTEGER' }, description: 'Karışık hece sırası', nullable: true },
                        syllableCount: { type: 'INTEGER', description: 'Hece sayısı' }
                    },
                    required: ['word', 'syllables', 'syllableCount']
                }
            }
        },
        required: ['title', 'instruction', 'items']
    };

    return await generateWithSchema(prompt, { type: 'ARRAY', items: singleSchema }) as unknown as SyllableMasterLabData[];
};

// Letter-Visual Matching (AI Generator)
export const generateLetterVisualMatchingFromAI = async (options: GeneratorOptions): Promise<LetterVisualMatchingData[]> => {
    const cp = (options.customParams || {}) as Record<string, unknown>;
    const leg = (options.customSettings || {}) as Record<string, unknown>;
    const read = <T,>(key: string, fallback: T): T =>
        (cp[key] !== undefined ? cp[key] : (leg[key] !== undefined ? leg[key] : ((options as Record<string, unknown>)[key] !== undefined ? (options as Record<string, unknown>)[key] : fallback))) as T;
    const difficulty = String(read('difficulty', 'Orta'));
    const itemCount = Number(read('itemCount', 10)) || 10;
    const topic = read<string | undefined>('topic', undefined);
    const letterCase = String(read('case', 'upper'));
    const imageStyle = String(read('imageStyle', 'colorful'));
    const columnLayout = String(read('columnLayout', '3-col'));
    const showTracing = read<boolean>('showTracing', true);
    const fontFamily = String(read('fontFamily', 'Lexend'));
    const styleRaw = [
        cp.imageStyle, leg.imageStyle, (options as Record<string, unknown>).imageStyle,
    ].find(v => v !== undefined);
    const resolvedStyle = styleRaw !== undefined ? String(styleRaw) : imageStyle;
    const styleDesc = resolvedStyle === 'bw' ? 'siyah-beyaz boyama stili' : resolvedStyle === 'outline' ? 'sade çizgi (outline) stili' : 'renkli';

    const specifics = `
    - KONU/TEMA: ${topic || 'Karma (Hayvanlar, Eşyalar, Meyveler vb.)'}
    - ADET: ${itemCount} çift (harf-kelime-görsel eşleşmesi).
    - HARF TİPİ: ${letterCase}.
    - GÖRSEL STİL: ${styleDesc}.
    - GÖRSEL PROMPT DİLİ: ${columnLayout === '2-col' ? 'geniş 2 sütun' : columnLayout === '4-col' ? 'kompakt 4 sütun' : '3 sütun'} yerleşim için sade arka plan.
    - İZLEME ÇİZGİSİ: ${showTracing ? 'göster' : 'gösterme'}.
    - ZORLUK: ${difficulty}.
    
    ÜRETİM KURALLARI:
    1. Harfler ve kelimeler disleksi eğitimine uygun, somut nesnelerden seçilmeli (Örn: A -> Arı, B -> Balık).
    2. "imagePrompt" alanı disleksi dostu bir görsel için detaylı bir İNGİLİZCE prompt içermeli.
    3. Eğer kelime çok basit bir geometrik şekil ise (Örn: Kare, Yıldız) veya sembol ise, "imageBase64" alanına doğrudan 100x100 koordinatlı <svg> kodu yazabilirsin.
    `;

    const prompt = getDyslexiaPrompt("Harf-Görsel Eşleme", difficulty, specifics, options.studentContext as unknown as Student | undefined);

    const singleSchema = {
        type: 'OBJECT',
        properties: {
            title: { type: 'STRING', description: 'Etkinlik başlığı' },
            instruction: { type: 'STRING', description: 'Öğrenciye yönelik yönerge' },
            settings: {
                type: 'OBJECT', description: 'Etkinlik ayarları',
                properties: {
                    showTracing: { type: 'BOOLEAN', description: 'İzleme yönergesini göster' },
                    showWord: { type: 'BOOLEAN', description: 'Kelimeyi göster' }
                },
                required: ['showTracing', 'showWord']
            },
            pairs: {
                type: 'ARRAY', description: 'Harf-kelime eşleme çiftleri',
                items: {
                    type: 'OBJECT',
                    properties: {
                        letter: { type: 'STRING', description: 'Harf karakteri' },
                        word: { type: 'STRING', description: 'Harfi içeren kelime' },
                        imagePrompt: { type: 'STRING', description: 'Görsel üretim promptu (İngilizce)' },
                        imageBase64: { type: 'STRING', description: 'SVG base64 kodu', nullable: true }
                    },
                    required: ['letter', 'word', 'imagePrompt']
                }
            }
        },
        required: ['title', 'instruction', 'settings', 'pairs']
    };

    const cols = columnLayout === '2-col' ? 2 : columnLayout === '4-col' ? 4 : 3;
    const rawResult = await generateWithSchema(prompt, { type: 'ARRAY', items: singleSchema });
    const pages = (Array.isArray(rawResult) ? rawResult : [rawResult]).filter(
        (p): p is Record<string, unknown> => Boolean(p) && typeof p === 'object'
    );
    return pages.map((p) => ({
        ...p,
        settings: {
            ...(typeof p.settings === 'object' && p.settings ? (p.settings as Record<string, unknown>) : {}),
            fontFamily,
            letterCase: (letterCase === 'lower' ? 'lower' : 'upper') as 'upper' | 'lower',
            showTracing,
            gridCols: cols,
            imageStyle: resolvedStyle,
            columnLayout,
            itemCount,
        },
    })) as unknown as LetterVisualMatchingData[];
};
