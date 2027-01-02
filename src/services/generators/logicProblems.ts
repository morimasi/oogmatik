
import { generateWithSchema } from '../geminiClient.js';
import { GeneratorOptions } from '../../types.js';
import {
    NumberPatternData, ShapeNumberPatternData,
    ThematicOddOneOutData, PunctuationMazeData, ThematicOddOneOutSentenceData, ColumnOddOneOutSentenceData, PunctuationPhoneNumberData,
    ArithmeticConnectData, RomanArabicMatchConnectData, WeightConnectData, LengthConnectData, VisualNumberPatternData,
    LogicGridPuzzleData, AbcConnectData, MagicPyramidData, NumberCapsuleData,
    OddEvenSudokuData, FutoshikiData, KendokuData, NumberPyramidData
} from '../../types.js';
import { generateMazePath } from '../offlineGenerators/helpers.js';

const singleSchema = {
    type: 'OBJECT',
    properties: {
        title: { type: 'STRING' },
        instruction: { type: 'STRING' },
        pedagogicalNote: { type: 'STRING' },
        patterns: {
            type: 'ARRAY',
            items: {
                type: 'OBJECT',
                properties: {
                    sequence: { type: 'ARRAY', items: { type: 'STRING' } },
                    answer: { type: 'STRING' },
                    rule: { type: 'STRING' },
                    mysteryNumber: { type: 'INTEGER' },
                    clues: { type: 'ARRAY', items: { type: 'OBJECT', properties: { id: { type: 'STRING' }, text: { type: 'STRING' }, icon: { type: 'STRING' } } } },
                    options: { type: 'ARRAY', items: { type: 'INTEGER' } }
                }
            }
        },
        rows: {
            type: 'ARRAY',
            items: {
                type: 'OBJECT',
                properties: {
                    items: { type: 'ARRAY', items: { type: 'STRING' } },
                    answer: { type: 'STRING' },
                    reason: { type: 'STRING' },
                    imagePrompt: { type: 'STRING' },
                    words: { type: 'ARRAY', items: { type: 'STRING' } }
                }
            }
        },
        columns: {
            type: 'ARRAY',
            items: {
                type: 'OBJECT',
                properties: {
                    items: { type: 'ARRAY', items: { type: 'STRING' } },
                    answer: { type: 'STRING' }
                }
            }
        },
        clues: {
            type: 'ARRAY',
            items: {
                type: 'OBJECT',
                properties: {
                    text: { type: 'STRING' },
                    digit: { type: 'INTEGER' }
                }
            }
        },
        solution: { type: 'ARRAY', items: { type: 'INTEGER' } },
        expressions: {
            type: 'ARRAY',
            items: {
                type: 'OBJECT',
                properties: {
                    left: { type: 'STRING' },
                    right: { type: 'STRING' },
                    value: { type: 'INTEGER' }
                }
            }
        },
        points: {
            type: 'ARRAY',
            items: {
                type: 'OBJECT',
                properties: {
                    left: { type: 'STRING' },
                    right: { type: 'STRING' },
                    value: { type: 'STRING' }
                }
            }
        },
        puzzles: {
            type: 'ARRAY',
            items: {
                type: 'OBJECT',
                properties: {
                    sequence: { type: 'ARRAY', items: { type: 'INTEGER' } },
                    answer: { type: 'INTEGER' },
                    rule: { type: 'STRING' },
                    styles: { type: 'ARRAY', items: { type: 'OBJECT', properties: { color: { type: 'STRING' }, size: { type: 'STRING' } } } }
                }
            }
        },
        people: { type: 'ARRAY', items: { type: 'STRING' } },
        categories: { type: 'ARRAY', items: { type: 'STRING' } },
        gridDim: { type: 'INTEGER' },
        variant: { type: 'STRING' },
        paths: {
            type: 'ARRAY',
            items: {
                type: 'OBJECT',
                properties: {
                    id: { type: 'STRING' },
                    start: { type: 'OBJECT', properties: { x: { type: 'INTEGER' }, y: { type: 'INTEGER' } } },
                    end: { type: 'OBJECT', properties: { x: { type: 'INTEGER' }, y: { type: 'INTEGER' } } },
                    value: { type: 'STRING' }
                }
            }
        },
        pyramids: {
            type: 'ARRAY',
            items: {
                type: 'OBJECT',
                properties: {
                    rows: { type: 'ARRAY', items: { type: 'ARRAY', items: { type: 'INTEGER', nullable: true } } },
                    correctPath: { type: 'ARRAY', items: { type: 'INTEGER' } }
                }
            }
        },
        theme: { type: 'STRING' }
    }
};

const PEDAGOGICAL_PROMPT = `
ÜST DÜZEY EĞİTİM İÇERİĞİ OLUŞTURMA YÖNERGESİ (PREMIUM KALİTE):
1.  **Rol:** Sen, "Özel Eğitim ve Üstün Yetenekliler" için materyal hazırlayan uzman bir pedagogsun.
2.  **Çıktı:** Sadece geçerli JSON.
3.  **"instruction":** Öğrenciye hitap et. Net, motive edici ve anlaşılır ol. (Örn: "Sıradaki sayıyı bulmak için kuralı keşfet ve boşluğu doldur.")
4.  **"imagePrompt":** (Çok Önemli) Sen aynı zamanda bir Sanat Yönetmenisin. SVG üretecek bir yapay zeka için detaylı görsel tasviri yaz.
    - **Stil:** "Flat Vector Art Style", "Educational Illustration", "Clean Lines", "Vibrant Colors", "Minimalist Design".
    - **Detay:** Asla "bir şekil" deme. "Turuncu renkli, köşeleri yuvarlatılmış, içinde yıldız deseni olan sevimli bir beşgen vektörü" de.
    - **Amaç:** Görsel, soruyu çözmek için gerekli ipuçlarını net bir şekilde barındırmalı ve çocukların ilgisini çekecek, pozitif, renkli ve net görseller üretmektir. Korkutucu veya karanlık öğelerden kaçın.
5.  **İçerik:**
    - Asla tekrar yapma.
    - "Lorem ipsum" yasak.
    - Mantıksal tutarlılık zorunlu.
    - Zorluk seviyesine tam uygunluk sağla.
`;

