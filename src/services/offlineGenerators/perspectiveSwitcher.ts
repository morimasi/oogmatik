import { GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet } from './compactSheetHelper';

export const generateOfflinePerspectiveSwitcher = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  return buildCompactWorksheet({
    title: 'Bakış Açısı Değiştirme',
    instruction: 'Aşağıdaki olayı farklı karakterlerin gözünden birer cümleyle anlatın.',
    pedagogicalNote: 'Farklı bakış açılarını kurgulamak, üst-biliş (metacognition) ve empati temelli anlama becerisini destekler.',
    difficulty,
    targetSkills: ['Üst-Biliş', 'Empati', 'Yaratıcı İfade'],
    blocks: [
      { type: 'header', content: { title: 'Bakış Açısı Değiştirme', subtitle: `Zorluk: ${difficulty}` } },
      { type: 'text', content: { text: 'Ortak Olay: Bahçedeki top pencereye çarptı ve saksı devrildi.' } },
      {
        type: 'table',
        content: {
          headers: ['Karakter', 'Benim Açımdan Bu Olay...'],
          rows: [
            ['Topu Atan Çocuk', '________________________________________'],
            ['Ev Sahibi', '________________________________________'],
            ['Bahçedeki Kedi', '________________________________________'],
          ],
        },
      },
    ],
  });
};
