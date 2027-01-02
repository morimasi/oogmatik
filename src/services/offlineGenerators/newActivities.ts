
import { getRandomInt, shuffle, getRandomItems, turkishAlphabet, VISUALLY_SIMILAR_CHARS } from './helpers';
import { SyllableWordBuilderData, FamilyRelationsData, FamilyLogicTestData, GeneratorOptions, FindLetterPairData } from '../../types';

// ... Family Pool definitions remain unchanged ...
const FAMILY_POOL_BASIC = [
    { label: "Baba", definition: "Annenin kocası, senin erkek ebeveynin.", side: "none" },
    { label: "Anne", definition: "Babanın karısı, senin kadın ebeveynin.", side: "none" },
    { label: "Ağabey", definition: "Senden büyük olan erkek kardeşin.", side: "none" },
    { label: "Abla", definition: "Senden büyük olan kız kardeşin.", side: "none" }
];

const FAMILY_POOL_EXTENDED = [
    { label: "Hala", definition: "Babanın kız kardeşi.", side: "dad" },
    { label: "Amca", definition: "Babanın erkek kardeşi.", side: "dad" },
    { label: "Teyze", definition: "Annenin kız kardeşi.", side: "mom" },
    { label: "Dayı", definition: "Annenin erkek kardeşi.", side: "mom" },
    { label: "Büyükanne", definition: "Annenin veya babanın annesi.", side: "both" },
    { label: "Büyükbaba", definition: "Annenin veya babanın babası.", side: "both" },
    { label: "Kuzen", definition: "Hala, teyze, amca veya dayının çocuğu.", side: "both" }
];

export const generateOfflineFindLetterPair = async (options: GeneratorOptions): Promise<FindLetterPairData[]> => {
    const cp = (options.customParams || {}) as Record<string, unknown>;
    const leg = (options.customSettings || {}) as Record<string, unknown>;
    const read = <T,>(key: string, fallback: T): T =>
        (cp[key] !== undefined ? cp[key] : (leg[key] !== undefined ? leg[key] : ((options as Record<string, unknown>)[key] !== undefined ? (options as Record<string, unknown>)[key] : fallback))) as T;
    const worksheetCount = Number(read('worksheetCount', options.worksheetCount ?? 1)) || 1;
    const difficulty = String(read('difficulty', options.difficulty || 'Orta'));
    const itemCount = Number(read('itemCount', 1)) || 1;
    const targetPair = read<string | undefined>('targetPair', undefined);
    const letterCase = String(read('case', 'lower'));
    const targetFrequency = String(read('targetFrequency', 'medium'));
    const distractorStrategy = String(read('distractorStrategy', 'similar'));
    
    // Premium Dolu Dolu A4 için Izgara Boyutu
    const rows = Number(read('gridRows', 0)) || (difficulty === 'Zor' ? 16 : 14);
    const cols = Number(read('gridCols', 0)) || (difficulty === 'Zor' ? 14 : 12);
    const densityMap: Record<string, number> = { low: 0.08, medium: 0.15, high: 0.25 };
    const targetDensity = densityMap[targetFrequency] ?? 0.15;

    const pages: FindLetterPairData[] = [];

    const getSimilars = (char: string) => {
        // Hedef harfe görsel olarak çok benzeyen çeldiriciler (Ketleme için kritik)
        const pool = VISUALLY_SIMILAR_CHARS.filter(c => c !== char);
        return pool.length > 5 ? pool : [...pool, ...['b','d','p','q','o','a','u','n','m','w']];
    };
    const getDistractorPool = (char: string) => {
        if (distractorStrategy === 'random') return turkishAlphabet.split('');
        if (distractorStrategy === 'mirror') {
            const mirror = ['b', 'd', 'p', 'q'].filter(c => c !== char);
            return mirror.length > 0 ? mirror : getSimilars(char);
        }
        return getSimilars(char);
    };

    for (let p = 0; p < worksheetCount; p++) {
        const grids = [];
        // Tek sayfada 1 büyük veya 2 orta boy ızgara (layout'a göre)
        const logicalItemCount = itemCount || (difficulty === 'Zor' ? 1 : 2);
        
        for (let i = 0; i < logicalItemCount; i++) {
            const pair = (targetPair || (Math.random() > 0.5 ? 'bd' : 'pq')).toLowerCase().padEnd(2, 'd').substring(0, 2);
            const distractorPool = getDistractorPool(pair[0]);

            const matrix = Array.from({ length: rows }, () =>
                Array.from({ length: cols }, () => distractorPool[getRandomInt(0, distractorPool.length - 1)])
            );

            // HEDEF YERLEŞTİRME: targetFrequency ayarına göre doluluk oranı
            const countToPlace = Math.max(1, Math.floor((rows * cols) * targetDensity));

            for (let k = 0; k < countToPlace; k++) {
                const r = getRandomInt(0, rows - 1);
                const c = getRandomInt(0, cols - 2); 
                matrix[r][c] = pair[0];
                matrix[r][c + 1] = pair[1];
            }

            grids.push({
                grid: matrix.map(row => row.map(cell => letterCase === 'upper' ? cell.toLocaleUpperCase('tr') : cell)),
                targetPair: letterCase === 'upper' ? pair.toLocaleUpperCase('tr') : pair
            });
        }
        
        pages.push({
            title: "🔍 Harf İkilisi Dedektifi: Ultra Pro",
            instruction: "Aşağıdaki yoğun harf havuzunu dikkatle tara. Hedef ikiliyi (yan yana gelmiş hallerini) bul ve daire içine al. Unutma, harfler birbirine çok benziyor!",
            pedagogicalNote: 'Harf ikilisi taraması; görsel dikkat, ayırt etme ve ketleme becerisini güçlendirir.',
            grids,
            settings: {
                gridSize: Math.max(rows, cols),
                gridRows: rows,
                gridCols: cols,
                itemCount: logicalItemCount,
                difficulty: difficulty,
                letterCase,
                targetFrequency,
                distractorStrategy,
                ultraCompact: true,
                clinicalFocus: 'Visual Scanning & Interference Control'
            },
        } as unknown as FindLetterPairData);
    }
    return pages;
};


