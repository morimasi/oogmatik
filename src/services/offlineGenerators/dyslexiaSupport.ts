
import { GeneratorOptions, CodeReadingData, AttentionToQuestionData, ReadingFlowData, LetterDiscriminationData, RapidNamingData, PhonologicalAwarenessData, MirrorLettersData, SyllableTrainData, VisualTrackingLineData, BackwardSpellingData, HandwritingPracticeData, LetterVisualMatchingData, SyllableMasterLabData, MorphologyMatrixData, ReadingPyramidData } from '../../types';
import { getRandomItems, shuffle, getRandomInt, TR_VOCAB, turkishAlphabet, COLORS, syllabifyWord, getWordsForDifficulty } from './helpers';

// COMPREHENSIVE SYLLABLE MASTER LAB (OFFLINE) - PREMIUM COMPACT MODE
export const generateOfflineSyllableMasterLab = async (options: GeneratorOptions): Promise<SyllableMasterLabData[]> => {
    const { worksheetCount = 1, difficulty = 'Orta', itemCount, topic, variant = 'split', case: letterCase, syllableRange = '2-3' } = options;
    const gridCols = (options.gridCols || 5) as number;
    const count = itemCount || (difficulty === 'Zor' ? 40 : difficulty === 'Orta' ? 35 : 30);

    const [minSyllables, maxSyllables] = syllableRange.split('-').map(Number);

    return Array.from({ length: worksheetCount ?? 1 }, () => {
        const pool = getWordsForDifficulty(difficulty || 'Orta', topic || 'karma');
        const filteredPool = pool.filter(word => {
            const sylCount = syllabifyWord(word).length;
            return sylCount >= minSyllables && sylCount <= maxSyllables;
        });

        const finalPool = [...filteredPool];
        if (finalPool.length < count) {
            Object.keys(TR_VOCAB).forEach(cat => {
                const categoryWords = TR_VOCAB[cat as keyof typeof TR_VOCAB];
                if (Array.isArray(categoryWords)) {
                    categoryWords.forEach((w: unknown) => {
                        const wordStr = typeof w === 'string' ? w : (w as { text?: string }).text;
                        if (wordStr) {
                            const sylCount = syllabifyWord(wordStr).length;
                            if (sylCount >= minSyllables && sylCount <= maxSyllables) finalPool.push(wordStr);
                        }
                    });
                }
            });
        }

        const selection = getRandomItems([...new Set(finalPool)], count);
        const completeMode = variant === 'combine' || variant === 'complete';
        const items = selection.map(word => {
            const syllables = syllabifyWord(word);
            const processedWord = letterCase === 'upper' ? word.toLocaleUpperCase('tr') : word.toLocaleLowerCase('tr');
            const processedSyllables = syllables.map(s => letterCase === 'upper' ? s.toLocaleUpperCase('tr') : s.toLocaleLowerCase('tr'));

            return {
                word: processedWord,
                syllables: processedSyllables,
                missingIndex: completeMode ? getRandomInt(0, processedSyllables.length - 1) : undefined,
                scrambledIndices: variant === 'scrambled' ? shuffle(Array.from({ length: processedSyllables.length }, (_, i) => i)) : undefined,
                syllableCount: syllables.length
            };
        });

        const title = variant === 'scrambled'
          ? "Hece Ustası • Karışık Hece"
          : variant === 'rainbow'
          ? "Hece Ustası • Gökkuşağı"
          : completeMode
          ? "Hece Ustası • Hece Tamamlama"
          : "Hece Ustası";
        const instruction = variant === 'scrambled'
          ? "Karışık heceleri doğru sırayla yerine yerleştirin ve kelimeyi oluşturun."
          : variant === 'rainbow'
          ? "Kelimeleri renkli hecelerine ayırarak satır satır okuyun ve yazın."
          : completeMode
          ? "Eksik heceyi bulup boşluğa yazarak kelimeyi tamamlayın."
          : "Kelimeleri hecelerine ayırarak okuyun ve yazın.";

        return {
            title,
            instruction,
            pedagogicalNote: 'Hece ustası; hece bölme, birleştirme ve sesbilgisel farkındalık becerisini güçlendirir.',
            mode: variant as SyllableMasterLabData['mode'],
            items,
            settings: {
                aestheticMode: 'ultra-compact',
                pageFormat: 'A4',
                margins: { top: 10, bottom: 10, left: 8, right: 8 },
                gridCols,
                difficulty: difficulty,
                variant,
                syllableRange,
                topic: topic || 'karma',
                letterCase: letterCase || 'lower',
                itemCount: count,
            }
        };
    });
};

