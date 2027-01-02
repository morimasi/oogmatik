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
  const opts = options as Record<string, unknown>;
  const cp = (opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>;
  const legacy = (opts.customSettings && typeof opts.customSettings === 'object' ? opts.customSettings : {}) as Record<string, unknown>;
  const nested = (opts.budgetPlannerLab && typeof opts.budgetPlannerLab === 'object' ? opts.budgetPlannerLab : {}) as Record<string, unknown>;
  const pick = <T,>(key: string, fallback: T): T => {
    const sources: Record<string, unknown>[] = [cp, opts, legacy, nested];
    for (const src of sources) {
      const val = src[key];
      if (val !== undefined && val !== null && val !== '') return val as T;
    }
    return fallback;
  };
  const difficulty = String(pick('difficulty', 'Orta'));
  const rawBudget = Number(pick('budgetLimit', NaN));
  const budgetLimit = Number.isFinite(rawBudget) && rawBudget > 0
    ? rawBudget
    : (difficulty === 'Kolay' ? 50 : difficulty === 'Zor' ? 200 : 100);
  const rawDiscount = Number(pick('discountRate', 0));
  const discountRate = rawDiscount === 10 || rawDiscount === 25 ? rawDiscount : 0;
  const rawTheme = String(pick('theme', 'stationery'));
  const theme = THEME_POOLS[rawTheme] ? rawTheme : 'stationery';
  const pool = THEME_POOLS[theme];

  const rawCount = Number(pick('itemCount', NaN));
  const itemCount = Math.min(
    Math.max(Number.isFinite(rawCount) && rawCount > 0 ? Math.round(rawCount) : difficulty === 'Kolay' ? 3 : difficulty === 'Zor' ? 5 : 4, 3),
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

  const includeChangeBox = pick<boolean>('includeChangeBox', true) !== false;
  const includeReceipt = pick<boolean>('includeReceipt', true) !== false;
  const includeSelfEval = pick<boolean>('includeSelfEval', true) !== false;
  const showAnswerKey = Boolean(pick('showAnswerKey', false));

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
