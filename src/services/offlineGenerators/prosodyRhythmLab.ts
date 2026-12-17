import { GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet } from './compactSheetHelper';

export const generateOfflineProsodyRhythmLab = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  const stressMode = (options.customParams?.stressMode as string) || 'syllable';
  return buildCompactWorksheet({
    title: 'Vurgulu Prozodi & Ritim Okuma',
    instruction: 'Durak işaretlerine (/ kısa nefes, // tam durak) dikkat ederek metni ritmik okuyun ve tonlamayı işaretleyin.',
    pedagogicalNote: 'Prozodi çalışması, disleksi desteğine ihtiyacı olan öğrencinin kelimeleri tek tek çözmekten anlamlı bütünlere geçmesini sağlar.',
    difficulty,
    targetSkills: ['Prozodi & Tonlama', 'Akıcı Okuma', 'Noktalama Farkındalığı'],
    blocks: [
      { type: 'header', content: { title: 'Vurgulu Prozodi & Ritim Okuma', subtitle: `Zorluk: ${difficulty} · Vurgu: ${stressMode}` } },
      {
        type: 'text',
        content: {
          text: 'Sabah erken / KALK-tım, // pencereden DIŞ-a-rı / BAK-tım. // Acaba bugün KAR / YAĞ-a-cak mı? // Ne güzel bir GÜN / BAŞ-lı-yor!',
        },
      },
      {
        type: 'table',
        content: {
          headers: ['Cümle', 'Tonlama Türü (Düz / Soru / Heyecan)'],
          rows: [
            ['1. Sabah erken kalktım.', '[  ] Düz   [  ] Soru   [  ] Heyecan'],
            ['2. Acaba bugün kar yağacak mı?', '[  ] Düz   [  ] Soru   [  ] Heyecan'],
            ['3. Ne güzel bir gün başlıyor!', '[  ] Düz   [  ] Soru   [  ] Heyecan'],
          ],
        },
      },
    ],
  });
};