// HARF-GÖRSEL EŞLEME (Premium)
export const generateOfflineLetterVisualMatching = async (options: GeneratorOptions): Promise<LetterVisualMatchingData[]> => {
    const cp = (options.customParams || {}) as Record<string, unknown>;
    const leg = (options.customSettings || {}) as Record<string, unknown>;
    const read = <T,>(key: string, fallback: T): T =>
        (cp[key] !== undefined ? cp[key] : (leg[key] !== undefined ? leg[key] : ((options as Record<string, unknown>)[key] !== undefined ? (options as Record<string, unknown>)[key] : fallback))) as T;
    const worksheetCount = Number(read('worksheetCount', options.worksheetCount ?? 1)) || 1;
    const itemCount = Number(read('itemCount', 0)) || undefined;
    const letterCase = String(read('case', 'upper'));
    const fontFamily = String(read('fontFamily', 'Lexend'));
    const difficulty = String(read('difficulty', 'Orta'));
    const imageStyle = String(read('imageStyle', 'colorful'));
    const columnLayout = String(read('columnLayout', '3-col'));
    const showTracing = read<boolean>('showTracing', true);
    const count = itemCount || (difficulty === 'Zor' ? 16 : 12);
    const topic = String(read('topic', 'default'));

    const defaultLetterMap: Record<string, string> = {
        'A': 'Araba', 'B': 'Balık', 'C': 'Civciv', 'Ç': 'Çilek', 'D': 'Dondurma',
        'E': 'Elma', 'F': 'Fil', 'G': 'Güneş', 'H': 'Havuç', 'I': 'Irmak',
        'İ': 'İnek', 'K': 'Kedi', 'L': 'Limon', 'M': 'Maymun', 'N': 'Nar',
        'O': 'Otobüs', 'Ö': 'Ördek', 'P': 'Portakal', 'R': 'Roket', 'S': 'Saat',
        'Ş': 'Şemsiye', 'T': 'Top', 'U': 'Uçak', 'Ü': 'Üzüm', 'V': 'Vazo',
        'Y': 'Yıldız', 'Z': 'Zürafa'
    };

    const topicMaps: Record<string, Record<string, string>> = {
        animals: { 'A': 'At', 'B': 'Balık', 'C': 'Ceylan', 'D': 'Deve', 'F': 'Fil', 'K': 'Kedi', 'M': 'Maymun', 'Z': 'Zebra' },
        fruits_veggies: { 'A': 'Armut', 'B': 'Brokoli', 'Ç': 'Çilek', 'E': 'Elma', 'K': 'Kiraz', 'M': 'Muz', 'P': 'Portakal', 'Ü': 'Üzüm' },
        default: defaultLetterMap,
    };

    const letterMap = topicMaps[topic] || defaultLetterMap;

    const colsMap: Record<string, number> = { '2-col': 2, '3-col': 3, '4-col': 4 };
    const gridCols = colsMap[columnLayout || '3-col'] || 3;

    return Array.from({ length: worksheetCount ?? 1 }, () => {
        const alphabet = Object.keys(letterMap).filter(l => l !== 'Ğ');
        const selectedLetters = getRandomItems(alphabet, count);

        const styleSuffix = imageStyle === 'bw' ? 'black and white line art' : imageStyle === 'outline' ? 'simple outline coloring page' : 'colorful';
        const pairs = selectedLetters.map(letter => ({
            letter: letterCase === 'lower' ? letter.toLocaleLowerCase('tr') : letter,
            word: letterMap[letter],
            imagePrompt: `${letterMap[letter]} simple educational vector icon, ${styleSuffix}, solid background`
        }));

        return {
            title: "Harf-Görsel Eşleme",
            instruction: "Harfleri, o harfle başlayan varlıkların görselleri ile doğru şekilde eşleştirin.",
            pedagogicalNote: 'Harf-görsel eşleme; harf-ses ilişkisi ve görsel bellek becerisini güçlendirir.',
            pairs,
            settings: {
                fontFamily: fontFamily || 'Lexend',
                letterCase: (letterCase === 'lower' ? 'lower' : 'upper') as 'upper' | 'lower',
                showTracing: showTracing !== false,
                gridCols,
                imageStyle,
                columnLayout,
                itemCount: pairs.length,
            }
        } as LetterVisualMatchingData;
    });
};


