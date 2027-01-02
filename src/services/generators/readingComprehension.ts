
import { generateWithSchema } from '../geminiClient.js';
import { GeneratorOptions, StoryData, ReadingStroopData, SynonymAntonymMatchData, ReadingSudokuData } from '../../types.js';

const _PEDAGOGICAL_PROMPT = `
[ROL: KIDEMLİ ÖZEL EĞİTİM UZMANI & PSİKOMETRİST]
Amaç: Disleksik çocuklarda dürtü kontrolü, odaklanma ve sözel enterferans (karışma) direncini artırmak.
Tasarım: Sözel Stroop Testi (Verbal Stroop) bir A4 sayfasını dolduracak yoğunlukta olmalıdır.
`;

export const generateReadingSudokuFromAI = async (options: GeneratorOptions): Promise<ReadingSudokuData[]> => {
    const { difficulty, _worksheetCount, variant = 'letters', gridSize = 4 } = options as Record<string, unknown>;

    const variantDesc = {
        'letters': 'Dislekside sık karıştırılan harf çiftleri (b-d, p-q, m-n vb.) veya sesli harfler.',
        'words': 'Aynı temaya ait (uzay, meyveler, duygular) kısa ve somut kelimeler.',
        'visuals': 'Semboller veya piktogramlar (yıldız, kare, üçgen vb.)',
        'numbers': 'Sayısal veriler.'
    }[variant as unknown as string] || 'Harfler';

    const prompt = `
    [ROL: UZMAN ÖZEL EĞİTİM MATERYALİ TASARIMCISI]
    GÖREV: "${difficulty}" zorluk seviyesinde, ${gridSize}x${gridSize} boyutunda bir "Dil Sudokusu" üret.
    TEMA/VARYANT: ${variantDesc}
    
    KRİTİK KURALLAR (MUTLAKA UYULMALI):
    1. Sudoku kuralları: Her öğe her satırda, sütunda ve ${gridSize === 4 ? '2x2' : gridSize === 6 ? '2x3' : '3x3'} blokta TAM OLARAK BİR KEZ bulunmalıdır.
    2. 'grid' alanı: Başlangıç ızgarası - çözülebilir, TEK BİR ÇÖZÜMÜ OLAN bir sudoku olmalı. Boş hücreler null.
    3. 'solution' alanı: Sudokunun EKSİKSİZ, DOĞRU çözümü (tüm hücreler dolu).
    4. 'grid' + 'solution' TUTARLI OLMALI: Solution'daki dolu hücreler, grid'deki dolu hücrelerle AYNI değerde olmalı.
    5. 'symbols' listesi: Kullanılan tüm öğeler (harf/kelime/görsel).
    6. Zorluk: Başlangıç=%35 boş, Orta=%50 boş, Zor=%65 boş - HER ZAMAN TEK ÇÖZÜMLÜ OLMALI.
    7. Disleksi Dostu: Yazı tipi 'OpenDyslexic' veya 'Lexend'.
    
    Öğrenci Profili: ${options.studentContext?.diagnosis?.join(', ') || 'Disleksi Riski'}.
    
    ÇIKTI: JSON formatında bir dizi.
    `;

    const         schema = {
        type: 'ARRAY',
        description: 'Dil Sudokusu sayfaları',
        items: {
            type: 'OBJECT',
            properties: {
                title: { type: 'STRING', description: 'Etkinlik başlığı' },
                instruction: { type: 'STRING', description: 'Öğrenci yönergesi' },
                grid: { type: 'ARRAY', items: { type: 'ARRAY', items: { type: 'STRING', nullable: true } }, description: 'Başlangıç ızgarası (null=boş)' },
                solution: { type: 'ARRAY', items: { type: 'ARRAY', items: { type: 'STRING' } }, description: 'Tamamlanmış çözüm ızgarası' },
                symbols: {
                    type: 'ARRAY',
                    description: 'Kullanılan sembol/harf listesi',
                    items: {
                        type: 'OBJECT',
                        properties: {
                            value: { type: 'STRING', description: 'Sembol değeri' },
                            label: { type: 'STRING', description: 'Görünen etiket' },
                            imagePrompt: { type: 'STRING', description: 'Görsel prompt (İngilizce)' }
                        },
                        required: ['value']
                    }
                }
            },
            required: ['title', 'grid', 'solution', 'symbols', 'instruction']
        }
    };

    const rawResult = await generateWithSchema(prompt, schema);
    let result: unknown[] = Array.isArray(rawResult) ? rawResult : (((rawResult as Record<string, unknown>)?.items as unknown[]) || ((rawResult as Record<string, unknown>)?.data as unknown[]) || [rawResult]);
    if (!Array.isArray(result)) result = [result];

    const cp = (options.customParams || {}) as Record<string, unknown>;
    const leg = (options.customSettings || {}) as Record<string, unknown>;
    const showAnswerKey = Boolean(options.showAnswerKey ?? cp.showAnswerKey ?? leg.showAnswerKey);
    const fontFamily = String(options.fontFamily ?? cp.fontFamily ?? leg.fontFamily ?? 'OpenDyslexic');
    const resolvedVariant = String(cp.variant ?? leg.variant ?? variant);
    const resolvedGridSize = Number(cp.gridSize ?? leg.gridSize ?? gridSize) || 4;

    return result.filter(p => p && typeof p === 'object').map((p: unknown) => ({
        ...(p as Record<string, unknown>),
        showAnswerKey,
        settings: {
            size: resolvedGridSize,
            variant: resolvedVariant,
            fontFamily,
            showAnswerKey,
        }
    })) as unknown as ReadingSudokuData[];
};

