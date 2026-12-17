import { GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet } from './compactSheetHelper';

export const generateOfflineCoordinatePathfinder = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  const gridSize = Number(options.customParams?.gridSize) || (difficulty === 'Zor' ? 8 : 6);
  const allRows = [
    ['A1', '→ → ↓ ↓ →', '____'],
    ['B2', '↓ ↓ → → ↑', '____'],
    ['C1', '→ ↓ → ↓ ←', '____'],
    ['D3', '↑ ← ← ↓ ↓', '____'],
    ['E2', '→ ↓ ↓ ← ↑ →', '____'],
  ];
  const rows = difficulty === 'Kolay' ? allRows.slice(0, 3) : difficulty === 'Zor' ? allRows : allRows.slice(0, 4);

  return buildCompactWorksheet({
    title: 'Koordinat & Yönlü Yol Bulucu',
    instruction: `${gridSize}x${gridSize} koordinat düzleminde başlangıç noktasından yön oklarını takip edin ve hedef koordinatı yazın.`,
    pedagogicalNote: 'Koordinat ve yön takibi, mekansal yönelim ve algoritmik adım planlama becerilerini pekiştirir.',
    difficulty,
    targetSkills: ['Koordinat Okuma', 'Yön Takibi', 'Algoritmik Düşünme'],
    blocks: [
      { type: 'header', content: { title: 'Koordinat & Yönlü Yol Bulucu', subtitle: `Zorluk: ${difficulty} · Izgara: ${gridSize}×${gridSize}` } },
      { type: 'table', content: { headers: ['Başlangıç', 'Rota Kodu', 'Hedef Koordinat'], rows } },
    ],
  });
};
