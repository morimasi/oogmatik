import { GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet } from './compactSheetHelper';

export const generateOfflineProsodyRhythmLab = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  const stressMode = (options.customParams?.stressMode as string) || 'syllable';
  const pauseDensity = (options.customParams?.pauseDensity as string) || 'medium';

  const passage =
    pauseDensity === 'low'
      ? 'Sabah erken kalktım // pencereden dışarı baktım // acaba bugün kar yağacak mı // ne güzel bir gün başlıyor!'
      : pauseDensity === 'high'
        ? 'Sa-bah / er-ken / KALK-tım, // pen-ce-re-den / DIŞ-a-rı / BAK-tım. // A-ca-ba / bu-gün / KAR / YAĞ-a-cak mı? // Ne / gü-zel / bir / GÜN / BAŞ-lı-yor!'
        : 'Sabah erken / KALK-tım, // pencereden DIŞ-a-rı / BAK-tım. // Acaba bugün KAR / YAĞ-a-cak mı? // Ne güzel bir GÜN / BAŞ-lı-yor!';

  const quizRows = [
    ['1. Sabah erken kalktım.', '[  ] Düz   [  ] Soru   [  ] Heyecan'],
    ['2. Acaba bugün kar yağacak mı?', '[  ] Düz   [  ] Soru   [  ] Heyecan'],
    ['3. Ne güzel bir gün başlıyor!', '[  ] Düz   [  ] Soru   [  ] Heyecan'],
  ];
  if (difficulty === 'Zor') {
    quizRows.push(['4. Eyvah, şemsiyemi evde unutmuşum!', '[  ] Düz   [  ] Soru   [  ] Heyecan']);
  }

  return buildCompactWorksheet({
    title: 'Vurgulu Prozodi & Ritim Okuma',
    instruction: 'Durak işaretlerine (/ kısa nefes, // tam durak) dikkat ederek metni ritmik okuyun ve tonlamayı işaretleyin.',
    pedagogicalNote: 'Prozodi çalışması, disleksi desteğine ihtiyacı olan öğrencinin kelimeleri tek tek çözmekten anlamlı bütünlere geçmesini sağlar.',
    difficulty,
    targetSkills: ['Prozodi & Tonlama', 'Akıcı Okuma', 'Noktalama Farkındalığı'],
    blocks: [
      { type: 'header', content: { title: 'Vurgulu Prozodi & Ritim Okuma', subtitle: `Zorluk: ${difficulty} · Vurgu: ${stressMode} · Durak: ${pauseDensity}` } },
      { type: 'text', content: { text: passage } },
      { type: 'table', content: { headers: ['Cümle', 'Tonlama Türü (Düz / Soru / Heyecan)'], rows: quizRows } },
    ],
  });
};
