import { GeneratorOptions, SingleWorksheetData } from '../../types';

const resolveCount = (options: GeneratorOptions, fallback = 6): number => {
  if (options.itemCount) return Math.min(Math.max(Number(options.itemCount), 3), 10);
  if (options.difficulty === 'Kolay') return 4;
  if (options.difficulty === 'Zor') return 8;
  return fallback;
};

const buildCompactSheet = (params: {
  title: string;
  instruction: string;
  pedagogicalNote: string;
  difficulty: string;
  targetSkills: string[];
  blocks: Array<Record<string, unknown>>;
}): SingleWorksheetData[] => [
  {
    title: params.title,
    instruction: params.instruction,
    pedagogicalNote: params.pedagogicalNote,
    difficultyLevel: params.difficulty,
    targetSkills: params.targetSkills,
    printProfile: 'worksheet',
    singlePageFit: true,
    layoutArchitecture: {
      compact: true,
      blocks: params.blocks,
    },
  } as unknown as SingleWorksheetData,
];

export const generateOfflineProsodyRhythmLab = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  const stressMode = (options.customParams?.stressMode as string) || 'syllable';
  return buildCompactSheet({
    title: 'Vurgulu Prozodi & Ritim Okuma',
    instruction: 'Durak işaretlerine (/ kısa nefes, // tam durak) dikkat ederek metni ritmik okuyun ve tonlamayı işaretleyin.',
    pedagogicalNote: 'Prozodi çalışması, disleksi desteğine ihtiyacı olan öğrencinin kelimeleri tek tek çözmekten anlamlı bütünlere geçmesini sağlar.',
    difficulty,
    targetSkills: ['Prozodi & Tonlama', 'Akıcı Okuma', 'Noktalama Farkındalığı'],
    blocks: [
      { type: 'header', content: { title: 'Vurgulu Prozodi & Ritim Okuma', subtitle: `Zorluk: ${difficulty} · Vurgu: ${stressMode}` } },
      {
        type: 'text',
        content: {
          text: 'Sabah erken / KALK-tım, // pencereden DIŞ-a-rı / BAK-tım. // Acaba bugün KAR / YAĞ-a-cak mı? // Ne güzel bir GÜN / BAŞ-lı-yor!',
        },
      },
      {
        type: 'table',
        content: {
          headers: ['Cümle', 'Tonlama Türü (Düz / Soru / Heyecan)'],
          rows: [
            ['1. Sabah erken kalktım.', '[  ] Düz   [  ] Soru   [  ] Heyecan'],
            ['2. Acaba bugün kar yağacak mı?', '[  ] Düz   [  ] Soru   [  ] Heyecan'],
            ['3. Ne güzel bir gün başlıyor!', '[  ] Düz   [  ] Soru   [  ] Heyecan'],
          ],
        },
      },
    ],
  });
};

export const generateOfflinePhonemeContrastStudio = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  const targetPair = (options.customParams?.targetPair as string) || 'b-d';
  const count = resolveCount(options, 6);
  const pairs = [
    ['Arıların yaptığı tatlı besin', 'bal / dal'],
    ['Ağacın ince kolu', 'dal / bal'],
    ['Denizde yüzen taşıt', 'bot / dot'],
    ['Kışın giyilen ayakkabı', 'bot / pot'],
    ['İçine eşya konulan kap', 'kap / gap'],
    ['Süt içilen küçük bardak', 'fincan / vincan'],
    ['Müzik dinlenen cihaz', 'radyo / ladyo'],
    ['Yazı yazılan araç', 'kalem / galem'],
  ].slice(0, count);

  return buildCompactSheet({
    title: 'Karıştırılan Harf & Ses Çiftleri Matrisi',
    instruction: `Hedef ses çiftine (${targetPair}) dikkat ederek doğru kelimeyi daire içine alın.`,
    pedagogicalNote: 'Minimal çiftler (minimal pairs), görsel veya işitsel olarak karıştırılan harfleri anlam bağlamında kalıcı olarak ayrıştırır.',
    difficulty,
    targetSkills: ['Fonolojik Ayrıştırma', 'Görsel Dikkat', 'Kelime Tanıma'],
    blocks: [
      { type: 'header', content: { title: 'Karıştırılan Harf & Ses Çiftleri', subtitle: `Zorluk: ${difficulty} · Çift: ${targetPair.toUpperCase()}` } },
      {
        type: 'table',
        content: {
          headers: ['Anlam İpucu', 'Doğru Kelimeyi Seç'],
          rows: pairs,
        },
      },
    ],
  });
};

