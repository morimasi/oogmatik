import { ActivityType, GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet, resolveCompactCount } from './compactSheetHelper';

export interface InferenceCase {
  id: number;
  theme: 'gunluk' | 'okul' | 'doga';
  title: string;
  story: string;
  clue: string;
  priorKnowledgeHint: string;
  question: string;
}

export interface InferenceDetectivePayload {
  theme: 'karma' | 'gunluk' | 'okul' | 'doga';
  responseFormat: 'table' | 'hybrid';
  clueHighlight: boolean;
  includePriorKnowledge: boolean;
  showConfidenceMeter: boolean;
  includeSelfEval: boolean;
  cases: InferenceCase[];
}

const CASE_POOL: InferenceCase[] = [
  {
    id: 1,
    theme: 'gunluk',
    title: 'Islak Saçlar',
    story: 'Kerem şemsiyesini evde unuttu; eve döndüğünde saçlarından ve omuzlarından sular damlıyordu.',
    clue: 'Saçlarından ve omuzlarından sular damlıyordu.',
    priorKnowledgeHint: 'Dışarıda ne yağdığında insan ıslanır?',
    question: 'Dışarıda hava nasıl olabilir?',
  },
  {
    id: 2,
    theme: 'doga',
    title: 'Buz Çiçekleri',
    story: 'Elif kalın montunu giyip atkısını sardı, penceredeki buz çiçeklerine bakarak dışarı çıktı.',
    clue: 'Kalın mont, atkı ve penceredeki buz çiçekleri.',
    priorKnowledgeHint: 'Hangi mevsimde camlar buz tutar?',
    question: 'Hangi mevsimde olabiliriz?',
  },
  {
    id: 3,
    theme: 'gunluk',
    title: 'Boş Tabak',
    story: 'Mert boş tabağını mutfağa götürdü, peçeteyle ağzını sildi ve ellerini yıkadı.',
    clue: 'Boş tabak ve peçeteyle ağzını silmesi.',
    priorKnowledgeHint: 'İnsan ne yaptıktan sonra tabağını kaldırır?',
    question: 'Mert az önce ne yapmış olabilir?',
  },
  {
    id: 4,
    theme: 'okul',
    title: 'Unutulan Alarm',
    story: 'Zeynep alarmı kurmadan uyudu; gözlerini açtığında güneş çoktan yükselmişti ve telaşla çantasını aradı.',
    clue: 'Güneş çoktan yükselmişti, telaşla çantasını aradı.',
    priorKnowledgeHint: 'Güneş yükseldiğinde saat kaç olmuştur?',
    question: 'Zeynep neden telaşlanmış olabilir?',
  },
  {
    id: 5,
    theme: 'okul',
    title: 'Tebeşir Tozu',
    story: 'Öğretmen tahtanın önünden ayrıldığında parmakları bembeyazdı ve elindeki silgiyi silkeledi.',
    clue: 'Parmakları bembeyazdı ve silgiyi silkeledi.',
    priorKnowledgeHint: 'Tahtada yazı yazıp silince ne olur?',
    question: 'Öğretmen az önce ne yapıyordu?',
  },
  {
    id: 6,
    theme: 'doga',
    title: 'Sararan Yapraklar',
    story: 'Parktaki bankların üstü sarı ve turuncu yapraklarla dolmuştu; çocuklar rüzgârda uçuşanları topladı.',
    clue: 'Sarı-turuncu yapraklar ve rüzgâr.',
    priorKnowledgeHint: 'Ağaçlar hangi mevsimde yaprak döker?',
    question: 'Bu park hangi mevsimde anlatılıyor?',
  },
  {
    id: 7,
    theme: 'gunluk',
    title: 'Sıcak Fırın Kokusu',
    story: 'Evin kapısı açılır açılmaz içeriyi tarçın ve pişmiş elma kokusu sardı; masada fırın eldivenleri duruyordu.',
    clue: 'Tarçın-elma kokusu ve fırın eldivenleri.',
    priorKnowledgeHint: 'Fırın eldiveni ne zaman kullanılır?',
    question: 'Mutfakta ne hazırlanmış olabilir?',
  },
  {
    id: 8,
    theme: 'okul',
    title: 'Sessiz Koridor',
    story: 'Deniz okula girdiğinde koridorlarda kimse yoktu, tüm sınıf kapıları kapalıydı ve içeriden öğretmen sesleri geliyordu.',
    clue: 'Koridorlar boş, kapılar kapalı, içeriden ses geliyor.',
    priorKnowledgeHint: 'Teneffüste mi yoksa derste mi koridorlar boştur?',
    question: 'Okulda o an hangi zaman dilimi yaşanıyor?',
  },
  {
    id: 9,
    theme: 'doga',
    title: 'Yuva Hazırlığı',
    story: 'Kırlangıçlar gagalarında ince dallar ve yumuşak otlar taşıyarak çatının altındaki köşeye gidip geliyordu.',
    clue: 'Dallar ve otlar taşıyıp çatının altına gidiyorlar.',
    priorKnowledgeHint: 'Kuşlar dalları neden toplar?',
    question: 'Kırlangıçlar ne yapmaya çalışıyor?',
  },
];

