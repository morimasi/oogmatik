import { GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet } from './compactSheetHelper';

export const generateOfflineExecutivePlannerLab = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  return buildCompactWorksheet({
    title: 'Adım Adım Planlama & Hata Ayıklama',
    instruction: 'Karışık verilen adımları 1’den başlayarak sıralayın ve mantık hatası içeren adımı işaretleyin.',
    pedagogicalNote: 'Dur → Planla → Kontrol Et döngüsü, dürtüsel yanıtlamayı azaltıp yürütücü işlev becerilerini destekler.',
    difficulty,
    targetSkills: ['Yürütücü İşlevler', 'Sıralama', 'Hata Ayıklama'],
    blocks: [
      { type: 'header', content: { title: 'Adım Adım Planlama & Hata Ayıklama', subtitle: `Zorluk: ${difficulty}` } },
      {
        type: 'table',
        content: {
          headers: ['Sıra No', 'Adım Açıklaması', 'Hatalı mı?'],
          rows: [
            ['[   ]', 'Ayakkabıları giymek', '[  ]'],
            ['[   ]', 'Çorapları giymek', '[  ]'],
            ['[   ]', 'Çantayı sırtına takmak', '[  ]'],
            ['[   ]', 'Kapıyı açmadan dışarı çıkmak', '[  ]'],
          ],
        },
      },
    ],
  });
};