export const generateNumberPatternFromAI = async (options: GeneratorOptions): Promise<NumberPatternData[]> => {
    // ... (unchanged)
    const opts = options as Record<string, unknown>;
    const cp = (opts.customParams && typeof opts.customParams === "object" ? opts.customParams : {}) as Record<string, unknown>;
    const np = (opts.numberPattern && typeof opts.numberPattern === "object" ? opts.numberPattern : {}) as Record<string, unknown>;
    const difficulty = String(cp.difficulty ?? options.difficulty ?? 'Orta');
    const worksheetCount = options.worksheetCount ?? 1;
    const problemCount = Math.max(1, Math.min(20, Number(cp.problemCount ?? opts.problemCount ?? options.itemCount ?? 8) || 8));
    const rawKind = String(cp.patternKind ?? np.patternKind ?? opts.patternKind ?? opts.patternType ?? "mixed").toLocaleLowerCase('tr-TR');
    const patternType = rawKind === 'add' || rawKind === 'arithmetic' ? 'add' : rawKind === 'subtract' || rawKind === 'sub' ? 'subtract' : rawKind === 'multiply' || rawKind === 'geometric' ? 'multiply' : rawKind === 'fibonacci' ? 'fibonacci' : 'mixed';
    const showRuleClue = (cp.showRuleClue ?? np.showRuleClue ?? true) !== false;
    const missingCount = Math.max(1, Math.min(2, Number(cp.missingCount ?? np.missingCount ?? 1) || 1));
    const kindDesc: Record<string, string> = {
        add: 'Sadece artan aritmetik diziler (+N adımlar).',
        subtract: 'Sadece azalan aritmetik diziler (-N adımlar).',
        multiply: 'Sadece katlı diziler (×N çarpanlı).',
        fibonacci: 'Sadece Fibonacci türü (son iki sayının toplamı) diziler.',
        mixed: 'Artan, azalan, katlı ve Fibonacci dizilerinin karışımı.'
    };
    const patternRules = kindDesc[patternType] || kindDesc.mixed;
    const prompt = `"${difficulty}" zorluk seviyesinde, ${problemCount} adet Sayı Örüntüsü oluştur. Örüntü türü: ${patternRules}. Her örüntüde ${missingCount} adet '?' boşluk olmalı. Kural ipucu: ${showRuleClue ? 'Ekle' : 'Ekleme'}. Cevabı (answer) belirt. ${PEDAGOGICAL_PROMPT} ${worksheetCount} adet çalışma sayfası verisi üret.`;
    const schema = { type: 'ARRAY', items: singleSchema };
    const rawResult = await generateWithSchema(prompt, schema);
    const rawRecord = rawResult as Record<string, unknown>;
    let result: Record<string, unknown>[] = (Array.isArray(rawResult) ? rawResult : (rawRecord?.items || rawRecord?.data || [rawResult])) as Record<string, unknown>[];
    if (!Array.isArray(result)) result = [result];

    return finalize(result.filter(p => p && typeof p === 'object').map((p) => ({
        ...p,
        title: p.title || 'Sayı Örüntüsü',
        instruction: p.instruction || 'Kuralı bul ve boşluğu doldur.',
        patterns: Array.isArray(p.patterns) ? p.patterns : [],
        showRuleClue,
        settings: { difficulty, problemCount, patternKind: patternType, missingCount, showRuleClue }
    }) as unknown as NumberPatternData));
};

export const generateShapeNumberPatternFromAI = async (options: GeneratorOptions): Promise<ShapeNumberPatternData[]> => {
    // ...
    const { difficulty, worksheetCount } = options;
    const prompt = `"${difficulty}" seviyesinde Şekilli Sayı Örüntüsü (Shape Number Pattern) oluştur. Üçgenlerin köşelerindeki sayılarla (veya merkezindeki) bir matematiksel ilişki kur. Örn: Üst sayı = (Sol alt + Sağ alt) * 2 veya benzeri mantıklı bir kural. Bir şekildeki sayı '?' olsun. ${PEDAGOGICAL_PROMPT} ${worksheetCount} adet üret.`;
    const schema = { type: 'ARRAY', items: singleSchema };

    const rawResult = await generateWithSchema(prompt, schema);
    const rawRecord = rawResult as Record<string, unknown>;
    let result: Record<string, unknown>[] = (Array.isArray(rawResult) ? rawResult : (rawRecord?.items || rawRecord?.data || [rawResult])) as Record<string, unknown>[];
    if (!Array.isArray(result)) result = [result];

    return finalize(result.filter(p => p && typeof p === 'object').map((p) => ({
        ...p,
        title: p.title || 'Şekilli Sayı Örüntüsü',
        instruction: p.instruction || 'Şekiller arasındaki ilişkiyi bul.',
        patterns: Array.isArray(p.patterns) ? p.patterns : []
    })));
};

export const generateThematicOddOneOutFromAI = async (options: GeneratorOptions): Promise<ThematicOddOneOutData[]> => {
    // ...
    const { topic, difficulty, worksheetCount } = options;
    const prompt = `'${topic}' temalı, "${difficulty}" seviyesinde "Tematik Farklı Olanı Bul" etkinliği. Her satırda 4 kelime/kavram olsun. 3'ü temaya uygun, 1'i farklı (semantik olarak). Her kelime için **İngilizce** 'imagePrompt' oluştur. Stil: "Cute colorful icon set style, flat vector". Ana görsel (imagePrompt) tema ile ilgili zengin bir illüstrasyon olsun. ${PEDAGOGICAL_PROMPT} ${worksheetCount} adet üret.`;
    const schema = { type: 'ARRAY', items: singleSchema };

    const rawResult = await generateWithSchema(prompt, schema);
    const rawRecord = rawResult as Record<string, unknown>;
    let result: Record<string, unknown>[] = (Array.isArray(rawResult) ? rawResult : (rawRecord?.items || rawRecord?.data || [rawResult])) as Record<string, unknown>[];
    if (!Array.isArray(result)) result = [result];

    return finalize(result.filter(p => p && typeof p === 'object').map((p) => ({
        ...p,
        title: p.title || 'Farklı Olanı Bul',
        instruction: p.instruction || 'Gruptaki farklı olanı işaretle.',
        rows: Array.isArray(p.rows) ? p.rows : []
    })));
};

