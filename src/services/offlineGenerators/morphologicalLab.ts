import { GeneratorOptions, SingleWorksheetData } from '../../types';

interface MorphWordItem {
  word: string;
  root: string;
  suffix: string;
  suffixType: 'yapim' | 'cekim';
  meaningHint: string;
  sentence: string;
}

const MORPH_POOL: MorphWordItem[] = [
  { word: 'gözlükçü', root: 'göz', suffix: '-lük-çü', suffixType: 'yapim', meaningHint: 'Gözlük yapan veya satan kişi', sentence: 'Yeni gözlük almak için _____ dükkânına gittik.' },
  { word: 'kitaplık', root: 'kitap', suffix: '-lık', suffixType: 'yapim', meaningHint: 'Kitapların konulduğu raf', sentence: 'Okuduğum romanları düzenli olarak _____ rafına yerleştirdim.' },
  { word: 'evlerimiz', root: 'ev', suffix: '-ler-imiz', suffixType: 'cekim', meaningHint: 'Bize ait birden fazla ev', sentence: 'Mahallemizdeki _____ bahçeli ve çok aydınlıktır.' },
  { word: 'kalemlik', root: 'kalem', suffix: '-lik', suffixType: 'yapim', meaningHint: 'Kalemlerin konulduğu kutu', sentence: 'Renkli boya kalemlerimi fermuarlı _____ içine koydum.' },
  { word: 'çiçekçi', root: 'çiçek', suffix: '-çi', suffixType: 'yapim', meaningHint: 'Çiçek satan kişi', sentence: 'Anneler Günü için _____ dükkanından papatya aldık.' },
  { word: 'okulumuzda', root: 'okul', suffix: '-umuz-da', suffixType: 'cekim', meaningHint: 'Bizim okulumuzun içinde', sentence: 'Bugün _____ çok eğlenceli bir bilim şenliği var.' },
  { word: 'tuzluk', root: 'tuz', suffix: '-luk', suffixType: 'yapim', meaningHint: 'İçine tuz konulan kap', sentence: 'Yemeğe biraz tuz eklemek için masadaki _____ uzatır mısın?' },
  { word: 'defterler', root: 'defter', suffix: '-ler', suffixType: 'cekim', meaningHint: 'Birden fazla defter', sentence: 'Masamın üzerindeki _____ özenle kaplandı.' },
  { word: 'simitçi', root: 'simit', suffix: '-çi', suffixType: 'yapim', meaningHint: 'Simit satan kişi', sentence: 'Sabah erken saatte sokaktan sıcak _____ sesi geldi.' },
  { word: 'yolculuk', root: 'yol', suffix: '-cu-luk', suffixType: 'yapim', meaningHint: 'Bir yerden başka bir yere gitme işi', sentence: 'Trenle yaptığımız _____ çok keyifli geçti.' },
];

export const generateOfflineMorphologicalLab = async (
  options: GeneratorOptions
): Promise<SingleWorksheetData[]> => {
  const count = Math.min(Math.max(Number(options.itemCount) || 6, 4), 10);
  const difficulty = options.difficulty || 'Orta';
  const focusSuffixType = (options.customParams?.focusSuffixType as string) || 'karma';
  const showSyllableColoring = options.customParams?.showSyllableColoring !== false;
  const includeSentenceContext = options.customParams?.includeSentenceContext !== false;

  const filtered =
    focusSuffixType === 'yapim' || focusSuffixType === 'cekim'
      ? MORPH_POOL.filter((item) => item.suffixType === focusSuffixType)
      : MORPH_POOL;

  const selected = (filtered.length >= count ? filtered : MORPH_POOL).slice(0, count);

  const blocks: Array<Record<string, unknown>> = [
    {
      type: 'header',
      content: {
        title: 'Morfolojik Kök & Ek Laboratuvarı',
        subtitle: `Zorluk: ${difficulty} · Odak: ${focusSuffixType.toUpperCase()}`,
      },
    },
    {
      type: 'table',
      content: {
        headers: ['Kelime', 'Kök', 'Ek(ler)', 'Anlam İpucu'],
        rows: selected.map((item) => [
          showSyllableColoring ? `${item.root} · ${item.suffix.replace(/^-/, '')}` : item.word,
          '________',
          '________',
          item.meaningHint,
        ]),
      },
    },
  ];

  if (includeSentenceContext) {
    blocks.push({
      type: 'cloze_test',
      content: {
        title: 'Bağlam İçinde Kullanım',
        items: selected.map((item, idx) => ({
          id: `morph_${idx + 1}`,
          text: `${idx + 1}. ${item.sentence}`,
          answer: item.word,
        })),
      },
    });
  }

  return [
    {
      title: 'Morfolojik Kök & Ek Laboratuvarı',
      instruction:
        'Aşağıdaki kelimeleri kök ve eklerine ayırın, ardından cümledeki boşluğu uygun kelimeyle tamamlayın.',
      pedagogicalNote:
        'Morfolojik farkındalık, Türkçe gibi sondan eklemeli dillerde disleksi desteğine ihtiyacı olan öğrencilerin kelime çözümleme hızını ve okuduğunu anlama becerisini doğrudan güçlendirir. İlk maddeler somut ve yüksek frekanslı köklerle güven inşası sağlar.',
      difficultyLevel: difficulty,
      targetSkills: ['Morfolojik Farkındalık', 'Kök-Ek Ayrıştırma', 'Bağlamsal Anlama'],
      printProfile: 'worksheet',
      singlePageFit: true,
      layoutArchitecture: {
        compact: true,
        blocks,
      },
    } as unknown as SingleWorksheetData,
  ];
};
