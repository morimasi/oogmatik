import { ActivityType, GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet, resolveEffectiveDifficulty } from './compactSheetHelper';

export type RealLifeTopic = 'gunluk_hayat' | 'alisveris' | 'zaman' | 'geometri' | 'karisik';

export interface RealLifeMathQuestion {
  label: string;
  prompt: string;
  answer: string;
  hint?: string;
}

export interface RealLifeMathProblemItem {
  id: string;
  scenario: string;
  icon: string;
  text: string;
  questions: RealLifeMathQuestion[];
  level: 1 | 2 | 3;
}

export interface RealLifeMathPayload {
  topic: RealLifeTopic;
  topicLabel: string;
  difficulty: string;
  problems: RealLifeMathProblemItem[];
  showSteps: boolean;
  includeHints: boolean;
  includeSelfEval: boolean;
  showAnswerKey: boolean;
}

interface ProblemSeed {
  scenario: string;
  icon: string;
  text: string;
  questions: RealLifeMathQuestion[];
  level: 1 | 2 | 3;
}

const TOPIC_LABELS: Record<RealLifeTopic, string> = {
  gunluk_hayat: 'Günlük Hayat',
  alisveris: 'Alışveriş & Para',
  zaman: 'Zaman & Takvim',
  geometri: 'Ölçü & Geometri',
  karisik: 'Karışık',
};

const GUNLUK_HAYAT: ProblemSeed[] = [
  {
    scenario: 'Market Alışverişi',
    icon: '🛒',
    text: 'Annen seni markete gönderdi. 3 ekmek (her biri 8 TL) ve 2 litre süt (her biri 25 TL) alacaksın.',
    level: 1,
    questions: [
      { label: 'a', prompt: 'Toplam kaç TL ödersin?', answer: '74 TL', hint: 'Her ürünün tutarını ayrı ayrı hesapla, sonra topla.' },
      { label: 'b', prompt: '100 TL verirsen para üstü kaç TL olur?', answer: '26 TL', hint: '100 TL\'den toplam tutarı çıkar.' },
    ],
  },
  {
    scenario: 'Doğum Günü',
    icon: '🎂',
    text: 'Partiye 12 arkadaşın gelecek. Her kişi 3 dilim pizza yiyecek. Her pizzada 8 dilim var.',
    level: 2,
    questions: [
      { label: 'a', prompt: 'Toplam kaç dilim pizza gerekir?', answer: '36 dilim', hint: 'Kişi sayısı ile dilim sayısını çarp.' },
      { label: 'b', prompt: 'Kaç pizza sipariş etmelisin?', answer: '5 pizza', hint: '36 dilimi 8\'e böl; artan dilim varsa bir pizza daha gerekir.' },
    ],
  },
  {
    scenario: 'Kütüphane',
    icon: '📚',
    text: 'Bu ay 4 kitap okudun. Kitaplar sırasıyla 86, 124, 92 ve 158 sayfa.',
    level: 2,
    questions: [
      { label: 'a', prompt: 'Toplam kaç sayfa okudun?', answer: '460 sayfa', hint: 'Önce ikişer ikişer topla, sonra sonuçları birleştir.' },
      { label: 'b', prompt: 'Bir kitap ortalama kaç sayfa?', answer: '115 sayfa', hint: 'Toplam sayfayı kitap sayısına böl.' },
    ],
  },
  {
    scenario: 'Spor Günü',
    icon: '🏃',
    text: 'Okul bahçesinin çevresi 200 metredir. Bugün 3 tam tur attın.',
    level: 1,
    questions: [
      { label: 'a', prompt: 'Toplam kaç metre koştun?', answer: '600 metre', hint: 'Bir turun uzunluğunu tur sayısıyla çarp.' },
      { label: 'b', prompt: 'Her tur 4 dakika sürdüyse toplam kaç dakika koştun?', answer: '12 dakika', hint: 'Tur sayısını 4 dakika ile çarp.' },
    ],
  },
  {
    scenario: 'Bahçe Ekimi',
    icon: '🌱',
    text: 'Bahçeye 4 sıra domates dikeceksin. Her sıraya 6 fide konacak.',
    level: 1,
    questions: [
      { label: 'a', prompt: 'Toplam kaç fide gerekir?', answer: '24 fide', hint: 'Sıra sayısı ile fide sayısını çarp.' },
      { label: 'b', prompt: 'Her fide 5 TL ise toplam kaç TL ödersin?', answer: '120 TL', hint: 'Fide sayısını birim fiyatla çarp.' },
    ],
  },
  {
    scenario: 'Kumbara',
    icon: '🐷',
    text: '8 hafta boyunca her hafta kumbarana 15 TL attın.',
    level: 2,
    questions: [
      { label: 'a', prompt: 'Kumbarada toplam kaç TL birikti?', answer: '120 TL', hint: 'Hafta sayısı ile haftalık tutarı çarp.' },
      { label: 'b', prompt: '45 TL\'lik bir kitap alırsan kaç TL kalır?', answer: '75 TL', hint: 'Toplam paradan kitabın fiyatını çıkar.' },
    ],
  },
  {
    scenario: 'Sınıf Grupları',
    icon: '🏫',
    text: 'Sınıfta 32 öğrenci var. Öğrenciler dörderli gruplara ayrılacak.',
    level: 1,
    questions: [
      { label: 'a', prompt: 'Kaç grup oluşur?', answer: '8 grup', hint: '32\'yi 4\'e böl.' },
      { label: 'b', prompt: 'Her grup 5 kâğıt kullanırsa toplam kaç kâğıt gerekir?', answer: '40 kâğıt', hint: 'Grup sayısı ile kâğıt sayısını çarp.' },
    ],
  },
  {
    scenario: 'Su Tüketimi',
    icon: '💧',
    text: 'Günde 4 şişe su içiyorsun. Her şişe 500 mililitredir.',
    level: 2,
    questions: [
      { label: 'a', prompt: 'Günde toplam kaç litre su içersin?', answer: '2 litre', hint: '4 × 500 mL = 2000 mL. 1000 mL = 1 L.' },
      { label: 'b', prompt: 'Bir haftada (7 gün) toplam kaç litre içersin?', answer: '14 litre', hint: 'Günlük litre miktarını 7 ile çarp.' },
    ],
  },
];