export const generatePunctuationMazeFromAI = async (options: GeneratorOptions): Promise<PunctuationMazeData[]> => {
    const { difficulty, worksheetCount } = options;

    // We only ask AI for content, we handle spatial layout manually
    const prompt = `
    "${difficulty}" seviyesinde "Noktalama Labirenti" için içerik oluştur.
    Odaklanılacak İşaret: VİRGÜL (,).
    
    GÖREV:
    1. Virgülün DOĞRU kullanıldığı 15 farklı kısa cümle/kural yaz.
    2. Virgülün YANLIŞ kullanıldığı 15 farklı kısa cümle/kural yaz.
    
    ÇIKTI FORMATI:
    - correctSentences: [string]
    - incorrectSentences: [string]
    - imagePrompt: "Maze puzzle illustration with comma symbol, flat vector style, educational colors."
    - title: "Noktalama Labirenti (Virgül)"
    
    ${PEDAGOGICAL_PROMPT}
    ${worksheetCount} adet üret.
    `;

    const singleSchema = {
        type: 'OBJECT',
        properties: {
            title: { type: 'STRING', description: 'Etkinlik başlığı' },
            prompt: { type: 'STRING', description: 'AI talimat metni' },
            instruction: { type: 'STRING', description: 'Öğrenciye yönelik yönerge' },
            imagePrompt: { type: 'STRING', description: 'Görsel üretim promptu (İngilizce)' },
            punctuationMark: { type: 'STRING', description: 'Noktalama işareti' },
            correctSentences: { type: 'ARRAY', description: 'Doğru cümle listesi', items: { type: 'STRING' } },
            incorrectSentences: { type: 'ARRAY', description: 'Yanlış cümle listesi', items: { type: 'STRING' } }
        },
    };

    const schema = { type: 'ARRAY', items: singleSchema };
    const rawResult = await generateWithSchema(prompt, schema);
    const rawRecord = rawResult as Record<string, unknown>;
    let rawData: Record<string, unknown>[] = (Array.isArray(rawResult) ? rawResult : (rawRecord?.items || rawRecord?.data || [rawResult])) as Record<string, unknown>[];
    if (!Array.isArray(rawData)) rawData = [rawData];

    // Post-process to add spatial grid
    return rawData.filter(p => p && typeof p === 'object').map(data => {
        const rows = 5;
        const cols = 5;
        const { grid, pathIds, distractorIds: _distractorIds } = generateMazePath(rows, cols);

        const finalRules: { id: number, text: string, isCorrect: boolean, isPath: boolean }[] = [];
        const corrects = (data.correctSentences as string[]) || [];
        const incorrects = (data.incorrectSentences as string[]) || [];

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const cellId = grid[r][c];
                const isPath = pathIds.includes(cellId);
                const text = isPath
                    ? corrects[cellId % corrects.length]
                    : incorrects[cellId % incorrects.length];

                finalRules.push({
                    id: cellId,
                    text: text || "...",
                    isCorrect: isPath,
                    isPath: isPath
                });
            }
        }
        finalRules.sort((a, b) => a.id - b.id);

        return {
            title: data.title,
            prompt: data.prompt,
            instruction: data.instruction,
            imagePrompt: data.imagePrompt,
            punctuationMark: data.punctuationMark || ',',
            grid,
            rules: finalRules
        };
    }) as unknown as PunctuationMazeData[];
};

export const generateThematicOddOneOutSentenceFromAI = async (options: GeneratorOptions): Promise<ThematicOddOneOutSentenceData[]> => {
    // ...
    const { topic, difficulty, worksheetCount } = options;
    const prompt = `'${topic}' temalı, "${difficulty}" seviyesinde "Farklı Olanla Cümle Kur" etkinliği. 5 satır oluştur. Her satırda biri hariç diğerleri temaya uyan kelimeler olsun. ${PEDAGOGICAL_PROMPT} ${worksheetCount} adet üret.`;
    const schema = { type: 'ARRAY', items: singleSchema };

    const rawResult = await generateWithSchema(prompt, schema);
    const rawRecord = rawResult as Record<string, unknown>;
    let result: Record<string, unknown>[] = (Array.isArray(rawResult) ? rawResult : (rawRecord?.items || rawRecord?.data || [rawResult])) as Record<string, unknown>[];
    if (!Array.isArray(result)) result = [result];

    return finalize(result.filter(p => p && typeof p === 'object').map((p) => ({
        ...p,
        title: p.title || 'Farklı Olanla Cümle Kur',
        instruction: p.instruction || 'Farklı olan kelimeyi bul ve onunla bir cümle kur.',
        rows: Array.isArray(p.rows) ? p.rows : []
    })));
};

export const generateColumnOddOneOutSentenceFromAI = async (options: GeneratorOptions): Promise<ColumnOddOneOutSentenceData[]> => {
    // ...
    const { difficulty, worksheetCount } = options;
    const prompt = `"${difficulty}" seviyesinde "Sütunda Farklı Olanı Bul" etkinliği. 4 sütun oluştur. Her sütunda anlamsal olarak uyumsuz bir kelime olsun. ${PEDAGOGICAL_PROMPT} ${worksheetCount} adet üret.`;
    const schema = { type: 'ARRAY', items: singleSchema };

    const rawResult = await generateWithSchema(prompt, schema);
    const rawRecord = rawResult as Record<string, unknown>;
    let result: Record<string, unknown>[] = (Array.isArray(rawResult) ? rawResult : (rawRecord?.items || rawRecord?.data || [rawResult])) as Record<string, unknown>[];
    if (!Array.isArray(result)) result = [result];

    return finalize(result.filter(p => p && typeof p === 'object').map((p) => ({
        ...p,
        title: p.title || 'Sütunda Farklı Olanı Bul',
        instruction: p.instruction || 'Her sütundaki farklı olan kelimeyi işaretle.',
        columns: Array.isArray(p.columns) ? p.columns : []
    })));
};

