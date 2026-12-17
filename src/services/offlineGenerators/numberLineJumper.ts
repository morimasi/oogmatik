import { GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet, resolveCompactCount } from './compactSheetHelper';

const RANGE_ROWS: Record<string, string[][]> = {
  '0-20': [
    ['3', '+2, +2', '____'],
    ['5', '+5, +3', '____'],
    ['12', '-2, -3', '____'],
    ['8', '+4, +4', '____'],
    ['19', '-5, -4', '____'],
    ['6', '+5, +5', '____'],
    ['15', '-3, -2', '____'],
    ['2', '+6, +4', '____'],
  ],
  '0-100': [
    ['24', '+10, +10', '____'],
    ['35', '+10, +5', '____'],
    ['48', '+10, +10, +10', '____'],
    ['62', '-10, -10', '____'],
    ['80', '-10, -5', '____'],
    ['15', '+20, +5', '____'],
    ['90', '-20, -10', '____'],
    ['42', '+10, +8', '____'],
  ],
  '0-1000': [
    ['150', '+100, +50', '____'],
    ['240', '+100, +100', '____'],
    ['520', '-100, -20', '____'],
    ['380', '+200, +50', '____'],
    ['860', '-200, -60', '____'],
    ['410', '+150, +40', '____'],
    ['700', '-150, -50', '____'],
    ['625', '+100, +75', '____'],
  ],
};

export const generateOfflineNumberLineJumper = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  const range = (options.customParams?.range as string) || '0-100';
  const count = resolveCompactCount(options, 5);
  const rows = (RANGE_ROWS[range] || RANGE_ROWS['0-100']).slice(0, count);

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