export const generateSynonymAntonymMatchFromAI = async (options: GeneratorOptions): Promise<SynonymAntonymMatchData[]> => {
    const { difficulty, _worksheetCount, variant = 'mixed', itemCount = 6 } = options as Record<string, unknown>;
    const cp = (options.customParams || {}) as Record<string, unknown>;
    const leg = (options.customSettings || {}) as Record<string, unknown>;
    const includeSentences = options.includeSentences !== false && cp.includeSentences !== false && leg.includeSentences !== false;
    const showAnswerKey = Boolean(options.showAnswerKey ?? cp.showAnswerKey ?? leg.showAnswerKey);
    const resolvedVariant = String(cp.variant ?? leg.variant ?? variant);
    const resolvedCount = Number(cp.itemCount ?? leg.itemCount ?? itemCount) || 6;

    const modeDesc = variant === 'synonym' ? 'Sadece Eş Anlamlılar' : variant === 'antonym' ? 'Sadece Zıt Anlamlılar' : 'Eş ve Zıt Anlamlı Karışık';

    const prompt = `
    [ROL: UZMAN EĞİTİM MATERYALİ TASARIMCISI]
    GÖREV: "${difficulty}" seviyesinde, disleksi dostu bir "Eş ve Zıt Anlamlı Kelime Bulmacası" oluştur.
    MOD: ${modeDesc}
    ADET: ${resolvedCount} çift kelime ve ${includeSentences ? Math.min(4, resolvedCount) : 0} adet bağlamsal cümle.

    KURALLAR:
    1. Kelimeler somut ve disleksik bireylerin kelime dağarcığını geliştirecek nitelikte seçilmeli.
    2. "pairs" listesi: Bir kaynak kelime ve onun hedef (eş veya zıt) anlamlısını içermeli.
    3. GÖRSEL KULLANMA: Bu etkinlik sadece metin tabanlıdır, kesinlikle görsel/imagePrompt üretme.
    4. "sentences" listesi: ${includeSentences ? 'Kelimenin cümle içindeki kullanımını ve parantez içinde bizden ne istendiğini belirt.' : 'Boş dizi ([]) döndür; bağlam cümlesi üretme.'}
    5. Cevap anahtarı: ${showAnswerKey ? '"answerKey" alanına çiftlerin doğru cevaplarını ekle.' : 'Cevap anahtarı üretme.'}

    ÇIKTI: JSON.
    `;

    const     schema = {
        type: 'ARRAY',
        description: 'Eş/Zıt anlam bulmaca sayfaları',
        items: {
            type: 'OBJECT',
            properties: {
                title: { type: 'STRING', description: 'Etkinlik başlığı' },
                instruction: { type: 'STRING', description: 'Öğrenci yönergesi' },
                mode: { type: 'STRING', description: 'synonym|antonym|mixed' },
                pairs: {
                    type: 'ARRAY',
                    description: 'Kelime çiftleri',
                    items: {
                        type: 'OBJECT',
                        properties: {
                            source: { type: 'STRING', description: 'Kaynak kelime' },
                            target: { type: 'STRING', description: 'Eş/Zıt anlamlısı' },
                            type: { type: 'STRING', description: 'synonym veya antonym' }
                        },
                        required: ['source', 'target', 'type']
                    }
                },
                sentences: {
                    type: 'ARRAY',
                    description: 'Bağlam cümleleri',
                    items: {
                        type: 'OBJECT',
                        properties: {
                            text: { type: 'STRING', description: 'Cümle metni' },
                            word: { type: 'STRING', description: 'Hedef kelime' },
                            target: { type: 'STRING', description: 'İstenen cevap' },
                            type: { type: 'STRING', description: 'synonym veya antonym' }
                        },
                        required: ['text', 'word', 'target', 'type']
                    }
                }
            },
            required: ['title', 'instruction', 'pairs', 'sentences']
        }
    };

    const rawResult = await generateWithSchema(prompt, schema);
    const pages = (Array.isArray(rawResult) ? rawResult : [rawResult]).filter(
      (p): p is Record<string, unknown> => Boolean(p) && typeof p === 'object'
    );
    return pages.map((p) => ({
      ...p,
      mode: String(p.mode ?? resolvedVariant),
      sentences: includeSentences ? (Array.isArray(p.sentences) ? p.sentences : []) : [],
      showAnswerKey,
      settings: { difficulty: String(difficulty ?? 'Orta'), itemCount: resolvedCount, variant: resolvedVariant, includeSentences },
    })) as unknown as SynonymAntonymMatchData[];
};