// AYNA HARFLER (Mirror Letters)
export const generateOfflineMirrorLetters = async (options: GeneratorOptions): Promise<MirrorLettersData[]> => {
    const { worksheetCount } = options;
    const pairs = [['b', 'd'], ['p', 'q'], ['m', 'n'], ['u', 'n']];

    return Array.from({ length: worksheetCount || 1 }, () => {
        const targetPair = getRandomItems(pairs, 1)[0];
        const rows = Array.from({ length: 10 }, () => ({
            items: Array.from({ length: 6 }, () => ({
                letter: targetPair[getRandomInt(0, 1)],
                rotation: Math.random() > 0.8 ? [90, 180, 270][getRandomInt(0, 2)] : 0,
                isMirrored: Math.random() > 0.8
            }))
        }));

        return {
            title: "Ayna Harfler (Görsel Ayırt Etme)",
            instruction: `Birbirine benzeyen "${targetPair[0]}" ve "${targetPair[1]}" harflerini ayırt et.`,
            targetPair: targetPair.join('/'),
            rows
        };
    });
};

// RAPİD NAMİNG (Hızlı İsimlendirme)
export const generateOfflineRapidNaming = async (options: GeneratorOptions): Promise<RapidNamingData[]> => {
    const { worksheetCount } = options;
    const items = ['🍎', '🚗', '⭐', '🏠', '🐱', '⚽', '🔔', '🔑'];

    return Array.from({ length: worksheetCount || 1 }, () => {
        const grid = Array.from({ length: 5 }, () => ({
            items: Array.from({ length: 8 }, () => ({
                type: 'object',
                value: items[getRandomInt(0, items.length - 1)]
            }))
        }));

        return {
            title: "Hızlı İsimlendirme (RAN)",
            instruction: "Gördüğün nesneleri en hızlı şekilde, soldan sağa doğru sesli olarak oku.",
            type: 'object',
            grid
        };
    });
};

// HARF ELEME (Letter Discrimination)
export const generateOfflineLetterDiscrimination = async (options: GeneratorOptions): Promise<LetterDiscriminationData[]> => {
    const { worksheetCount } = options;
    const targets = ['b', 'd', 'p'];

    return Array.from({ length: worksheetCount || 1 }, () => {
        const rows = Array.from({ length: 15 }, () => ({
            letters: Array.from({ length: 30 }, () => Math.random() > 0.2 ? 'o' : targets[getRandomInt(0, targets.length - 1)])
        }));

        return {
            title: "Harf Ayırt Etme Testi",
            instruction: `Satırlar içindeki "${targets.join(', ')}" harflerini bul ve üzerini çiz.`,
            targetLetters: targets,
            rows
        };
    });
};

