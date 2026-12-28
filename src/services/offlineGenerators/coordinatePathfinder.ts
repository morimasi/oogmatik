import { GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet } from './compactSheetHelper';

export const generateOfflineCoordinatePathfinder = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  const gridSize = Number(options.customParams?.gridSize) || (difficulty === 'Zor' ? 8 : 6);
  const mode = (options.customParams?.mode as string) || 'follow-code';

  const followRows = [
    ['A1', '→ → ↓ ↓ →', '____'],
    ['B2', '↓ ↓ → → ↑', '____'],
    ['C1', '→ ↓ → ↓ ←', '____'],
    ['D3', '↑ ← ← ↓ ↓', '____'],
    ['E2', '→ ↓ ↓ ← ↑ →', '____'],
  ];

  const writeRows = [
    ['A1', 'D3', '____________________'],
    ['B2', 'E4', '____________________'],
    ['C1', 'A5', '____________________'],
    ['D3', 'B1', '____________________'],
    ['E2', 'F6', '____________________'],
  ];

  const pool = mode === 'write-code' ? writeRows : followRows;
  const rows = difficulty === 'Kolay' ? pool.slice(0, 3) : difficulty === 'Zor' ? pool : pool.slice(0, 4);

  return buildCompactWorksheet({
    title: 'Koordinat & Yönlü Yol Bulucu',
    instruction:
      mode === 'write-code'
        ? `${gridSize}x${gridSize} koordinat düzleminde başlangıçtan hedefe ulaşmak için yön oklarını (↑ ↓ ← →) yazın.`
        : `${gridSize}x${gridSize} koordinat düzleminde başlangıç noktasından yön oklarını takip edin ve hedef koordinatı yazın.`,
    pedagogicalNote: 'Koordinat ve yön takibi, mekansal yönelim ve algoritmik adım planlama becerilerini pekiştirir.',
    difficulty,
    targetSkills: ['Koordinat Okuma', 'Yön Takibi', 'Algoritmik Düşünme'],
    blocks: [
      { type: 'header', content: { title: 'Koordinat & Yönlü Yol Bulucu', subtitle: `Zorluk: ${difficulty} · ${gridSize}×${gridSize} · ${mode === 'write-code' ? 'Rota Yaz' : 'Rota İzle'}` } },
      {
        type: 'table',
        content: {
          headers: mode === 'write-code' ? ['Başlangıç', 'Hedef', 'Senin Rota Kodun'] : ['Başlangıç', 'Rota Kodu', 'Hedef Koordinat'],
          rows,
        },
      },
    ],
  });
};