const ALISVERIS: ProblemSeed[] = [
  {
    scenario: 'Kırtasiye',
    icon: '✏️',
    text: 'Kalem 12 TL, defter 28 TL, silgi 6 TL.',
    level: 1,
    questions: [
      { label: 'a', prompt: 'Üçünün toplamı kaç TL tutar?', answer: '46 TL', hint: 'Küçük saymalarla başla: 28 + 12 = 40.' },
      { label: 'b', prompt: '50 TL verdin, para üstü kaç TL alırsın?', answer: '4 TL', hint: '50 TL\'den toplam tutarı çıkar.' },
    ],
  },
  {
    scenario: 'İndirimli Tişört',
    icon: '👕',
    text: 'Bir tişörtün fiyatı 120 TL. Mağazada %25 indirim var.',
    level: 3,
    questions: [
      { label: 'a', prompt: 'İndirim tutarı kaç TL?', answer: '30 TL', hint: '%25, 4\'te 1 demektir. 120\'yi 4\'e böl.' },
      { label: 'b', prompt: 'İndirimli fiyat kaç TL?', answer: '90 TL', hint: '120 TL\'den indirimi çıkar.' },
    ],
  },
  {
    scenario: 'Meyve Fiyatları',
    icon: '🍎',
    text: '3 kg elma 24 TL, 5 kg portakal 35 TL.',
    level: 2,
    questions: [
      { label: 'a', prompt: 'Elmanın 1 kg fiyatı kaç TL?', answer: '8 TL', hint: '24\'ü 3\'e böl.' },
      { label: 'b', prompt: 'Hangisinin kilosu daha ucuzdur?', answer: 'Portakal (7 TL/kg)', hint: 'İkinin de 1 kg fiyatını bulup karşılaştır.' },
    ],
  },
  {
    scenario: 'Bütçe Kararı',
    icon: '👟',
    text: '250 TL bütçen var. Ayakkabı 180 TL, çorap 45 TL.',
    level: 2,
    questions: [
      { label: 'a', prompt: 'Ayakkabıyı alırsan kaç TL kalır?', answer: '70 TL', hint: '250\'den 180\'i çıkar.' },
      { label: 'b', prompt: 'Kalan parayla çorap alabilir misin? Alırsan kaç TL kalır?', answer: 'Evet, 25 TL kalır', hint: '70 ile 45\'i karşılaştır, sonra çıkar.' },
    ],
  },
  {
    scenario: 'Pastane',
    icon: '🥐',
    text: '2 simit (her biri 12 TL), 1 poğaça (15 TL) ve 2 çay (her biri 10 TL) aldın.',
    level: 2,
    questions: [
      { label: 'a', prompt: 'Toplam kaç TL ödersin?', answer: '59 TL', hint: 'Simit: 24 TL, çay: 20 TL. Hepsini topla.' },
      { label: 'b', prompt: '100 TL verdin, para üstü kaç TL?', answer: '41 TL', hint: '100\'den 59\'u çıkar.' },
    ],
  },
  {
    scenario: 'Harçlık',
    icon: '💰',
    text: '60 TL harçlığın var. 3 gün boyunca her gün 15 TL harcadın.',
    level: 1,
    questions: [
      { label: 'a', prompt: 'Toplam kaç TL harcadın?', answer: '45 TL', hint: '3 ile 15\'i çarp.' },
      { label: 'b', prompt: 'Kaç TL harçlığın kaldı?', answer: '15 TL', hint: '60\'tan 45\'i çıkar.' },
    ],
  },
  {
    scenario: 'Okul Alışverişi',
    icon: '📒',
    text: 'Defter 20 TL, kalem 8 TL. 5 defter ve 3 kalem alacaksın.',
    level: 2,
    questions: [
      { label: 'a', prompt: 'Defterler toplam kaç TL tutar?', answer: '100 TL', hint: '5 ile 20\'yi çarp.' },
      { label: 'b', prompt: 'Kalemlerle birlikte toplam kaç TL ödersin?', answer: '124 TL', hint: 'Kalemler 3 × 8 = 24 TL. Defter tutarına ekle.' },
    ],
  },
  {
    scenario: 'Cüzdan',
    icon: '👛',
    text: 'Cüzdanında 100 TL, 50 TL ve iki tane 20 TL var.',
    level: 2,
    questions: [
      { label: 'a', prompt: 'Cüzdanda toplam kaç TL var?', answer: '190 TL', hint: 'İki tane 20 TL = 40 TL. Hepsini topla.' },
      { label: 'b', prompt: '35 TL harcarsan kaç TL kalır?', answer: '155 TL', hint: '190\'dan 35\'i çıkar.' },
    ],
  },
];

