import { GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet } from './compactSheetHelper';

export const generateOfflinePerspectiveSwitcher = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  const characterCount = Number(options.customParams?.characterCount) === 2 ? 2 : 3;
  const rows = [
    ['Topu Atan Çocuk', '________________________________________'],
    ['Ev Sahibi', '________________________________________'],
    ['Bahçedeki Kedi', '________________________________________'],
  ].slice(0, characterCount);

  return buildCompactWorksheet({
    title: 'Bakış Açısı Değiştirme',
    instruction: 'Aşağıdaki olayı farklı karakterlerin gözünden birer cümleyle anlatın.',
    pedagogicalNote: 'Farklı bakış açılarını kurgulamak, üst-biliş (metacognition) ve empati temelli anlama becerisini destekler.',
    difficulty,
    targetSkills: ['Üst-Biliş', 'Empati', 'Yaratıcı İfade'],
    blocks: [
      { type: 'header', content: { title: 'Bakış Açısı Değiştirme', subtitle: `Zorluk: ${difficulty} · ${characterCount} Karakter` } },
      { type: 'text', content: { text: 'Ortak Olay: Bahçedeki top pencereye çarptı ve saksı devrildi.' } },
      { type: 'table', content: { headers: ['Karakter', 'Benim Açımdan Bu Olay...'], rows } },
    ],
  });
};