// MORPHOLOGY MATRIX (Morfolojik Kelime İnşaatı)
export const generateOfflineMorphologyMatrix = async (options: GeneratorOptions): Promise<MorphologyMatrixData[]> => {
    const cp = (options.customParams || {}) as Record<string, unknown>;
    const leg = (options.customSettings || {}) as Record<string, unknown>;
    const read = <T,>(key: string, fallback: T): T =>
        (cp[key] !== undefined ? cp[key] : (leg[key] !== undefined ? leg[key] : ((options as Record<string, unknown>)[key] !== undefined ? (options as Record<string, unknown>)[key] : fallback))) as T;
    const worksheetCount = Number(read('worksheetCount', options.worksheetCount ?? 1)) || 1;
    const difficulty = String(read('difficulty', options.difficulty || 'Orta'));
    const itemCount = Number(read('itemCount', 0)) || 0;
    const topic = String(read('topic', 'isimler'));
    const showSuffixBuilding = read<boolean>('showSuffixBuilding', true) !== false;
    const layout = String(read('layout', 'grid_2x1'));
    const rawAffixTypes = read<unknown>('selectedAffixTypes', ['çekim']);
    const selectedAffixTypes = Array.isArray(rawAffixTypes) ? rawAffixTypes.map(String) : ['çekim'];
    const count = itemCount || (difficulty === 'Zor' ? 12 : difficulty === 'Orta' ? 10 : 8);

    // Seviyeye Göre Veri Setleri
    const DATA_SETS = {
        'Başlangıç': [ // Bileşik Kelimeler
            { root: "Hanım", suffixes: ["eli", "ağacı", "kuşu"], hint: "Bir çiçek adı" },
            { root: "Kuş", suffixes: ["burnu", "evi", "yemi"], hint: "Bir çay bitkisi" },
            { root: "Aslan", suffixes: ["ağzı", "pençesi", "yelesi"], hint: "Bir çiçek adı" },
            { root: "Ateş", suffixes: ["böceği", "topu", "suyu"], hint: "Işık saçan böcek" },
            { root: "Gök", suffixes: ["kuşağı", "yüzü", "gürültüsü"], hint: "Renkli doğa olayı" },
            { root: "Buz", suffixes: ["dolabı", "dağı", "kıran"], hint: "Beyaz eşya" },
            { root: "Bilgi", suffixes: ["sayar", "işlem", "küpü"], hint: "Teknolojik cihaz" },
            { root: "Ayak", suffixes: ["kabı", "topu", "izi"], hint: "Giyilen eşya" }
        ],
        'Orta': [ // Basit Çekim Ekleri
            { root: "Kitap", suffixes: ["lar", "ler", "da"], hint: "Çoğul hali" },
            { root: "Okul", suffixes: ["da", "dan", "a"], hint: "Bulunma hali" },
            { root: "Kalem", suffixes: ["im", "in", "i"], hint: "Benim kalemim" },
            { root: "Ev", suffixes: ["de", "den", "e"], hint: "Ayrılma hali" },
            { root: "Çocuk", suffixes: ["lar", "u", "a"], hint: "Çoğul hali" },
            { root: "Ağaç", suffixes: ["ta", "tan", "a"], hint: "Bulunma hali (sertleşme)" },
            { root: "Yol", suffixes: ["cular", "da", "a"], hint: "Yolculuk edenler" },
            { root: "Göz", suffixes: ["ler", "ü", "e"], hint: "Çoğul hali" }
        ],
        'Zor': [ // Yapım Ekleri
            { root: "Göz", suffixes: ["lük", "cü", "süz"], hint: "Görme aracı" },
            { root: "Simit", suffixes: ["çi", "lik", "siz"], hint: "Simit satan kişi" },
            { root: "Yol", suffixes: ["cu", "luk", "suz"], hint: "Seyahat eden" },
            { root: "Su", suffixes: ["cu", "luk", "suz"], hint: "Susuz kalmak" },
            { root: "Şeker", suffixes: ["lik", "li", "siz"], hint: "Şeker konulan kap" },
            { root: "Tuz", suffixes: ["luk", "lu", "suz"], hint: "Yemeğe tuz atan" },
            { root: "Kalem", suffixes: ["lik", "li", "siz"], hint: "Kalem kutusu" },
            { root: "Kitap", suffixes: ["lık", "çı", "sız"], hint: "Kitap koyulan raf" }
        ],
        'Uzman': [ // Ses Olayları ve Karmaşık Türetim
            { root: "Kayıp", suffixes: ["ol", "et", "ver"], hint: "Ses düşmesi (I gider)" },
            { root: "His", suffixes: ["et", "siz", "li"], hint: "Ünsüz türemesi (SS)" },
            { root: "Renk", suffixes: ["i", "e", "den"], hint: "Ünsüz yumuşaması (G)" },
            { root: "Ağaç", suffixes: ["a", "ı", "ta"], hint: "Ünsüz yumuşaması (C)" },
            { root: "Şehir", suffixes: ["e", "i", "de"], hint: "Ses düşmesi (İ gider)" },
            { root: "Burun", suffixes: ["um", "a", "da"], hint: "Ses düşmesi (U gider)" },
            { root: "Sabır", suffixes: ["et", "lı", "sız"], hint: "Ses düşmesi (I gider)" },
            { root: "Fikir", suffixes: ["im", "e", "den"], hint: "Ses düşmesi (İ gider)" }
        ]
    };

    return Array.from({ length: worksheetCount || 1 }, () => {
        // Ek türü seçimi: çekim -> Orta, yapım -> Zor, ses_olayları -> Uzman
        const typeToSet: Record<string, string> = { 'çekim': 'Orta', 'yapım': 'Zor', 'ses_olayları': 'Uzman' };
        const requestedSets = selectedAffixTypes.map(t => typeToSet[t]).filter(Boolean);
        const fallbackKey = difficulty || 'Orta';
        const datasetKeys = requestedSets.length > 0 ? requestedSets : [fallbackKey];
        const combined: unknown[] = [];
        datasetKeys.forEach(key => {
            const ds = (DATA_SETS as Record<string, unknown[]>)[key] || (DATA_SETS as Record<string, unknown[]>)['Orta'];
            combined.push(...(ds || []));
        });
        const selectedPool = combined.length > 0 ? combined : ((DATA_SETS as Record<string, unknown[]>)[fallbackKey] || (DATA_SETS as Record<string, unknown[]>)['Orta']);

        // Eğer havuz yetersizse (kullanıcı çok istemişse), tekrarlı doldur
        const items: MorphologyMatrixData['items'] = [];
        for (let i = 0; i < count; i++) {
            const base = selectedPool[i % selectedPool.length] as { root: string; suffixes: string[]; hint?: string } & Record<string, unknown>;
            // Suffixleri karıştır
            const shuffledSuffixes = shuffle([...base.suffixes]);
            items.push({
                ...base,
                suffixes: showSuffixBuilding ? shuffledSuffixes : [],
            });
        }

        return {
            title: "Morfolojik Kelime İnşaatı (Premium)",
            instruction: showSuffixBuilding
              ? "Kök kelimeyi uygun ekle birleştir ve yeni kelimeyi yaz."
              : "Kök kelimeden türeyen yeni kelimeyi kendin bulup yaz.",
            pedagogicalNote: 'Morfolojik matris; kök-ek ilişkisi ve sözcük türetme becerisini güçlendirir.',
            items: shuffle(items),
            difficulty,
            settings: {
                aestheticMode: 'ultra-compact',
                pageFormat: 'A4',
                margins: { top: 10, bottom: 10, left: 8, right: 8 },
                layout: (layout === 'grid_2x1' ? 'grid_2x1' : 'single') as 'single' | 'grid_2x1',
                difficulty: difficulty === 'Başlangıç' ? 'beginner' : difficulty === 'Orta' ? 'intermediate' : difficulty === 'Zor' ? 'expert' : 'clinical',
                fontScale: 1,
                isProfessionalMode: true,
                showClinicalNotes: false,
                selectedAffixTypes,
                topic,
                showSuffixBuilding,
            }
        };
    });
};

