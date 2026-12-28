import { GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet } from './compactSheetHelper';

export const generateOfflinePerspectiveSwitcher = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  const characterCount = Number(options.customParams?.characterCount) === 2 ? 2 : 3;
  const showWordBank = options.customParams?.showWordBank !== false;
  const includeEmotionTag = Boolean(options.customParams?.includeEmotionTag);

  const baseRows = [
    ['Topu Atan Çocuk', '________________________________________', '[  ] Şaşkın  [  ] Üzgün'],
    ['Ev Sahibi', '________________________________________', '[  ] Endişeli [  ] Kızgın'],
    ['Bahçedeki Kedi', '________________________________________', '[  ] Korkmuş [  ] Meraklı'],
  ].slice(0, characterCount);

  const headers = includeEmotionTag
    ? ['Karakter', 'Benim Açımdan Bu Olay...', 'Duygu Durumu']
    : ['Karakter', 'Benim Açımdan Bu Olay...'];

  const rows = includeEmotionTag ? baseRows : baseRows.map(([c, t]) => [c, t]);

  const blocks: Array<Record<string, unknown>> = [
    { type: 'header', content: { title: 'Bakış Açısı Değiştirme', subtitle: `Zorluk: ${difficulty} · ${characterCount} Karakter` } },
    { type: 'text', content: { text: 'Ortak Olay: Bahçedeki top pencereye çarptı ve saksı devrildi.' } },
    { type: 'table', content: { headers, rows } },
  ];

  if (showWordBank) {
    blocks.push({
      type: 'text',
      content: { text: 'Kelime Bankası: özür dilemek · şaşırmak · dikkat etmek · tamir etmek · telaşlanmak' },
    });
  }

  return buildCompactWorksheet({
    title: 'Bakış Açısı Değiştirme',
    instruction: 'Aşağıdaki olayı farklı karakterlerin gözünden birer cümleyle anlatın.',
    pedagogicalNote: 'Farklı bakış açılarını kurgulamak, üst-biliş (metacognition) ve empati temelli anlama becerisini destekler.',
    difficulty,
    targetSkills: ['Üst-Biliş', 'Empati', 'Yaratıcı İfade'],
    blocks,
  });
};
