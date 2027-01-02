import { describe, it, expect } from 'vitest';
import { generateOfflineAlgorithmGenerator } from '../src/services/offlineGenerators/algorithm';
import {
  generateOfflinePremiumMathPuzzle,
  generateOfflinePremiumNumberPattern,
  generateOfflinePremiumNumberPyramid,
  generateOfflinePremiumKendoku,
} from '../src/services/offlineGenerators/premiumMath';
import { generateOfflineMathMemoryCards, generateOfflineNumberSense } from '../src/services/offlineGenerators/dyscalculia';
import { generateOfflineFinancialMarketCalculator } from '../src/services/offlineGenerators/financialMarket';
import { generateOfflineInfographicMathStep } from '../src/services/offlineGenerators/infographicMathStep';
import { generateOfflineInfographicNumberLine } from '../src/services/offlineGenerators/infographicNumberLine';
import { generateOfflineInfographicMultiplicationMap } from '../src/services/offlineGenerators/infographicMultiplicationMap';
import { generateOfflineClockReading } from '../src/services/offlineGenerators/clockReading';
import { generateOfflineGizemliSayilar } from '../src/services/offlineGenerators/gizemliSayilar';
import { generateOfflineMeyveliToplama } from '../src/services/offlineGenerators/meyveliToplama';
import { generateOfflineSayiDedektifi } from '../src/services/offlineGenerators/sayiDedektifi';
import { generateOfflineBrainTeasers } from '../src/services/offlineGenerators/brainTeasers';
import { generateOfflineAbcConnect } from '../src/services/generators/offline/abcConnect';
import { generateOfflineOddEvenSudoku } from '../src/services/generators/offline/oddEvenSudoku';
import { generateOfflineFutoshiki } from '../src/services/generators/offline/futoshiki';
import { generateOfflineMagicPyramid } from '../src/services/generators/offline/magicPyramid';
import { generateOfflineCapsuleGame } from '../src/services/generators/offline/capsuleGame';
import { generateOfflineApartmentLogicPuzzle } from '../src/services/offlineGenerators/apartmentLogic';
import { generateOfflineQueueOrdering } from '../src/services/offlineGenerators/math/queueOrdering';
import { generateOfflineNumberPathLogic } from '../src/services/offlineGenerators/mathLogic';
import { generateOfflineVisualEquationScale } from '../src/services/offlineGenerators/visualEquationScale';
import { generateOfflineBoxMath } from '../src/services/offlineGenerators/boxMath';

const rec = (value: unknown): Record<string, unknown> => value as Record<string, unknown>;
const arr = (value: unknown): Array<Record<string, unknown>> => value as Array<Record<string, unknown>>;

