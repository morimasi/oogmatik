import { ActivityType, GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet, resolveCompactCount } from './compactSheetHelper';

export interface PhonemeContrastPayload {
  targetPair: string;
  letterA: string;
  letterB: string;
  highlightTargetLetters: boolean;
  includePracticeLine: boolean;
  includeSelfEval: boolean;
  pairs: Array<{ hint: string; optA: string; optB: string; rawText: string }>;
}

const PAIR_POOLS: Record<string, Array<[string, string]>> = {
  'b-d': [
    ['Arıların yaptığı tatlı besin', 'bal / dal'],
    ['Ağacın ince kolu', 'dal / bal'],
    ['Denizde yüzen küçük tekne', 'bot / dot'],
    ['Kışın giyilen ayakkabı', 'bot / pot'],
    ['İçine su doldurulan büyük kap', 'bidon / didon'],
    ['Okulda çalınan sesli uyarı', 'zil / dil'],
    ['Kalp atışı veya saat sesi', 'tik / dik'],
    ['Toprakta büyüyen küçük ağaç', 'fidan / bidan'],
  ],
  'm-n': [
    ['Kahvaltıda yenen beyaz peynirli hamur işi', 'börek / nörek'],
    ['Denizde yaşayan büyük canlı', 'balina / balima'],
    ['Gece gökyüzünde parlayan ay ışığı', 'mehtap / nehtap'],
    ['İçinde çiçek yetişen toprak kap', 'saksı / maksı'],
    ['Meyve veren ağaç türü', 'nar / mar'],
    ['Yazı yazılan küçük defter', 'not / mot'],
    ['Elbise dikilen makine', 'makine / nakine'],
    ['Soğuk kış mevsimi ayı', 'mart / nart'],
  ],
  'f-v': [
    ['Karanlığı aydınlatan araç', 'fener / vener'],
    ['İçinde çiçek duran cam kap', 'vazo / fazo'],
    ['Bahçede yetiştirilen sebze', 'fasulye / vasulye'],
    ['Haberleşme aracı', 'telefon / televon'],
    ['Kuşların yaşadığı yuva', 'yuva / yufa'],
    ['Deniz taşıtı', 'vapur / fapur'],
    ['Sıcak içecek kabı', 'fincan / vincan'],
    ['Duvar saati', 'vakit / fakit'],
  ],
  's-z': [
    ['Zamanı gösteren araç', 'saat / zaat'],
    ['Okulda teneffüs bildiren ses', 'zil / sil'],
    ['Deniz kenarındaki ince kum', 'sahil / zahil'],
    ['Sebze doğranan mutfak eşyası', 'süzgeç / züzgeç'],
    ['Kışın yağan beyaz yağış', 'kar / sar'],
    ['Müzik aleti', 'saz / zas'],
    ['Doğru ve net söz', 'söz / zöz'],
    ['Bahçedeki yeşil bitki', 'sebze / zebze'],
  ],
  'p-b': [
    ['İçinde eşya taşınan büyük torba', 'paket / baket'],
    ['Ağaçtan düşen sarı örtü', 'yaprak / yabrak'],
    ['Kuşların yuvasını koruyan çit', 'bahçe / pahçe'],
    ['Kahvaltıda yenen sıcak ekmek', 'poğaça / boğaça'],
    ['Hızlı koşan evcil hayvan', 'köpek / köbek'],
    ['Çocukların oynadığı renkli küre', 'top / tob'],
    ['Geceleri gökyüzünde parlayan ışık', 'balon / palon'],
    ['Okul çantasındaki yazım aracı', 'kalem / balem'],
  ],
  't-d': [
    ['Yüksek ve büyük yer şekli', 'dağ / tağ'],
    ['Ayağımıza giydiğimiz eşya', 'terlik / derlik'],
    ['Üzerinde yemek yenilen eşya', 'masa / dasa'],
    ['Okulda oturduğumuz sıra', 'sıra / dıra'],
    ['Uçabilen büyük araç', 'uçak / duçak'],
    ['Denizde yüzen canlı', 'balık / dalık'],
    ['Kapıyı açmaya yarayan araç', 'anahtar / anahdar'],
    ['İçine su konulan kap', 'bardak / bartak'],
  ],
};

export const generateOfflinePhonemeContrastStudio = async (
  options: GeneratorOptions
): Promise<SingleWorksheetData[]> => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const difficulty = options.difficulty || 'Orta';
  const targetPair = String(cp.targetPair || 'b-d');
  const [letterA = 'b', letterB = 'd'] = targetPair.split('-');
  const count = Math.min(Math.max(resolveCompactCount(options, 6), 4), 8);
  const highlightTargetLetters =
    cp.highlightTargetLetters !== undefined ? Boolean(cp.highlightTargetLetters) : true;
  const includePracticeLine =
    cp.includePracticeLine !== undefined ? Boolean(cp.includePracticeLine) : true;
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;
  const customTitle = typeof cp.customTitle === 'string' && cp.customTitle.trim() ? cp.customTitle.trim() : '';

  const pool = PAIR_POOLS[targetPair] || PAIR_POOLS['b-d'];
  const sliced = pool.slice(0, count);
  const title = customTitle || 'Karıştırılan Harf & Ses Çiftleri Matrisi';

  const worksheet = buildCompactWorksheet({
    title,
    instruction: `Hedef ses çiftine (${letterA} / ${letterB}) dikkat ederek anlam ipucuna uyan doğru kelimeyi daire içine alın.`,
    pedagogicalNote:
      'Minimal çiftler (minimal pairs), görsel veya işitsel olarak karıştırılan harfleri anlam bağlamında kalıcı olarak ayrıştırır.',
    difficulty,
    targetSkills: ['Fonolojik Ayrıştırma', 'Görsel Dikkat', 'Kelime Tanıma'],
    blocks: [
      {
        type: 'header',
        content: {
          title,
          subtitle: `Zorluk: ${difficulty} · Çift: ${targetPair.toUpperCase()}`,
        },
      },
      {
        type: 'table',
        content: { headers: ['Anlam İpucu', 'Doğru Kelimeyi Seç'], rows: sliced },
      },
    ],
  });

  const payload: PhonemeContrastPayload = {
    targetPair,
    letterA,
    letterB,
    highlightTargetLetters,
    includePracticeLine,
    includeSelfEval,
    pairs: sliced.map(([hint, rawText]) => {
      const [optA = '', optB = ''] = rawText.split('/').map((s) => s.trim());
      return { hint, optA, optB, rawText };
    }),
  };

  const enriched = worksheet[0] as SingleWorksheetData & {
    activityType: ActivityType;
    phonemeContrastData: PhonemeContrastPayload;
  };
  enriched.activityType = ActivityType.PHONEME_CONTRAST_STUDIO;
  enriched.phonemeContrastData = payload;

  return [enriched];
};
