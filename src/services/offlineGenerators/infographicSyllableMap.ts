import { ActivityType, GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet, resolveCompactCount } from './compactSheetHelper';

export interface SyllableWordEntry {
  word: string;
  syllables: string[];
  icon: string;
  theme: 'okul' | 'doga' | 'ev';
}

export interface InfographicSyllableMapPayload {
  presetTheme: string;
  workMode: 'guided' | 'blank' | 'filled';
  layoutStyle: 'dyslexic-high-contrast' | 'modern' | 'minimal';
  showColorBlocks: boolean;
  includeClapCount: boolean;
  includeSelfEval: boolean;
  words: SyllableWordEntry[];
}

const SYLLABLE_POOL: SyllableWordEntry[] = [
  { word: 'kalem', syllables: ['ka', 'lem'], icon: '✏️', theme: 'okul' },
  { word: 'defter', syllables: ['def', 'ter'], icon: '📓', theme: 'okul' },
  { word: 'kütüphane', syllables: ['kü', 'tüp', 'ha', 'ne'], icon: '📚', theme: 'okul' },
  { word: 'öğretmen', syllables: ['öğ', 'ret', 'men'], icon: '👩‍🏫', theme: 'okul' },
  { word: 'silgi', syllables: ['sil', 'gi'], icon: '🧽', theme: 'okul' },
  { word: 'bilgisayar', syllables: ['bil', 'gi', 'sa', 'yar'], icon: '💻', theme: 'okul' },
  { word: 'kalemtıraş', syllables: ['ka', 'lem', 'tı', 'raş'], icon: '🖊️', theme: 'okul' },
  { word: 'teneffüs', syllables: ['te', 'nef', 'füs'], icon: '🔔', theme: 'okul' },
  { word: 'kelebek', syllables: ['ke', 'le', 'bek'], icon: '🦋', theme: 'doga' },
  { word: 'kaplumbağa', syllables: ['kap', 'lum', 'ba', 'ğa'], icon: '🐢', theme: 'doga' },
  { word: 'papatya', syllables: ['pa', 'pat', 'ya'], icon: '🌼', theme: 'doga' },
  { word: 'sincap', syllables: ['sin', 'cap'], icon: '🐿️', theme: 'doga' },
  { word: 'gökkuşağı', syllables: ['gök', 'ku', 'şa', 'ğı'], icon: '🌈', theme: 'doga' },
  { word: 'karınca', syllables: ['ka', 'rın', 'ca'], icon: '🐜', theme: 'doga' },
  { word: 'yağmur', syllables: ['yağ', 'mur'], icon: '🌧️', theme: 'doga' },
  { word: 'portakal', syllables: ['por', 'ta', 'kal'], icon: '🍊', theme: 'doga' },
  { word: 'masa', syllables: ['ma', 'sa'], icon: '🪑', theme: 'ev' },
  { word: 'sandalye', syllables: ['san', 'dal', 'ye'], icon: '💺', theme: 'ev' },
  { word: 'pencere', syllables: ['pen', 'ce', 're'], icon: '🪟', theme: 'ev' },
  { word: 'buzdolabı', syllables: ['buz', 'do', 'la', 'bı'], icon: '🧊', theme: 'ev' },
  { word: 'yastık', syllables: ['yas', 'tık'], icon: '🛏️', theme: 'ev' },
  { word: 'ayakkabı', syllables: ['a', 'yak', 'ka', 'bı'], icon: '👟', theme: 'ev' },
  { word: 'halı', syllables: ['ha', 'lı'], icon: '🧶', theme: 'ev' },
  { word: 'televizyon', syllables: ['te', 'le', 'viz', 'yon'], icon: '📺', theme: 'ev' },
];

export const generateOfflineInfographicSyllableMap = async (
  options: GeneratorOptions
): Promise<SingleWorksheetData[]> => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const difficulty = options.difficulty || 'Orta';
  const presetTheme = String(cp.presetTheme || 'okul');
  const count = Math.min(Math.max(resolveCompactCount(options, 6), 4), 8);
  const workMode: InfographicSyllableMapPayload['workMode'] =
    cp.workMode === 'blank' ? 'blank' : cp.workMode === 'filled' ? 'filled' : 'guided';
  const layoutStyle: InfographicSyllableMapPayload['layoutStyle'] =
    cp.layoutStyle === 'modern'
      ? 'modern'
      : cp.layoutStyle === 'minimal'
      ? 'minimal'
      : 'dyslexic-high-contrast';
  const showColorBlocks = cp.showColorBlocks !== undefined ? Boolean(cp.showColorBlocks) : true;
  const includeClapCount = cp.includeClapCount !== undefined ? Boolean(cp.includeClapCount) : true;
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;

  const filtered =
    presetTheme === 'karma'
      ? SYLLABLE_POOL
      : SYLLABLE_POOL.filter((w) => w.theme === presetTheme);
  const words = (filtered.length >= count ? filtered : SYLLABLE_POOL).slice(0, count);

  const title = 'Hece Haritası İnfografiği';
  const worksheet = buildCompactWorksheet({
    title,
    instruction:
      'Her kelimeyi alkışlayarak hecelerine ayır. Renkli kutulara heceleri yaz ve toplam hece sayısını işaretle.',
    pedagogicalNote:
      'Renkli hece haritalama, disleksi desteğine ihtiyacı olan öğrencilerin uzun kelimeleri görsel parçalara bölerek daha akıcı okumasını sağlar.',
    difficulty,
    targetSkills: ['Heceleme', 'Fonolojik Farkındalık', 'Okuma Akıcılığı'],
    blocks: [
      { type: 'header', content: { title, subtitle: `Zorluk: ${difficulty} · ${words.length} Kelime` } },
      {
        type: 'table',
        content: {
          headers: ['Kelime', 'Heceleri', 'Hece Sayısı'],
          rows: words.map((w) => [w.word, w.syllables.join(' - '), String(w.syllables.length)]),
        },
      },
    ],
  });

  const payload: InfographicSyllableMapPayload = {
    presetTheme,
    workMode,
    layoutStyle,
    showColorBlocks,
    includeClapCount,
    includeSelfEval,
    words,
  };

  const enriched = worksheet[0] as SingleWorksheetData & {
    activityType: ActivityType;
    syllableMapData: InfographicSyllableMapPayload;
  };
  enriched.activityType = ActivityType.INFOGRAPHIC_SYLLABLE_MAP;
  enriched.syllableMapData = payload;

  return [enriched];
};
