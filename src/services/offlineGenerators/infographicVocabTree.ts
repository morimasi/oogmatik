import { ActivityType, GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet, resolveCompactCount } from './compactSheetHelper';

export interface VocabTreeLeaf {
  word: string;
  suffix: string;
  meaning: string;
}

export interface InfographicVocabTreePayload {
  rootWord: string;
  rootMeaning: string;
  rootIcon: string;
  workMode: 'guided' | 'blank' | 'filled';
  layoutStyle: 'dyslexic-high-contrast' | 'modern' | 'minimal';
  includeSentenceBox: boolean;
  includeSelfEval: boolean;
  leaves: VocabTreeLeaf[];
}

const ROOT_PRESETS: Record<string, { root: string; meaning: string; icon: string; leaves: VocabTreeLeaf[] }> = {
  goz: {
    root: 'GÖZ',
    meaning: 'Görme organı',
    icon: '👁️',
    leaves: [
      { word: 'gözlük', suffix: '-lük', meaning: 'Gözün daha iyi görmesini sağlayan araç' },
      { word: 'gözlükçü', suffix: '-lük-çü', meaning: 'Gözlük yapan veya satan kişi' },
      { word: 'gözlem', suffix: '-lem', meaning: 'Dikkatlice inceleme işi' },
      { word: 'gözcü', suffix: '-cü', meaning: 'Çevreyi dikkatle izleyen kişi' },
      { word: 'gözde', suffix: '-de', meaning: 'En sevilen, tercih edilen' },
      { word: 'gözsüz', suffix: '-süz', meaning: 'Gözü olmayan' },
    ],
  },
  su: {
    root: 'SU',
    meaning: 'Yaşam kaynağı sıvı',
    icon: '💧',
    leaves: [
      { word: 'suluk', suffix: '-luk', meaning: 'İçine su konulan kap' },
      { word: 'susuz', suffix: '-suz', meaning: 'Suyu olmayan, susamış' },
      { word: 'sulamak', suffix: '-la-mak', meaning: 'Bitkilere su vermek' },
      { word: 'sulu', suffix: '-lu', meaning: 'İçinde bol su bulunan' },
      { word: 'susuzluk', suffix: '-suz-luk', meaning: 'Suyun yokluğu durumu' },
      { word: 'suçevresi', suffix: 'birleşik', meaning: 'Su kaynaklarının çevresi' },
    ],
  },
  kitap: {
    root: 'KİTAP',
    meaning: 'Okunmak için yazılmış eser',
    icon: '📚',
    leaves: [
      { word: 'kitaplık', suffix: '-lık', meaning: 'Kitapların dizildiği raf' },
      { word: 'kitapçı', suffix: '-çı', meaning: 'Kitap satan dükkân veya kişi' },
      { word: 'kitapçık', suffix: '-çık', meaning: 'Küçük, az sayfalı kitap' },
      { word: 'kitapsız', suffix: '-sız', meaning: 'Kitabı olmayan' },
      { word: 'kitaplar', suffix: '-lar', meaning: 'Birden fazla kitap' },
      { word: 'kitabım', suffix: '-ım', meaning: 'Bana ait kitap' },
    ],
  },
  yol: {
    root: 'YOL',
    meaning: 'Ulaşım için geçilen yer',
    icon: '🛣️',
    leaves: [
      { word: 'yolcu', suffix: '-cu', meaning: 'Bir yere giden kişi' },
      { word: 'yolculuk', suffix: '-cu-luk', meaning: 'Bir yerden başka yere gitme işi' },
      { word: 'yolluk', suffix: '-luk', meaning: 'Yolculuk için hazırlanan erzak' },
      { word: 'yoldan', suffix: '-dan', meaning: 'Yolun üzerinden' },
      { word: 'yolsuz', suffix: '-suz', meaning: 'Yolu olmayan yer' },
      { word: 'yollamak', suffix: '-la-mak', meaning: 'Bir yere göndermek' },
    ],
  },
  ev: {
    root: 'EV',
    meaning: 'Ailenin yaşadığı yer',
    icon: '🏠',
    leaves: [
      { word: 'evcil', suffix: '-cil', meaning: 'Evde beslenebilen hayvan' },
      { word: 'evli', suffix: '-li', meaning: 'Aile kurmuş kişi' },
      { word: 'evsiz', suffix: '-siz', meaning: 'Yaşayacak evi olmayan' },
      { word: 'evdekiler', suffix: '-de-ki-ler', meaning: 'Evde yaşayan kişiler' },
      { word: 'evimiz', suffix: '-imiz', meaning: 'Bize ait ev' },
      { word: 'evler', suffix: '-ler', meaning: 'Birden fazla ev' },
    ],
  },
};