// ... (Other functions generateOfflineFamilyRelations, generateOfflineFamilyLogicTest, generateOfflineSyllableWordBuilder remain unchanged) ...
export const generateOfflineFamilyRelations = async (options: GeneratorOptions): Promise<FamilyRelationsData[]> => {
    const cp = (options.customParams || {}) as Record<string, unknown>;
    const leg = (options.customSettings || {}) as Record<string, unknown>;
    const read = <T,>(key: string, fallback: T): T =>
        (cp[key] !== undefined ? cp[key] : (leg[key] !== undefined ? leg[key] : ((options as Record<string, unknown>)[key] !== undefined ? (options as Record<string, unknown>)[key] : fallback))) as T;
    const worksheetCount = Number(read('worksheetCount', options.worksheetCount ?? 1)) || 1;
    const difficulty = String(read('difficulty', options.difficulty || 'Orta'));
    const itemCount = Number(read('itemCount', 8)) || 8;
    const variant = String(read('variant', 'categorize'));
    const showImage = read<boolean>('showImage', true) !== false;
    const pages: FamilyRelationsData[] = [];

    for (let p = 0; p < worksheetCount; p++) {
        let pool = [...FAMILY_POOL_BASIC];
        if (difficulty !== 'Başlangıç' && difficulty !== 'Kolay') pool = [...pool, ...FAMILY_POOL_EXTENDED];

        const selection = shuffle(pool).slice(0, itemCount);
        const momRelatives = variant === 'categorize' ? selection.filter(s => s.side === 'mom').map(s => s.label) : [];
        const dadRelatives = variant === 'categorize' ? selection.filter(s => s.side === 'dad').map(s => s.label) : [];

        const instruction = variant === 'matching'
            ? 'Aşağıdaki tanımları doğru akrabalık isimleri ile eşleştirin.'
            : variant === 'writing'
            ? 'Aşağıdaki tanımlara uygun akrabalık isimlerini noktalı alanlara kendiniz yazın.'
            : 'Aşağıdaki tanımları doğru akrabalık isimleri ile eşleştirin ve anne/baba tarafı olarak gruplandırın.';

        pages.push({
            title: "Akrabalık İlişkileri Atölyesi",
            instruction,
            pedagogicalNote: 'Akrabalık ilişkileri; sözcük dağarcığı ve aile yapısını anlamlandırma becerisini güçlendirir.',
            pairs: selection.map(s => ({
                definition: s.definition,
                label: variant === 'writing' ? '' : s.label,
                side: s.side as 'mom' | 'dad' | 'both' | 'none'
            })),
            momRelatives,
            dadRelatives,
            difficulty,
            variant: variant as 'categorize' | 'matching' | 'writing',
            showImage,
            settings: { variant, showImage, difficulty, itemCount },
        });
    }
    return pages;
};

