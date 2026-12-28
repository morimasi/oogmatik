import { ActivityType, GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet } from './compactSheetHelper';

export interface BudgetItem {
  id: string;
  name: string;
  price: number;
}

export interface BudgetPlannerPayload {
  theme: string;
  themeLabel: string;
  budgetLimit: number;
  discountRate: number;
  items: BudgetItem[];
  allTotal: number;
  allAfterDiscount: number;
  allRemaining: number;
  includeChangeBox: boolean;
  includeReceipt: boolean;
  includeSelfEval: boolean;
  showAnswerKey: boolean;
  difficulty: string;
}

const THEME_POOLS: Record<string, { label: string; items: Array<{ name: string; price: number }> }> = {
  stationery: {
    label: 'Kırtasiye',
    items: [
      { name: 'Defter', price: 25 },
      { name: 'Kalem Seti', price: 30 },
      { name: 'Silgi', price: 10 },
      { name: 'Boya Kalemi', price: 45 },
      { name: 'Cetvel Takımı', price: 20 },
    ],
  },
  grocery: {
    label: 'Market',
    items: [
      { name: 'Süt (1L)', price: 35 },
      { name: 'Ekmek', price: 12 },
      { name: 'Elma (1kg)', price: 40 },
      { name: 'Peynir', price: 65 },
      { name: 'Su (5L)', price: 25 },
    ],
  },
  bookfair: {
    label: 'Kitap Fuarı',
    items: [
      { name: 'Hikaye Kitabı', price: 45 },
      { name: 'Bilim Dergisi', price: 30 },
      { name: 'Ayraç Seti', price: 15 },
      { name: 'Atlas', price: 70 },
      { name: 'Bulmaca Kitabı', price: 35 },
    ],
  },
};

export const generateOfflineBudgetPlannerLab = async (
  options: GeneratorOptions
): Promise<SingleWorksheetData[]> => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const difficulty = options.difficulty || 'Orta';
  const budgetLimit =
    Number(cp.budgetLimit) || (difficulty === 'Kolay' ? 50 : difficulty === 'Zor' ? 200 : 100);
  const rawDiscount = Number(cp.discountRate);
  const discountRate = rawDiscount === 10 || rawDiscount === 25 ? rawDiscount : 0;
  const rawTheme = String(cp.theme || 'stationery');
  const theme = THEME_POOLS[rawTheme] ? rawTheme : 'stationery';
  const pool = THEME_POOLS[theme];

  const rawCount = Number(cp.itemCount);
  const itemCount = Math.min(
    Math.max(Number.isFinite(rawCount) && rawCount > 0 ? rawCount : difficulty === 'Kolay' ? 3 : difficulty === 'Zor' ? 5 : 4, 3),
    5
  );
  const items: BudgetItem[] = pool.items.slice(0, itemCount).map((item, index) => ({
    id: `budget_item_${index + 1}`,
    ...item,
  }));

  const rows = items.map((item) => [item.name, `${item.price} TL`, '____', '____ TL']);
  const allTotal = items.reduce((sum, item) => sum + item.price, 0);
  const allAfterDiscount = Math.round(allTotal * (1 - discountRate / 100));
  const allRemaining = budgetLimit - allAfterDiscount;

  const includeChangeBox = cp.includeChangeBox !== false;
  const includeReceipt = cp.includeReceipt !== false;
  const includeSelfEval = cp.includeSelfEval !== false;
  const showAnswerKey = Boolean(cp.showAnswerKey);

  const discountText = discountRate > 0 ? ` · İndirim: %${discountRate}` : '';

  const worksheet = buildCompactWorksheet({
    title: 'Gerçek Hayat Fatura & Bütçe Simülasyonu',
    instruction: `Toplam ${budgetLimit} TL bütçeniz var.${discountRate > 0 ? ` Toplam tutara %${discountRate} indirim uygulayın.` : ''} Ürünleri seçip para üstünü hesaplayın.`,
    pedagogicalNote:
      'Günlük yaşam bütçe problemleri, dört işlem becerisini gerçek hayat karar verme süreçleriyle birleştirir.',
    difficulty,
    targetSkills: ['Dört İşlem', 'Bütçe Yönetimi', 'Problem Çözme'],
    options,
    blocks: [
      {
        type: 'header',
        content: {
          title: 'Gerçek Hayat Bütçe Simülasyonu',
          subtitle: `Zorluk: ${difficulty} · Bütçe: ${budgetLimit} TL${discountText}`,
        },
      },
      {
        type: 'table',
        content: { headers: ['Ürün', 'Birim Fiyat', 'Seçilen Adet', 'Ara Toplam'], rows },
      },
      {
        type: 'text',
        content: {
          text: `Genel Toplam: ______ TL   |   Kalan Para Üstü (${budgetLimit} TL - Toplam): ______ TL`,
        },
      },
    ],
  });

  const payload: BudgetPlannerPayload = {
    theme,
    themeLabel: pool.label,
    budgetLimit,
    discountRate,
    items,
    allTotal,
    allAfterDiscount,
    allRemaining,
    includeChangeBox,
    includeReceipt,
    includeSelfEval,
    showAnswerKey,
    difficulty,
  };

  const page = worksheet[0] as SingleWorksheetData & {
    activityType: ActivityType;
    budgetPlannerData: BudgetPlannerPayload;
  };
  page.activityType = ActivityType.BUDGET_PLANNER_LAB;
  page.budgetPlannerData = payload;

  return [page];
};