export const generateOfflineInferenceDetective = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  const count = Math.min(resolveCount(options, 3), 4);
  const cases = [
    ['Kerem şemsiyesini evde unuttu; döndüğünde saçlarından sular damlıyordu.', 'Saçlarından sular damlıyor', '________'],
    ['Elif montunu giyip atkısını sardı, camdaki buz çiçeklerine baktı.', 'Mont, atkı, buz çiçekleri', '________'],
    ['Mert boş tabağını mutfağa götürüp ellerini yıkadı.', 'Boş tabak', '________'],
    ['Zeynep alarmı kurmadan uyudu ve güneş yükseldiğinde telaşla uyandı.', 'Güneş yükseldi, telaşlandı', '________'],
  ].slice(0, count);

  return buildCompactSheet({
    title: 'Çıkarım & İpucu Dedektifi',
    instruction: 'Metindeki ipucunu okuyun, ön bilginizle birleştirerek çıkarımınızı yazın.',
    pedagogicalNote: 'Çıkarım yapma, metinde doğrudan yazmayan bilgiyi ipuçlarından yapılandırarak okuduğunu anlama derinliğini artırır.',
    difficulty,
    targetSkills: ['Çıkarım Yapma', 'Neden-Sonuç İlişkisi', 'Eleştirel Okuma'],
    blocks: [
      { type: 'header', content: { title: 'Çıkarım & İpucu Dedektifi', subtitle: `Zorluk: ${difficulty}` } },
      {
        type: 'table',
        content: {
          headers: ['Vaka Metni', 'Metindeki İpucu', 'Çıkarımım'],
          rows: cases,
        },
      },
    ],
  });
};

export const generateOfflinePerspectiveSwitcher = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  return buildCompactSheet({
    title: 'Bakış Açısı Değiştirme',
    instruction: 'Aşağıdaki olayı farklı karakterlerin gözünden birer cümleyle anlatın.',
    pedagogicalNote: 'Farklı bakış açılarını kurgulamak, üst-biliş (metacognition) ve empati temelli anlama becerisini destekler.',
    difficulty,
    targetSkills: ['Üst-Biliş', 'Empati', 'Yaratıcı İfade'],
    blocks: [
      { type: 'header', content: { title: 'Bakış Açısı Değiştirme', subtitle: `Zorluk: ${difficulty}` } },
      { type: 'text', content: { text: 'Ortak Olay: Bahçedeki top pencereye çarptı ve saksı devrildi.' } },
      {
        type: 'table',
        content: {
          headers: ['Karakter', 'Benim Açımdan Bu Olay...'],
          rows: [
            ['Topu Atan Çocuk', '________________________________________'],
            ['Ev Sahibi', '________________________________________'],
            ['Bahçedeki Kedi', '________________________________________'],
          ],
        },
      },
    ],
  });
};

export const generateOfflineNumberLineJumper = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  const range = (options.customParams?.range as string) || '0-100';
  const count = resolveCount(options, 5);
  const rows = [
    ['24', '+10, +10', '____'],
    ['35', '+10, +5', '____'],
    ['48', '+10, +10, +10', '____'],
    ['62', '-10, -10', '____'],
    ['80', '-10, -5', '____'],
    ['15', '+20, +5', '____'],
    ['90', '-20, -10', '____'],
    ['42', '+10, +8', '____'],
  ].slice(0, count);

  return buildCompactSheet({
    title: 'Sayı Doğrusu Zıplama & Tahmin',
    instruction: `Sayı doğrusu (${range}) üzerinde başlangıç sayısından verilen zıplamaları yaparak hedef sayıyı bulun.`,
    pedagogicalNote: 'Sayı doğrusu üzerinde zıplama, diskalkuli desteğine ihtiyacı olan öğrencilerde sayı hissini ve onluk geçişlerini somutlaştırır.',
    difficulty,
    targetSkills: ['Sayı Hissi', 'Zihinden Toplama/Çıkarma', 'Tahmin'],
    blocks: [
      { type: 'header', content: { title: 'Sayı Doğrusu Zıplama & Tahmin', subtitle: `Zorluk: ${difficulty} · Aralık: ${range}` } },
      {
        type: 'table',
        content: {
          headers: ['Başlangıç Sayısı', 'Zıplama Adımları', 'Ulaşılan Sayı'],
          rows,
        },
      },
    ],
  });
};

