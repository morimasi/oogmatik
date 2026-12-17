import { GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet, resolveCompactCount } from './compactSheetHelper';

export const generateOfflineMentalRotationBlocks = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  const count = resolveCompactCount(options, 6);
  const rows = Array.from({ length: count }, (_, idx) => [
    `Soru ${idx + 1}: [ L-Blok ]`,
    difficulty === 'Kolay' ? '90° Saat Yönü' : difficulty === 'Zor' ? '270° + Ayna Tuzağı' : '180° Döndürme',
    'A   B   C   D',
  ]);
  return buildCompactWorksheet({
    title: 'Zihinsel Döndürme & Blok Perspektifi',
    instruction: 'Soldaki referans bloğun belirtilen açıda döndürülmüş doğru halini (A, B, C, D) işaretleyin.',
    pedagogicalNote: 'Zihinsel döndürme görevleri görsel-mekansal çalışma belleğini ve geometri algısını doğrudan geliştirir.',
    difficulty,
    targetSkills: ['Görsel-Mekansal Algı', 'Zihinsel Döndürme', 'Geometri'],
    blocks: [
      { type: 'header', content: { title: 'Zihinsel Döndürme & Blok Perspektifi', subtitle: `Zorluk: ${difficulty}` } },
      { type: 'table', content: { headers: ['Referans Blok', 'Döndürme Kuralı', 'Seçenekler'], rows } },
    ],
  });
};