// READING PYRAMID (Akıcı Okuma Piramidi)
export const generateOfflineReadingPyramid = async (options: GeneratorOptions): Promise<ReadingPyramidData[]> => {
    const { worksheetCount, difficulty = 'Orta', pyramidHeight, topic, colorPalette, fontSize, layoutDensity } = options;
    const height = pyramidHeight || 5;

    // Uzman Seviyesi/Konu bazlı cümle şablonları
    const MASTER_SENTENCE_POOL: Record<string, string[][]> = {
        'doğa': [
            ['Kuş.', 'Küçük kuş.', 'Küçük kuş uçtu.', 'Küçük kuş ormanda uçtu.', 'Küçük kuş derin ormanda uçtu.', 'Küçük mavi kuş derin ormanda uçtu.', 'Küçük mavi kuş derin yeşil ormanda uçtu.', 'Küçük mavi kuş derin yeşil ormanda neşeyle uçtu.', 'Küçük mavi kuş derin yeşil ormanda neşeyle kanat çırparak uçtu.', 'Küçük mavi kuş derin yeşil ormanda neşeyle kanat çırparak hürce uçtu.'],
            ['Ağaç.', 'Yaşlı ağaç.', 'Yaşlı ağaç devrildi.', 'Yaşlı ulu ağaç devrildi.', 'Yaşlı ulu dev ağaç devrildi.', 'Bahçedeki yaşlı ulu dev ağaç devrildi.', 'Bizim bahçedeki yaşlı ulu dev ağaç devrildi.', 'Bizim bahçedeki yaşlı ulu dev ağaç rüzgarda devrildi.', 'Bizim bahçedeki yaşlı ulu dev ağaç şiddetli rüzgarda devrildi.', 'Bizim bahçedeki yaşlı ulu dev ağaç şiddetli fırtınalı rüzgarda ansızın devrildi.'],
        ],
        'bilim': [
            ['Robot.', 'Akıllı robot.', 'Akıllı robot yürüdü.', 'Akıllı robot yavaşça yürüdü.', 'Yeni akıllı robot yavaşça yürüdü.', 'Yeni akıllı robot laboratuvarda yavaşça yürüdü.', 'Yeni gümüş akıllı robot laboratuvarda yavaşça yürüdü.', 'Yeni gümüş akıllı robot laboratuvarda sessizce yavaşça yürüdü.', 'Yeni pırıl gümüş akıllı robot laboratuvarda sessizce yavaşça yürüdü.', 'Yeni pırıl gümüş akıllı robot laboratuvarda sessizce yavaşça ileriye doğru yürüdü.'],
        ],
        'uzay': [
            ['Yıldız.', 'Parlak yıldız.', 'Parlak yıldız söndü.', 'Mavi parlak yıldız söndü.', 'Uzak mavi parlak yıldız söndü.', 'Uzaklarda mavi parlak yıldız söndü.', 'Çok uzaklarda mavi parlak yıldız söndü.', 'Çok uzaklarda büyük mavi parlak yıldız söndü.', 'Çok uzaklarda o büyük mavi parlak yıldız söndü.', 'Çok uzaklarda o büyük mavi parlak yıldız karanlıkta söndü.'],
        ],
        'genel': [
            ['Güneş.', 'Sarı güneş.', 'Sarı güneş doğdu.', 'Büyük sarı güneş doğdu.', 'Büyük parlak sarı güneş doğdu.', 'Sabah büyük parlak sarı güneş doğdu.', 'Bugün sabah büyük parlak sarı güneş doğdu.', 'Bugün sabah dağların arkasından büyük sarı güneş doğdu.', 'Bugün sabah erkenden dağların arkasından büyük sarı güneş doğdu.', 'Bugün sabah erkenden karlı dağların arkasından büyük sarı güneş doğdu.'],
            ['Kitap.', 'Eski kitap.', 'Eski kitap kayboldu.', 'Tozlu eski kitap kayboldu.', 'Kütüphanedeki tozlu eski kitap kayboldu.', 'Kütüphanedeki o tozlu eski kitap kayboldu.', 'Kütüphanedeki o tozlu kalın eski kitap kayboldu.', 'Kütüphanedeki o tozlu kalın kırmızı eski kitap kayboldu.', 'Kütüphanedeki o gizemli tozlu kalın kırmızı eski kitap kayboldu.', 'Kütüphanedeki o gizemli tozlu kalın kırmızı eski kaplı kitap kayboldu.'],
            ['Çocuk.', 'Mutlu çocuk.', 'Mutlu çocuk koştu.', 'Mutlu çocuk parka koştu.', 'Küçük mutlu çocuk parka koştu.', 'Küçük mutlu çocuk neşeyle parka koştu.', 'Küçük mutlu çocuk elinde balonla parka koştu.', 'Küçük mutlu çocuk elinde sarı balonla parka koştu.', 'Küçük mutlu çocuk elinde büyük sarı balonla parka koştu.', 'Küçük mutlu çocuk elindeki büyük sarı balonla hızlıca parka koştu.'],
        ]
    };

    return Array.from({ length: worksheetCount || 1 }, () => {
        const topicKey = Object.keys(MASTER_SENTENCE_POOL).find(key => 
            topic?.toLowerCase().includes(key)
        ) || 'genel';
        
        const pool = MASTER_SENTENCE_POOL[topicKey];
        const selectedSets = getRandomItems(pool, layoutDensity === 'compact' ? 4 : 2);

        const pyramids = selectedSets.map(set => {
            const levels = set.slice(0, Math.min(height, set.length));
            return {
                title: levels[0],
                levels
            };
        });

        return {
            title: "Akıcı Okuma Piramidi",
            instruction: "En üstten başlayarak aşağıya doğru sesli oku. Gözlerinle satırın ortasına odaklan.",
            pedagogicalNote: 'Okuma piramidi; satır takibi, akıcı okuma ve okuma hızını güçlendirir.',
            pyramids,
            difficulty,
            settings: {
                colorPalette: colorPalette as 'indigo' | 'rose' | 'emerald' | 'amber' | 'slate' | 'colorful',
                fontSize: fontSize as 'small' | 'medium' | 'large' | 'xl',
                layoutDensity: layoutDensity as 'compact' | 'normal' | 'relaxed',
                pyramidHeight: height
            }
        };
    });
};

