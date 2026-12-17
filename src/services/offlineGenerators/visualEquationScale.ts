import { GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet, resolveCompactCount } from './compactSheetHelper';

export const generateOfflineVisualEquationScale = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  const count = resolveCompactCount(options, 6);
  const rows = [
    ['● + ● = 10', '● = ____'],
    ['● + ▲ = 12  (● = 5)', '▲ = ____'],
    ['■ + ■ + ■ = 15', '■ = ____'],
    ['▲ + ■ = 14  (■ = 5)', '▲ = ____'],
    ['● + ● + ▲ = 18  (● = 6)', '▲ = ____'],
    ['■ + ▲ = 20  (▲ = 8)', '■ = ____'],
    ['● + ■ + ▲ = 24', '▲ = ____'],
    ['2 × ● = 16', '● = ____'],
  ].slice(0, count);

  return buildCompactWorksheet({
    title: 'Görsel Terazi & Denklem Dengesi',
    instruction: 'Terazilerin dengede kalması için her geometrik şeklin temsil ettiği sayıyı bulun.',
    pedagogicalNote: 'Görsel terazi modeli, soyut cebirsel denklem kavramını somut denge mantığıyla öğretir.',
    difficulty,
    targetSkills: ['Cebirsel Düşünme', 'Eşitlik Kavramı', 'Mantıksal Çıkarım'],
    blocks: [
      { type: 'header', content: { title: 'Görsel Terazi & Denklem Dengesi', subtitle: `Zorluk: ${difficulty}` } },
      { type: 'table', content: { headers: ['Denge Denklemi', 'Bilinmeyen Değer'], rows } },
    ],
  });
};
