import { GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet, resolveCompactCount } from './compactSheetHelper';

export const generateOfflineDualTaskMemory = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  const count = resolveCompactCount(options, 4);
  const taskType = (options.customParams?.taskType as string) || 'math-symbol';

  const mathRows = [
    ['4 + 3 = ____', '★'],
    ['6 + 2 = ____', '▲'],
    ['9 - 4 = ____', '●'],
    ['5 + 5 = ____', '■'],
    ['8 - 3 = ____', '◆'],
    ['7 + 2 = ____', '★'],
    ['10 - 6 = ____', '▲'],
    ['3 + 6 = ____', '●'],
  ];

  const wordColorRows = [
    ['ELMA (Meyve mi?)  [E] / [H]', 'MAVİ'],
    ['MASA (Canlı mı?)  [E] / [H]', 'SARI'],
    ['KEDİ (Hayvan mı?) [E] / [H]', 'YEŞİL'],
    ['BULUT (Yenilir mi?) [E] / [H]', 'TURUNCU'],
    ['KALEM (Yazılır mı?) [E] / [H]', 'MOR'],
    ['TAŞ (Yumuşak mı?) [E] / [H]', 'KIRMIZI'],
    ['KİTAP (Okunur mu?) [E] / [H]', 'MAVİ'],
    ['KUŞ (Uçar mı?) [E] / [H]', 'YEŞİL'],
  ];

  const rows = (taskType === 'word-color' ? wordColorRows : mathRows).slice(0, count);
  const recallBoxes = Array.from({ length: count }, () => '[    ]').join('   ');

  return buildCompactWorksheet({
    title: 'Çift Görevli Çalışma Belleği',
    instruction:
      taskType === 'word-color'
        ? '1. Soruları yanıtlayın. 2. Her satırın sonundaki rengi aklınızda tutup en alttaki kutulara sırayla yazın.'
        : '1. İşlemleri çözün. 2. Her satırın sonundaki sembolü aklınızda tutup en alttaki kutulara sırayla çizin.',
    pedagogicalNote: 'Çift görevli (dual-task) çalışma belleği egzersizi, DEHB desteğinde bölünmüş dikkat ve kısa süreli bellek kapasitesini güçlendirir.',
    difficulty,
    targetSkills: ['Çalışma Belleği', 'Bölünmüş Dikkat', 'İşlem Akıcılığı'],
    blocks: [
      { type: 'header', content: { title: 'Çift Görevli Çalışma Belleği', subtitle: `Zorluk: ${difficulty} · Bellek Yükü: ${count} Öğe` } },
      {
        type: 'table',
        content: {
          headers: taskType === 'word-color' ? ['1. Görev: Soruyu Yanıtla', '2. Görev: Rengi Aklında Tut'] : ['1. Görev: İşlemi Çöz', '2. Görev: Sembolü Aklında Tut'],
          rows,
        },
      },
      { type: 'text', content: { text: `Hatırlanan Sıra (${count} Öğe):   ${recallBoxes}` } },
    ],
  });
};
