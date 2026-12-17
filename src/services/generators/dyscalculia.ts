
import { generateWithSchema } from '../geminiClient.js';
import { GeneratorOptions, MathMemoryCardsData } from '../../types.js';
import { getMathPrompt } from './prompts.js';

export const generateMathMemoryCardsFromAI = async (options: GeneratorOptions): Promise<MathMemoryCardsData[]> => {
    const { difficulty = 'Orta', itemCount, variant, selectedOperations, studentContext, visualStyle, showNumbers } = options;

    const rule = `
    [GÖREV: MATEMATİK HAFIZA KARTLARI ÜRET]
    ZORLUK: ${difficulty} (Sayı menzili ve işlem karmaşıklığı buna göre belirlensin).
    TOPLAM KART SAYISI: ${itemCount || 16} (Yani ${Math.floor((itemCount || 16) / 2)} Çift).
    EŞLEŞTİRME MODU: ${variant} 
    - 'op-res': Sol kart işlem (2+2), Sağ kart sonuç (4).
    - 'vis-num': Sol kart görsel miktar (SVG veya sembol), Sağ kart rakam (4).
    - 'eq-eq': İki farklı işlem ama aynı sonuç (Örn: 2+3 ile 6-1).
    
    KULLANILACAK İŞLEMLER: ${selectedOperations?.join(', ') || 'add'}
    SOMUTLAŞTIRMA STİLİ: ${visualStyle || 'ten-frame'}

    TASARIM KURALLARI:
    1. 'cards' dizisi içinde her çift için AYNI 'pairId' değerini ata.
    2. Kart tiplerini 'operation', 'number', 'visual' veya 'text' olarak belirle.
    3. 'visual' kartlarda 'visualType' mutlaka '${visualStyle}' olsun.
    4. Rakamlar Türk müfredatına ve çocuk seviyesine uygun, tam sayı olsun.

    MOD: ${options.fastMode ? 'Hızlı Mod — Çok basit sayılar (1-10 arası), tek işlem, kolay eşleştirme, hızlı kavranabilir kartlar.' : 'Normal mod — Çeşitli zorlukta sayılar ve işlemler, daha zengin içerik.'}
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
                        required: ['pedagogicalNote', 'id', 'pairId', 'type', 'content', 'numValue']
                    }
                }
            },
            required: ['title', 'instruction', 'cards']
        }
    };

    const rawResult = await generateWithSchema(prompt, schema);
    
    // Güvenli dizi dönüşümü (Gemini bazen array yerine object dönebilir)
    let result: Record<string, unknown>[] = [];
    if (Array.isArray(rawResult)) {
        result = rawResult;
    } else if (rawResult && typeof rawResult === 'object') {
        // Eğer Gemini objeyi 'items' veya 'cards' içine sarmaladıysa oradan al
        const wrapped = (rawResult as Record<string, unknown>).items || (rawResult as Record<string, unknown>).puzzles || (rawResult as Record<string, unknown>).data;
        if (Array.isArray(wrapped)) {
            result = wrapped;
        } else {
            // Eğer doğrudan tek bir obje olarak döndüyse (title, cards vb. içeren)
            result = [rawResult];
        }
    }

    return result.filter(p => p && typeof p === 'object').map((p: Record<string, unknown>) => ({
        title: (p.title as string) ?? 'Matematik Hafıza Kartları',
        instruction: (p.instruction as string) ?? 'Kartları dikkatlice incele ve eşlerini bul.',
        cards: Array.isArray(p.cards) ? p.cards : [],
        settings: { 
            gridCols: 4, 
            cardCount: itemCount ?? 16, 
            difficulty: difficulty ?? 'Orta', 
            variant: variant ?? 'op-res', 
            showNumbers: showNumbers ?? true,
            fastMode: options.fastMode !== undefined ? Boolean(options.fastMode) : false
        }
    }));
};
// ... diğer generatorlar