// DİĞER EKSİK MODÜLLER İÇİN BOŞ/STANDART DÖNÜŞLER (Hataları önlemek için)
export const generateOfflineReadingFlow = async (options: GeneratorOptions): Promise<ReadingFlowData[]> => {
    const { worksheetCount, difficulty } = options;
    const results: ReadingFlowData[] = [];

    // Pedagojik Ritmik Akış Setleri (Seviye Bazlı)
    const FLOW_TEMPLATES: Record<string, string[][]> = {
        'Başlangıç': [
            ["Ali", "Ali bak.", "Ali eve bak.", "Ali büyük eve bak.", "Ali o büyük eve bak."],
            ["Işık", "Işık yak.", "Işık hızla yak.", "Işık mumu hızla yak.", "Işık o mumu hızla yak."],
            ["Ece", "Ece ye.", "Ece elma ye.", "Ece tatlı elma ye.", "Ece o tatlı elma ye."]
        ],
        'Orta': [
            ["Kitap", "Kitap oku.", "Her gün kitap oku.", "Her gün bir kitap oku.", "Her gün yeni bir kitap oku."],
            ["Okul", "Okul açıldı.", "Bugün okul açıldı.", "Bugün neşeyle okul açıldı.", "Bugün tüm yurtta okul açıldı."],
            ["Boya", "Boya yap.", "Kırmızı boya yap.", "Duvara kırmızı boya yap.", "Büyük duvara kırmızı boya yap."]
        ],
        'Zor': [
            ["Yapay", "Yapay zeka.", "Gelecek yapay zeka.", "Gelecek tamamen yapay zeka.", "Gelecek tamamen yapay zeka olacak."],
            ["Bilim", "Bilim insanı.", "Genç bir bilim insanı.", "Genç bir bilim insanı geldi.", "Genç bir bilim insanı bize geldi."],
            ["Orman", "Orman kralı.", "Yüce orman kralı.", "Yüce orman kralı aslan.", "Yüce orman kralı aslan kükredi."]
        ]
    };

    const selectedDifficulty = (((FLOW_TEMPLATES as Record<string, string[][]>)[difficulty || 'Orta']) || (FLOW_TEMPLATES as Record<string, string[][]>)['Orta']) as string[][];

    for (let p = 0; p < (worksheetCount || 1); p++) {
        const selectedSets = getRandomItems(selectedDifficulty, 3);
        const paragraphs = selectedSets.map((set: string[]) => {
            return {
                sentences: set.map((s: string) => ({
                    syllables: s.split(' ').flatMap((word: string, wIdx: number, words: string[]) => {
                        const syls = syllabifyWord(word).map(syllable => ({ text: syllable }));
                        if (wIdx < words.length - 1) syls.push({ text: ' ' });
                        return syls;
                    })
                }))
            };
        });

        results.push({
            title: "Ritmik Okuma Akıcılığı",
            instruction: "Kelimeleri ritmik bir şekilde, her satırda bir kelime ekleyerek oku.",
            text: { paragraphs }
        });
    }
    return results;
};