export const generatePunctuationPhoneNumberFromAI = async (options: GeneratorOptions): Promise<PunctuationPhoneNumberData[]> => {
    // ...
    const { difficulty, worksheetCount } = options;
    const prompt = `"${difficulty}" seviyesinde "Noktalama Telefonu" bulmacası. 7 adet ipucu ver. Her ipucu bir noktalama işareti kuralını veya sayısını işaret etsin ve bir rakama karşılık gelsin. Örn: "Cümle sonuna konan nokta sayısı = 3". ${PEDAGOGICAL_PROMPT} ${worksheetCount} adet üret.`;
    const schema = { type: 'ARRAY', items: singleSchema };

    const rawResult = await generateWithSchema(prompt, schema);
    const rawRecord = rawResult as Record<string, unknown>;
    let result: Record<string, unknown>[] = (Array.isArray(rawResult) ? rawResult : (rawRecord?.items || rawRecord?.data || [rawResult])) as Record<string, unknown>[];
    if (!Array.isArray(result)) result = [result];

    return finalize(result.filter(p => p && typeof p === 'object').map((p) => ({
        ...p,
        title: p.title || 'Noktalama Telefonu',
        instruction: p.instruction || 'İpuçlarını çözerek telefon numarasını bul.',
        clues: Array.isArray(p.clues) ? p.clues : [],
        solution: Array.isArray(p.solution) ? p.solution : []
    })));
};

// ... (other exports like generateArithmeticConnectFromAI, etc. remain unchanged)
export const generateArithmeticConnectFromAI = async (options: GeneratorOptions): Promise<ArithmeticConnectData[]> => {
    const { difficulty, worksheetCount } = options;
    const prompt = `"${difficulty}" seviyesinde "İşlem Bağlamaca". 10-12 adet aritmetik işlem (veya sonuç sayı) oluştur. Aynı sonuca çıkan işlemleri eşleştirmek üzere gruplandır. Görsel olarak sayıları birbirine bağlayan çizgiler hayal et. ${PEDAGOGICAL_PROMPT} ${worksheetCount} adet üret.`;
    const schema = { type: 'ARRAY', items: singleSchema };

    const rawResult = await generateWithSchema(prompt, schema);
    const rawRecord = rawResult as Record<string, unknown>;
    let result: Record<string, unknown>[] = (Array.isArray(rawResult) ? rawResult : (rawRecord?.items || rawRecord?.data || [rawResult])) as Record<string, unknown>[];
    if (!Array.isArray(result)) result = [result];

    return finalize(result.filter(p => p && typeof p === 'object').map((p) => ({
        ...p,
        title: p.title || 'İşlem Bağlamaca',
        instruction: p.instruction || 'Aynı sonuca sahip işlemleri birbirine bağla.',
        expressions: Array.isArray(p.expressions) ? p.expressions : []
    })));
};

export const generateRomanArabicMatchConnectFromAI = async (options: GeneratorOptions): Promise<RomanArabicMatchConnectData[]> => {
    const { difficulty, worksheetCount } = options;
    const prompt = `"${difficulty}" seviyesinde Romen ve Arap rakamlarını eşleştirme oyunu. ${PEDAGOGICAL_PROMPT} ${worksheetCount} adet üret.`;
    const schema = { type: 'ARRAY', items: singleSchema };

    const rawResult = await generateWithSchema(prompt, schema);
    const rawRecord = rawResult as Record<string, unknown>;
    let result: Record<string, unknown>[] = (Array.isArray(rawResult) ? rawResult : (rawRecord?.items || rawRecord?.data || [rawResult])) as Record<string, unknown>[];
    if (!Array.isArray(result)) result = [result];

    return finalize(result.filter(p => p && typeof p === 'object').map((p) => ({
        ...p,
        title: p.title || 'Romen-Arap Rakamı Eşleştirme',
        instruction: p.instruction || 'Rakamları eşleriyle birleştir.',
        points: Array.isArray(p.points) ? p.points : []
    })));
};

export const generateWeightConnectFromAI = async (options: GeneratorOptions): Promise<WeightConnectData[]> => {
    const { difficulty, worksheetCount } = options;
    const prompt = `"${difficulty}" seviyesinde Ağırlık Eşleştirme. Farklı birimlerdeki (kg, g) eşit ağırlıkları eşleştir. Görseller için **İngilizce** 'imagePrompt' oluştur (tartı, meyve, sebze vb.). Stil: "Flat icon" veya "Vector". ${PEDAGOGICAL_PROMPT} ${worksheetCount} adet üret.`;
    const schema = { type: 'ARRAY', items: singleSchema };

    const rawResult = await generateWithSchema(prompt, schema);
    const rawRecord = rawResult as Record<string, unknown>;
    let result: Record<string, unknown>[] = (Array.isArray(rawResult) ? rawResult : (rawRecord?.items || rawRecord?.data || [rawResult])) as Record<string, unknown>[];
    if (!Array.isArray(result)) result = [result];

    return finalize(result.filter(p => p && typeof p === 'object').map((p) => ({
        ...p,
        title: p.title || 'Ağırlık Eşleştirme',
        instruction: p.instruction || 'Aynı ağırlıkları birbirine bağla.',
        points: Array.isArray(p.points) ? p.points : []
    })));
};

