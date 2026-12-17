import { GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet, resolveCompactCount } from './compactSheetHelper';

export const generateOfflineDualTaskMemory = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  const count = resolveCompactCount(options, 4);
  const rows = [
    ['4 + 3 = ____', '★'],
    ['6 + 2 = ____', '▲'],
    ['9 - 4 = ____', '●'],
    ['5 + 5 = ____', '■'],
    ['8 - 3 = ____', '◆'],
    ['7 + 2 = ____', '★'],
    ['10 - 6 = ____', '▲'],
    ['3 + 6 = ____', '●'],
  ].slice(0, count);

  const recallBoxes = Array.from({ length: count }, () => '[    ]').join('   ');

  return buildCompactWorksheet({
    title: 'Çift Görevli Çalışma Belleği',
    instruction: '1. İşlemleri çözün. 2. Her satırın sonundaki sembolü aklınızda tutup en alttaki kutulara sırayla çizin.',
    pedagogicalNote: 'Çift görevli (dual-task) çalışma belleği egzersizi, DEHB desteğinde bölünmüş dikkat ve kısa süreli bellek kapasitesini güçlendirir.',
    difficulty,
    targetSkills: ['Çalışma Belleği', 'Bölünmüş Dikkat', 'İşlem Akıcılığı'],
    blocks: [
      { type: 'header', content: { title: 'Çift Görevli Çalışma Belleği', subtitle: `Zorluk: ${difficulty} · Bellek Yükü: ${count} Öğe` } },
      { type: 'table', content: { headers: ['1. Görev: İşlemi Çöz', '2. Görev: Sembolü Aklında Tut'], rows } },
      { type: 'text', content: { text: `Hatırlanan Sembol Sırası (${count} Öğe):   ${recallBoxes}` } },
    ],
  });
};
