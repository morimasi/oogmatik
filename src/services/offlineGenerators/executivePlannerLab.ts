import { GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet } from './compactSheetHelper';

const SCENARIOS: Record<string, string[][]> = {
  morning_routine: [
    ['[   ]', 'Ayakkabıları giymek', '[  ]'],
    ['[   ]', 'Çorapları giymek', '[  ]'],
    ['[   ]', 'Çantayı sırtına takmak', '[  ]'],
    ['[   ]', 'Kapıyı açmadan dışarı çıkmak', '[  ]'],
    ['[   ]', 'Diş macununu sürmeden fırçayı kutuya koymak', '[  ]'],
  ],
  school_bag: [
    ['[   ]', 'Ders programına bakmak', '[  ]'],
    ['[   ]', 'Çantayı fermuarını açmadan kitapları koymak', '[  ]'],
    ['[   ]', 'Kalemliği çantaya yerleştirmek', '[  ]'],
    ['[   ]', 'Matarayı su doldurmadan kapağını kapatıp içmek', '[  ]'],
    ['[   ]', 'Çantanın fermuarını kapatmak', '[  ]'],
  ],
  science_experiment: [
    ['[   ]', 'Malzemeleri masaya dizmek', '[  ]'],
    ['[   ]', 'Tohumu ekmeden önce saksıyı sulayıp taşmasını beklemek', '[  ]'],
    ['[   ]', 'Pamuğu hafifçe nemlendirmek', '[  ]'],
    ['[   ]', 'Gözlem defterine tarihi yazmadan deneyi bitirmek', '[  ]'],
    ['[   ]', 'Günlük değişimi not almak', '[  ]'],
  ],
};

export const generateOfflineExecutivePlannerLab = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  const errorCount = Number(options.customParams?.errorCount) === 2 ? 2 : 1;
  const scenario = (options.customParams?.scenario as string) || 'morning_routine';
  const pool = SCENARIOS[scenario] || SCENARIOS.morning_routine;
  const rows = errorCount === 2 || difficulty === 'Zor' ? pool : pool.slice(0, 4);

  return buildCompactWorksheet({
    title: 'Adım Adım Planlama & Hata Ayıklama',
    instruction: `Karışık verilen adımları 1’den başlayarak sıralayın ve ${errorCount} adet mantık hatasını işaretleyin.`,
    pedagogicalNote: 'Dur → Planla → Kontrol Et döngüsü, dürtüsel yanıtlamayı azaltıp yürütücü işlev becerilerini destekler.',
    difficulty,
    targetSkills: ['Yürütücü İşlevler', 'Sıralama', 'Hata Ayıklama'],
    blocks: [
      { type: 'header', content: { title: 'Adım Adım Planlama & Hata Ayıklama', subtitle: `Zorluk: ${difficulty} · Hedef Hata: ${errorCount}` } },
      { type: 'table', content: { headers: ['Sıra No', 'Adım Açıklaması', 'Hatalı mı?'], rows } },
    ],
  });
};
