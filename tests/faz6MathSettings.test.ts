import { describe, it, expect } from 'vitest';
import { generateOfflineRealLifeMath } from '../src/services/offlineGenerators/realLifeMath';
import { generateOfflineMoneyCounting } from '../src/services/offlineGenerators/financialMath';
import { generateOfflineClockReading } from '../src/services/offlineGenerators/clockReading';
import { generateOfflineFinancialMarketCalculator } from '../src/services/offlineGenerators/financialMarket';
import { getDefaultOptionsForActivity } from '../src/registry';
import { ActivityType } from '../src/types';
import type { SingleWorksheetData, ClockReadingData, FinancialMarketData } from '../src/types';

interface RealLifePayloadShape {
  topic: string;
  topicLabel: string;
  difficulty: string;
  showSteps: boolean;
  includeHints: boolean;
  includeSelfEval: boolean;
  showAnswerKey: boolean;
  problems: Array<{
    id: string;
    scenario: string;
    text: string;
    questions: Array<{ label: string; prompt: string; answer: string; hint?: string }>;
  }>;
}

const readRealLifePayload = (page: SingleWorksheetData): RealLifePayloadShape =>
  page.realLifeMathData as RealLifePayloadShape;

describe('Faz 6 — Gerçek Hayat Matematik ayarları ve üretim', () => {
  it('customParams konu, zorluk ve soru sayısını üretime yansıtır', async () => {
    const pages = await generateOfflineRealLifeMath({
      topic: 'günlük_hayat',
      difficulty: 'Orta',
      itemCount: 5,
      customParams: { topic: 'geometri', difficulty: 'Zor', itemCount: 3, showAnswerKey: true },
    });

    expect(pages).toHaveLength(1);
    const page = pages[0];
    expect(page.activityType).toBe(ActivityType.REAL_LIFE_MATH_PROBLEMS);
    const payload = readRealLifePayload(page);
    expect(payload.topic).toBe('geometri');
    expect(payload.topicLabel).toBe('Ölçü & Geometri');
    expect(payload.difficulty).toBe('Zor');
    expect(payload.problems).toHaveLength(3);
    expect(payload.showAnswerKey).toBe(true);

    for (const problem of payload.problems) {
      expect(problem.questions.length).toBeGreaterThan(0);
      for (const question of problem.questions) {
        expect(question.prompt.length).toBeGreaterThan(0);
        expect(question.answer.length).toBeGreaterThan(0);
      }
    }
    expect(String(page.pedagogicalNote || '').length).toBeGreaterThan(20);
  });

  it('eski günlük_hayat yazımını ve customSettings geriye dönük verisini destekler', async () => {
    const pages = await generateOfflineRealLifeMath({
      topic: 'günlük_hayat',
      difficulty: 'Kolay',
      itemCount: 4,
      customSettings: { topic: 'alisveris', includeHints: false },
    });
    const payload = readRealLifePayload(pages[0]);
    expect(payload.topic).toBe('alisveris');
    expect(payload.problems).toHaveLength(4);
    expect(payload.includeHints).toBe(false);
    expect(payload.showSteps).toBe(true);
    expect(payload.includeSelfEval).toBe(true);
  });

  it('varsayılan üretim 5 problem, günlük hayat konusu ve benzersiz kimlik döndürür', async () => {
    const pages = await generateOfflineRealLifeMath({});
    const payload = readRealLifePayload(pages[0]);
    expect(payload.topic).toBe('gunluk_hayat');
    expect(payload.problems).toHaveLength(5);
    expect(new Set(payload.problems.map((p) => p.id)).size).toBe(5);
    expect(payload.showAnswerKey).toBe(false);
  });
});