export const generateOfflineInferenceDetective = async (
  options: GeneratorOptions
): Promise<SingleWorksheetData[]> => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const difficulty = options.difficulty || 'Orta';
  const rawTheme = String(cp.theme || 'karma');
  const theme: InferenceDetectivePayload['theme'] = (
    ['karma', 'gunluk', 'okul', 'doga'].includes(rawTheme) ? rawTheme : 'karma'
  ) as InferenceDetectivePayload['theme'];
  const count = Math.min(Math.max(resolveCompactCount(options, 4), 2), 5);
  const clueHighlight = cp.clueHighlight !== undefined ? Boolean(cp.clueHighlight) : difficulty !== 'Zor';
  const responseFormat: 'table' | 'hybrid' = cp.responseFormat === 'table' ? 'table' : 'hybrid';
  const includePriorKnowledge =
    cp.includePriorKnowledge !== undefined ? Boolean(cp.includePriorKnowledge) : true;
  const showConfidenceMeter =
    cp.showConfidenceMeter !== undefined ? Boolean(cp.showConfidenceMeter) : true;
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;
  const customTitle = typeof cp.customTitle === 'string' && cp.customTitle.trim() ? cp.customTitle.trim() : '';

  const filtered =
    theme === 'karma' ? CASE_POOL : CASE_POOL.filter((c) => c.theme === theme);
  const chosen = (filtered.length >= count ? filtered : [...filtered, ...CASE_POOL]).slice(0, count);

  const tableRows = chosen.map((c) => [
    c.story,
    clueHighlight ? c.clue : '________________',
    '________',
  ]);

  const title = customTitle || 'Çıkarım & İpucu Dedektifi';
  const blocks: Array<Record<string, unknown>> = [
    {
      type: 'header',
      content: {
        title,
        subtitle: `Zorluk: ${difficulty} · Format: ${responseFormat === 'hybrid' ? 'Kart + Doğrulama' : 'Dedektif Kartları'}`,
      },
    },
    {
      type: 'table',
      content: { headers: ['Vaka Metni', 'Metindeki İpucu', 'Çıkarımım'], rows: tableRows },
    },
  ];

  if (responseFormat === 'hybrid') {
    blocks.push({
      type: 'text',
      content: {
        text: 'Doğrulama: En güçlü çıkarımınızı seçin ve tek cümleyle gerekçesini yazın: ________________________________________',
      },
    });
  }

  const worksheet = buildCompactWorksheet({
    title,
    instruction:
      'Her vaka metnini dikkatlice oku. Metindeki ipucunu ön bilginle birleştir ve bir dedektif gibi mantıklı çıkarımını yaz.',
    pedagogicalNote:
      'Çıkarım yapma (inference), metinde doğrudan yazmayan bilgiyi ipuçlarından yapılandırarak okuduğunu anlama derinliğini ve eleştirel düşünmeyi artırır.',
    difficulty,
    targetSkills: ['Çıkarım Yapma', 'Neden-Sonuç İlişkisi', 'Eleştirel Okuma'],
    blocks,
  });

  const payload: InferenceDetectivePayload = {
    theme,
    responseFormat,
    clueHighlight,
    includePriorKnowledge,
    showConfidenceMeter,
    includeSelfEval,
    cases: chosen,
  };

  const enriched = worksheet[0] as SingleWorksheetData & {
    activityType: ActivityType;
    inferenceDetectiveData: InferenceDetectivePayload;
  };
  enriched.activityType = ActivityType.INFERENCE_DETECTIVE;
  enriched.inferenceDetectiveData = payload;

  return [enriched];
};