export const generateOfflinePhonologicalAwareness = async (options: GeneratorOptions): Promise<PhonologicalAwarenessData[]> => {
    const { worksheetCount } = options;
    const results: PhonologicalAwarenessData[] = [];

    for (let p = 0; p < (worksheetCount || 1); p++) {
        const exercises = [
            { question: "Hangi kelime 'A' ile başlar?", word: "Araba" },
            { question: "Hangi kelime 'MA' ile biter?", word: "Elma" },
            { question: "Hangi kelimenin ortasında 'TA' vardır?", word: "Yatak" }
        ];

        results.push({
            title: "Fonolojik Farkındalık",
            instruction: "Sorulan ses özelliklerine uygun kelimeleri bulun.",
            exercises
        });
    }
    return results;
};

export const generateOfflineSyllableTrain = async (options: GeneratorOptions): Promise<SyllableTrainData[]> => {
    const { worksheetCount, difficulty, variant = 'standard' } = options;
    const results: SyllableTrainData[] = [];

    const TOPICS = ['animals', 'fruits_veggies', 'school', 'items_household'];

    for (let p = 0; p < (worksheetCount || 1); p++) {
        const topic = getRandomItems(TOPICS, 1)[0];
        const wordsPool = getWordsForDifficulty(difficulty || 'Orta', topic || 'Rastgele');
        const selectedWords = getRandomItems(wordsPool, 4);

        const trains = selectedWords.map(word => {
            const syllables = syllabifyWord(word);
            let trainSyllables = [...syllables];
            let missingSyllableIndex: number | undefined;

            if (variant === 'missing') {
                missingSyllableIndex = getRandomInt(0, syllables.length - 1);
            } else if (variant === 'scrambled') {
                trainSyllables = shuffle([...syllables]);
            }

            return {
                word,
                syllables: trainSyllables,
                missingSyllableIndex,
                isPseudo: Math.random() > 0.8
            };
        });

        results.push({
            title: "Hece Ekspresi (Vagon Sentezi)",
            instruction: variant === 'missing'
                ? "Trendeki eksik vagonu bulup kelimeyi tamamlayın."
                : (variant === 'scrambled' ? "Karışık vagonları birleştirerek anlamlı kelimeyi raylara oturtun." : "Vagonlardaki heceleri birleştirip kelimeyi yüksek sesle okuyun."),
            trains
        });
    }
    return results;
};