describe('Faz 6 — Paralarımız (MONEY_COUNTING) ayarları ve üretim', () => {
  it('Sadece Madeni yalnızca madeni para üretir, toplam cevap ile tutarlıdır', async () => {
    const sheets = await generateOfflineMoneyCounting({
      worksheetCount: 1,
      difficulty: 'Orta',
      itemCount: 6,
      variant: 'Sadece Madeni',
      numberRange: '1-100',
      customParams: { showAnswerKey: true },
    });

    expect(sheets).toHaveLength(1);
    const sheet = sheets[0];
    expect(sheet.puzzles).toHaveLength(6);
    expect(sheet.settings?.showAnswerKey).toBe(true);
    expect(sheet.settings?.includeSelfEval).toBe(true);
    expect(String(sheet.pedagogicalNote || '').length).toBeGreaterThan(20);

    for (const puzzle of sheet.puzzles) {
      expect(puzzle.notes).toHaveLength(0);
      expect(puzzle.coins.length).toBeGreaterThan(0);
      const cents = puzzle.coins.reduce((sum, coin) => sum + Math.round(coin.value * 100) * coin.count, 0);
      expect(`${(cents / 100).toFixed(2)} TL`).toBe(puzzle.answer);
      expect(puzzle.options).toHaveLength(4);
      expect(puzzle.options).toContain(puzzle.answer);
      expect(new Set(puzzle.options).size).toBe(4);
    }
  });

  it('Sadece Kağıt yalnızca banknot üretir ve 20 TL sınırına uyar', async () => {
    const sheets = await generateOfflineMoneyCounting({
      worksheetCount: 1,
      difficulty: 'Zor',
      itemCount: 8,
      variant: 'Sadece Kağıt',
      numberRange: '1-20',
      customParams: { itemCount: 4, difficulty: 'Zor' },
    });

    const sheet = sheets[0];
    expect(sheet.puzzles).toHaveLength(4);
    for (const puzzle of sheet.puzzles) {
      expect(puzzle.coins).toHaveLength(0);
      expect(puzzle.notes.length).toBeGreaterThan(0);
      const cents = puzzle.notes.reduce((sum, note) => sum + Math.round(note.value * 100) * note.count, 0);
      expect(cents).toBeLessThanOrEqual(2000);
      expect(`${(cents / 100).toFixed(2)} TL`).toBe(puzzle.answer);
    }
  });

  it('worksheetCount verilmezse tek sayfa üretir ve karışık modda kağıt ile madeni birlikte kullanılır', async () => {
    const sheets = await generateOfflineMoneyCounting({ itemCount: 8, variant: 'Karışık', numberRange: '1-100' });
    expect(sheets).toHaveLength(1);
    expect(sheets[0].puzzles).toHaveLength(8);
    const hasNote = sheets[0].puzzles.some((p) => p.notes.length > 0);
    const hasCoin = sheets[0].puzzles.some((p) => p.coins.length > 0);
    expect(hasNote).toBe(true);
    expect(hasCoin).toBe(true);
    expect(sheets[0].settings?.variant).toBe('Karışık');
  });
});

describe('Faz 6 — Saat Okuma (CLOCK_READING) ayarları ve üretim', () => {
  it('hassasiyet, soru sayısı ve alt seçenek çıktıya yansır', async () => {
    const sheets = await generateOfflineClockReading({
      difficulty: 'Orta',
      itemCount: 8,
      variant: 'analog-to-digital',
      customParams: { precision: '15-min', subVariant: 'no-minute', itemCount: 8, showAnswerKey: true },
    });

    expect(sheets).toHaveLength(1);
    const sheet = sheets[0];
    expect(sheet.clocks).toHaveLength(8);
    expect(sheet.settings?.precision).toBe('15-min');
    expect(sheet.settings?.showAnswerKey).toBe(true);
    expect(sheet.settings?.subVariant).toBe('no-minute');
    expect(String(sheet.pedagogicalNote || '').length).toBeGreaterThan(20);

    for (const clock of sheet.clocks) {
      expect([0, 15, 30, 45]).toContain(clock.minute);
      expect(clock.subVariant).toBe('no-minute');
      expect(clock.variant).toBe('analog-to-digital');
    }
  });

  it('karışık mod üç çalışma tipini sırayla üretir ve sözel eşleştirmede 4 seçenek bulunur', async () => {
    const sheets = await generateOfflineClockReading({
      itemCount: 12,
      difficulty: 'Orta',
      customParams: { mixedMode: true, precision: '30-min', itemCount: 12 },
    });

    const sheet = sheets[0];
    expect(sheet.settings?.mixedMode).toBe(true);
    const variants = new Set(sheet.clocks.map((clock) => clock.variant));
    expect(variants.has('analog-to-digital')).toBe(true);
    expect(variants.has('digital-to-analog')).toBe(true);
    expect(variants.has('verbal-match')).toBe(true);

    const verbalClocks = sheet.clocks.filter((clock) => clock.variant === 'verbal-match');
    expect(verbalClocks.length).toBeGreaterThan(0);
    for (const clock of verbalClocks) {
      expect(clock.options).toHaveLength(4);
      expect(clock.options).toContain(clock.timeString);
      expect(clock.subVariant).toBe('4-options');
    }

    const digitalClocks = sheet.clocks.filter((clock) => clock.variant === 'digital-to-analog');
    for (const clock of digitalClocks) {
      expect(clock.subVariant).toBe('full');
    }
  });

  it('24 saat formatı tüm zamanları 12:00 ve sonrasında gösterir', async () => {
    const sheets = await generateOfflineClockReading({
      itemCount: 8,
      variant: 'digital-to-analog',
      customParams: { is24Hour: true, precision: '5-min', itemCount: 8 },
    });
    const sheet = sheets[0];
    for (const clock of sheet.clocks) {
      const hourPart = Number((clock.timeString || '').split(':')[0]);
      expect(hourPart).toBeGreaterThanOrEqual(12);
      expect(hourPart).toBeLessThanOrEqual(23);
      expect(clock.minute % 5).toBe(0);
    }
  });

  it('zaman farkı problemleri ve günlük rutin çizelgesi eklenir', async () => {
    const sheets = await generateOfflineClockReading({
      itemCount: 12,
      variant: 'analog-to-digital',
      customParams: { includeElapsed: true, includeRoutine: true, itemCount: 12, precision: '15-min' },
    });
    const sheet = sheets[0];
    const elapsedClocks = sheet.clocks.filter((clock) => Boolean(clock.problemText));
    expect(elapsedClocks).toHaveLength(4);
    for (const clock of elapsedClocks) {
      expect(clock.problemText).toContain('dakika sonra');
      expect(clock.answerText).toBeDefined();
      expect(clock.answerText).not.toBe(clock.timeString);
    }
    expect(sheet.routine).toHaveLength(5);
    for (const slot of sheet.routine || []) {
      expect(slot.time).toMatch(/^\d{2}:\d{2}$/);
      expect(slot.activity.length).toBeGreaterThan(0);
    }
    expect(sheet.settings?.includeElapsed).toBe(true);
    expect(sheet.settings?.includeRoutine).toBe(true);
  });
});