export const generateOfflineFamilyLogicTest = async (options: GeneratorOptions): Promise<FamilyLogicTestData[]> => {
    const { worksheetCount = 1, difficulty = 'Orta', itemCount = 8, variant = 'extended' } = options;
    const customParams = (options.customParams || {}) as Record<string, unknown>;
    const shuffleStatements = options.shuffleStatements !== false && customParams.shuffleStatements !== false;
    const pages: FamilyLogicTestData[] = [];

    const basicStatements = [
        { text: "Annemin annesi benim anneannem olur.", isTrue: true },
        { text: "Babamın babası benim dedem olur.", isTrue: true },
        { text: "Babamın erkek kardeşi benim amcam olur.", isTrue: true },
        { text: "Annemin kız kardeşi benim halam olur.", isTrue: false },
        { text: "Babamın annesi benim babaannem olur.", isTrue: true },
        { text: "Annemin erkek kardeşi benim amcam olur.", isTrue: false }
    ];

    const extendedStatements = [
        ...basicStatements,
        { text: "Amcamın oğlu benim kuzenim olur.", isTrue: true },
        { text: "Teyzemin annesi benim anneannem olur.", isTrue: true },
        { text: "Dayımın babası benim dedem olur.", isTrue: true },
        { text: "Halamın kocası benim eniştem olur.", isTrue: true }
    ];

    const complexStatements = [
        ...extendedStatements,
        { text: "Annemin kız kardeşinin kızı benim kuzenim olur.", isTrue: true },
        { text: "Babamın erkek kardeşinin oğlu benim kuzenim olur.", isTrue: true },
        { text: "Kardeşimin çocuğu benim yeğenim olur.", isTrue: true },
        { text: "Dayımın kız kardeşi benim annem olur.", isTrue: false }
    ];

    const pool = variant === 'basic' ? basicStatements : variant === 'complex' ? complexStatements : extendedStatements;
    const resolvedDifficulty = difficulty || 'Orta';
    const showAnswerKey = Boolean(options.showAnswerKey ?? customParams.showAnswerKey ?? (options.customSettings as Record<string, unknown> | undefined)?.showAnswerKey);

    for (let p = 0; p < worksheetCount; p++) {
        pages.push({
            title: "Akrabalık Mantık Testi",
            instruction: "Aşağıdaki cümleleri okuyun. Doğru olanlar için (D), yanlış olanlar için (Y) kutusunu işaretleyin.",
            statements: (shuffleStatements ? shuffle(pool) : pool).slice(0, itemCount),
            difficulty: resolvedDifficulty,
            showAnswerKey,
            pedagogicalNote: 'Akrabalık mantık testi; aile yapısı ve mantıksal çıkarım becerisini güçlendirir.',
        });
    }
    return pages;
};

