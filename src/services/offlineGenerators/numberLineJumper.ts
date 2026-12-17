import { GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet, resolveCompactCount } from './compactSheetHelper';

export const generateOfflineNumberLineJumper = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  const range = (options.customParams?.range as string) || '0-100';
  const count = resolveCompactCount(options, 5);
  const rows = [
    ['24', '+10, +10', '____'],
    ['35', '+10, +5', '____'],
    ['48', '+10, +10, +10', '____'],
    ['62', '-10, -10', '____'],
    ['80', '-10, -5', '____'],
    ['15', '+20, +5', '____'],
    ['90', '-20, -10', '____'],
    ['42', '+10, +8', '____'],
  ].slice(0, count);

  return buildCompactWorksheet({
    title: 'Sayı Doğrusu Zıplama & Tahmin',
    instruction: `Sayı doğrusu (${range}) üzerinde başlangıç sayısından verilen zıplamaları yaparak hedef sayıyı bulun.`,
    pedagogicalNote: 'Sayı doğrusu üzerinde zıplama, diskalkuli desteğine ihtiyacı olan öğrencilerde sayı hissini ve onluk geçişlerini somutlaştırır.',
    difficulty,
    targetSkills: ['Sayı Hissi', 'Zihinden Toplama/Çıkarma', 'Tahmin'],
    blocks: [
      { type: 'header', content: { title: 'Sayı Doğrusu Zıplama & Tahmin', subtitle: `Zorluk: ${difficulty} · Aralık: ${range}` } },
      { type: 'table', content: { headers: ['Başlangıç Sayısı', 'Zıplama Adımları', 'Ulaşılan Sayı'], rows } },
    ],
  });
};