describe('Faz 6 — Kayıt varsayılanları ve Finansal Market paritesi', () => {
  it('getDefaultOptionsForActivity yeni registry varsayılanlarını döndürür', () => {
    const clock = getDefaultOptionsForActivity(ActivityType.CLOCK_READING);
    expect(clock.itemCount).toBe(12);
    expect(clock.customParams?.precision).toBe('15-min');
    expect(clock.customParams?.variant).toBe('analog-to-digital');
    expect(clock.customParams?.showAnswerKey).toBe(false);

    const money = getDefaultOptionsForActivity(ActivityType.MONEY_COUNTING);
    expect(money.itemCount).toBe(8);
    expect(money.variant).toBe('Karışık');
    expect(money.customParams?.numberRange).toBe('1-100');

    const realLife = getDefaultOptionsForActivity(ActivityType.REAL_LIFE_MATH_PROBLEMS);
    expect(realLife.itemCount).toBe(5);
    expect(realLife.customParams?.topic).toBe('gunluk_hayat');
    expect(realLife.customParams?.showSteps).toBe(true);

    const market = getDefaultOptionsForActivity(ActivityType.FINANCIAL_MARKET_CALCULATOR);
    expect(market.currency).toBe('TRY');
    expect(market.customParams?.marketTheme).toBe('grocery');
    expect(market.customParams?.taskCount).toBe(4);
  });

  it('Finansal Market jeneratörü üst seviye ayarları (tema, görev sayısı, para birimi) okur', async () => {
    const pages = await generateOfflineFinancialMarketCalculator({
      worksheetCount: 1,
      difficulty: 'Orta',
      marketTheme: 'toy_store',
      taskCount: 2,
      currency: 'USD',
      enableDiscounts: true,
      budgetLimit: 200,
      useCents: false,
    });

    expect(pages).toHaveLength(1);
    const data = pages[0] as FinancialMarketData;
    expect(data.content.title).toBe('Oyuncak & Eğlence Dünyası');
    expect(data.content.tasks).toHaveLength(2);
    expect(data.settings?.currency).toBe('USD');
    expect(data.settings?.enableDiscounts).toBe(true);
    expect(data.settings?.marketTheme).toBe('toy_store');
    expect(data.content.tasks.every((task) => task.expectedTotal >= 0 && task.expectedChange >= 0)).toBe(true);
  });
});