export const generateOfflineInfographicVocabTree = async (
  options: GeneratorOptions
): Promise<SingleWorksheetData[]> => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const difficulty = options.difficulty || 'Orta';
  const presetKey = String(cp.presetRoot || 'goz');
  const preset = ROOT_PRESETS[presetKey] || ROOT_PRESETS.goz;
  const customRoot = String(cp.customRoot || '').trim();
  const isCustom = Boolean(customRoot);
  const rootWord = (customRoot || preset.root).toLocaleUpperCase('tr');
  const count = Math.min(Math.max(resolveCompactCount(options, 6), 4), 6);
  const workMode: InfographicVocabTreePayload['workMode'] =
    cp.workMode === 'blank' ? 'blank' : cp.workMode === 'filled' ? 'filled' : 'guided';
  const layoutStyle: InfographicVocabTreePayload['layoutStyle'] =
    cp.layoutStyle === 'modern'
      ? 'modern'
      : cp.layoutStyle === 'minimal'
      ? 'minimal'
      : 'dyslexic-high-contrast';
  const includeSentenceBox = cp.includeSentenceBox !== undefined ? Boolean(cp.includeSentenceBox) : true;
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;

  const leaves: VocabTreeLeaf[] = isCustom
    ? Array.from({ length: count }, (_, i) => ({ word: '', suffix: '', meaning: `${i + 1}. türemiş kelime` }))
    : preset.leaves.slice(0, count);

  const title = `Kelime Ağacı: ${rootWord}`;
  const worksheet = buildCompactWorksheet({
    title,
    instruction: `Ağacın kökündeki "${rootWord}" kelimesinden türeyen anlam ailesini incele. Boş yaprakları uygun kelimelerle doldur.`,
    pedagogicalNote:
      'Kelime ağacı infografiği, morfolojik bağ kurarak kelime dağarcığını genişletir ve anlam kalıcılığını artırır.',
    difficulty,
    targetSkills: ['Kelime Dağarcığı', 'Morfoloji', 'Anlam İlişkilendirme'],
    blocks: [
      { type: 'header', content: { title, subtitle: `Kök: ${rootWord} · ${leaves.length} Yaprak` } },
      {
        type: 'table',
        content: {
          headers: ['Kelime', 'Ek', 'Anlamı'],
          rows: leaves.map((l) => [l.word || '____', l.suffix || '____', l.meaning]),
        },
      },
    ],
  });

  const payload: InfographicVocabTreePayload = {
    rootWord,
    rootMeaning: isCustom ? 'Kök kelime' : preset.meaning,
    rootIcon: isCustom ? '🌱' : preset.icon,
    workMode,
    layoutStyle,
    includeSentenceBox,
    includeSelfEval,
    leaves,
  };

  const enriched = worksheet[0] as SingleWorksheetData & {
    activityType: ActivityType;
    vocabTreeData: InfographicVocabTreePayload;
  };
  enriched.activityType = ActivityType.INFOGRAPHIC_VOCAB_TREE;
  enriched.vocabTreeData = payload;

  return [enriched];
};