describe('Matematik & Mantık özelleştirme denetimi', () => {
  it('Algoritma Üretici: tür, kategori, konu, adım sayısı, ipucu/süre/alt adım ayarlarını uygular', async () => {
    const pages = await generateOfflineAlgorithmGenerator({
      topic: 'Diş fırçalama',
      category: 'matematik',
      algorithmType: 'döngüsel',
      stepCount: 5,
      showHints: false,
      showTime: true,
      showSubSteps: false,
      worksheetCount: 2,
    } as never);

    expect(pages).toHaveLength(2);
    pages.forEach(page => {
      expect(page.title).toContain('Diş fırçalama');
      expect(page.category).toBe('matematik');
      expect(page.algorithmType).toBe('döngüsel');
      expect(page.steps).toHaveLength(5);
      expect(page.steps[0].type).toBe('start');
      expect(page.steps[page.steps.length - 1].type).toBe('end');
      expect(page.steps.some(step => step.type === 'loop')).toBe(true);
      expect(page.steps.every(step => step.hint === undefined)).toBe(true);
      expect(page.steps.every(step => step.subSteps === undefined)).toBe(true);
      expect(page.steps.some(step => typeof step.timeEstimate === 'number')).toBe(true);
      expect(page.totalEstimatedTime).toBeGreaterThan(0);
    });
  });

  it('Matematik Bulmacaları: puzzleType, operationType, itemCount, hikaye ve renk ayarlarını uygular', async () => {
    const page = rec(await generateOfflinePremiumMathPuzzle({
      difficulty: 'Orta',
      puzzleType: 'magic_square',
      operationType: 'add',
      itemCount: 10,
      storyMode: true,
      colorfulText: true,
      compactLayout: false,
      customParams: { itemCount: 10 },
    } as never));

    expect((page.settings as Record<string, unknown>).itemCount).toBe(10);
    const puzzles = arr(page.puzzles);
    expect(puzzles).toHaveLength(10);
    puzzles.forEach(puzzle => {
      expect(puzzle.puzzleKind).toBe('magic_square');
      expect(typeof puzzle.story).toBe('string');
      expect(puzzle.colorfulText).toBe(true);
      expect(arr(puzzle.equations).length).toBeGreaterThanOrEqual(2);
      const texts = arr(puzzle.equations).map(e => JSON.stringify(e.leftSide));
      expect(texts.join('|')).toContain('"multiplier":2');
    });

    const plain = rec(await generateOfflinePremiumMathPuzzle({
      difficulty: 'Orta',
      puzzleType: 'visual',
      operationType: 'mixed',
      itemCount: 4,
      storyMode: false,
      customParams: { storyMode: false, itemCount: 4 },
    } as never));
    arr(plain.puzzles).forEach(puzzle => {
      expect(puzzle.puzzleKind).toBe('visual');
      expect(puzzle.story).toBeUndefined();
    });
  });

  it('Matematik Hafıza Kartları: varyant, seçili işlemler, görsel stil ve kart sayısını uygular', async () => {
    const visual = await generateOfflineMathMemoryCards({
      variant: 'vis-num',
      visualStyle: 'dice',
      selectedOperations: ['sub'],
      itemCount: 16,
      difficulty: 'Orta',
    } as never);
    const visualCards = visual[0].cards;
    expect(visualCards).toHaveLength(16);
    expect(visualCards.some(c => c.type === 'visual')).toBe(true);
    expect(visualCards.some(c => c.type === 'operation')).toBe(false);
    visualCards.filter(c => c.type === 'visual').forEach(c => expect(c.visualType).toBe('dice'));
    expect(visual[0].settings?.selectedOperations).toEqual(['sub']);

    const equations = await generateOfflineMathMemoryCards({
      variant: 'eq-eq',
      selectedOperations: ['add', 'sub'],
      itemCount: 12,
      difficulty: 'Orta',
    } as never);
    const eqCards = equations[0].cards;
    expect(eqCards).toHaveLength(12);
    expect(eqCards.every(c => c.type === 'operation')).toBe(true);
    const pairs = new Map<string, string[]>();
    eqCards.forEach(c => {
      const list = pairs.get(c.pairId) || [];
      list.push(c.content);
      pairs.set(c.pairId, list);
    });
    pairs.forEach(texts => {
      expect(texts).toHaveLength(2);
      expect(texts[0]).not.toBe(texts[1]);
    });

    const opRes = await generateOfflineMathMemoryCards({
      variant: 'op-res',
      selectedOperations: ['sub'],
      itemCount: 12,
      difficulty: 'Orta',
    } as never);
    expect(opRes[0].cards.some(c => c.type === 'operation' && c.content.includes('-'))).toBe(true);
  });

  it('Kafayı Çalıştır: Görsel kategori, bulmaca sayısı ve ipucu ayarını uygular', async () => {
    const pages = await generateOfflineBrainTeasers({
      customParams: { selectedCategories: ['Görsel'], puzzleCount: 6, showHints: false },
      itemCount: 10,
    } as never);
    const page = rec(pages[0]);
    const puzzles = arr(page.puzzles);
    expect(puzzles).toHaveLength(6);
    puzzles.forEach(p => {
      expect(p.type).toBe('visual_logic');
      expect(p.category).toBe('Görsel');
      expect(p.hint).toBe('');
    });
    expect((page.settings as Record<string, unknown>).selectedCategories).toEqual(['Görsel']);
  });

  it('ABC Bağlama: çift sayısı, boyut ve varyantı uygular', async () => {
    const pages = await generateOfflineAbcConnect({
      customParams: { gridSize: 6, variant: 'roman', pairCount: 7, density: 'high' },
      gridSize: 5,
    } as never);
    const page = rec(pages[0]);
    expect(page.gridDim).toBe(6);
    expect(arr(page.paths)).toHaveLength(7);
    expect((page.settings as Record<string, unknown>).pairCount).toBe(7);
  });

  it('Tek/Çift Sudoku: 9x9 ızgarayı çözer ve yoğunluk/ayarları döndürür', async () => {
    const pages = await generateOfflineOddEvenSudoku({
      customParams: { gridSize: 9, difficulty: 'Orta', density: 'low', puzzleCount: 1 },
      gridSize: 4,
    } as never);
    const page = rec(pages[0]);
    const puzzles = arr(page.puzzles);
    expect(puzzles).toHaveLength(1);
    const grid = puzzles[0].grid as (number | null)[][];
    expect(grid).toHaveLength(9);
    grid.forEach(row => expect(row).toHaveLength(9));
    grid.forEach(row => {
      const values = row.filter((v): v is number => v !== null);
      expect(new Set(values).size).toBe(values.length);
    });
    const settings = page.settings as Record<string, unknown>;
    expect(settings.gridSize).toBe(9);
    expect(settings.density).toBe('low');
  });

  it('Futoşhiki: 6x6, ipucu düzeyi, yoğunluk ve bulmaca sayısını uygular', async () => {
    const pages = await generateOfflineFutoshiki({
      customParams: { gridSize: 6, density: 'high', hintLevel: 'high', puzzleCount: 2 },
      gridSize: 4,
      hintLevel: 'low',
    } as never);
    const page = rec(pages[0]);
    const puzzles = arr(page.puzzles);
    expect(puzzles).toHaveLength(2);
    puzzles.forEach(p => {
      expect(p.size).toBe(6);
      const constraints = arr(p.constraints);
      expect(constraints.length).toBeGreaterThan(0);
      constraints.forEach(c => {
        expect(Number(c.r1)).toBeGreaterThanOrEqual(0);
        expect(Number(c.r1)).toBeLessThan(6);
        expect(Number(c.c1)).toBeGreaterThanOrEqual(0);
        expect(Number(c.c1)).toBeLessThan(6);
        expect(Number(c.r2)).toBeLessThan(6);
        expect(Number(c.c2)).toBeLessThan(6);
      });
    });
    const settings = page.settings as Record<string, unknown>;
    expect(settings.gridSize).toBe(6);
    expect(settings.hintLevel).toBe('high');
    expect(settings.puzzleCount).toBe(2);
  });

  it('Sihirli Piramit: mod, katman, adım, ipucu ve tema ayarlarını uygular', async () => {
    const pages = await generateOfflineMagicPyramid({
      customParams: { mode: 'multiplication', layers: 4, step: 3, showHints: false, theme: 'antik' },
      difficulty: 'Orta',
    } as never);
    const page = rec(pages[0]);
    const pyramids = arr(page.pyramids);
    expect(pyramids.length).toBeGreaterThan(0);
    expect(pyramids[0].layers).toBe(4);
    expect(page.mode).toBe('multiplication');
    expect(page.theme).toBe('antik');
    expect(page.showHints).toBe(false);
    expect(page.compactLayout).toBe(true);
  });

  it('Kapsül Oyunu: işlem, sayı seti, tema ve bulmaca sayısını uygular; bölme hedefleri tutarlıdır', async () => {
    const pages = await generateOfflineCapsuleGame({
      customParams: { gridSize: 4, operation: 'division', numberSet: 'even', puzzleCount: 2, aestheticMode: 'neon' },
      gridSize: 5,
    } as never);
    const page = rec(pages[0]);
    const puzzles = arr(page.puzzles);
    expect(puzzles).toHaveLength(2);
    const settings = page.settings as Record<string, unknown>;
    expect(settings.gridSize).toBe(4);
    expect(settings.operation).toBe('division');
    expect(settings.numberSet).toBe('even');
    expect(settings.aestheticMode).toBe('neon');
    puzzles.forEach(p => {
      const capsules = arr(p.capsules);
      expect(capsules.length).toBeGreaterThan(0);
      capsules.forEach(cap => {
        const cells = arr(cap.cells);
        expect(cells.length).toBeGreaterThanOrEqual(1);
        expect(cells.length).toBeLessThanOrEqual(2);
        cells.forEach(cell => {
          expect(Number(cell.x)).toBeLessThan(4);
          expect(Number(cell.y)).toBeLessThan(4);
        });
      });
      expect((p.rowTargets as number[]).length).toBe(4);
      expect((p.colTargets as number[]).length).toBe(4);
    });
  });

  it('Sıralama: tüm zorluklarda cevap ve seçenekler kuyruk sınırları içinde kalır', async () => {
    for (const difficulty of ['easy', 'medium', 'hard']) {
      for (let i = 0; i < 15; i++) {
        const sheet = await generateOfflineQueueOrdering({
          customParams: {
            locationType: 'market',
            difficulty,
            problemCount: 3,
            maxQueueSize: 8,
            minQueueSize: 5,
            showVisualClues: false,
            showPositionNumbers: false,
            showScenario: false,
            theme: 'emerald',
          },
        } as never);
        expect(sheet.problems).toHaveLength(3);
        sheet.problems.forEach(problem => {
          expect(problem.answer).toBeGreaterThanOrEqual(1);
          expect(problem.answer).toBeLessThanOrEqual(problem.totalPeople);
          expect(problem.options).toHaveLength(4);
          expect(new Set(problem.options).size).toBe(4);
          expect(problem.options).toContain(problem.answerText);
          expect(problem.scenario).toContain(problem.locationName);
        });
        expect(sheet.settings.showScenario).toBe(false);
        expect(sheet.settings.showPositionNumbers).toBe(false);
        expect(sheet.settings.showVisualClues).toBe(false);
        expect(sheet.settings.theme).toBe('emerald');
      }
    }
  });

  it('Sembolik İşlem Zinciri: customParams üst düzey varsayılanları geçersiz kılar', async () => {
    const pages = await generateOfflineNumberPathLogic({
      difficulty: 'Orta',
      itemCount: 10,
      codeLength: 5,
      customParams: { difficulty: 'Başlangıç', codeLength: 2, itemCount: 5 },
    } as never);
    const page = rec(pages[0]);
    const chains = arr(page.chains);
    expect(chains).toHaveLength(5);
    chains.forEach(chain => expect(arr(chain.steps)).toHaveLength(2));
    arr(page.legend).forEach(leg => {
      expect(['+', '-']).toContain(leg.operation);
    });
  });

  it('Görsel Terazi: maksimum ağırlık sınırını hiçbir denklemde aşmaz', async () => {
    const pages = await generateOfflineVisualEquationScale({
      difficulty: 'Orta',
      itemCount: 6,
      customParams: { maxWeight: 10, includeInequality: true },
    } as never);
    const payload = rec(rec(pages[0]).visualEquationScaleData);
    const items = arr(payload.items);
    expect(items.length).toBeGreaterThanOrEqual(3);
    expect(payload.maxWeight).toBe(10);
    items.forEach(item => {
      expect(Number(item.total)).toBeLessThanOrEqual(10);
      expect(Number(item.answer)).toBeLessThanOrEqual(10);
      if (item.isInequality) {
        expect(Number(item.answer)).toBeGreaterThanOrEqual(1);
      }
    });
  });

  it('Kutularla Matematik: sadeleştirme modu net cebirsel ifade üretir', async () => {
    const pages = await generateOfflineBoxMath({
      difficulty: 'Orta',
      variant: 'simplification',
      itemCount: 8,
      customParams: { variant: 'simplification', itemCount: 8 },
    } as never);
    expect(pages[0].mode).toBe('simplification');
    expect(pages[0].problems).toHaveLength(8);
    pages[0].problems.forEach(problem => {
      expect(typeof problem.answer).toBe('string');
      expect(String(problem.answer)).toContain('x□');
      expect(Number(problem.result)).toBeGreaterThanOrEqual(0);
    });
  });

  it('Sayı Örüntüleri: kural türü ve boşluk sayısını uygular', async () => {
    const page = rec(await generateOfflinePremiumNumberPattern({
      difficulty: 'Orta',
      customParams: { patternKind: 'multiply', problemCount: 4, missingCount: 2, showRuleClue: true },
    } as never));
    const patterns = arr(page.patterns);
    expect(patterns).toHaveLength(4);
    patterns.forEach(p => {
      const seq = p.sequence as Array<number | null>;
      expect(seq.filter(v => v === null)).toHaveLength(2);
      expect((p.missingIndices as number[]).length).toBe(2);
      expect(p.ruleType).toBe('multiply');
      seq.forEach(v => {
        if (v !== null) expect(Number.isFinite(v)).toBe(true);
      });
    });
    expect((page.settings as Record<string, unknown>).missingCount).toBe(2);
  });

  it('Sayı Piramidi: işlem adını normalize eder ve ayarları döndürür', async () => {
    const page = rec(await generateOfflinePremiumNumberPyramid({
      difficulty: 'Orta',
      numberPyramid: { operation: 'sub', pyramidHeight: 4, puzzleCount: 3 },
      customParams: { operation: 'sub', puzzleCount: 3, pyramidHeight: 4 },
    } as never));
    expect(arr(page.pyramids)).toHaveLength(3);
    expect(page.operation).toBe('subtraction');
    expect((page.settings as Record<string, unknown>).operation).toBe('subtraction');
  });

  it('Nerede Oturuyor?: tek katlı binada ayarları uygular ve geçersiz negatif ipucu üretmez', async () => {
    const pages = await generateOfflineApartmentLogicPuzzle({
      customParams: {
        apartmentFloors: 1,
        apartmentRoomsPerFloor: 2,
        variableCount: 1,
        negativeClues: true,
        puzzleCount: 1,
        difficulty: 'Kolay',
      },
    } as never);
    const page = rec(pages[0]);
    const content = rec(page.content);
    expect(arr(content.residents)).toHaveLength(2);
    expect(arr(content.clues).length).toBeGreaterThan(0);
    arr(content.clues).forEach(clue => {
      expect(String(clue)).not.toContain('OTURMAMAKTADIR');
    });
    expect((page.settings as Record<string, unknown>).apartmentFloors).toBe(1);
  });

  it('Pazar Yeri & Finans: customParams üst düzey ve eski ayarları geçersiz kılar', async () => {
    const pages = await generateOfflineFinancialMarketCalculator({
      difficulty: 'Kolay',
      marketTheme: 'grocery',
      taskCount: 2,
      currency: 'TRY',
      useCents: false,
      budgetLimit: 100,
      enableDiscounts: false,
      showAnswerKey: false,
      includeSelfEval: true,
      customSettings: { marketTheme: 'bakery', taskCount: 6, currency: 'EUR', budgetLimit: 500, enableDiscounts: true },
      financialMarket: { marketTheme: 'toy_store', taskCount: 8, currency: 'USD', budgetLimit: 900 },
      customParams: {
        difficulty: 'Zor',
        marketTheme: 'stationery',
        taskCount: 3,
        currency: 'USD',
        budgetLimit: 200,
        enableDiscounts: true,
        showAnswerKey: true,
        includeSelfEval: false,
      },
    } as never);
    const page = rec(pages[0]);
    const content = rec(page.content);
    const settings = rec(page.settings);
    expect(content.title).toBe('Okul & Kırtasiye Dünyası');
    expect(arr(content.tasks)).toHaveLength(3);
    expect(settings.marketTheme).toBe('stationery');
    expect(settings.taskCount).toBe(3);
    expect(settings.currency).toBe('USD');
    expect(settings.budgetLimit).toBe(200);
    expect(settings.enableDiscounts).toBe(true);
    expect(settings.showAnswerKey).toBe(true);
    expect(settings.includeSelfEval).toBe(false);
    expect(settings.difficulty).toBe('Zor');
  });

  it('Matematik Adım İnfografiği: customParams zorluk, tür ve pedagojik ekleri uygular', async () => {
    const pages = await generateOfflineInfographicMathStep({
      difficulty: 'Kolay',
      itemCount: 2,
      customParams: {
        difficulty: 'Zor',
        problemType: 'kesir',
        itemCount: 5,
        layoutStyle: 'minimal',
        workedExample: false,
        includeSummaryBox: false,
        includeSelfEval: false,
        showAnswerKey: true,
      },
    } as never);
    const payload = rec(rec(pages[0]).infographicMathStepData);
    expect(payload.problemType).toBe('kesir');
    expect(payload.layoutStyle).toBe('minimal');
    expect(payload.difficulty).toBe('Zor');
    expect(payload.workedExample).toBe(false);
    expect(payload.includeSummaryBox).toBe(false);
    expect(payload.includeSelfEval).toBe(false);
    expect(payload.showAnswerKey).toBe(true);
    const items = arr(payload.items);
    expect(items).toHaveLength(5);
    items.forEach(item => expect(String(item.problem)).toContain('dilimi'));
  });

  it('Sayı Doğrusu İnfografiği: sayı türü, aralık ve cevap anahtarı ayarlarını dinler', async () => {
    const pages = await generateOfflineInfographicNumberLine({
      difficulty: 'Kolay',
      itemCount: 2,
      customParams: {
        difficulty: 'Orta',
        numberType: 'decimal',
        itemCount: 3,
        layoutStyle: 'modern',
        showAnswerKey: true,
        includeSelfEval: false,
      },
    } as never);
    const payload = rec(rec(pages[0]).infographicNumberLineData);
    expect(payload.numberType).toBe('decimal');
    expect(payload.layoutStyle).toBe('modern');
    expect(payload.showAnswerKey).toBe(true);
    expect(payload.includeSelfEval).toBe(false);
    const items = arr(payload.items);
    expect(items).toHaveLength(3);
    items.forEach(item => expect(String(item.prompt)).toContain('Ondalık'));
  });

  it('Çarpım Tablosu Haritası: tablo boyutu, mod, vurgu ve ritmik sayma ayarlarını dinler', async () => {
    const pages = await generateOfflineInfographicMultiplicationMap({
      difficulty: 'Kolay',
      itemCount: 2,
      customParams: {
        difficulty: 'Zor',
        tableSize: '12x12',
        tableMode: 'practice',
        highlightMode: 'diagonal',
        includeRhythmPattern: false,
        itemCount: 4,
        layoutStyle: 'minimal',
        showAnswerKey: true,
      },
    } as never);
    const payload = rec(rec(pages[0]).infographicMultiplicationMapData);
    expect(payload.size).toBe(12);
    expect(payload.tableMode).toBe('practice');
    expect(payload.highlightMode).toBe('diagonal');
    expect(payload.includeRhythmPattern).toBe(false);
    expect(payload.layoutStyle).toBe('minimal');
    expect(payload.difficulty).toBe('Zor');
    expect(payload.showAnswerKey).toBe(true);
    expect(arr(payload.rhythmTargets)).toHaveLength(0);
    expect(arr(payload.blankCells).length).toBeGreaterThan(0);
  });

  it('Saat Okuma: üst düzey boolean ayarları ve customParams hassasiyeti uygulanır', async () => {
    const sheets = await generateOfflineClockReading({
      difficulty: 'Orta',
      itemCount: 8,
      variant: 'analog-to-digital',
      showNumbers: false,
      showTicks: false,
      is24Hour: true,
      mixedMode: true,
      includeRoutine: true,
      customParams: { precision: '30-min' },
    } as never);
    const sheet = rec(sheets[0]);
    const settings = rec(sheet.settings);
    expect(settings.precision).toBe('30-min');
    expect(settings.showNumbers).toBe(false);
    expect(settings.showTicks).toBe(false);
    expect(settings.is24Hour).toBe(true);
    expect(settings.mixedMode).toBe(true);
    expect(settings.includeRoutine).toBe(true);
    expect(arr(sheet.routine)).toHaveLength(5);
    expect(arr(sheet.clocks)).toHaveLength(8);
    arr(sheet.clocks).forEach(clock => {
      const hour = Number(String(clock.timeString).split(':')[0]);
      expect(hour).toBeGreaterThanOrEqual(12);
      expect([0, 30]).toContain(Number(clock.minute));
    });
  });

  it('Sayı Dedektifi / Sayı Hissi: alıştırma türü, aralık, görsel stil ve sayfa sayısını uygular', async () => {
    const sheets = await generateOfflineNumberSense({
      difficulty: 'Kolay',
      itemCount: 4,
      customSettings: { exerciseType: 'missing', itemCount: 10 },
      customParams: {
        difficulty: 'Zor',
        itemCount: 6,
        worksheetCount: 2,
        exerciseType: 'comparison',
        numberRange: '1-20',
        visualStyle: 'blocks',
        showAnswerKey: true,
        includeSelfEval: false,
      },
    } as never);
    expect(sheets).toHaveLength(2);
    sheets.forEach(sheet => {
      const exercises = sheet.exercises as Array<Record<string, unknown>>;
      expect(exercises).toHaveLength(6);
      exercises.forEach(ex => {
        expect(ex.type).toBe('comparison');
        expect(ex.visualType).toBe('blocks');
        const values = ex.values as number[];
        expect(values).toHaveLength(2);
        values.forEach(v => {
          expect(v).toBeGreaterThanOrEqual(1);
          expect(v).toBeLessThanOrEqual(20);
        });
        expect(values[0]).not.toBe(values[1]);
        expect(ex.target).toBe(Math.max(values[0], values[1]));
      });
      const settings = rec(sheet.settings);
      expect(settings.difficulty).toBe('Zor');
      expect(settings.itemCount).toBe(6);
      expect(settings.showAnswerKey).toBe(true);
      expect(settings.includeSelfEval).toBe(false);
    });

    const [missingSheet] = await generateOfflineNumberSense({
      customParams: { exerciseType: 'missing', numberRange: '1-100', step: 2, itemCount: 4 },
    } as never);
    (missingSheet.exercises as Array<Record<string, unknown>>).forEach(ex => {
      expect(ex.type).toBe('missing');
      expect(ex.step).toBe(2);
      const values = ex.values as number[];
      for (let i = 1; i < values.length; i++) expect(values[i] - values[i - 1]).toBe(2);
      expect(values).toContain(ex.target);
    });
  });

  it('Kendoku: customParams kafes, işlem, ipucu ve gösterim ayarlarını üst düzeyin önüne alır', async () => {
    const sheet = rec(await generateOfflinePremiumKendoku({
      difficulty: 'Kolay',
      gridSize: 3,
      kendoku: { gridSize: 6, operationSet: 'all_ops', cageComplexity: 'complex', hintRatio: 30, showOperators: true, puzzleCount: 5 },
      customParams: {
        difficulty: 'Zor',
        gridSize: 4,
        operationSet: 'add_sub',
        cageComplexity: 'simple',
        hintRatio: 0,
        showOperators: false,
        puzzleCount: 2,
      },
    } as never));
    const settings = rec(sheet.settings);
    expect(settings.difficulty).toBe('Zor');
    expect(settings.gridSize).toBe(4);
    expect(settings.puzzleCount).toBe(2);
    expect(settings.operationSet).toBe('add_sub');
    expect(settings.cageComplexity).toBe('simple');
    expect(settings.hintRatio).toBe(0);
    expect(settings.showOperators).toBe(false);
    const puzzles = arr(sheet.puzzles);
    expect(puzzles).toHaveLength(2);
    puzzles.forEach(puzzle => {
      expect(puzzle.size).toBe(4);
      arr(puzzle.cages).forEach(cage => expect(cage.op).toBe(''));
    });
  });

  it('Gizemli Sayılar / Sayısal Mantık Bilmeceleri: customParams zorluk, sayı ve ipucu sayısını ezer', async () => {
    const sheets = await generateOfflineGizemliSayilar({
      difficulty: 'Kolay',
      itemCount: 8,
      clueCount: 2,
      showIcons: true,
      customSettings: { difficulty: 'Orta', itemCount: 9 },
      customParams: { difficulty: 'Zor', itemCount: 4, clueCount: 4, showIcons: false, numberRangeMode: '10-40' },
    } as never);
    const ws = sheets[0];
    expect(ws.puzzles).toHaveLength(4);
    expect(ws.showIcons).toBe(false);
    ws.puzzles.forEach(p => {
      expect(p.clues).toHaveLength(4);
      expect(p.targetNumber).toBeGreaterThanOrEqual(10);
      expect(p.targetNumber).toBeLessThanOrEqual(40);
    });
  });

  it('Meyveli Toplama: özel ızgara, sayfa başına bulmaca ve meyve ayarlarını uygular', async () => {
    const pages = await generateOfflineMeyveliToplama({
      gridSize: 3,
      itemsPerPage: 2,
      difficulty: 'Orta',
      customParams: { gridSize: 4, itemsPerPage: 3, difficulty: 'Zor', maxFruitCount: 4, worksheetCount: 2 },
    } as never);
    expect(pages).toHaveLength(2);
    pages.forEach(page => {
      expect(page.grid).toHaveLength(3);
      page.grid.forEach(puzzle => {
        expect(puzzle.gridIndices).toHaveLength(4);
        expect(puzzle.fruits).toHaveLength(4);
      });
    });
    const settings = rec(pages[0].settings);
    expect(settings.gridSize).toBe(4);
    expect(settings.itemsPerPage).toBe(3);
    expect(settings.difficulty).toBe('Zor');
  });

  it('Kafayı Çalıştır: customParams yokken üst düzey ayarlar nested ayarları geçersiz kılar', async () => {
    const pages = await generateOfflineBrainTeasers({
      itemCount: 4,
      difficulty: 'Zor',
      brainTeasers: { puzzleCount: 10, selectedCategories: ['Sayı'], cardStyle: 'compact', hintLevel: 'high', showHints: false },
    } as never);
    const page = rec(pages[0]);
    const puzzles = arr(page.puzzles);
    expect(puzzles).toHaveLength(4);
    puzzles.forEach(p => {
      expect(p.category).toBe('Sayı');
      expect(p.hint).toBe('');
    });
    const settings = rec(page.settings);
    expect(settings.difficulty).toBe('Zor');
    expect(settings.cardStyle).toBe('compact');
    expect(settings.hintLevel).toBe('high');
  });

  it('Gizemli Sayılar: customParams.itemCount üst düzey itemCount ve itemsPerPage değerlerini ezer; üst düzey itemCount itemsPerPage önündedir', async () => {
    const cpSheets = await generateOfflineGizemliSayilar({
      itemCount: 8,
      itemsPerPage: 7,
      customParams: { itemCount: 3 },
    } as never);
    expect(cpSheets[0].puzzles).toHaveLength(3);

    const topSheets = await generateOfflineGizemliSayilar({
      itemCount: 5,
      itemsPerPage: 7,
    } as never);
    expect(topSheets[0].puzzles).toHaveLength(5);
  });

  it('Görsel Terazi: customParams.itemCount üst düzey itemCount değerini geçersiz kılar', async () => {
    const pages = await generateOfflineVisualEquationScale({
      itemCount: 8,
      customParams: { itemCount: 5, maxWeight: 20 },
    } as never);
    const payload = rec(rec(pages[0]).visualEquationScaleData);
    expect(arr(payload.items)).toHaveLength(5);
  });

  it('Sayı Dedektifi / Sayı Hissi: sıralama alıştırmalarında dört benzersiz sayı ve en küçük hedef üretilir', async () => {
    const sheets = await generateOfflineNumberSense({
      customParams: { exerciseType: 'ordering', itemCount: 5, numberRange: '1-50' },
    } as never);
    const exercises = sheets[0].exercises as Array<Record<string, unknown>>;
    expect(exercises).toHaveLength(5);
    exercises.forEach(ex => {
      expect(ex.type).toBe('ordering');
      const values = ex.values as number[];
      expect(values).toHaveLength(4);
      expect(new Set(values).size).toBe(4);
      expect(ex.target).toBe(Math.min(...values));
    });
  });

  it('Sayı Dedektifi (riddle) üreticisi: customParams aralık, ipucu ve sayfa sayısını uygular', async () => {
    const pages = await generateOfflineSayiDedektifi({
      difficulty: 'Zor',
      itemCount: 8,
      clueCount: 4,
      customParams: {
        difficulty: 'Orta',
        itemCount: 4,
        clueCount: 2,
        worksheetCount: 2,
        numberRange: '10-40',
        includeRangeClue: false,
      },
    } as never);
    expect(pages).toHaveLength(2);
    pages.forEach(page => {
      expect(page.riddles).toHaveLength(4);
      page.riddles.forEach(riddle => {
        expect(riddle.mysteryNumber).toBeGreaterThanOrEqual(10);
        expect(riddle.mysteryNumber).toBeLessThanOrEqual(40);
        expect(riddle.clues).toHaveLength(2);
        riddle.clues.forEach(clue => expect(clue.text).not.toContain('arasındadır'));
      });
      const settings = rec(page.settings);
      expect(settings.clueCount).toBe(2);
      expect(settings.includeRangeClue).toBe(false);
      expect(settings.numberRange).toBe('10-40');
    });
  });
});
