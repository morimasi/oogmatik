import { GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet } from './compactSheetHelper';

export const generateOfflineBudgetPlannerLab = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  const budgetLimit = Number(options.customParams?.budgetLimit) || (difficulty === 'Kolay' ? 50 : difficulty === 'Zor' ? 200 : 100);
  const allRows = [
    ['Defter', '25 TL', '____', '____ TL'],
    ['Kalem Seti', '30 TL', '____', '____ TL'],
    ['Silgi', '10 TL', '____', '____ TL'],
    ['Boya Kalemi', '45 TL', '____', '____ TL'],
    ['Cetvel Takımı', '20 TL', '____', '____ TL'],
  ];
  const rows = difficulty === 'Kolay' ? allRows.slice(0, 3) : difficulty === 'Zor' ? allRows : allRows.slice(0, 4);

  return buildCompactWorksheet({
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
          rows,
        },
      },
      { type: 'text', content: { text: `Genel Toplam: ______ TL   |   Kalan Para Üstü (${budgetLimit} TL - Toplam): ______ TL` } },
    ],
  });
};