export const generateLengthConnectFromAI = async (options: GeneratorOptions): Promise<LengthConnectData[]> => {
    const { difficulty, worksheetCount } = options;
    const prompt = `"${difficulty}" seviyesinde Uzunluk Eşleştirme. Farklı birimlerdeki (m, cm, km) eşit uzunlukları eşleştir. Görseller için **İngilizce** 'imagePrompt' (cetvel, metre, yol vb.). ${PEDAGOGICAL_PROMPT} ${worksheetCount} adet üret.`;
    const schema = { type: 'ARRAY', items: singleSchema };

    const rawResult = await generateWithSchema(prompt, schema);
    const rawRecord = rawResult as Record<string, unknown>;
    let result: Record<string, unknown>[] = (Array.isArray(rawResult) ? rawResult : (rawRecord?.items || rawRecord?.data || [rawResult])) as Record<string, unknown>[];
    if (!Array.isArray(result)) result = [result];

    return finalize(result.filter(p => p && typeof p === 'object').map((p) => ({
        ...p,
        title: p.title || 'Uzunluk Eşleştirme',
        instruction: p.instruction || 'Aynı uzunlukları birbirine bağla.',
        points: Array.isArray(p.points) ? p.points : []
    })));
};

export const generateVisualNumberPatternFromAI = async (options: GeneratorOptions): Promise<VisualNumberPatternData[]> => {
    const { difficulty, worksheetCount } = options;
    const prompt = `"${difficulty}" seviyesinde Görsel Sayı Örüntüsü. Sayıların rengi, boyutu ve değeri bir kurala göre değişsin. ${PEDAGOGICAL_PROMPT} ${worksheetCount} adet üret.`;
    const schema = { type: 'ARRAY', items: singleSchema };

    const rawResult = await generateWithSchema(prompt, schema);
    const rawRecord = rawResult as Record<string, unknown>;
    let result: Record<string, unknown>[] = (Array.isArray(rawResult) ? rawResult : (rawRecord?.items || rawRecord?.data || [rawResult])) as Record<string, unknown>[];
    if (!Array.isArray(result)) result = [result];

    return finalize(result.filter(p => p && typeof p === 'object').map((p) => ({
        ...p,
        title: p.title || 'Görsel Sayı Örüntüsü',
        instruction: p.instruction || 'Örüntü kuralını bul ve devam ettir.',
        puzzles: Array.isArray(p.puzzles) ? p.puzzles : []
    })));
};

export const generateLogicGridPuzzleFromAI = async (options: GeneratorOptions): Promise<LogicGridPuzzleData[]> => {
    const { difficulty, worksheetCount } = options;
    const prompt = `"${difficulty}" seviyesinde Mantık Tablosu (Logic Grid Puzzle). Kişiler, nesneler ve özellikleri içeren ipuçları ver. Nesneler için **İngilizce** 'imagePrompt' oluştur. ${PEDAGOGICAL_PROMPT} ${worksheetCount} adet üret.`;
    const schema = { type: 'ARRAY', items: singleSchema };

    const rawResult = await generateWithSchema(prompt, schema);
    const rawRecord = rawResult as Record<string, unknown>;
    let result: Record<string, unknown>[] = (Array.isArray(rawResult) ? rawResult : (rawRecord?.items || rawRecord?.data || [rawResult])) as Record<string, unknown>[];
    if (!Array.isArray(result)) result = [result];

    return finalize(result.filter(p => p && typeof p === 'object').map((p) => ({
        ...p,
        title: p.title || 'Mantık Tablosu',
        instruction: p.instruction || 'İpuçlarını kullanarak tabloyu doldur.',
        clues: Array.isArray(p.clues) ? p.clues : [],
        people: Array.isArray(p.people) ? p.people : [],
        categories: Array.isArray(p.categories) ? p.categories : []
    })));
};
export const generateAbcConnectFromAI = async (options: GeneratorOptions): Promise<AbcConnectData[]> => {
    const opts = options as Record<string, unknown>;
    const cp = (opts.customParams && typeof opts.customParams === "object" ? opts.customParams : {}) as Record<string, unknown>;
    const nested = (opts.abcConnect && typeof opts.abcConnect === "object" ? opts.abcConnect : {}) as Record<string, unknown>;
    const difficulty = String(cp.difficulty ?? options.difficulty ?? 'Orta');
    const worksheetCount = options.worksheetCount ?? 1;
    const size = Number(cp.gridSize ?? opts.gridSize ?? nested.gridSize ?? 5);
    const variant = String(cp.variant ?? opts.variant ?? nested.variant ?? 'roman');
    const density = String(cp.density ?? opts.density ?? nested.density ?? 'medium');
    const pairCount = Math.max(2, Math.min(12, Number(cp.pairCount ?? opts.pairCount ?? nested.pairCount ?? 4) || 4));

    const variantDesc = variant === 'roman' ? 'Romen rakamları ile eşleştirme' :
        variant === 'case' ? 'Büyük/küçük harf eşleştirme' :
            variant === 'dots' ? 'Nokta sayıları ile eşleştirme' :
                'Basit toplama işlemleri ile eşleştirme';

    const prompt = `"${difficulty}" seviyesinde ${size}x${size} boyutunda "ABC Bağlama" (ABC Connect) üret. 
    Varyant: ${variantDesc}.
    Yoğunluk: ${density}. Eşleştirilecek çift sayısı: ${pairCount}.
    Kural: Her sembolün ızgara üzerinde bir başlangıç ve bir bitiş noktası olmalı. Tam ${pairCount} çift path olmalı.
    ${PEDAGOGICAL_PROMPT} ${worksheetCount} adet üret.`;

    const schema = { type: 'ARRAY', items: singleSchema };

    const rawResult = await generateWithSchema(prompt, schema);
    const rawRecord = rawResult as Record<string, unknown>;
    let result: Record<string, unknown>[] = (Array.isArray(rawResult) ? rawResult : (rawRecord?.items || rawRecord?.data || [rawResult])) as Record<string, unknown>[];
    if (!Array.isArray(result)) result = [result];

    return finalize(result.filter(p => p && typeof p === 'object').map((p) => ({
        ...p,
        title: p.title || 'ABC Bağlama',
        gridDim: size,
        variant: variant,
        density,
        difficulty,
        pairCount,
        settings: { gridSize: size, variant, density, difficulty, pairCount }
    }) as unknown as AbcConnectData));
};

