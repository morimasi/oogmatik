import { GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet } from './compactSheetHelper';

const THEME_ITEMS: Record<string, string[][]> = {
  stationery: [
    ['Defter', '25 TL', '____', '____ TL'],
    ['Kalem Seti', '30 TL', '____', '____ TL'],
    ['Silgi', '10 TL', '____', '____ TL'],
    ['Boya Kalemi', '45 TL', '____', '____ TL'],
    ['Cetvel Takımı', '20 TL', '____', '____ TL'],
  ],
  grocery: [
    ['Süt (1L)', '35 TL', '____', '____ TL'],
    ['Ekmek', '12 TL', '____', '____ TL'],
    ['Elma (1kg)', '40 TL', '____', '____ TL'],
    ['Peynir', '65 TL', '____', '____ TL'],
    ['Su (5L)', '25 TL', '____', '____ TL'],
  ],
  bookfair: [
    ['Hikaye Kitabı', '45 TL', '____', '____ TL'],
    ['Bilim Dergisi', '30 TL', '____', '____ TL'],
    ['Ayraç Seti', '15 TL', '____', '____ TL'],
    ['Atlas', '70 TL', '____', '____ TL'],
    ['Bulmaca Kitabı', '35 TL', '____', '____ TL'],
  ],
};

export const generateOfflineBudgetPlannerLab = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  const budgetLimit = Number(options.customParams?.budgetLimit) || (difficulty === 'Kolay' ? 50 : difficulty === 'Zor' ? 200 : 100);
  const discountRate = Number(options.customParams?.discountRate) || 0;
  const theme = (options.customParams?.theme as string) || 'stationery';

  const pool = THEME_ITEMS[theme] || THEME_ITEMS.stationery;
  const rows = difficulty === 'Kolay' ? pool.slice(0, 3) : difficulty === 'Zor' ? pool : pool.slice(0, 4);

  const discountText = discountRate > 0 ? ` · İndirim: %${discountRate}` : '';

  return buildCompactWorksheet({
    title: 'Gerçek Hayat Fatura & Bütçe Simülasyonu',
    instruction: `Toplam ${budgetLimit} TL bütçeniz var.${discountRate > 0 ? ` Toplam tutara %${discountRate} indirim uygulayın.` : ''} Ürünleri seçip para üstünü hesaplayın.`,
    pedagogicalNote: 'Günlük yaşam bütçe problemleri, dört işlem becerisini gerçek hayat karar verme süreçleriyle birleştirir.',
    difficulty,
    targetSkills: ['Dört İşlem', 'Bütçe Yönetimi', 'Problem Çözme'],
    blocks: [
      { type: 'header', content: { title: 'Gerçek Hayat Bütçe Simülasyonu', subtitle: `Zorluk: ${difficulty} · Bütçe: ${budgetLimit} TL${discountText}` } },
      { type: 'table', content: { headers: ['Ürün', 'Birim Fiyat', 'Seçilen Adet', 'Ara Toplam'], rows } },
      { type: 'text', content: { text: `Genel Toplam: ______ TL   |   Kalan Para Üstü (${budgetLimit} TL - Toplam): ______ TL` } },
    ],
  });
};
