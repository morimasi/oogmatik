import { ActivityType, GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet, resolveCompactCount } from './compactSheetHelper';

export interface SentenceRow {
  subject: string;
  middle: string;
  verb: string;
  punctuation: string;
}

export interface InfographicSentenceBuilderPayload {
  presetTheme: string;
  blockMode: 'ozne-nesne-yuklem' | 'ozne-yer-yuklem';
  layoutStyle: 'dyslexic-high-contrast' | 'modern' | 'minimal';
  includeWordTiles: boolean;
  includePunctuationHint: boolean;
  includeSelfEval: boolean;
  rows: SentenceRow[];
  colLabels: [string, string, string];
}

const SENTENCE_POOLS: Record<string, { ony: SentenceRow[]; oyy: SentenceRow[] }> = {
  gunluk: {
    ony: [
      { subject: 'Annem', middle: 'taze elmaları', verb: 'yıkadı', punctuation: '.' },
      { subject: 'Kardeşim', middle: 'mavi topu', verb: 'yakaladı', punctuation: '.' },
      { subject: 'Dedem', middle: 'sıcak çayı', verb: 'yudumladı', punctuation: '.' },
      { subject: 'Babam', middle: 'arabayı', verb: 'temizledi', punctuation: '.' },
      { subject: 'Elif', middle: 'hikaye kitabını', verb: 'okudu', punctuation: '.' },
      { subject: 'Kerem', middle: 'ayakkabılarını', verb: 'bağladı', punctuation: '.' },
    ],
    oyy: [
      { subject: 'Çocuklar', middle: 'parkta', verb: 'koştu', punctuation: '.' },
      { subject: 'Kedi', middle: 'halının üstünde', verb: 'uyudu', punctuation: '.' },
      { subject: 'Ailem', middle: 'mutfakta', verb: 'kahvaltı yaptı', punctuation: '.' },
      { subject: 'Zeynep', middle: 'balkonda', verb: 'çiçek suladı', punctuation: '.' },
      { subject: 'Mert', middle: 'bahçede', verb: 'bisiklet sürdü', punctuation: '.' },
      { subject: 'Kuş', middle: 'ağaç dalında', verb: 'öttü', punctuation: '.' },
    ],
  },
  okul: {
    ony: [
      { subject: 'Öğretmen', middle: 'yeni konuyu', verb: 'anlattı', punctuation: '.' },
      { subject: 'Öğrenciler', middle: 'defterlerini', verb: 'açtı', punctuation: '.' },
      { subject: 'Deniz', middle: 'renkli boyaları', verb: 'paylaştı', punctuation: '.' },
      { subject: 'Ece', middle: 'tahtadaki soruyu', verb: 'çözdü', punctuation: '.' },
      { subject: 'Selin', middle: 'kitabını', verb: 'çantasına koydu', punctuation: '.' },
      { subject: 'Sınıf', middle: 'şiiri', verb: 'birlikte okudu', punctuation: '.' },
    ],
    oyy: [
      { subject: 'Öğrenciler', middle: 'kütüphanede', verb: 'sessizce okudu', punctuation: '.' },
      { subject: 'Can', middle: 'okul bahçesinde', verb: 'ip atladı', punctuation: '.' },
      { subject: 'Ece', middle: 'sınıfta', verb: 'resim çizdi', punctuation: '.' },
      { subject: 'Takım', middle: 'spor salonunda', verb: 'maç yaptı', punctuation: '.' },
      { subject: 'Sınıf', middle: 'müzik odasında', verb: 'şarkı söyledi', punctuation: '.' },
      { subject: 'Kerem', middle: 'kantinde', verb: 'su içti', punctuation: '.' },
    ],
  },
  doga: {
    ony: [
      { subject: 'Arı', middle: 'çiçek nektarını', verb: 'topladı', punctuation: '.' },
      { subject: 'Sincap', middle: 'cevizleri', verb: 'sakladı', punctuation: '.' },
      { subject: 'Güneş', middle: 'toprağı', verb: 'ısıttı', punctuation: '.' },
      { subject: 'Rüzgâr', middle: 'sarı yaprakları', verb: 'savurdu', punctuation: '.' },
      { subject: 'Karınca', middle: 'küçük tohumu', verb: 'taşıdı', punctuation: '.' },
      { subject: 'Yağmur', middle: 'ormanı', verb: 'suladı', punctuation: '.' },
    ],
    oyy: [
      { subject: 'Kelebek', middle: 'çayırda', verb: 'uçuştu', punctuation: '.' },
      { subject: 'Balıklar', middle: 'berrak derede', verb: 'yüzdü', punctuation: '.' },
      { subject: 'Tilki', middle: 'çam ormanında', verb: 'dolaştı', punctuation: '.' },
      { subject: 'Kırlangıçlar', middle: 'gökyüzünde', verb: 'süzüldü', punctuation: '.' },
      { subject: 'Kaplumbağa', middle: 'güneşli taşta', verb: 'dinlendi', punctuation: '.' },
      { subject: 'Papatyalar', middle: 'bahçede', verb: 'açtı', punctuation: '.' },
    ],
  },
};