export const generateMagicPyramidFromAI = async (options: GeneratorOptions): Promise<MagicPyramidData[]> => {
    const opts = options as Record<string, unknown>;
    const cp = (opts.customParams && typeof opts.customParams === "object" ? opts.customParams : {}) as Record<string, unknown>;
    const customSettings = (opts.magicPyramid && typeof opts.magicPyramid === "object" ? opts.magicPyramid : {}) as Record<string, unknown>;
    const difficulty = String(cp.difficulty ?? options.difficulty ?? 'Orta');
    const worksheetCount = options.worksheetCount ?? 1;
    const layers = Number(cp.layers ?? opts.layers ?? customSettings.layers ?? 5);
    const step = Number(cp.step ?? opts.step ?? customSettings.step ?? 2);
    const mode = String(cp.mode ?? opts.mode ?? customSettings.mode ?? 'rhythmic');
    const theme = String(cp.theme ?? opts.theme ?? customSettings.theme ?? 'classic');
    const showHints = (cp.showHints ?? opts.showHints ?? customSettings.showHints ?? true) !== false;
    const compactLayout = (cp.compactLayout ?? opts.compactLayout ?? customSettings.compactLayout ?? true) !== false;
    const modeDesc: Record<string, string> = {
        rhythmic: `${step}'er ritmik sayarak ilerlenen bir yol (correctPath) olmalı`,
        addition: 'Her üst hücre, altındaki iki komşu hücrenin toplamı olmalı',
        multiplication: 'Her üst hücre, altındaki iki komşu hücrenin çarpımı olmalı',
        prime: 'Yalnızca asal sayılardan oluşan bir yol izlenmeli',
        even_odd: 'Yol yalnızca çift (veya seçilen) sayılardan ilerlemeli'
    };
    const modeRule = modeDesc[mode] || modeDesc.rhythmic;

    const prompt = `"${difficulty}" seviyesinde "Sihirli Piramit" üret. Mod: ${mode}.
    Kural 1: ${modeRule}.
    Kural 2: Piramit ${layers} katmanlı olmalı.
    Tema: ${theme}. İpuçları: ${showHints ? 'Açık' : 'Kapalı'}.
    ${PEDAGOGICAL_PROMPT} ${worksheetCount} adet üret.`;

    const schema = { type: 'ARRAY', items: singleSchema };

    const rawResult = await generateWithSchema(prompt, schema);
    const rawRecord = rawResult as Record<string, unknown>;
    let result: Record<string, unknown>[] = (Array.isArray(rawResult) ? rawResult : (rawRecord?.items || rawRecord?.data || [rawResult])) as Record<string, unknown>[];
    if (!Array.isArray(result)) result = [result];

    return finalize(result.filter(p => p && typeof p === 'object').map((p) => ({
        ...p,
        title: p.title || 'Sihirli Piramit',
        instruction: p.instruction || 'Doğru yolu takip et.',
        pyramids: Array.isArray(p.pyramids) ? p.pyramids : [],
        theme,
        mode,
        showHints,
        compactLayout,
        settings: { mode, layers, step, theme, showHints, compactLayout, difficulty }
    }) as unknown as MagicPyramidData));
};

export const generateNumberCapsuleFromAI = async (options: GeneratorOptions): Promise<NumberCapsuleData[]> => {
    const opts = options as Record<string, unknown>;
    const cp = (opts.customParams && typeof opts.customParams === "object" ? opts.customParams : {}) as Record<string, unknown>;
    const customSettings = (opts.capsuleGame && typeof opts.capsuleGame === "object" ? opts.capsuleGame : {}) as Record<string, unknown>;
    const difficulty = String(cp.difficulty ?? options.difficulty ?? 'Orta');
    const worksheetCount = options.worksheetCount ?? 1;
    const size = Number(cp.gridSize ?? opts.gridSize ?? customSettings.gridSize ?? 4);
    const operation = String(cp.operation ?? opts.operation ?? customSettings.operation ?? 'addition');
    const numberSet = String(cp.numberSet ?? opts.numberSet ?? customSettings.numberSet ?? 'mixed');
    const aestheticMode = String(cp.aestheticMode ?? opts.aestheticMode ?? customSettings.aestheticMode ?? 'crystal');
    const puzzleCount = Math.max(1, Number(cp.puzzleCount ?? opts.puzzleCount ?? customSettings.puzzleCount ?? 2) || 2);

    const opText = operation === 'multiplication' ? 'çarpma' : operation === 'subtraction' ? 'çıkarma' : operation === 'division' ? 'bölme' : 'toplama';
    const setCondition = numberSet === 'even' ? 'sadece çift sayılar' : numberSet === 'odd' ? 'sadece tek sayılar' : numberSet === 'prime' ? 'sadece asal sayılar' : 'karışık sayılar';

    const prompt = `"${difficulty}" seviyesinde ${size}x${size} boyutunda "Sayı Kapsülleri" (Capsule Game) üret. 
    Kural 1: Izgara dışındaki (rowTargets ve colTargets) hedefler, satır/sütun toplamlarını temsil eder.
    Kural 2: Kapsül (capsules) içindeki sayılar ${opText} işlemine göre kapsül hedefine ulaşmalıdır.
    Kural 3: Sayı havuzu olarak ${setCondition} kullan.
    Kural 4: Her sayfada ${puzzleCount} bulmaca bulunsun. Tema: ${aestheticMode}.
    ${PEDAGOGICAL_PROMPT} ${worksheetCount} adet üret.`;

    const singleSchema = {
        type: 'OBJECT',
        properties: {
            title: { type: 'STRING', description: 'Etkinlik başlığı' },
            instruction: { type: 'STRING', description: 'Öğrenciye yönelik yönerge' },
            grid: { type: 'ARRAY', description: 'Izgara hücre değerleri', items: { type: 'ARRAY', items: { type: 'INTEGER', nullable: true } } },
            rowTargets: { type: 'ARRAY', description: 'Satır hedef değerleri', items: { type: 'INTEGER' } },
            colTargets: { type: 'ARRAY', description: 'Sütun hedef değerleri', items: { type: 'INTEGER' } },
            capsules: {
                type: 'ARRAY',
                description: 'Kapsül dizisi',
                items: {
                    type: 'OBJECT',
                    properties: {
                        id: { type: 'STRING', description: 'Benzersiz kimlik (örn: "15+", "4x")' },
                        target: { type: 'INTEGER', description: 'Hedef değer' },
                        cells: {
                            type: 'ARRAY',
                            description: 'Hücre koordinatları',
                            items: {
                                type: 'OBJECT',
                                properties: {
                                    x: { type: 'INTEGER', description: 'Sütun indeksi' },
                                    y: { type: 'INTEGER', description: 'Satır indeksi' }
                                }
                            }
                        }
                    },
                    required: ["id", "target", "cells"]
                }
            }
        },
        required: ["title", "instruction", "grid", "capsules"]
    };
    const schema = { type: 'ARRAY', items: singleSchema };

    const rawResult = await generateWithSchema(prompt, schema);
    const rawRecord = rawResult as Record<string, unknown>;
    let result: Record<string, unknown>[] = (Array.isArray(rawResult) ? rawResult : (rawRecord?.items || rawRecord?.data || [rawResult])) as Record<string, unknown>[];
    if (!Array.isArray(result)) result = [result];

    return finalize(result.filter(p => p && typeof p === 'object').map((p) => ({
        ...p,
        title: p.title || 'Sayı Kapsülleri',
        instruction: p.instruction || 'Rakamları yerleştirerek hedeflere ulaş.',
        capsules: Array.isArray(p.capsules) ? p.capsules : [],
        settings: {
            difficulty,
            gridSize: size,
            puzzleCount,
            numberSet,
            operation: operation as 'addition' | 'subtraction' | 'multiplication' | 'division',
            aestheticMode: aestheticMode as 'standard' | 'premium' | 'space' | 'hazine' | 'ultra-compact' | 'crystal' | 'galaxy' | 'antique'
        }
    })));
};