export const generateReadingStroopFromAI = async (options: GeneratorOptions): Promise<ReadingStroopData[]> => {
    const { difficulty, worksheetCount, itemCount = 40, variant } = options as Record<string, unknown>;

    const wordTypeMap: Record<string, string> = {
        'colors': 'Temel Renk Adları (Mavi, Kırmızı, Yeşil vb.)',
        'semantic': 'Renk çağrıştıran doğa nesneleri (Limon, Deniz, Çilek, Gece vb.)',
        'confusing': 'Birbirine benzeyen çeldirici kelimeler (Mavi-Mani, Sarı-Sarı, Kara-Kasa vb.)',
        'shapes': 'Geometrik Şekil İsimleri (Kare, Üçgen, Daire, Yıldız vb.)',
        'animals': 'Hayvan İsimleri (Aslan, Kedi, Köpek, Fil vb.)',
        'verbs': 'Kısa Emir Fiilleri (Bak, Gör, Koş, Dur, Al vb.)',
        'mirror_chars': 'Ayna harflerle başlayan kelimeler (Balık, Dalga, Polat, Oluk vb. - b,d,p,q odaklı)'
    };

    const selectedWordType = wordTypeMap[(variant as string) || 'colors'];

    const prompt = `
    "${difficulty}" seviyesinde Sözel Stroop Testi üret.
    Kelimeler: ${selectedWordType} olsun.
    Adet: Sayfa başına ${itemCount} kelime.
    
    KURALLAR:
    1. Kelime ile yazıldığı renk ÇELİŞMELİDİR (Örn: "Limon" kelimesi Mavi renkle yazılmalı).
    2. Kelime ve Renk kombinasyonlarını rastgele ve dengeli dağıt.
    3. Disleksi dostu font ve yerleşim planla.
    4. Renk kodlarını (hex veya css name) çeşitlendir.
    
    ${worksheetCount} adet sayfa üret.
    `;

    const     schema = {
        type: 'ARRAY',
        description: 'Stroop test sayfaları',
        items: {
            type: 'OBJECT',
            properties: {
                title: { type: 'STRING', description: 'Etkinlik başlığı' },
                instruction: { type: 'STRING', description: 'Öğrenci yönergesi' },
                grid: {
                    type: 'ARRAY',
                    description: 'Kelime-renk eşleşmeleri',
                    items: {
                        type: 'OBJECT',
                        properties: {
                            text: { type: 'STRING', description: 'Yazılacak kelime' },
                            color: { type: 'STRING', description: 'Kelimenin rengi (çelişen)' }
                        },
                        required: ['text', 'color']
                    }
                }
            },
            required: ['title', 'grid', 'instruction']
        }
    };

    const rawResult = await generateWithSchema(prompt, schema);
    let result: unknown[] = Array.isArray(rawResult) ? rawResult : (((rawResult as Record<string, unknown>)?.items as unknown[]) || ((rawResult as Record<string, unknown>)?.data as unknown[]) || [rawResult]);
    if (!Array.isArray(result)) result = [result];

    const cp = (options.customParams || {}) as Record<string, unknown>;
    const leg = (options.customSettings || {}) as Record<string, unknown>;
    const showAnswerKey = Boolean(options.showAnswerKey ?? cp.showAnswerKey ?? leg.showAnswerKey);
    const resolvedVariant = String(cp.variant ?? leg.variant ?? variant ?? options.variant ?? 'colors');
    const resolvedItemCount = Number(cp.itemCount ?? leg.itemCount ?? itemCount) || 40;

    return result.filter(p => p && typeof p === 'object').map((p: unknown) => ({
        ...(p as Record<string, unknown>),
        showAnswerKey,
        settings: {
            cols: options.gridSize || 4,
            fontSize: difficulty === 'Başlangıç' ? 28 : (difficulty === 'Orta' ? 22 : 18),
            wordType: resolvedVariant,
            itemCount: resolvedItemCount,
            showAnswerKey,
        },
        evaluationBox: true
    })) as unknown as ReadingStroopData[];
};