export const generateOfflineInfographicSentenceBuilder = async (
  options: GeneratorOptions
): Promise<SingleWorksheetData[]> => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const difficulty = options.difficulty || 'Orta';
  const presetTheme = String(cp.presetTheme || 'gunluk');
  const blockMode: InfographicSentenceBuilderPayload['blockMode'] =
    cp.blockMode === 'ozne-yer-yuklem' ? 'ozne-yer-yuklem' : 'ozne-nesne-yuklem';
  const count = Math.min(Math.max(resolveCompactCount(options, 5), 3), 6);
  const layoutStyle: InfographicSentenceBuilderPayload['layoutStyle'] =
    cp.layoutStyle === 'modern'
      ? 'modern'
      : cp.layoutStyle === 'minimal'
      ? 'minimal'
      : 'dyslexic-high-contrast';
  const includeWordTiles = cp.includeWordTiles !== undefined ? Boolean(cp.includeWordTiles) : true;
  const includePunctuationHint =
    cp.includePunctuationHint !== undefined ? Boolean(cp.includePunctuationHint) : true;
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;

  const pool = SENTENCE_POOLS[presetTheme] || SENTENCE_POOLS.gunluk;
  const rows = (blockMode === 'ozne-yer-yuklem' ? pool.oyy : pool.ony).slice(0, count);
  const colLabels: [string, string, string] =
    blockMode === 'ozne-yer-yuklem'
      ? ['KİM? (Özne)', 'NEREDE? (Yer)', 'NE YAPTI? (Yüklem)']
      : ['KİM? (Özne)', 'NEYİ? (Nesne)', 'NE YAPTI? (Yüklem)'];

  const title = 'Cümle Kurma Panosu';
  const worksheet = buildCompactWorksheet({
    title,
    instruction:
      'Renkli taşlardaki cümle ögelerini sırayla birleştirip anlamlı ve kurallı bir cümle yaz. Büyük harf ve noktayı unutma!',
    pedagogicalNote:
      'Renk kodlu sözdizimsel taşlar, disleksi desteğine ihtiyacı olan öğrencilerin cümle kurma sırasını (Özne → Nesne/Yer → Yüklem) somutlaştırmasını sağlar.',
    difficulty,
    targetSkills: ['Cümle Kurma', 'Sözdizimi', 'Yazım ve Noktalama'],
    blocks: [
      { type: 'header', content: { title, subtitle: `Zorluk: ${difficulty} · ${rows.length} Cümle` } },
      {
        type: 'table',
        content: {
          headers: colLabels,
          rows: rows.map((r) => [r.subject, r.middle, r.verb]),
        },
      },
    ],
  });

  const payload: InfographicSentenceBuilderPayload = {
    presetTheme,
    blockMode,
    layoutStyle,
    includeWordTiles,
    includePunctuationHint,
    includeSelfEval,
    rows,
    colLabels,
  };

  const enriched = worksheet[0] as SingleWorksheetData & {
    activityType: ActivityType;
    sentenceBuilderData: InfographicSentenceBuilderPayload;
  };
  enriched.activityType = ActivityType.INFOGRAPHIC_SENTENCE_BUILDER;
  enriched.sentenceBuilderData = payload;

  return [enriched];
};