const ZAMAN: ProblemSeed[] = [
  {
    scenario: 'Okul Zili',
    icon: '⏰',
    text: 'Okul saat 08:30\'da başlıyor. İlk ders 45 dakika sürüyor.',
    level: 1,
    questions: [
      { label: 'a', prompt: 'Teneffüs saat kaçta başlar?', answer: '09:15', hint: '08:30\'a 45 dakika ekle.' },
      { label: 'b', prompt: 'Teneffüs 15 dakika sürerse ikinci ders saat kaçta başlar?', answer: '09:30', hint: '09:15\'e 15 dakika ekle.' },
    ],
  },
  {
    scenario: 'Sinema Filmi',
    icon: '🎬',
    text: 'Film saat 14:00\'te başladı ve 1 saat 30 dakika sürdü.',
    level: 1,
    questions: [
      { label: 'a', prompt: 'Film saat kaçta biter?', answer: '15:30', hint: '14:00\'e 1 saat, sonra 30 dakika ekle.' },
      { label: 'b', prompt: 'Film 20 dakika gecikmeli başlarsa saat kaçta biter?', answer: '15:50', hint: '15:30\'a 20 dakika ekle.' },
    ],
  },
  {
    scenario: 'Akşam Yemeği',
    icon: '🍽️',
    text: 'Akşam yemeği saat 19:00\'da. Şu an saat 17:30.',
    level: 2,
    questions: [
      { label: 'a', prompt: 'Yemeğe kaç dakika kaldı?', answer: '90 dakika', hint: '17:30\'dan 19:00\'a kaç dakika var? 30 + 60.' },
      { label: 'b', prompt: 'Yarım saat sonra saat kaç olur?', answer: '18:00', hint: '17:30\'a 30 dakika ekle.' },
    ],
  },
  {
    scenario: 'Süre Hesaplama',
    icon: '⌛',
    text: 'Bir etkinlik 2 saat 15 dakika sürüyor.',
    level: 2,
    questions: [
      { label: 'a', prompt: 'Bu süre kaç dakikadır?', answer: '135 dakika', hint: '2 saat = 120 dakika. 15 dakikayı ekle.' },
      { label: 'b', prompt: 'Bu sürenin 30 dakika eksiği kaç dakikadır?', answer: '105 dakika', hint: '135\'ten 30\'u çıkar.' },
    ],
  },
  {
    scenario: 'Uyku Düzeni',
    icon: '🛏️',
    text: 'Saat 21:30\'da yattın ve sabah 07:00\'de uyandın.',
    level: 3,
    questions: [
      { label: 'a', prompt: 'Kaç saat uyudun?', answer: '9 saat 30 dakika', hint: '21:30\'dan 24:00\'a 2 saat 30 dakika, 07:00\'a 7 saat daha.' },
      { label: 'b', prompt: '8 saat uyumak için saat kaçta yatmalısın?', answer: '23:00', hint: '07:00\'dan 8 saat geri say.' },
    ],
  },
  {
    scenario: 'Hafta ve Gün',
    icon: '📅',
    text: 'Bir etkinlik 3 hafta 2 gün sürdü.',
    level: 2,
    questions: [
      { label: 'a', prompt: 'Bu süre kaç gündür?', answer: '23 gün', hint: '1 hafta = 7 gün. 3 × 7 = 21, 2 gün daha ekle.' },
      { label: 'b', prompt: '1 hafta 5 gün daha eklenirse toplam kaç gün olur?', answer: '35 gün', hint: '1 hafta 5 gün = 12 gün. 23 + 12.' },
    ],
  },
  {
    scenario: 'Otobüs Saatleri',
    icon: '🚌',
    text: 'Otobüsler her 5 dakikada bir kalkıyor. İlk otobüs saat 10:00\'da kalkıyor.',
    level: 2,
    questions: [
      { label: 'a', prompt: '10:35 otobüsü kaçıncı otobüstür?', answer: '8. otobüs', hint: '10:00 birinci otobüs. Her 5 dakika bir say.' },
      { label: 'b', prompt: '10:00\'dan sonra 6. otobüs saat kaçta kalkar?', answer: '10:25', hint: '6. otobüs için 5 kez 5 dakika ekle.' },
    ],
  },
  {
    scenario: 'Zaman Ekleme',
    icon: '🕒',
    text: 'Şu an saat 15:45. 40 dakika sonra ne olacak?',
    level: 1,
    questions: [
      { label: 'a', prompt: '40 dakika sonra saat kaç olur?', answer: '16:25', hint: '15:45\'e 15 dakika ekle: 16:00. Kalan 25 dakikayı ekle.' },
      { label: 'b', prompt: 'Bir 45 dakika daha geçerse saat kaç olur?', answer: '16:30', hint: '16:25\'e 5 dakika ekle: 16:30.' },
    ],
  },
];