export const generateOfflineBudgetPlannerLab = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  const budgetLimit = Number(options.customParams?.budgetLimit) || (difficulty === 'Kolay' ? 50 : difficulty === 'Zor' ? 200 : 100);
  return buildCompactSheet({
    title: 'Gerçek Hayat Fatura & Bütçe Simülasyonu',
    instruction: `Toplam ${budgetLimit} TL bütçeniz var. Listeden en az 3 ürün seçerek toplam tutarı ve para üstünü hesaplayın.`,
    pedagogicalNote: 'Günlük yaşam bütçe problemleri, dört işlem becerisini gerçek hayat karar verme süreçleriyle birleştirir.',
    difficulty,
    targetSkills: ['Dört İşlem', 'Bütçe Yönetimi', 'Problem Çözme'],
    blocks: [
      { type: 'header', content: { title: 'Gerçek Hayat Bütçe Simülasyonu', subtitle: `Zorluk: ${difficulty} · Bütçe: ${budgetLimit} TL` } },
      {
        type: 'table',
        content: {
          headers: ['Ürün', 'Birim Fiyat', 'Seçilen Adet', 'Ara Toplam'],
          rows: [
            ['Defter', '25 TL', '____', '____ TL'],
            ['Kalem Seti', '30 TL', '____', '____ TL'],
            ['Silgi', '10 TL', '____', '____ TL'],
            ['Boya Kalemi', '45 TL', '____', '____ TL'],
          ],
        },
      },
      { type: 'text', content: { text: `Genel Toplam: ______ TL   |   Kalan Para Üstü (${budgetLimit} TL - Toplam): ______ TL` } },
    ],
  });
};

export const generateOfflineDualTaskMemory = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  const count = resolveCount(options, 4);
  const rows = [
    ['4 + 3 = ____', '★'],
    ['6 + 2 = ____', '▲'],
    ['9 - 4 = ____', '●'],
    ['5 + 5 = ____', '■'],
    ['8 - 3 = ____', '◆'],
    ['7 + 2 = ____', '★'],
    ['10 - 6 = ____', '▲'],
    ['3 + 6 = ____', '●'],
  ].slice(0, count);

  return buildCompactSheet({
    title: 'Çift Görevli Çalışma Belleği',
    instruction: '1. İşlemleri çözün. 2. Her satırın sonundaki sembolü aklınızda tutup en alttaki kutulara sırayla çizin.',
    pedagogicalNote: 'Çift görevli (dual-task) çalışma belleği egzersizi, DEHB desteğinde bölünmüş dikkat ve kısa süreli bellek kapasitesini güçlendirir.',
    difficulty,
    targetSkills: ['Çalışma Belleği', 'Bölünmüş Dikkat', 'İşlem Akıcılığı'],
    blocks: [
      { type: 'header', content: { title: 'Çift Görevli Çalışma Belleği', subtitle: `Zorluk: ${difficulty} · Bellek Yükü: ${count} Öğe` } },
      {
        type: 'table',
        content: {
          headers: ['1. Görev: İşlemi Çöz', '2. Görev: Sembolü Aklında Tut'],
          rows,
        },
      },
      { type: 'text', content: { text: 'Hatırlanan Sembol Sırası:   [    ]   [    ]   [    ]   [    ]' } },
    ],
  });
};

export const generateOfflineExecutivePlannerLab = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  return buildCompactSheet({
    title: 'Adım Adım Planlama & Hata Ayıklama',
    instruction: 'Karışık verilen adımları 1’den başlayarak sıralayın ve mantık hatası içeren adımı işaretleyin.',
    pedagogicalNote: 'Dur → Planla → Kontrol Et döngüsü, dürtüsel yanıtlamayı azaltıp yürütücü işlev becerilerini destekler.',
    difficulty,
    targetSkills: ['Yürütücü İşlevler', 'Sıralama', 'Hata Ayıklama'],
    blocks: [
      { type: 'header', content: { title: 'Adım Adım Planlama & Hata Ayıklama', subtitle: `Zorluk: ${difficulty}` } },
      {
        type: 'table',
        content: {
          headers: ['Sıra No', 'Adım Açıklaması', 'Hatalı mı?'],
          rows: [
            ['[   ]', 'Ayakkabıları giymek', '[  ]'],
            ['[   ]', 'Çorapları giymek', '[  ]'],
            ['[   ]', 'Çantayı sırtına takmak', '[  ]'],
            ['[   ]', 'Kapıyı açmadan dışarı çıkmak', '[  ]'],
          ],
        },
      },
    ],
  });
};

export const generateOfflineMentalRotationBlocks = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  const count = resolveCount(options, 6);
  const rows = Array.from({ length: count }, (_, idx) => [
    `Soru ${idx + 1}: [ L-Blok ]`,
    difficulty === 'Kolay' ? '90° Saat Yönü' : difficulty === 'Zor' ? '270° + Ayna Tuzağı' : '180° Döndürme',
    'A   B   C   D',
  ]);
  return buildCompactSheet({
    title: 'Zihinsel Döndürme & Blok Perspektifi',
    instruction: 'Soldaki referans bloğun belirtilen açıda döndürülmüş doğru halini (A, B, C, D) işaretleyin.',
    pedagogicalNote: 'Zihinsel döndürme görevleri görsel-mekansal çalışma belleğini ve geometri algısını doğrudan geliştirir.',
    difficulty,
    targetSkills: ['Görsel-Mekansal Algı', 'Zihinsel Döndürme', 'Geometri'],
    blocks: [
      { type: 'header', content: { title: 'Zihinsel Döndürme & Blok Perspektifi', subtitle: `Zorluk: ${difficulty}` } },
      {
        type: 'table',
        content: {
          headers: ['Referans Blok', 'Döndürme Kuralı', 'Seçenekler'],
          rows,
        },
      },
    ],
  });
};

