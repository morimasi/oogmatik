import { GeneratorOptions } from '../../types';
import { ActivityType } from '../../types/activity';
import type {
  HeceRow,
  SariKitapActivityType,
  SariKitapConfig,
  SariKitapDifficulty,
  SariKitapGeneratedContent,
} from '../../types/sariKitap';

type ThemeKey = 'okul' | 'doga' | 'uzay' | 'masal' | 'gunluk';

interface ThemePack {
  titleA: string;
  titleB: string;
  sentencesA: string[];
  sentencesB: string[];
  words: string[];
  distractors: string[];
  sentences: string[];
}

const THEME_PACKS: Record<ThemeKey, ThemePack> = {
  okul: {
    titleA: 'Okul Bahçesi',
    titleB: 'Kütüphane',
    sentencesA: [
      'Ayşe sabah erken uyandı.',
      'Çantasını hazırlayıp okula gitti.',
      'Bahçede arkadaşlarıyla oyun oynadı.',
      'Zil çalınca birlikte sınıfa girdiler.',
      'Öğretmen bugün yeni bir konu anlattı.',
    ],
    sentencesB: [
      'Deniz kütüphaneye gitti.',
      'Rafından renkli bir kitap seçti.',
      'Sessizce okumaya başladı.',
      'Kitabı bitirince arkadaşına özetledi.',
      'Ertesi gün yeni bir kitap aldı.',
    ],
    words: ['kalem', 'defter', 'silgi', 'çanta', 'okul', 'tahta', 'kitap', 'sıra', 'bahçe', 'zil', 'resim', 'müzik', 'oyun', 'arkadaş', 'öğretmen', 'teneffüs'],
    distractors: ['bulut', 'deniz', 'kaya', 'yıldız', 'fırtına', 'tren', 'balık', 'dağ', 'kartal', 'liman', 'kum', 'orman'],
    sentences: ['Ayşe bugün okulda ______ gördü.', 'Çantasına yeni bir ______ koydu.', 'Teneffüste arkadaşıyla ______ oynadı.', 'Öğretmen tahtaya bir ______ çizdi.'],
  },
  doga: {
    titleA: 'Orman Yürüyüşü',
    titleB: 'Nehir Kenarı',
    sentencesA: [
      'Ege sabah ormana gitti.',
      'Ağaçların arasında kuş sesi duydu.',
      'Yol kenarında küçük bir sincap gördü.',
      'Sincap elindeki fındığı yavaşça yedi.',
      'Ege doğayı çok sevdi.',
    ],
    sentencesB: [
      'Selin nehir kenarında oturdu.',
      'Suyun içinde parlak taşlar vardı.',
      'Bir ördek yavrusu kıyıya yüzdü.',
      'Selin ördeğe ekmek kırıntısı attı.',
      'Güneş batarken eve döndü.',
    ],
    words: ['ağaç', 'orman', 'sincap', 'nehir', 'kuş', 'yaprak', 'çiçek', 'toprak', 'güneş', 'yağmur', 'rüzgâr', 'taş', 'çimen', 'kelebek', 'ördek', 'bulut'],
    distractors: ['kalem', 'defter', 'otobüs', 'zil', 'sıra', 'televizyon', 'liman', 'fabrika', 'köprü', 'kule', 'metro', 'bina'],
    sentences: ['Ormanın içinde küçük bir ______ yaşıyordu.', 'Nehrin kenarında ______ açmıştı.', 'Gökyüzünde beyaz bir ______ vardı.', 'Ağacın dalında bir ______ ötüyordu.'],
  },
  uzay: {
    titleA: 'Gezegen Turu',
    titleB: 'Yıldız Gözlemi',
    sentencesA: [
      'Kaan teleskopla gökyüzüne baktı.',
      'Uzayda parlak bir gezegen gördü.',
      'Gezegenin çevresinde halkalar vardı.',
      'Not defterine gördüklerini çizdi.',
      'Arkadaşına heyecanla anlattı.',
    ],
    sentencesB: [
      'Elif akşam yıldızları izledi.',
      'Kuzey yıldızı en parlak yıldızdı.',
      'Küçük yıldızlar gökyüzünü süsledi.',
      'Elif bir takımyıldızı çizmeye çalıştı.',
      'Sonra sıcak yatağına gitti.',
    ],
    words: ['yıldız', 'gezegen', 'roket', 'ay', 'güneş', 'uzay', 'komet', 'teleskop', 'astronot', 'uydular', 'küre', 'yörünge', 'gökyüzü', 'parlak', 'derin', 'sessiz'],
    distractors: ['kalem', 'defter', 'orman', 'nehir', 'sincap', 'yağmur', 'taş', 'çiçek', 'otobüs', 'pazar', 'kule', 'liman'],
    sentences: ['Gece gökyüzünde parlak bir ______ gördüm.', 'Roket uzaya doğru hızla ______.', 'Ay dünyanın etrafında ______ döner.', 'Astronot uzayda yüzmeyi çok ______.'],
  },
  masal: {
    titleA: 'Cesur Tavşan',
    titleB: 'Bilge Baykuş',
    sentencesA: [
      'Küçük tavşan sabah uyandı.',
      'Ormana doğru yola çıktı.',
      'Yolda zor bir bulmaca ile karşılaştı.',
      'Düşündü, denedi ve sonunda çözdü.',
      'Herkes onu kutladı.',
    ],
    sentencesB: [
      'Bilge baykuş ağaçta oturuyordu.',
      'Küçük kuşlar ona soru sormaya geldi.',
      'Baykuş soruları tek tek yanıtladı.',
      'Herkes öğrendiği yeni bilgi için sevindi.',
      'Akşam olunca hepsi evine döndü.',
    ],
    words: ['tavşan', 'baykuş', 'orman', 'masal', 'bulmaca', 'yol', 'ağaç', 'kuş', 'yıldız', 'dere', 'çiçek', 'kale', 'prenses', 'ejderha', 'sihir', 'cesur'],
    distractors: ['kalem', 'defter', 'otobüs', 'sıra', 'zil', 'fabrika', 'liman', 'metro', 'bina', 'asfalt', 'tren', 'kule'],
    sentences: ['Cesur tavşan ormanda ______ buldu.', 'Bilge baykuş ağaçta yavru ______ bekliyordu.', 'Küçük kuş yeni bir ______ öğrendi.', 'Akşam olunca herkes evine ______.'],
  },
  gunluk: {
    titleA: 'Pazar Günü',
    titleB: 'Kahvaltı Sofrası',
    sentencesA: [
      'Pazar sabahı herkes geç uyandı.',
      'Aile birlikte kahvaltı hazırladı.',
      'Mert tabağa peynir ve zeytin koydu.',
      'Sonra birlikte markete gittiler.',
      'Mert elmayı kendi sepete yerleştirdi.',
    ],
    sentencesB: [
      'Anne sıcak çayı demledi.',
      'Baba ekmeği ince dilimler halinde kesti.',
      'Kardeşi yeşil zeytini çok sevdi.',
      'Herkes sofraya oturdu.',
      'Kahvaltıdan sonra bulaşıkları topladılar.',
    ],
    words: ['ekmek', 'peynir', 'zeytin', 'çay', 'tabak', 'kaşık', 'bıçak', 'bardak', 'süt', 'yumurta', 'domates', 'salatalık', 'reçel', 'tereyağı', 'sofra', 'mutfak'],
    distractors: ['yıldız', 'roket', 'gezegen', 'orman', 'sincap', 'ejderha', 'kale', 'komet', 'teleskop', 'bulut', 'liman', 'kartal'],
    sentences: ['Pazar günü ailece ______ hazırladık.', 'Mert bardağa süt ______.', 'Annesi sıcak çayı ______ demledi.', 'Kahvaltıda taze ______ yedik.'],
  },
};

