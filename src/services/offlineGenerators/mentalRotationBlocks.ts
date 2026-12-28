import { GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet, resolveCompactCount } from './compactSheetHelper';

export const generateOfflineMentalRotationBlocks = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  const count = resolveCompactCount(options, 6);
  const rotationAngle = (options.customParams?.rotationAngle as string) || 'mixed';
  const includeMirrorTrap = options.customParams?.includeMirrorTrap !== false && difficulty !== 'Kolay';

  const ruleFor = (idx: number): string => {
    if (rotationAngle === '90') return '90° Saat Yönü';
    if (rotationAngle === '180') return '180° Döndürme';
    if (rotationAngle === '270') return '270° Saat Yönü';
    const mixed = ['90° Saat Yönü', '180° Döndürme', '270° Saat Yönü'];
    return mixed[idx % mixed.length];
  };

  const rows = Array.from({ length: count }, (_, idx) => [
    `Soru ${idx + 1}: [ L-Blok ]`,
    includeMirrorTrap ? `${ruleFor(idx)} + Ayna Tuzağı` : ruleFor(idx),
    'A   B   C   D',
  ]);

  return buildCompactWorksheet({
    title: 'Zihinsel Döndürme & Blok Perspektifi',
    instruction: 'Soldaki referans bloğun belirtilen açıda döndürülmüş doğru halini (A, B, C, D) işaretleyin.',
    pedagogicalNote: 'Zihinsel döndürme görevleri görsel-mekansal çalışma belleğini ve geometri algısını doğrudan geliştirir.',
    difficulty,
    targetSkills: ['Görsel-Mekansal Algı', 'Zihinsel Döndürme', 'Geometri'],
    blocks: [
      { type: 'header', content: { title: 'Zihinsel Döndürme & Blok Perspektifi', subtitle: `Zorluk: ${difficulty} · Açı: ${rotationAngle}` } },
      { type: 'table', content: { headers: ['Referans Blok', 'Döndürme Kuralı', 'Seçenekler'], rows } },
    ],
  });
};