export const generateOfflineCoordinatePathfinder = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  const gridSize = Number(options.customParams?.gridSize) || (difficulty === 'Zor' ? 8 : 6);
  return buildCompactSheet({
    title: 'Koordinat & Yönlü Yol Bulucu',
    instruction: `${gridSize}x${gridSize} koordinat düzleminde A1 noktasından başlayarak yön oklarını takip edin ve hedef koordinatı yazın.`,
    pedagogicalNote: 'Koordinat ve yön takibi, mekansal yönelim ve algoritmik adım planlama becerilerini pekiştirir.',
    difficulty,
    targetSkills: ['Koordinat Okuma', 'Yön Takibi', 'Algoritmik Düşünme'],
    blocks: [
      { type: 'header', content: { title: 'Koordinat & Yönlü Yol Bulucu', subtitle: `Zorluk: ${difficulty} · Izgara: ${gridSize}×${gridSize}` } },
      {
        type: 'table',
        content: {
          headers: ['Başlangıç', 'Rota Kodu', 'Hedef Koordinat'],
          rows: [
            ['A1', '→ → ↓ ↓ →', '____'],
            ['B2', '↓ ↓ → → ↑', '____'],
            ['C1', '→ ↓ → ↓ ←', '____'],
          ],
        },
      },
    ],
  });
};

export const generateOfflineVisualEquationScale = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  const count = resolveCount(options, 6);
  const rows = [
    ['● + ● = 10', '● = ____'],
    ['● + ▲ = 12  (● = 5)', '▲ = ____'],
    ['■ + ■ + ■ = 15', '■ = ____'],
    ['▲ + ■ = 14  (■ = 5)', '▲ = ____'],
    ['● + ● + ▲ = 18  (● = 6)', '▲ = ____'],
    ['■ + ▲ = 20  (▲ = 8)', '■ = ____'],
    ['● + ■ + ▲ = 24', '▲ = ____'],
    ['2 × ● = 16', '● = ____'],
  ].slice(0, count);

  return buildCompactSheet({
    title: 'Görsel Terazi & Denklem Dengesi',
    instruction: 'Terazilerin dengede kalması için her geometrik şeklin temsil ettiği sayıyı bulun.',
    pedagogicalNote: 'Görsel terazi modeli, soyut cebirsel denklem kavramını somut denge mantığıyla öğretir.',
    difficulty,
    targetSkills: ['Cebirsel Düşünme', 'Eşitlik Kavramı', 'Mantıksal Çıkarım'],
    blocks: [
      { type: 'header', content: { title: 'Görsel Terazi & Denklem Dengesi', subtitle: `Zorluk: ${difficulty}` } },
      {
        type: 'table',
        content: {
          headers: ['Denge Denklemi', 'Bilinmeyen Değer'],
          rows,
        },
      },
    ],
  });
};

export const generateOfflineLogicalDeductionMatrix = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  return buildCompactSheet({
    title: 'Çoklu İpucu Mantık Matrisi',
    instruction: 'İpuçlarını okuyarak her öğrencinin sevdiği dersi ve rengi eşleştirin.',
    pedagogicalNote: 'Eleme matrisi, çoklu bilgiyi aynı anda tutup sistematik çıkarım yapma (yürütücü işlev) becerisini geliştirir.',
    difficulty,
    targetSkills: ['Mantıksal Çıkarım', 'Eleme Stratejisi', 'Dikkat'],
    blocks: [
      { type: 'header', content: { title: 'Çoklu İpucu Mantık Matrisi', subtitle: `Zorluk: ${difficulty}` } },
      {
        type: 'text',
        content: {
          text: 'İpuçları: 1) Ali Matematik sevmez. 2) Ayşe Mavi rengi sever ve Fen dersini seçer. 3) Can Türkçe sever.',
        },
      },
      {
        type: 'table',
        content: {
          headers: ['Öğrenci', 'Sevdiği Ders', 'Sevdiği Renk'],
          rows: [
            ['Ali', '________', '________'],
            ['Ayşe', '________', '________'],
            ['Can', '________', '________'],
          ],
        },
      },
    ],
  });
};