export const generateOfflineSyllableWordBuilder = async (options: GeneratorOptions): Promise<SyllableWordBuilderData[]> => {
    const { worksheetCount = 1, difficulty = 'Orta', itemCount = 6, topic = 'animals', syllableRange = '2-3' } = options;
    
    // Premium Kelime Havuzu (Konu ve Hece Yoğunluğuna Göre)
    const WORD_POOLS = {
        animals: [
            { word: "KEDİ", syllables: ["KE", "Dİ"], img: "cute cat" },
            { word: "KÖPEK", syllables: ["KÖ", "PEK"], img: "friendly dog" },
            { word: "KUŞ", syllables: ["KUŞ"], img: "colorful bird" },
            { word: "TAVUK", syllables: ["TA", "VUK"], img: "chicken" },
            { word: "KOYUN", syllables: ["KO", "YUN"], img: "sheep" },
            { word: "İNEK", syllables: ["İ", "NEK"], img: "cow" },
            { word: "AT", syllables: ["AT"], img: "horse" },
            { word: "FİL", syllables: ["FİL"], img: "elephant" }
        ],
        fruits: [
            { word: "ELMA", syllables: ["EL", "MA"], img: "red apple" },
            { word: "ARMUT", syllables: ["AR", "MUT"], img: "pear" },
            { word: "KİRAZ", syllables: ["Kİ", "RAZ"], img: "cherries" },
            { word: "ÇİLEK", syllables: ["Çİ", "LEK"], img: "strawberry" },
            { word: "PORTAKAL", syllables: ["POR", "TA", "KAL"], img: "orange" },
            { word: "MUZ", syllables: ["MUZ"], img: "banana" },
            { word: "ÜZÜM", syllables: ["Ü", "ZÜM"], img: "grapes" },
            { word: "KAVUN", syllables: ["KA", "VUN"], img: "melon" }
        ],
        school: [
            { word: "KİTAP", syllables: ["Kİ", "TAP"], img: "book" },
            { word: "KALEM", syllables: ["KA", "LEM"], img: "pencil" },
            { word: "MASA", syllables: ["MA", "SA"], img: "school desk" },
            { word: "SINIF", syllables: ["Sİ", "NİF"], img: "classroom" },
            { word: "DEFTAR", syllables: ["DEF", "TAR"], img: "notebook" },
            { word: "BOYA", syllables: ["BO", "YA"], img: "crayons" },
            { word: "OKUL", syllables: ["O", "KUL"], img: "school building" },
            { word: "ÖĞRETMEN", syllables: ["ÖĞ", "RET", "MEN"], img: "teacher" }
        ],
        nature: [
            { word: "GÜNEŞ", syllables: ["GÜ", "NEŞ"], img: "sun" },
            { word: "YILDIZ", syllables: ["YIL", "DIZ"], img: "star" },
            { word: "AY", syllables: ["AY"], img: "moon" },
            { word: "ÇİÇEK", syllables: ["Çİ", "ÇEK"], img: "flower" },
            { word: "AĞAÇ", syllables: ["A", "ĞAÇ"], img: "tree" },
            { word: "DENİZ", syllables: ["DE", "NİZ"], img: "sea" },
            { word: "DAĞ", syllables: ["DAĞ"], img: "mountain" },
            { word: "YAĞMUR", syllables: ["YAĞ", "MUR"], img: "rain" }
        ]
    };

    const customParams = (options.customParams || {}) as Record<string, unknown>;
    const [minSyl, maxSyl] = syllableRange.split('-').map(Number);
    const selectedPool = WORD_POOLS[topic as keyof typeof WORD_POOLS] || WORD_POOLS.animals;
    
    // Hece sayısına göre filtrele (boş kalırsa havuza geri dön)
    const filteredWords = selectedPool.filter(w => w.syllables.length >= minSyl && w.syllables.length <= maxSyl);
    const effectivePool = filteredWords.length > 0 ? filteredWords : selectedPool;
    if (filteredWords.length > 0 && filteredWords.length < 4) effectivePool.push(...selectedPool.filter(w => !filteredWords.includes(w)));
    
    // Dolu dolu A4 için kelime sayısı
    const finalItemCount = itemCount || (difficulty === 'Zor' ? 8 : difficulty === 'Orta' ? 6 : 4);
    const showAnswerKey = Boolean(options.showAnswerKey ?? customParams.showAnswerKey ?? (options.customSettings as Record<string, unknown> | undefined)?.showAnswerKey);
    
    return Array.from({ length: worksheetCount || 1 }, () => {
        const selectedWords = getRandomItems(effectivePool, finalItemCount);
        const syllableBank = shuffle(selectedWords.flatMap(w => w.syllables));
        
        return {
            title: "Hece Dedektifi: Premium Pro",
            instruction: "Hece havuzundaki harf gruplarını birleştirerek görsellere uygun kelimeleri oluştur. Her kelime için doğru heceleri yerleştir.",
            words: selectedWords.map((w, i) => ({ 
                id: i, 
                targetWord: w.word, 
                syllables: w.syllables, 
                imagePrompt: w.img 
            })),
            syllableBank,
            settings: {
                aestheticMode: 'ultra-compact',
                pageFormat: 'A4',
                margins: { top: 15, bottom: 15, left: 12, right: 12 },
                difficulty,
                topic,
                syllableRange,
                itemCount: finalItemCount
            },
            showAnswerKey,
            pedagogicalNote: 'Hece dedektifi; hece bölme ve kelime oluşturma becerisini güçlendirir.',
        };
    });
};
