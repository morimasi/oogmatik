import { ActivityType, GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet } from './compactSheetHelper';

export interface ProsodyRhythmPayload {
  presetPassage: string;
  passageTitle: string;
  stressMode: string;
  pauseDensity: string;
  passage: string;
  quizRows: Array<[string, string]>;
  includeRhythmKey: boolean;
  includeReadingTracker: boolean;
  includeSelfEval: boolean;
}

const PASSAGES: Record<string, { title: string; low: string; medium: string; high: string; quiz: Array<[string, string]> }> = {
  'kar-sabahi': {
    title: 'Karlı Sabah',
    low: 'Sabah erken kalktım // pencereden dışarı baktım // acaba bugün kar yağacak mı // ne güzel bir gün başlıyor!',
    medium: 'Sabah erken / KALK-tım, // pencereden DIŞ-a-rı / BAK-tım. // Acaba bugün KAR / YAĞ-a-cak mı? // Ne güzel bir GÜN / BAŞ-lı-yor!',
    high: 'Sa-bah / er-ken / KALK-tım, // pen-ce-re-den / DIŞ-a-rı / BAK-tım. // A-ca-ba / bu-gün / KAR / YAĞ-a-cak mı? // Ne / gü-zel / bir / GÜN / BAŞ-lı-yor!',
    quiz: [
      ['1. Sabah erken kalktım.', '[  ] Düz   [  ] Soru   [  ] Heyecan'],
      ['2. Acaba bugün kar yağacak mı?', '[  ] Düz   [  ] Soru   [  ] Heyecan'],
      ['3. Ne güzel bir gün başlıyor!', '[  ] Düz   [  ] Soru   [  ] Heyecan'],
      ['4. Eyvah, şemsiyemi evde unutmuşum!', '[  ] Düz   [  ] Soru   [  ] Heyecan'],
    ],
  },
  'parkta-oyun': {
    title: 'Parkta Oyun',
    low: 'Arkadaşım bana seslendi // haydi koşalım // salıncak boşaldı mı // yaşasın ilk ben yetiştim!',
    medium: 'Ar-ka-da-şım / BA-na / ses-len-di: // "Hay-di / KO-şa-lım!" // Sa-lın-cak / bo-şal-dı mı? // Ya-şa-sın, / İLK ben / ye-tiş-tim!',
    high: 'Sa-bah / ar-ka-da-şım / ses-len-di: // "HAY-di / KO-şa-lım!" // Sa-lın-cak / BO-şal-dı mı? // Ya-şa-sın! // İLK / ben / YE-tiş-tim!',
    quiz: [
      ['1. Arkadaşım bana seslendi.', '[  ] Düz   [  ] Soru   [  ] Heyecan'],
      ['2. Salıncak boşaldı mı?', '[  ] Düz   [  ] Soru   [  ] Heyecan'],
      ['3. Yaşasın, ilk ben yetiştim!', '[  ] Düz   [  ] Soru   [  ] Heyecan'],
      ['4. Sıramı arkadaşımla paylaştım.', '[  ] Düz   [  ] Soru   [  ] Heyecan'],
    ],
  },
  'deniz-kenari': {
    title: 'Deniz Kenarı',
    low: 'Dalgalar kıyıya vuruyor // martılar gökyüzünde süzülüyor // bu deniz kabuğu senin mi // ne kadar parlak!',
    medium: 'Dal-ga-lar / KI-yı-ya / vu-ru-yor, // mar-tı-lar / GÖK-yü-zün-de / sü-zü-lü-yor. // Bu ka-buk / SE-nin mi? // Ne ka-dar / PAR-lak!',
    high: 'Dal-ga-lar / KI-yı-ya / vu-ru-yor. // Mar-tı-lar / GÖK-yü-zün-de / sü-zü-lü-yor. // Bu / de-niz / ka-bu-ğu / SE-nin mi? // Ne / ka-dar / PAR-lak!',
    quiz: [
      ['1. Dalgalar kıyıya vuruyor.', '[  ] Düz   [  ] Soru   [  ] Heyecan'],
      ['2. Bu deniz kabuğu senin mi?', '[  ] Düz   [  ] Soru   [  ] Heyecan'],
      ['3. Ne kadar parlak!', '[  ] Düz   [  ] Soru   [  ] Heyecan'],
      ['4. Akşam olunca eve döndük.', '[  ] Düz   [  ] Soru   [  ] Heyecan'],
    ],
  },
};

export const generateOfflineProsodyRhythmLab = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const difficulty = options.difficulty || 'Orta';
  const presetPassage = String(cp.presetPassage || 'kar-sabahi');
  const stressMode = String(cp.stressMode || 'syllable');
  const pauseDensity = String(cp.pauseDensity || 'medium');
  const includeRhythmKey = cp.includeRhythmKey !== undefined ? Boolean(cp.includeRhythmKey) : true;
  const includeReadingTracker = cp.includeReadingTracker !== undefined ? Boolean(cp.includeReadingTracker) : true;
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;
  const customTitle = typeof cp.customTitle === 'string' && cp.customTitle.trim() ? cp.customTitle.trim() : '';

  const p = PASSAGES[presetPassage] || PASSAGES['kar-sabahi'];
  const passage = pauseDensity === 'low' ? p.low : pauseDensity === 'high' ? p.high : p.medium;
  const quizRows = difficulty === 'Zor' ? p.quiz : p.quiz.slice(0, 3);
  const title = customTitle || 'Vurgulu Prozodi & Ritim Okuma';

  const worksheet = buildCompactWorksheet({
    title,
    instruction: 'Durak işaretlerine (/ kısa nefes, // tam durak) dikkat ederek metni ritmik okuyun ve tonlamayı işaretleyin.',
    pedagogicalNote: 'Prozodi çalışması, disleksi desteğine ihtiyacı olan öğrencinin kelimeleri tek tek çözmekten anlamlı bütünlere geçmesini sağlar.',
    difficulty,
    targetSkills: ['Prozodi & Tonlama', 'Akıcı Okuma', 'Noktalama Farkındalığı'],
    blocks: [
      { type: 'header', content: { title, subtitle: `Zorluk: ${difficulty} · Vurgu: ${stressMode} · Durak: ${pauseDensity}` } },
      { type: 'text', content: { text: passage } },
      { type: 'table', content: { headers: ['Cümle', 'Tonlama Türü (Düz / Soru / Heyecan)'], rows: quizRows } },
    ],
  });

  const payload: ProsodyRhythmPayload = {
    presetPassage,
    passageTitle: p.title,
    stressMode,
    pauseDensity,
    passage,
    quizRows,
    includeRhythmKey,
    includeReadingTracker,
    includeSelfEval,
  };

  const enriched = worksheet[0] as SingleWorksheetData & {
    activityType: ActivityType;
    prosodyData: ProsodyRhythmPayload;
  };
  enriched.activityType = ActivityType.PROSODY_RHYTHM_LAB;
  enriched.prosodyData = payload;

  return [enriched];
};
