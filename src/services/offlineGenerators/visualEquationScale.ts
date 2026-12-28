import { GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet, resolveCompactCount } from './compactSheetHelper';

export const generateOfflineVisualEquationScale = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  const count = resolveCompactCount(options, 6);
  const maxWeight = Number(options.customParams?.maxWeight) || 20;
  const includeInequality = Boolean(options.customParams?.includeInequality);

  const scaleFactor = maxWeight >= 50 ? 2 : maxWeight <= 10 ? 0.5 : 1;
  const s = (n: number) => Math.max(2, Math.round(n * scaleFactor));

  const baseRows = [
    [`● + ● = ${s(10)}`, '● = ____'],
    [`● + ▲ = ${s(12)}  (● = ${s(5)})`, '▲ = ____'],
    [`■ + ■ + ■ = ${s(15)}`, '■ = ____'],
    [`▲ + ■ = ${s(14)}  (■ = ${s(5)})`, '▲ = ____'],
    [`● + ● + ▲ = ${s(18)}  (● = ${s(6)})`, '▲ = ____'],
    [`■ + ▲ = ${s(20)}  (▲ = ${s(8)})`, '■ = ____'],
    [`● + ■ + ▲ = ${s(24)}`, '▲ = ____'],
    [`2 × ● = ${s(16)}`, '● = ____'],
  ];

  const rows = baseRows.slice(0, count);
  if (includeInequality && rows.length > 0) {
    rows[rows.length - 1] = [`● + ${s(4)} > ${s(10)} (En küçük tam sayı)`, '● = ____'];
  }

  return buildCompactWorksheet({
    title: 'Görsel Terazi & Denklem Dengesi',
    instruction: 'Terazilerin dengede kalması için her geometrik şeklin temsil ettiği sayıyı bulun.',
    pedagogicalNote: 'Görsel terazi modeli, soyut cebirsel denklem kavramını somut denge mantığıyla öğretir.',
    difficulty,
    targetSkills: ['Cebirsel Düşünme', 'Eşitlik Kavramı', 'Mantıksal Çıkarım'],
    blocks: [
      { type: 'header', content: { title: 'Görsel Terazi & Denklem Dengesi', subtitle: `Zorluk: ${difficulty} · Maks: ${maxWeight}` } },
      { type: 'table', content: { headers: ['Denge Denklemi', 'Bilinmeyen Değer'], rows } },
    ],
  });
};