export const generateStoryComprehensionFromAI = async (options: GeneratorOptions): Promise<StoryData[]> => {
    const opts = options as unknown as Record<string, unknown>;
    const { topic, difficulty, worksheetCount } = opts;
    const genre = (opts.genre as string) || 'macera';
    const tone = (opts.tone as string) || 'neşeli';
    const include5N1K = (opts.include5N1K as boolean) ?? true;
    const focusVocabulary = (opts.focusVocabulary as boolean) ?? true;
    const includeCreativeTask = (opts.includeCreativeTask as boolean) ?? true;

    // UNIQUE CONTENT GENERATION
    const generationSeed = Date.now() + Math.random();

    const constraints = difficulty === 'Başlangıç'
        ? '50-80 kelime. Basit cümleler. Somut olaylar.'
        : difficulty === 'Orta'
            ? '100-150 kelime. Diyalog içerebilir. Günlük maceralar.'
            : '200+ kelime. Betimlemeler, sebep-sonuç ilişkileri.';

    const prompt = `
    "${topic}" konusunda, "${genre}" türünde, "${tone}" tonunda, ${difficulty} seviyesinde (${constraints}) özgün bir hikaye yaz.
    
    ⚠️ KRİTİK: HER ÜRETİMDE TAMAMEN FARKLI HİKAYE!
    - Rastgelelik tohumu: ${generationSeed}
    - Asla aynı hikaye, aynı karakterler, aynı olayları tekrar etme
    - Her üretimde yeni kelimeler, yeni sorular, yeni görevler
    
    EKSTRA GÖREVLER (JSON ÇIKTISINDA ZORUNLU):
    ${focusVocabulary ? `1. **vocabulary:** Hikayeden ${difficulty === 'Başlangıç' ? '3' : '4'} adet "öğrenilmesi gereken" veya "zor" kelime seç ve kısa, child-friendly tanımlarını yaz.` : '1. **vocabulary:** Boş dizi ([]) döndür.'}
    ${includeCreativeTask ? `2. **creativeTask:** Öğrencinin hikayeyle ilgili yapabileceği bir çizim veya kısa yazma görevi ver.` : '2. **creativeTask:** Boş string ("") döndür.'}
    3. **questions:** 
       - 2 adet Çoktan Seçmeli (4 şıklı).
       - 1 adet Doğru/Yanlış.
       - 1 adet Açık Uçlu (Yorum/Çıkarım).
    ${include5N1K ? `4. **fiveW1H:** Hikayeye dayalı 5N1K soruları üret. Her biri: { type: 'kim' | 'ne' | 'nerede' | 'ne zaman' | 'neden' | 'nasıl', question: 'Soru?', answer: 'Kısa cevap' } — 6 farklı tipten 6 soru olmalı.` : ''}
    
    GÖRSEL PROMPT: Hikayenin en can alıcı sahnesini betimleyen, çocuklar için uygun, renkli, "storybook illustration" tarzında İngilizce bir prompt yaz.
    
    ${worksheetCount} adet üret.
    `;

    const     singleSchema = {
        type: 'OBJECT',
        properties: {
            title: { type: 'STRING', description: 'Hikaye başlığı' },
            story: { type: 'STRING', description: 'Hikaye metni' },
            imagePrompt: { type: 'STRING', description: 'Sahne görseli promptu (İngilizce)' },
            mainIdea: { type: 'STRING', description: 'Ana fikir özeti' },
            characters: { type: 'ARRAY', items: { type: 'STRING' }, description: 'Karakter listesi' },
            setting: { type: 'STRING', description: 'Hikaye mekanı/zamanı' },
            vocabulary: {
                type: 'ARRAY',
                description: 'Öğrenilmesi gereken kelimeler',
                items: {
                    type: 'OBJECT',
                    properties: {
                        word: { type: 'STRING', description: 'Hedef kelime' },
                        definition: { type: 'STRING', description: 'Çocuk dostu tanım' }
                    },
                    required: ['word', 'definition']
                }
            },
            creativeTask: { type: 'STRING', description: 'Yaratıcı görev yönergesi' },
            fiveW1H: {
                type: 'ARRAY',
                nullable: true,
                description: '5N1K soruları (Ne, Nerede, Ne Zaman, Kim, Neden, Nasıl)',
                items: {
                    type: 'OBJECT',
                    properties: {
                        type: { type: 'STRING', description: '5N1K tipi (kim, ne, nerede, ne zaman, neden, nasıl)' },
                        question: { type: 'STRING', description: 'Soru metni' },
                        answer: { type: 'STRING', description: 'Kısa cevap' }
                    },
                    required: ['type', 'question', 'answer']
                }
            },
            questions: {
                type: 'ARRAY',
                description: 'Okuduğunu anlama soruları',
                items: {
                    type: 'OBJECT',
                    properties: {
                        type: { type: 'STRING', enum: ['multiple-choice', 'true-false', 'open-ended'], description: 'Soru türü' },
                        question: { type: 'STRING', description: 'Soru metni' },
                        options: { type: 'ARRAY', items: { type: 'STRING' }, nullable: true, description: 'Çoktan seçmeli şıklar' },
                        answer: { type: 'STRING', description: 'Doğru cevap' },
                        isTrue: { type: 'BOOLEAN', nullable: true, description: 'Doğru/Yanlış sorusu için' }
                    },
                    required: ['type', 'question', 'answer']
                }
            }
        },
        required: ['title', 'story', 'imagePrompt', 'mainIdea', 'characters', 'setting', 'questions', 'vocabulary', 'creativeTask']
    };

    const schema = { type: 'ARRAY', description: 'Hikaye sayfaları', items: singleSchema };

    return generateWithSchema(prompt, schema) as unknown as Promise<StoryData[]>;
};

// generateMissingPartsFromAI yeni dosyasına taşındı.

export const generateStoryCreationPromptFromAI = async (_o: GeneratorOptions) => [] as unknown as never[];
export const generateWordsInStoryFromAI = async (_o: GeneratorOptions) => [] as unknown as never[];
export const generateProverbSayingSortFromAI = async (_o: GeneratorOptions) => [] as unknown as never[];
export const generateProverbWordChainFromAI = async (_o: GeneratorOptions) => [] as unknown as never[];
export const generateProverbFillInTheBlankFromAI = async (_o: GeneratorOptions) => [] as unknown as never[];
export const generateProverbSearchFromAI = async (_o: GeneratorOptions) => [] as unknown as never[];
export const generateProverbSentenceFinderFromAI = async (_o: GeneratorOptions) => [] as unknown as never[];
