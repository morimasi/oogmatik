import { ActivityType, GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet } from './compactSheetHelper';

export interface PerspectiveCharacter {
  name: string;
  icon: string;
  color: string;
  softBg: string;
  emotions: string[];
  starterSentence: string;
}

export interface PerspectiveSwitcherPayload {
  scenarioTitle: string;
  scenarioIcon: string;
  sharedEvent: string;
  showWordBank: boolean;
  includeEmotionTag: boolean;
  includeStarterSentence: boolean;
  includeBridgeQuestion: boolean;
  includeSelfEval: boolean;
  wordBank: string[];
  bridgeQuestion: string;
  characters: PerspectiveCharacter[];
}

interface ScenarioDef {
  title: string;
  icon: string;
  event: string;
  wordBank: string[];
  bridgeQuestion: string;
  characters: PerspectiveCharacter[];
}

const SCENARIOS: Record<string, ScenarioDef> = {
  'kirilan-saksi': {
    title: 'Bahçedeki Top ve Kırılan Saksı',
    icon: '⚽',
    event: 'Çocuklar bahçede oyun oynarken top yanlışlıkla pencere kenarındaki çiçek saksısına çarptı ve saksı devrildi.',
    wordBank: ['özür dilemek', 'şaşırmak', 'dikkat etmek', 'tamir etmek', 'telaşlanmak', 'yardımlaşmak'],
    bridgeQuestion: 'Tüm karakterlerin mutlu olması için bu olaydan sonra ne yapılabilir?',
    characters: [
      { name: 'Topu Atan Çocuk', icon: '🧒', color: '#0284C7', softBg: '#F0F9FF', emotions: ['Şaşkın', 'Üzgün', 'Mahcup'], starterSentence: 'Top elimden kaçtığında ben...' },
      { name: 'Ev Sahibi', icon: '🧓', color: '#D97706', softBg: '#FFFBEB', emotions: ['Endişeli', 'Kızgın', 'Sakin'], starterSentence: 'Saksının sesini duyduğumda ben...' },
      { name: 'Bahçedeki Kedi', icon: '🐱', color: '#7C3AED', softBg: '#F5F3FF', emotions: ['Korkmuş', 'Meraklı', 'Şaşkın'], starterSentence: 'Güneşlenirken birden top gelince...' },
    ],
  },
  'kayip-kalemlik': {
    title: 'Sınıfta Kaybolan Kalemlik',
    icon: '✏️',
    event: 'Teneffüs bittiğinde Deniz masasında kalemliğini bulamadı; çantasına ve sırasının altına baktı.',
    wordBank: ['yardım etmek', 'sormak', 'endişelenmek', 'paylaşmak', 'hatırlamak', 'rahatlamak'],
    bridgeQuestion: 'Sınıf arkadaşları Deniz’e nasıl destek olabilir?',
    characters: [
      { name: 'Deniz', icon: '👦', color: '#0284C7', softBg: '#F0F9FF', emotions: ['Endişeli', 'Üzgün', 'Şaşkın'], starterSentence: 'Kalemliğimi yerinde göremeyince...' },
      { name: 'Sıra Arkadaşı', icon: '👧', color: '#059669', softBg: '#ECFDF5', emotions: ['Yardımsever', 'Duyarlı', 'Meraklı'], starterSentence: 'Deniz’in aradığını fark edince ben...' },
      { name: 'Sınıf Öğretmeni', icon: '👩‍🏫', color: '#BE123C', softBg: '#FFF1F2', emotions: ['Sakin', 'Destekleyici', 'Dikkatli'], starterSentence: 'Sınıfa döndüğümde önce...' },
    ],
  },
  'parkta-yagmur': {
    title: 'Parkta Aniden Başlayan Yağmur',
    icon: '🌧️',
    event: 'Ailece parkta piknik yaparken gökyüzü karardı ve aniden hızlı bir yağmur başladı.',
    wordBank: ['ıslanmak', 'hızlanmak', 'gülmek', 'toplanmak', 'korunmak', 'heyecanlanmak'],
    bridgeQuestion: 'Yağmur başladığında herkesin güvende kalması için ilk adım ne olmalı?',
    characters: [
      { name: 'Oyun Oynayan Çocuk', icon: '🧒', color: '#0284C7', softBg: '#F0F9FF', emotions: ['Heyecanlı', 'Üzülen', 'Şaşkın'], starterSentence: 'Tam salıncakta sallanırken...' },
      { name: 'Anne / Baba', icon: '👨‍👩‍👧', color: '#D97706', softBg: '#FFFBEB', emotions: ['Telaşlı', 'Koruyucu', 'Hazırlıklı'], starterSentence: 'İlk damlaları hissedince hemen...' },
      { name: 'Parktaki Serçe', icon: '🐦', color: '#059669', softBg: '#ECFDF5', emotions: ['Huzurlu', 'Tetikte', 'Mutlu'], starterSentence: 'Ağacın yaprakları arasından bakarken...' },
    ],
  },
  'kantin-sirasi': {
    title: 'Kantin Sırasındaki Anlaşmazlık',
    icon: '🥪',
    event: 'Teneffüste zil çalınca iki arkadaş aynı anda kantin sırasının önüne geçti ve kimin önce geldiği konusunda tartıştılar.',
    wordBank: ['sıra beklemek', 'dinlemek', 'anlaşmak', 'sakinleşmek', 'adil olmak', 'gülümsemek'],
    bridgeQuestion: 'Bu iki arkadaş sıraya kimse kırılmadan nasıl devam edebilir?',
    characters: [
      { name: 'İlk Gelen Öğrenci', icon: '👦', color: '#0284C7', softBg: '#F0F9FF', emotions: ['Haksızlığa Uğramış', 'Kızgın', 'Sakin'], starterSentence: 'Sıraya ilk ben geldiğimde...' },
      { name: 'Yanlışlıkla Öne Geçen', icon: '👧', color: '#7C3AED', softBg: '#F5F3FF', emotions: ['Aceleci', 'Mahcup', 'Şaşkın'], starterSentence: 'Arkadaşımı görmeden öne geçtiğimde...' },
      { name: 'Kantin Görevlisi', icon: '🧑‍🍳', color: '#059669', softBg: '#ECFDF5', emotions: ['Sabırlı', 'Adil', 'Güler Yüzlü'], starterSentence: 'İki öğrencinin konuştuğunu duyunca...' },
    ],
  },
  'yeni-ogrenci': {
    title: 'Sınıfa Gelen Yeni Öğrenci',
    icon: '🎒',
    event: 'Okulun ilk haftasında sınıfa başka bir şehirden taşınan yeni bir öğrenci katıldı ve teneffüste tek başına oturdu.',
    wordBank: ['tanışmak', 'davet etmek', 'hoş geldin demek', 'gülümsemek', 'çekinmek', 'paylaşmak'],
    bridgeQuestion: 'Yeni bir arkadaşın okula çabuk alışması için hangi davranış en etkili olur?',
    characters: [
      { name: 'Yeni Öğrenci', icon: '🧒', color: '#7C3AED', softBg: '#F5F3FF', emotions: ['Çekingen', 'Meraklı', 'Heyecanlı'], starterSentence: 'Yeni sınıfa ilk girdiğimde...' },
      { name: 'Sınıf Arkadaşı', icon: '👧', color: '#059669', softBg: '#ECFDF5', emotions: ['Misafirperver', 'Mutlu', 'İstekli'], starterSentence: 'Onun tek başına oturduğunu görünce...' },
      { name: 'Öğretmen', icon: '👨‍🏫', color: '#0284C7', softBg: '#F0F9FF', emotions: ['Özenli', 'Destekleyici', 'Gururlu'], starterSentence: 'Sınıfa yeni arkadaşlarını tanıtırken...' },
    ],
  },
};