export const generateOddEvenSudokuFromAI = async (options: GeneratorOptions): Promise<OddEvenSudokuData[]> => {
    const opts = options as Record<string, unknown>;
    const cp = (opts.customParams && typeof opts.customParams === "object" ? opts.customParams : {}) as Record<string, unknown>;
    const customSettings = (opts.oddEvenSudoku && typeof opts.oddEvenSudoku === "object" ? opts.oddEvenSudoku : {}) as Record<string, unknown>;
    const difficulty = String(cp.difficulty ?? options.difficulty ?? 'Orta');
    const worksheetCount = options.worksheetCount ?? 1;
    const size = Number(cp.gridSize ?? opts.gridSize ?? customSettings.gridSize ?? 4);
    const density = String(cp.density ?? opts.density ?? customSettings.density ?? 'medium');
    const aestheticMode = String(cp.aestheticMode ?? opts.aestheticMode ?? customSettings.aestheticMode ?? 'premium');
    const showPositionNumbers = (cp.showPositionNumbers ?? opts.showPositionNumbers ?? customSettings.showPositionNumbers ?? true) !== false;

    const prompt = `"${difficulty}" seviyesinde ${size}x${size} boyutunda "Tek ve Çift Sudoku" üret. 
    Kural 1: Standart Sudoku kuralları geçerlidir (satır ve sütunda rakam tekrarı yok).
    Kural 2: oddEvenMask dizisindeki 'odd' değerleri için sadece TEK, 'even' değerleri için sadece ÇİFT sayılar gelmelidir.
    Yoğunluk: ${density}. Görsel stil: ${aestheticMode}.
    ${PEDAGOGICAL_PROMPT} ${worksheetCount} adet üret.`;

    const schema = { type: 'ARRAY', items: singleSchema };

    const rawResult = await generateWithSchema(prompt, schema);
    const rawRecord = rawResult as Record<string, unknown>;
    let result: Record<string, unknown>[] = (Array.isArray(rawResult) ? rawResult : (rawRecord?.items || rawRecord?.data || [rawResult])) as Record<string, unknown>[];
    if (!Array.isArray(result)) result = [result];

    return finalize(result.filter(p => p && typeof p === 'object').map((p) => ({
        ...p,
        title: p.title || 'Tek/Çift Sudoku',
        instruction: p.instruction || 'Sudoku kurallarına göre doldur.',
        puzzles: Array.isArray(p.puzzles) ? p.puzzles : [],
        settings: {
            difficulty,
            gridSize: size,
            density,
            aestheticMode,
            showPositionNumbers
        }
    })));
};

export const generateFutoshikiFromAI = async (options: GeneratorOptions): Promise<FutoshikiData[]> => {
    const opts = options as Record<string, unknown>;
    const cp = (opts.customParams && typeof opts.customParams === "object" ? opts.customParams : {}) as Record<string, unknown>;
    const nested = (opts.futoshiki && typeof opts.futoshiki === "object" ? opts.futoshiki : {}) as Record<string, unknown>;
    const difficulty = String(cp.difficulty ?? options.difficulty ?? 'Orta');
    const worksheetCount = options.worksheetCount ?? 1;
    const gridSize = Number(cp.gridSize ?? opts.gridSize ?? nested.gridSize ?? 4);
    const density = String(cp.density ?? opts.density ?? nested.density ?? "medium");
    const hintLevel = String(cp.hintLevel ?? opts.hintLevel ?? nested.hintLevel ?? "medium");
    const puzzleCount = Math.max(1, Number(cp.puzzleCount ?? opts.puzzleCount ?? nested.puzzleCount ?? (gridSize >= 7 ? 1 : gridSize >= 5 ? 2 : 4)) || 1);
    const prompt = `"${difficulty}" seviyesinde, ${gridSize}x${gridSize} boyutunda, yoğunluk: ${density}, ipucu düzeyi: ${hintLevel} olacak şekilde "Futoşhiki" bulmacası. Her sayfada ${puzzleCount} bulmaca olsun. Büyüktür/Küçüktür işaretlerine göre rakamları yerleştir. ${PEDAGOGICAL_PROMPT} ${worksheetCount} adet üret.`;
    const schema = { type: 'ARRAY', items: singleSchema };

    const rawResult = await generateWithSchema(prompt, schema);
    const rawRecord = rawResult as Record<string, unknown>;
    let result: Record<string, unknown>[] = (Array.isArray(rawResult) ? rawResult : (rawRecord?.items || rawRecord?.data || [rawResult])) as Record<string, unknown>[];
    if (!Array.isArray(result)) result = [result];

    return finalize(result.filter(p => p && typeof p === 'object').map((p) => ({
        ...p,
        title: p.title || 'Futoşhiki',
        instruction: p.instruction || 'İşaretlere göre rakamları yerleştir.',
        puzzles: Array.isArray(p.puzzles) ? p.puzzles : [],
        settings: { difficulty, gridSize, density, hintLevel, puzzleCount }
    }) as unknown as FutoshikiData));
};