const MODULE_TITLES: Record<SariKitapActivityType, string> = {
  pencere: 'Pencere Okuma Çalışması',
  nokta: 'Nokta Takibi Okuma Çalışması',
  kopru: 'Köprü Kurma Hece Çalışması',
  cift_metin: 'Çift Metin Analizi',
  bellek: 'Bellek Çalışması',
  hizli_okuma: 'Hızlı Okuma Blokları',
};

const MODULE_INSTRUCTIONS: Record<SariKitapActivityType, string> = {
  pencere: 'Sadece açık penceredeki heceleri okuyun; maskeli bölümleri tahmin etmeyin.',
  nokta: 'Harflerin altındaki noktaları takip ederek kelimeleri akıcı biçimde okuyun.',
  kopru: 'Hece yaylarını (köprüleri) takip ederek kelimeleri hecelerine ayırın.',
  cift_metin: 'İki hikâyeyi sırayla okuyun, ardından her hikâyenin sorularını yanıtlayın.',
  bellek: 'Kelimeleri inceleyin, ezberleyin ve boşlukları doğru kelimelerle doldurun.',
  hizli_okuma: 'Satır satır ilerleyerek kelimeleri olabildiğince hızlı ve doğru okuyun.',
};

const PEDAGOGICAL_NOTES: Record<SariKitapActivityType, string> = {
  pencere: 'Pencere maskeleme, görsel dikkat dağınıklığını azaltarak disleksi desteğine ihtiyacı olan öğrencilerde akıcı okumayı destekler.',
  nokta: 'Nokta takibi, göz hareketlerini satır üzerinde düzenler ve okuma atlamalarını azaltır.',
  kopru: 'Hece köprüleri, fonolojik parçalama ve birleştirme becerisini görsel olarak somutlaştırır.',
  cift_metin: 'Çift metin ayrıştırma, çalışma belleğinde aynı anda iki kaynağı izleme ve karşılaştırma yapmayı güçlendirir.',
  bellek: 'Çok fazlı bellek çalışması, kelime deposunu genişletir ve geri çağırmayı artırır.',
  hizli_okuma: 'Blok okuma, okuma hızını ve göz süpürmesini kontrollü biçimde artırır.',
};

