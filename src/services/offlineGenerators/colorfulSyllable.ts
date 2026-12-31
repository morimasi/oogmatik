import { GeneratorOptions, ColorfulSyllableReadingData } from '../../types';

export const generateOfflineColorfulSyllableReading = async (options: GeneratorOptions): Promise<ColorfulSyllableReadingData[]> => {
    const { worksheetCount, difficulty } = options;

    return Array.from({ length: worksheetCount ?? 1 }, () => ({
        id: 'color_syll_' + Date.now(),
        activityType: 'COLORFUL_SYLLABLE_READING',
        title: "Renkli Hece Okuma",
        instruction: "Metni hecelerine dikkat ederek okuyun.",
        pedagogicalNote: 'Renkli hece okuma; hece farkındalığı ve akıcı okuma becerisini güçlendirir.',
        content: {
            title: "Okul Heyecanı",
            paragraphs: [
                {
                    text: "Bugün okulun ilk günüydü. Ali çantasını hazırladı.",
                    syllabified: [
                        { word: "Bugün", parts: ["Bu", "gün"] },
                        { word: "okulun", parts: ["o", "ku", "lun"] },
                        { word: "ilk", parts: ["ilk"] },
                        { word: "günüydü", parts: ["gü", "nüy", "dü"] }
                    ]
                }
            ]
        },
        settings: {
            difficulty: difficulty || 'Orta',
            wpmTarget: 60,
            colorPalette: 'red_blue',
            highlightType: 'syllables'
        }
    } as unknown as ColorfulSyllableReadingData));
};