const GEOMETRI: ProblemSeed[] = [
  {
    scenario: 'Dikdörtgen Bahçe',
    icon: '📐',
    text: 'Bir dikdörtgenin uzun kenarı 18 cm, kısa kenarı 9 cm.',
    level: 2,
    questions: [
      { label: 'a', prompt: 'Dikdörtgenin alanı kaç cm²?', answer: '162 cm²', hint: 'Alan = uzun kenar × kısa kenar.' },
      { label: 'b', prompt: 'Dikdörtgenin çevresi kaç cm?', answer: '54 cm', hint: 'Çevre = 2 × (18 + 9).' },
    ],
  },
  {
    scenario: 'Kare',
    icon: '🔲',
    text: 'Bir karenin kenar uzunluğu 7 cm.',
    level: 1,
    questions: [
      { label: 'a', prompt: 'Karenin çevresi kaç cm?', answer: '28 cm', hint: 'Çevre = 4 × kenar.' },
      { label: 'b', prompt: 'Karenin alanı kaç cm²?', answer: '49 cm²', hint: 'Alan = kenar × kenar.' },
    ],
  },
  {
    scenario: 'Bahçe Çiti',
    icon: '🪴',
    text: 'Kare şeklindeki bahçenin bir kenarı 12 metredir. Çevresine 3 sıra tel çekilecek.',
    level: 2,
    questions: [
      { label: 'a', prompt: 'Bahçenin çevresi kaç metredir?', answer: '48 metre', hint: 'Çevre = 4 × 12.' },
      { label: 'b', prompt: '3 sıra tel için toplam kaç metre tel gerekir?', answer: '144 metre', hint: 'Çevreyi 3 ile çarp.' },
    ],
  },
  {
    scenario: 'Kumaş Kesme',
    icon: '🧵',
    text: '2 metrelik kumaştan her biri 25 cm olan 7 parça kesildi.',
    level: 3,
    questions: [
      { label: 'a', prompt: 'Kesilen parçalar toplam kaç cm\'dir?', answer: '175 cm', hint: '2 m = 200 cm. 7 × 25.' },
      { label: 'b', prompt: 'Kumaştan kaç cm kaldı?', answer: '25 cm', hint: '200\'den 175\'i çıkar.' },
    ],
  },
  {
    scenario: 'Kitap Rafı',
    icon: '📚',
    text: 'Her kitap 3 cm kalınlığındadır. Rafın yüksekliği 60 cm\'dir.',
    level: 2,
    questions: [
      { label: 'a', prompt: '8 kitap üst üste konursa kaç cm yer kaplar?', answer: '24 cm', hint: '8 × 3 cm.' },
      { label: 'b', prompt: 'Rafa en fazla kaç kitap sığar?', answer: '20 kitap', hint: '60\'ı 3\'e böl.' },
    ],
  },
  {
    scenario: 'Su Şişesi',
    icon: '🍶',
    text: 'Bir su şişesi 500 mL su alıyor. Günde 4 şişe içiyorsun.',
    level: 2,
    questions: [
      { label: 'a', prompt: 'Günde kaç mL su içersin?', answer: '2000 mL', hint: '4 × 500 mL.' },
      { label: 'b', prompt: 'Bu kaç litre eder?', answer: '2 litre', hint: '1000 mL = 1 L.' },
    ],
  },
  {
    scenario: 'Dikdörtgen Tarla',
    icon: '🌾',
    text: '20 m uzunluğunda, 15 m genişliğinde dikdörtgen bir tarla var. Her metrekareye 2 fide dikilecek.',
    level: 2,
    questions: [
      { label: 'a', prompt: 'Tarlanın alanı kaç m²?', answer: '300 m²', hint: 'Alan = 20 × 15.' },
      { label: 'b', prompt: 'Toplam kaç fide gerekir?', answer: '600 fide', hint: 'Alanı 2 ile çarp.' },
    ],
  },
  {
    scenario: 'Kurdele',
    icon: '🎀',
    text: '3 metrelik kurdeleden 40 cm\'lik 7 parça kesildi.',
    level: 2,
    questions: [
      { label: 'a', prompt: 'Kesilen parçalar toplam kaç cm\'dir?', answer: '280 cm', hint: '3 m = 300 cm. 7 × 40.' },
      { label: 'b', prompt: 'Kurdeleden kaç cm kaldı?', answer: '20 cm', hint: '300\'den 280\'i çıkar.' },
    ],
  },
];