const DIFFICULTY_MAP: Record<string, SariKitapDifficulty> = {
  Kolay: 'Başlangıç',
  Orta: 'Orta',
  Zor: 'İleri',
  Başlangıç: 'Başlangıç',
  İleri: 'İleri',
  Uzman: 'Uzman',
};

const normalizeModule = (raw: string): SariKitapActivityType => {
  const value = raw === 'ciftmetin' ? 'cift_metin' : raw;
  const allowed: SariKitapActivityType[] = ['pencere', 'nokta', 'kopru', 'cift_metin', 'bellek', 'hizli_okuma'];
  return allowed.includes(value as SariKitapActivityType) ? (value as SariKitapActivityType) : 'pencere';
};

const normalizeTheme = (raw: string): ThemeKey => {
  const allowed: ThemeKey[] = ['okul', 'doga', 'uzay', 'masal', 'gunluk'];
  return allowed.includes(raw as ThemeKey) ? (raw as ThemeKey) : 'okul';
};

const buildPassage = (sentences: string[], wordCount: number): string => {
  const target = Math.min(Math.max(wordCount, 4), 40);
  const words: string[] = [];
  for (const sentence of sentences) {
    for (const word of sentence.split(/\s+/)) {
      if (words.length < target) words.push(word);
    }
  }
  // Cümle bütünlüğünü korumak için hedefe ulaşıldıktan sonra ilk cümleler eklenir.
  if (words.length < target) {
    words.push(...sentences.join(' ').split(/\s+/).slice(0, target - words.length));
  }
  const raw = words.join(' ');
  const clauses = raw.match(/[^.!?]+[.!?]?/g) || [raw];
  return clauses.join(' ').trim() || sentences.join(' ');
};