export const generateKendokuFromAI = async (options: GeneratorOptions): Promise<KendokuData[]> => {
    const opts = options as Record<string, unknown>;
    const cp = (opts.customParams && typeof opts.customParams === "object" ? opts.customParams : {}) as Record<string, unknown>;
    const kd = (opts.kendoku && typeof opts.kendoku === "object" ? opts.kendoku : {}) as Record<string, unknown>;
    const difficulty = String(cp.difficulty ?? options.difficulty ?? 'Orta');
    const worksheetCount = options.worksheetCount ?? 1;
    const gridSize = Number(cp.gridSize ?? kd.gridSize ?? opts.gridSize ?? 4);
    const operationSet = String(cp.operationSet ?? kd.operationSet ?? "add_sub");
    const cageComplexity = String(cp.cageComplexity ?? kd.cageComplexity ?? "medium");
    const showOperators = (cp.showOperators ?? kd.showOperators) !== false;
    const hintRatio = Number(cp.hintRatio ?? kd.hintRatio ?? 15);
    const puzzleCount = Math.max(1, Number(cp.puzzleCount ?? kd.puzzleCount ?? opts.puzzleCount ?? (gridSize >= 5 ? 2 : 4)) || 4);
    const prompt = `"${difficulty}" seviyesinde, ${gridSize}x${gridSize} boyutunda, işlem seti: ${operationSet}, kafes karmaşıklığı: ${cageComplexity}, operatör gösterimi: ${showOperators ? "Açık" : "Kapalı"}, önceden dolu hücre oranı: %${hintRatio}, sayfada ${puzzleCount} bulmaca olacak şekilde "Kendoku" (Can-Can) bulmacası. ${PEDAGOGICAL_PROMPT} ${worksheetCount} adet üret.`;
    const schema = { type: 'ARRAY', items: singleSchema };

    const rawResult = await generateWithSchema(prompt, schema);
    const rawRecord = rawResult as Record<string, unknown>;
    let result: Record<string, unknown>[] = (Array.isArray(rawResult) ? rawResult : (rawRecord?.items || rawRecord?.data || [rawResult])) as Record<string, unknown>[];
    if (!Array.isArray(result)) result = [result];

    return finalize(result.filter(p => p && typeof p === 'object').map((p) => ({
        ...p,
        title: p.title || 'Kendoku',
        instruction: p.instruction || 'Mantıksal olarak doldur.',
        puzzles: Array.isArray(p.puzzles) ? p.puzzles : [],
        settings: { difficulty, gridSize, operationSet, cageComplexity, showOperators, hintRatio, puzzleCount }
    }) as unknown as KendokuData));
};

export const generateNumberPyramidFromAI = async (options: GeneratorOptions): Promise<NumberPyramidData[]> => {
    const opts = options as Record<string, unknown>;
    const cp = (opts.customParams && typeof opts.customParams === "object" ? opts.customParams : {}) as Record<string, unknown>;
    const np = (opts.numberPyramid && typeof opts.numberPyramid === "object" ? opts.numberPyramid : {}) as Record<string, unknown>;
    const difficulty = String(cp.difficulty ?? options.difficulty ?? 'Orta');
    const worksheetCount = options.worksheetCount ?? 1;
    const pyramidHeight = Number(cp.pyramidHeight ?? np.pyramidHeight ?? opts.pyramidHeight ?? 4);
    const rawOp = String(cp.operation ?? np.operation ?? opts.operation ?? 'addition').toLocaleLowerCase('tr-TR');
    const operation = rawOp.includes('sub') || rawOp.includes('çıkar') ? 'subtraction' : rawOp.includes('mult') || rawOp.includes('çarp') ? 'multiplication' : 'addition';
    const puzzleCount = Math.max(1, Number(cp.puzzleCount ?? np.puzzleCount ?? opts.puzzleCount ?? (pyramidHeight >= 5 ? 2 : 4)) || 4);
    const opDesc = operation === 'subtraction' ? 'farkı (büyük sayıdan küçük sayı çıkarılarak)' : operation === 'multiplication' ? 'çarpımı' : 'toplamı';
    const prompt = `"${difficulty}" seviyesinde, ${pyramidHeight} katlı, işlem türü: ${operation} "Sayı Piramidi". Alt iki kutucuğun ${opDesc} üsttekini verecek şekilde ${puzzleCount} piramit üret. ${PEDAGOGICAL_PROMPT} ${worksheetCount} adet üret.`;
    const schema = { type: 'ARRAY', items: singleSchema };

    const rawResult = await generateWithSchema(prompt, schema);
    const rawRecord = rawResult as Record<string, unknown>;
    let result: Record<string, unknown>[] = (Array.isArray(rawResult) ? rawResult : (rawRecord?.items || rawRecord?.data || [rawResult])) as Record<string, unknown>[];
    if (!Array.isArray(result)) result = [result];

    return finalize(result.filter(p => p && typeof p === 'object').map((p) => ({
        ...p,
        title: p.title || 'Sayı Piramidi',
        instruction: p.instruction || 'Toplamları bularak piramidi tamamla.',
        pyramids: Array.isArray(p.pyramids) ? p.pyramids : [],
        settings: { difficulty, pyramidHeight, puzzleCount, operation }
    }) as unknown as NumberPyramidData));
};

const finalize = <T,>(items: unknown[]): T[] => items as unknown as T[];
