import { generateWithSchema } from '../geminiClient.js';
import { GeneratorOptions, MathMemoryCardsData } from '../../types.js';
import { getMathPrompt } from './prompts.js';

export const generateMathMemoryCardsFromAI = async (options: GeneratorOptions): Promise<MathMemoryCardsData[]> => {
    const opts = options as Record<string, unknown>;
    const cp = (opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>;
    const nested = (opts.mathMemoryCards && typeof opts.mathMemoryCards === 'object' ? opts.mathMemoryCards : {}) as Record<string, unknown>;
    const pick = <T,>(key: string, fallback: T): T => {
        const sources: Record<string, unknown>[] = [cp, opts, nested];
        for (const src of sources) {
            const val = src[key];
            if (val !== undefined && val !== null && val !== '') return val as T;
        }
        return fallback;
    };

    const difficulty = String(pick('difficulty', 'Orta'));
    const rawItemCount = Number(pick('itemCount', 16));
    const itemCount = Math.max(8, Math.min(32, Number.isFinite(rawItemCount) ? rawItemCount : 16));
    const rawVariant = String(pick('variant', 'op-res'));
    const variant = rawVariant === 'vis-num' ? 'vis-num' : rawVariant === 'eq-eq' ? 'eq-eq' : 'op-res';
    const rawOps = cp.selectedOperations ?? opts.selectedOperations ?? nested.selectedOperations;
    const selectedOperations: string[] = Array.isArray(rawOps) && (rawOps as string[]).length > 0
        ? (rawOps as string[]).map(String)
        : ['add'];
    const visualStyle = String(pick('visualStyle', 'ten-frame'));
    const showNumbers = pick<boolean>('showNumbers', true) !== false;
    const fastMode = Boolean(pick('fastMode', false));
    const studentContext = options.studentContext;

    const rule = `
    [GÖREV: MATEMATİK HAFIZA KARTLARI ÜRET]
    ZORLUK: ${difficulty} (Sayı menzili ve işlem karmaşıklığı buna göre belirlensin).
    TOPLAM KART SAYISI: ${itemCount} (Yani ${Math.floor(itemCount / 2)} Çift).
    EŞLEŞTİRME MODU: ${variant}
    - 'op-res': Sol kart işlem (2+2), Sağ kart sonuç (4).
    - 'vis-num': Sol kart görsel miktar (SVG veya sembol), Sağ kart rakam (4).
    - 'eq-eq': İki farklı işlem ama aynı sonuç (Örn: 2+3 ile 6-1).

    KULLANILACAK İŞLEMLER: ${selectedOperations.join(', ')} (Bu işlemlerin dışına çıkma.)
    SOMUTLAŞTIRMA STİLİ: ${visualStyle}

    TASARIM KURALLARI:
    1. 'cards' dizisi içinde her çift için AYNI 'pairId' değerini ata.
    2. Kart tiplerini 'operation', 'number', 'visual' veya 'text' olarak belirle.
    3. 'visual' kartlarda 'visualType' mutlaka '${visualStyle}' olsun.
    4. Rakamlar Türk müfredatına ve çocuk seviyesine uygun, tam sayı olsun.
    5. Toplamda tam ${itemCount} kart üret (${Math.floor(itemCount / 2)} çift × 2).

    MOD: ${fastMode ? 'Hızlı Mod — Çok basit sayılar (1-10 arası), tek işlem, kolay eşleştirme, hızlı kavranabilir kartlar.' : 'Normal mod — Çeşitli zorlukta sayılar ve işlemler, daha zengin içerik.'}
    `;

    const prompt = getMathPrompt("Hafıza Atölyesi: Matematik Kartları", difficulty, rule, studentContext);

    const schema = {
        type: 'ARRAY',
        items: {
            type: 'OBJECT',
            properties: {
                pedagogicalNote: { type: 'STRING', description: 'Öğretmen için aktivitenin eğitsel amacı ve özel öğrenme güçlüğü olan öğrenciye (Disleksi/DEHB) faydası üzerine pedagojik not' },
                title: { type: 'STRING', description: 'Etkinlik başlığı' },
                instruction: { type: 'STRING', description: 'Öğrenciye yönelik yönerge' },
                cards: {
                    type: 'ARRAY', description: 'Hafıza kartları dizisi',
                    items: {
                        type: 'OBJECT',
                        properties: {
                            id: { type: 'STRING', description: 'Kart benzersiz kimliği' },
                            pairId: { type: 'STRING', description: 'Eşleştirme grup ID' },
                            type: { type: 'STRING', description: 'Kart türü', enum: ['operation', 'number', 'visual', 'text'] },
                            content: { type: 'STRING', description: 'Kart içeriği (işlem/sayı/metin)' },
                            visualType: { type: 'STRING', description: 'Görsel stil tipi', nullable: true },
                            numValue: { type: 'NUMBER', description: 'Sayısal değer' }
                        },
                        required: ['id', 'pairId', 'type', 'content', 'numValue']
                    }
                }
            },
            required: ['title', 'instruction', 'cards']
        }
    };

    const rawResult = await generateWithSchema(prompt, schema);

    let result: Record<string, unknown>[] = [];
    if (Array.isArray(rawResult)) {
        result = rawResult;
    } else if (rawResult && typeof rawResult === 'object') {
        const wrapped = (rawResult as Record<string, unknown>).items || (rawResult as Record<string, unknown>).puzzles || (rawResult as Record<string, unknown>).data;
        if (Array.isArray(wrapped)) {
            result = wrapped;
        } else {
            result = [rawResult];
        }
    }

    return result.filter(p => p && typeof p === 'object').map((p: Record<string, unknown>) => {
        const cards = Array.isArray(p.cards) ? p.cards : [];
        const settings: NonNullable<MathMemoryCardsData['settings']> = {
            gridCols: 4,
            cardCount: cards.length || itemCount,
            difficulty,
            variant,
            showNumbers,
            fastMode,
            selectedOperations,
            visualStyle,
            itemCount
        };
        return {
            title: (p.title as string) ?? 'Matematik Hafıza Kartları',
            instruction: (p.instruction as string) ?? 'Kartları dikkatlice incele ve eşlerini bul.',
            cards,
            settings,
            pedagogicalNote: (p.pedagogicalNote as string) ?? 'Hafıza kartları; görsel-sayısal eşleştirme ve çalışma belleğini güçlendirir.'
        };
    });
};
