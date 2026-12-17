import { GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet } from './compactSheetHelper';

export const generateOfflineLogicalDeductionMatrix = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  return buildCompactWorksheet({
    title: 'Çoklu İpucu Mantık Matrisi',
    instruction: 'İpuçlarını okuyarak her öğrencinin sevdiği dersi ve rengi eşleştirin.',
    pedagogicalNote: 'Eleme matrisi, çoklu bilgiyi aynı anda tutup sistematik çıkarım yapma (yürütücü işlev) becerisini geliştirir.',
    difficulty,
    targetSkills: ['Mantıksal Çıkarım', 'Eleme Stratejisi', 'Dikkat'],
    blocks: [
      { type: 'header', content: { title: 'Çoklu İpucu Mantık Matrisi', subtitle: `Zorluk: ${difficulty}` } },
      {
        type: 'text',
        content: {
          text: 'İpuçları: 1) Ali Matematik sevmez. 2) Ayşe Mavi rengi sever ve Fen dersini seçer. 3) Can Türkçe sever.',
        },
      },
      {
        type: 'table',
        content: {
          headers: ['Öğrenci', 'Sevdiği Ders', 'Sevdiği Renk'],
          rows: [
            ['Ali', '________', '________'],
            ['Ayşe', '________', '________'],
            ['Can', '________', '________'],
          ],
        },
      },
    ],
  });
};