export const generateOfflinePerspectiveSwitcher = async (
  options: GeneratorOptions
): Promise<SingleWorksheetData[]> => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const difficulty = options.difficulty || 'Orta';
  const scenarioKey = String(cp.scenarioKey || 'kirilan-saksi');
  const scenario = SCENARIOS[scenarioKey] || SCENARIOS['kirilan-saksi'];
  const characterCount = Number(cp.characterCount) === 2 ? 2 : 3;
  const showWordBank = cp.showWordBank !== undefined ? Boolean(cp.showWordBank) : true;
  const includeEmotionTag = cp.includeEmotionTag !== undefined ? Boolean(cp.includeEmotionTag) : true;
  const includeStarterSentence =
    cp.includeStarterSentence !== undefined ? Boolean(cp.includeStarterSentence) : true;
  const includeBridgeQuestion =
    cp.includeBridgeQuestion !== undefined ? Boolean(cp.includeBridgeQuestion) : true;
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;
  const customTitle = typeof cp.customTitle === 'string' && cp.customTitle.trim() ? cp.customTitle.trim() : '';

  const characters = scenario.characters.slice(0, characterCount);
  const headers = includeEmotionTag
    ? ['Karakter', 'Benim Açımdan Bu Olay...', 'Duygu Durumu']
    : ['Karakter', 'Benim Açımdan Bu Olay...'];

  const rows = characters.map((c) =>
    includeEmotionTag
      ? [c.name, '________________________________________', c.emotions.map((e) => `[  ] ${e}`).join(' ')]
      : [c.name, '________________________________________']
  );

  const title = customTitle || 'Bakış Açısı Değiştirme';
  const blocks: Array<Record<string, unknown>> = [
    { type: 'header', content: { title, subtitle: `Zorluk: ${difficulty} · ${characterCount} Karakter` } },
    { type: 'text', content: { text: `Ortak Olay: ${scenario.event}` } },
    { type: 'table', content: { headers, rows } },
  ];

  if (showWordBank) {
    blocks.push({
      type: 'text',
      content: { text: `Kelime Bankası: ${scenario.wordBank.join(' · ')}` },
    });
  }

  const worksheet = buildCompactWorksheet({
    title,
    instruction:
      'Ortak olayı dikkatlice oku. Kendini her karakterin yerine koyarak ne hissettiğini ve ne düşündüğünü kendi cümlelerinle yaz.',
    pedagogicalNote:
      'Farklı bakış açılarını kurgulamak, üst-biliş (metacognition), duygusal farkındalık ve empati temelli okuduğunu anlama becerisini destekler.',
    difficulty,
    targetSkills: ['Üst-Biliş', 'Empati', 'Yaratıcı İfade'],
    blocks,
  });

  const payload: PerspectiveSwitcherPayload = {
    scenarioTitle: scenario.title,
    scenarioIcon: scenario.icon,
    sharedEvent: scenario.event,
    showWordBank,
    includeEmotionTag,
    includeStarterSentence,
    includeBridgeQuestion,
    includeSelfEval,
    wordBank: scenario.wordBank,
    bridgeQuestion: scenario.bridgeQuestion,
    characters,
  };

  const enriched = worksheet[0] as SingleWorksheetData & {
    activityType: ActivityType;
    perspectiveData: PerspectiveSwitcherPayload;
  };
  enriched.activityType = ActivityType.PERSPECTIVE_SWITCHER;
  enriched.perspectiveData = payload;

  return [enriched];
};