export const generateOfflineSariKitapStudio = async (
  options: GeneratorOptions
): Promise<Record<string, unknown>[]> => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const legacy = (options.customSettings || {}) as Record<string, unknown>;
  const cfg: Record<string, unknown> = { ...legacy, ...cp };

  const moduleType = normalizeModule(String(cfg.moduleType || 'pencere'));
  const theme = normalizeTheme(String(cfg.textTheme || 'okul'));
  const wordCount = Math.min(Math.max(Number(cfg.wordCount) || 10, 4), 20);
  const showGuides = cfg.showGuides !== false;
  const includeSelfEval = cfg.includeSelfEval !== false;
  const difficulty = DIFFICULTY_MAP[options.difficulty || 'Orta'] || 'Orta';
  const pack = THEME_PACKS[theme];

  const rawText = buildPassage(pack.sentencesA, wordCount);
  const studyWords = pack.words.slice(0, Math.min(wordCount, pack.words.length));
  const distractors = pack.distractors.slice(0, 12);
  const sentencePrompts = pack.sentences.slice(0, Math.min(4, pack.sentences.length));
  const wordBlocks: string[][] = [];
  for (let i = 0; i < studyWords.length; i += 3) {
    wordBlocks.push(studyWords.slice(i, i + 3));
  }

  const content: SariKitapGeneratedContent = {
    title: MODULE_TITLES[moduleType],
    instructions: MODULE_INSTRUCTIONS[moduleType],
    instruction: MODULE_INSTRUCTIONS[moduleType],
    pedagogicalNote: PEDAGOGICAL_NOTES[moduleType],
    targetSkills: ['Akıcı Okuma', 'Görsel Dikkat', 'Fonolojik Farkındalık'],
    rawText,
    text: rawText,
    heceRows: [] as HeceRow[],
    words: studyWords.map((word, index) => ({
      word,
      hasDot: index % 2 === 0,
      dotPosition: index % 2 === 0 ? 0 : undefined,
    })),
    sourceTexts: {
      a: {
        title: pack.titleA,
        text: buildPassage(pack.sentencesA, wordCount + 2),
        questions: [
          { q: `${pack.titleA} metninde kim, nerede ve ne yapıyor?`, a: pack.sentencesA[0] },
          { q: 'Metinde geçen olayı kendi cümlelerinle anlat.', a: pack.sentencesA[pack.sentencesA.length - 1] },
        ],
      },
      b: {
        title: pack.titleB,
        text: buildPassage(pack.sentencesB, wordCount + 2),
        questions: [
          { q: `${pack.titleB} metninin ana olayı nedir?`, a: pack.sentencesB[0] },
          { q: 'İki metin arasındaki en önemli farkı yaz.', a: 'Öğrencinin kendi cevabı değerlendirilir.' },
        ],
      },
    },
    questionsA: [
      { q: `${pack.titleA} metninde kim, nerede ve ne yapıyor?`, a: pack.sentencesA[0] },
    ],
    questionsB: [
      { q: `${pack.titleB} metninin ana olayı nedir?`, a: pack.sentencesB[0] },
    ],
    wordBlocks,
    memoryData: {
      studyWords,
      blankIndices: studyWords
        .map((_, index) => index)
        .filter((index) => index % 3 === 1),
      distractors,
      sentencePrompts,
    },
    generatedAt: new Date().toISOString(),
    model: 'offline-local',
  };

  const baseConfig = {
    ageGroup: '8-10' as const,
    difficulty,
    profile: 'dyslexia' as const,
    durationMins: 15,
    topics: [theme],
    learningObjectives: ['Okuma akıcılığını artırmak', 'Görsel takip becerisini geliştirmek'],
    targetSkills: content.targetSkills,
    typography: { fontSize: 18, lineHeight: 1.8, letterSpacing: 0.04, wordSpacing: 0.25 },
    pageNumber: 1,
    isUnique: true,
  };

  let config: SariKitapConfig;
  if (moduleType === 'pencere') {
    config = {
      ...baseConfig,
      type: 'pencere',
      windowSize: showGuides ? 2 : 1,
      revealSpeed: difficulty === 'Başlangıç' ? 'yavaş' : 'orta',
      maskOpacity: 0.6,
      maskColor: '#1e293b',
      showSequential: showGuides,
    };
  } else if (moduleType === 'nokta') {
    config = {
      ...baseConfig,
      type: 'nokta',
      dotPlacement: 'hece',
      dotDensity: 1,
      dotStyle: 'yuvarlak',
      dotSize: 6,
      dotColor: '#4f46e5',
      showGuideLine: showGuides,
      compactFontSize: 18,
      wordGap: 0.6,
    };
  } else if (moduleType === 'kopru') {
    config = {
      ...baseConfig,
      type: 'kopru',
      bridgePlacement: 'hece',
      bridgeHeight: 18,
      bridgeGap: 8,
      bridgeWidth: 4,
      charGap: 1.5,
      bridgeStyle: 'yay',
      bridgeColor: '#0d9488',
      bridgeThickness: 2,
      textDensity: 'orta',
    };
  } else if (moduleType === 'cift_metin') {
    config = {
      ...baseConfig,
      type: 'cift_metin',
      interleaveMode: 'satir',
      interleaveRatio: 1,
      sourceAColor: '#1e293b',
      sourceBColor: '#b45309',
      sourceAStyle: 'bold',
      sourceBStyle: 'normal',
      showSourceLabels: true,
    };
  } else if (moduleType === 'bellek') {
    config = {
      ...baseConfig,
      type: 'bellek',
      blockCount: Math.min(Math.max(wordCount, 4), 30),
      blockSize: 'orta',
      gridColumns: 4,
      showNumbers: showGuides,
      repetitionCount: 1,
      phases: ['A', 'B', 'C', 'D'],
      blankRatio: 0.4,
      distractorRatio: 'orta',
      category: 'karışık',
      sentenceLines: Math.min(4, sentencePrompts.length),
    };
  } else {
    config = {
      ...baseConfig,
      type: 'hizli_okuma',
      wordsPerBlock: 3,
      blockRows: Math.min(Math.max(Math.ceil(wordCount / 3), 3), 45),
      showTimer: true,
      rhythmicMode: showGuides,
      autoFill: true,
      columnMode: 'tek',
      lineSpacing: 'normal',
    };
  }

  return [
    {
      id: `sari_kitap_${moduleType}_${Date.now()}`,
      activityType: ActivityType.SARI_KITAP_STUDIO,
      title: MODULE_TITLES[moduleType],
      instruction: MODULE_INSTRUCTIONS[moduleType],
      pedagogicalNote: PEDAGOGICAL_NOTES[moduleType],
      targetSkills: content.targetSkills,
      type: moduleType,
      config,
      content,
      includeSelfEval,
      settings: options,
    },
  ];
};