export const generateOfflineVisualTrackingLines = async (options: GeneratorOptions): Promise<VisualTrackingLineData[]> => {
    const { worksheetCount, difficulty = 'Orta' } = options;
    const results: VisualTrackingLineData[] = [];

    const complexityMap: Record<string, number> = { 'Başlangıç': 2, 'Orta': 3, 'Zor': 5, 'Uzman': 8 };
    const lineCount = complexityMap[difficulty] || 3;

    const generatePath = (yStart: number, yEnd: number) => {
        const segments = 4;
        const segmentWidth = 700 / segments;
        let d = `M 50 ${yStart}`;
        for (let i = 1; i <= segments; i++) {
            const cp1x = 50 + (i - 1) * segmentWidth + segmentWidth / 3;
            const cp1y = yStart + (Math.random() - 0.5) * 200;
            const cp2x = 50 + (i - 1) * segmentWidth + (2 * segmentWidth) / 3;
            const cp2y = yEnd + (Math.random() - 0.5) * 200;
            const targetX = 50 + i * segmentWidth;
            const targetY = i === segments ? yEnd : yStart + (Math.random() - 0.5) * 50;
            d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${targetX} ${targetY}`;
        }
        return d;
    };

    for (let p = 0; p < (worksheetCount || 1); p++) {
        const startChars = shuffle(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].slice(0, lineCount));
        const endChars = shuffle(['1', '2', '3', '4', '5', '6', '7', '8'].slice(0, lineCount));

        const paths = startChars.map((char, idx) => {
            const yStart = 50 + (idx * 350) / lineCount;
            const targetIdx = getRandomInt(0, lineCount - 1);
            const yEnd = 50 + (targetIdx * 350) / lineCount;

            return {
                id: idx + 1,
                d: generatePath(yStart, yEnd),
                color: COLORS[idx % COLORS.length].css,
                strokeWidth: 2.5,
                startLabel: char,
                endLabel: endChars[idx],
                yStart,
                yEnd
            };
        });

        results.push({
            title: "Görsel Takip ve Labirent Yollar",
            instruction: "Harflerden başlayarak çizgileri takip edin ve hangi rakama ulaştığınızı kutucuklara yazın.",
            paths,
            width: 800,
            height: 450
        });
    }
    return results;
};

export const generateOfflineBackwardSpelling = async (options: GeneratorOptions): Promise<BackwardSpellingData[]> => {
    const { worksheetCount, difficulty } = options;
    const results: BackwardSpellingData[] = [];

    for (let p = 0; p < (worksheetCount || 1); p++) {
        const words = getWordsForDifficulty(difficulty || 'Orta', 'Rastgele');
        const items = getRandomItems(words, 5).map(w => ({
            original: w,
            reversed: w.split('').reverse().join('')
        }));

        results.push({
            title: "Geriye Doğru Heceleme",
            instruction: "Kelimeleri sondan başa doğru yazın veya okuyun.",
            items
        });
    }
    return results;
};

export const generateOfflineCodeReading = async (options: GeneratorOptions): Promise<CodeReadingData[]> => {
    const { worksheetCount } = options;
    const results: CodeReadingData[] = [];

    const symbols = ["⭐", "🌙", "☀️", "☁️", "⚡", "❄️", "🌀", "🔥"];
    const chars = turkishAlphabet.split('').slice(0, 8);

    for (let p = 0; p < (worksheetCount || 1); p++) {
        const keyMap = symbols.map((s, i) => ({ symbol: s, value: chars[i], color: "black" }));
        const codesToSolve = [
            { sequence: [symbols[0], symbols[2], symbols[4]] },
            { sequence: [symbols[1], symbols[3], symbols[5]] }
        ];

        results.push({
            title: "Şifre Okuma Labirenti",
            instruction: "Sembollerin karşılığı olan harfleri kullanarak şifreyi çözün.",
            keyMap,
            codesToSolve
        });
    }
    return results;
};

export const generateOfflineAttentionToQuestion = async (options: GeneratorOptions): Promise<AttentionToQuestionData[]> => {
    const { worksheetCount } = options;
    return Array.from({ length: worksheetCount || 1 }, () => ({
        title: 'Dikkat ve Sorular',
        instruction: 'Aşağıdaki metinde geçen tüm "b" harflerini işaretleyin.',
        subType: 'letter-cancellation',
        grid: Array.from({ length: 10 }, () => Array.from({ length: 10 }, () => Math.random() > 0.1 ? 'a' : 'b')),
        targetChars: ['b']
    }));
};

export const generateOfflineHandwritingPractice = async (options: GeneratorOptions): Promise<HandwritingPracticeData[]> => {
    const { worksheetCount, difficulty } = options;
    const words = getWordsForDifficulty(difficulty || 'Orta', 'Rastgele');
    
    return Array.from({ length: worksheetCount || 1 }, () => {
        const selectedWords = getRandomItems(words, 5);
        const lines = selectedWords.flatMap(word => [
            { text: word, type: 'trace' as const },
            { text: word, type: 'copy' as const },
            { text: '', type: 'empty' as const }
        ]);

        return {
            title: 'Yazı Alıştırması',
            instruction: 'Noktalı çizgilerin üzerinden geçerek kelimeleri yazın ve boşluklara kopyalayın.',
            lines,
            guideType: 'dotted',
            settings: { difficulty }
        };
    });
};
