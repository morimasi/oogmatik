import { GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet } from './compactSheetHelper';

export const generateOfflineLogicalDeductionMatrix = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  const matrixSize = (options.customParams?.matrixSize as string) || (difficulty === 'Zor' ? '4x4' : '3x3');
  const rows = [
    ['Ali', '________', '________'],
    ['Ayşe', '________', '________'],
    ['Can', '________', '________'],
  ];
  if (matrixSize === '4x4') {
    rows.push(['Deniz', '________', '________']);
  }

  const clueText =
    matrixSize === '4x4'
      ? 'İpuçları: 1) Ali Matematik sevmez. 2) Ayşe Mavi rengi sever ve Fen dersini seçer. 3) Can Türkçe sever. 4) Deniz Sarı rengi sever ve Müzik seçer.'
      : 'İpuçları: 1) Ali Matematik sevmez. 2) Ayşe Mavi rengi sever ve Fen dersini seçer. 3) Can Türkçe sever.';

  return buildCompactWorksheet({
    title: 'Çoklu İpucu Mantık Matrisi',
    instruction: 'İpuçlarını okuyarak her öğrencinin sevdiği dersi ve rengi eşleştirin.',
    pedagogicalNote: 'Eleme matrisi, çoklu bilgiyi aynı anda tutup sistematik çıkarım yapma (yürütücü işlev) becerisini geliştirir.',
    difficulty,
    targetSkills: ['Mantıksal Çıkarım', 'Eleme Stratejisi', 'Dikkat'],
    blocks: [
      { type: 'header', content: { title: 'Çoklu İpucu Mantık Matrisi', subtitle: `Zorluk: ${difficulty} · Matris: ${matrixSize}` } },
      { type: 'text', content: { text: clueText } },
      { type: 'table', content: { headers: ['Öğrenci', 'Sevdiği Ders', 'Sevdiği Renk'], rows } },
    ],
  });
};
