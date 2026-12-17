import { GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet, resolveCompactCount } from './compactSheetHelper';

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
};

export const generateOfflinePhonemeContrastStudio = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  const targetPair = (options.customParams?.targetPair as string) || 'b-d';
  const count = resolveCompactCount(options, 6);
  const pool = PAIR_POOLS[targetPair] || PAIR_POOLS['b-d'];
  const pairs = pool.slice(0, count);

  return buildCompactWorksheet({
    title: 'Karıştırılan Harf & Ses Çiftleri Matrisi',
    instruction: `Hedef ses çiftine (${targetPair}) dikkat ederek doğru kelimeyi daire içine alın.`,
    pedagogicalNote: 'Minimal çiftler (minimal pairs), görsel veya işitsel olarak karıştırılan harfleri anlam bağlamında kalıcı olarak ayrıştırır.',
    difficulty,
    targetSkills: ['Fonolojik Ayrıştırma', 'Görsel Dikkat', 'Kelime Tanıma'],
    blocks: [
      { type: 'header', content: { title: 'Karıştırılan Harf & Ses Çiftleri', subtitle: `Zorluk: ${difficulty} · Çift: ${targetPair.toUpperCase()}` } },
      { type: 'table', content: { headers: ['Anlam İpucu', 'Doğru Kelimeyi Seç'], rows: pairs } },
    ],
  });
};