const TOPIC_POOLS: Record<Exclude<RealLifeTopic, 'karisik'>, ProblemSeed[]> = {
  gunluk_hayat: GUNLUK_HAYAT,
  alisveris: ALISVERIS,
  zaman: ZAMAN,
  geometri: GEOMETRI,
};

const TOPIC_ALIASES: Record<string, RealLifeTopic> = {
  gunluk_hayat: 'gunluk_hayat',
  'günlük_hayat': 'gunluk_hayat',
  'günlük hayat': 'gunluk_hayat',
  alisveris: 'alisveris',
  'alışveriş': 'alisveris',
  zaman: 'zaman',
  geometri: 'geometri',
  karisik: 'karisik',
  'karışık': 'karisik',
};

const normalizeDifficulty = (raw: string): 'Kolay' | 'Orta' | 'Zor' => {
  const value = raw.trim().toLowerCase();
  if (value === 'başlangıç' || value === 'baslangic' || value === 'kolay') return 'Kolay';
  if (value === 'zor' || value === 'karmaşık' || value === 'karmasik') return 'Zor';
  return 'Orta';
};

const getPool = (topic: RealLifeTopic): ProblemSeed[] => {
  if (topic !== 'karisik') return TOPIC_POOLS[topic];
  const lists = Object.values(TOPIC_POOLS);
  const merged: ProblemSeed[] = [];
  const maxLen = Math.max(...lists.map((list) => list.length));
  for (let i = 0; i < maxLen; i++) {
    for (const list of lists) {
      if (list[i]) merged.push(list[i]);
    }
  }
  return merged;
};

