import { GeneratorOptions, ColorfulSyllableReadingData } from '../../types';

export const generateOfflineColorfulSyllableReading = async (options: GeneratorOptions): Promise<ColorfulSyllableReadingData[]> => {
    const opts = options as Record<string, unknown>;
    const customParams = (opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>;
    const worksheetCount = Number(options.worksheetCount ?? 1) || 1;
    const difficulty = String(options.difficulty || 'Orta');
    const topic = String(options.topic || customParams.topic || 'Okul Heyecanı');
    const textLength = String(options.textLength || customParams.textLength || 'kısa');
    const wpmTarget = Number(options.wpmTarget ?? customParams.wpmTarget ?? 60);
    const colorPalette = String(options.colorPalette || customParams.colorPalette || 'red_blue');
    const highlightType = String(options.highlightType || customParams.highlightType || 'syllables');

    const baseParagraphs = [
        {
            text: `${topic} üzerine güzel bir gün başladı. Ali çantasını özenle hazırladı ve yola çıktı.`,
            syllabified: [
                { word: topic.split(' ')[0] || 'Bugün', parts: [topic.split(' ')[0] || 'Bu'] },
                { word: 'güzel', parts: ['gü', 'zel'] },
                { word: 'başladı', parts: ['baş', 'la', 'dı'] },
                { word: 'çantasını', parts: ['çan', 'ta', 'sı', 'nı'] },
                { word: 'hazırladı', parts: ['ha', 'zır', 'la', 'dı'] },
            ]
        },
        {
            text: 'Arkadaşlarıyla birlikte merak ettiği yeni bilgileri keşfetti ve notlarını aldı.',
            syllabified: [
                { word: 'Arkadaşlarıyla', parts: ['Ar', 'ka', 'daş', 'la', 'rıy', 'la'] },
                { word: 'birlikte', parts: ['bir', 'lik', 'te'] },
                { word: 'keşfetti', parts: ['keş', 'fet', 'ti'] },
                { word: 'notlarını', parts: ['not', 'la', 'rı', 'nı'] },
            ]
        },
        {
            text: 'Günün sonunda öğrendiklerini ailesine anlattı ve ertesi gün için plan yaptı.',
            syllabified: [
                { word: 'sonunda', parts: ['so', 'nun', 'da'] },
                { word: 'öğrendiklerini', parts: ['öğ', 'ren', 'dik', 'le', 'ri', 'ni'] },
                { word: 'ailesine', parts: ['a', 'i', 'le', 'si', 'ne'] },
                { word: 'anlattı', parts: ['an', 'lat', 'tı'] },
            ]
        },
    ];
    const paragraphCount = textLength === 'uzun' ? 3 : textLength === 'orta' ? 2 : 1;

    return Array.from({ length: worksheetCount }, () => ({
        id: 'color_syll_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        activityType: 'COLORFUL_SYLLABLE_READING',
        title: `Renkli Hece Okuma: ${topic}`,
        instruction: `Metni ${highlightType === 'words' ? 'kelime gruplarına' : 'hecelerine'} dikkat ederek okuyun.`,
        pedagogicalNote: `Renkli hece okuma (${difficulty} seviye, hedef ${wpmTarget} kelime/dk, palet: ${colorPalette}); hece farkındalığı ve akıcı okuma becerisini güçlendirir.`,
        content: {
            title: topic,
            paragraphs: baseParagraphs.slice(0, paragraphCount),
        },
        settings: {
            difficulty,
            topic,
            textLength,
            wpmTarget,
            colorPalette,
            highlightType,
        }
    } as unknown as ColorfulSyllableReadingData));
};