const orderPool = (pool: ProblemSeed[], difficulty: 'Kolay' | 'Orta' | 'Zor'): ProblemSeed[] => {
  const ordered = [...pool];
  if (difficulty === 'Kolay') return ordered.sort((a, b) => a.level - b.level);
  if (difficulty === 'Zor') return ordered.sort((a, b) => b.level - a.level);
  return ordered;
};

export const generateOfflineRealLifeMath = async (
  options: GeneratorOptions
): Promise<SingleWorksheetData[]> => {
  const opts = options as Record<string, unknown>;
  const cp = (opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>;
  const legacy = (opts.customSettings && typeof opts.customSettings === 'object' ? opts.customSettings : {}) as Record<string, unknown>;
  const nested = (opts.realLifeMath && typeof opts.realLifeMath === 'object' ? opts.realLifeMath : {}) as Record<string, unknown>;
  // Öncelik: customParams > customSettings (geriye dönük) > options (üst düzey) > nested
  const pick = <T,>(key: string, fallback: T): T => {
    const sources: Record<string, unknown>[] = [cp, legacy, opts, nested];
    for (const src of sources) {
      const val = src[key];
      if (val !== undefined && val !== null && val !== '') return val as T;
    }
    return fallback;
  };

  const rawTopic = String(pick('topic', 'gunluk_hayat'));
  const topic: RealLifeTopic = TOPIC_ALIASES[rawTopic] || 'gunluk_hayat';

  const difficulty = normalizeDifficulty(
    String(pick('difficulty', resolveEffectiveDifficulty(options)))
  );
  const rawCount = Number(pick('itemCount', NaN));
  const itemCount = Number.isFinite(rawCount) && rawCount > 0 ? Math.min(Math.max(Math.round(rawCount), 2), 8) : 5;

  const pool = orderPool(getPool(topic), difficulty);
  const problems: RealLifeMathProblemItem[] = Array.from({ length: itemCount }, (_, index) => {
    const seed = pool[index % pool.length];
    return {
      id: `rlm_${index + 1}`,
      scenario: seed.scenario,
      icon: seed.icon,
      text: seed.text,
      questions: seed.questions.map((question) => ({ ...question })),
      level: seed.level,
    };
  });

  const showSteps = pick<boolean>('showSteps', true) !== false;
  const includeHints = pick<boolean>('includeHints', true) !== false;
  const includeSelfEval = pick<boolean>('includeSelfEval', true) !== false;
  const showAnswerKey = Boolean(pick('showAnswerKey', false));
  const topicLabel = TOPIC_LABELS[topic];

  const title = 'Gerçek Hayat Matematik Problemleri';
  const instruction = `${topicLabel} senaryolarını okuyun. Her soruda işleminizi yazın, sonucu ilgili kutuya yazın.`;
  const pedagogicalNote =
    'Gerçek hayat senaryoları, dört işlem becerilerini günlük yaşam problemleriyle ilişkilendirir; öğrencinin işlem adımlarını yazması çalışma belleğini ve planlama becerisini destekler.';

  const worksheet = buildCompactWorksheet({
    title,
    instruction,
    pedagogicalNote,
    difficulty,
    targetSkills: ['Problem Çözme', 'Dört İşlem', 'Günlük Yaşam Matematiği'],
    options,
    blocks: [
      {
        type: 'header',
        content: {
          title,
          subtitle: `Zorluk: ${difficulty} · Konu: ${topicLabel} · ${problems.length} Problem`,
        },
      },
      ...problems.map((problem) => ({
        type: 'text',
        content: {
          text: `${problem.scenario}\n${problem.text}\n${problem.questions
            .map((question) => `${question.label}) ${question.prompt}`)
            .join('\n')}`,
        },
      })),
    ],
  });

  const payload: RealLifeMathPayload = {
    topic,
    topicLabel,
    difficulty,
    problems,
    showSteps,
    includeHints,
    includeSelfEval,
    showAnswerKey,
  };

  const page = worksheet[0] as SingleWorksheetData & {
    activityType: ActivityType;
    realLifeMathData: RealLifeMathPayload;
  };
  page.activityType = ActivityType.REAL_LIFE_MATH_PROBLEMS;
  page.realLifeMathData = payload;

  return [page];
};
