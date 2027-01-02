import { describe, it, expect } from 'vitest';
import { generateOfflineFindLetterPair, generateOfflineFamilyRelations, generateOfflineSyllableWordBuilder } from '../src/services/offlineGenerators/newActivities';
import { generateOfflineSyllableMasterLab, generateOfflineLetterVisualMatching, generateOfflineMorphologyMatrix } from '../src/services/offlineGenerators/dyslexiaSupport';
import { generateOfflineReadingSudoku, generateOfflineSynonymAntonymMatch, generateOfflineReadingStroop } from '../src/services/offlineGenerators/readingComprehension';
import { generateOfflineKavramHaritasi } from '../src/services/offlineGenerators/kavramHaritasi';

describe('Okuma & Dil ayar denetimi — generator ayarları dinler', () => {
  it('FIND_LETTER_PAIR hedef çifti, harf tipi, ızgara ve çeldirici stratejisini uygular', async () => {
    const [page] = await generateOfflineFindLetterPair({
      difficulty: 'Orta',
      worksheetCount: 1,
      itemCount: 1,
      targetPair: 'bd',
      case: 'upper',
      gridRows: 8,
      gridCols: 8,
      targetFrequency: 'high',
      distractorStrategy: 'mirror',
    });
    expect(page.grids).toHaveLength(1);
    expect(page.grids[0].targetPair).toBe('BD');
    expect(page.grids[0].grid).toHaveLength(8);
    expect(page.grids[0].grid[0]).toHaveLength(8);
    const flat = page.grids[0].grid.flat();
    // mirror stratejisi sadece b/d/p/q üretir (büyük harfe çevrilmiş)
    expect(flat.every((c) => ['B', 'D', 'P', 'Q'].includes(c))).toBe(true);
    const settings = page.settings as unknown as Record<string, unknown>;
    expect(settings.targetFrequency).toBe('high');
    expect(settings.distractorStrategy).toBe('mirror');
    expect(settings.letterCase).toBe('upper');
  });

  it('FIND_LETTER_PAIR random stratejisinde tüm alfabeyi kullanır', async () => {
    const [page] = await generateOfflineFindLetterPair({
      difficulty: 'Zor',
      worksheetCount: 1,
      itemCount: 1,
      targetPair: 'bd',
      gridRows: 8,
      gridCols: 8,
      distractorStrategy: 'random',
    });
    const flat = page.grids[0].grid.flat();
    expect(flat.some((c) => !['b', 'd', 'p', 'q'].includes(c))).toBe(true);
  });

  it('SYLLABLE_MASTER_LAB combine/rainbow/scrambled modlarını ayırt eder', async () => {
    const [combine] = await generateOfflineSyllableMasterLab({ difficulty: 'Orta', itemCount: 6, variant: 'combine', syllableRange: '2-3' });
    expect(combine.title).toContain('Hece Tamamlama');
    expect(combine.items.every((i) => typeof i.missingIndex === 'number')).toBe(true);

    const [rainbow] = await generateOfflineSyllableMasterLab({ difficulty: 'Orta', itemCount: 4, variant: 'rainbow', syllableRange: '2-3' });
    expect(rainbow.title).toContain('Gökkuşağı');
    expect(rainbow.mode).toBe('rainbow');

    const [scrambled] = await generateOfflineSyllableMasterLab({ difficulty: 'Orta', itemCount: 4, variant: 'scrambled', syllableRange: '2-3' });
    expect(scrambled.items.every((i) => Array.isArray(i.scrambledIndices))).toBe(true);
  });

  it('LETTER_VISUAL_MATCHING görsel stil, sütun ve izleme ayarlarını taşır', async () => {
    const [page] = await generateOfflineLetterVisualMatching({
      difficulty: 'Orta',
      itemCount: 8,
      case: 'lower',
      imageStyle: 'bw',
      columnLayout: '2-col',
      showTracing: false,
    });
    expect(page.pairs).toHaveLength(8);
    expect(page.pairs[0].letter).toBe(page.pairs[0].letter.toLocaleLowerCase('tr'));
    expect(page.pairs[0].imagePrompt).toContain('black and white');
    expect(page.settings.gridCols).toBe(2);
    expect(page.settings.showTracing).toBe(false);
    expect((page.settings as unknown as Record<string, unknown>).imageStyle).toBe('bw');
  });

  it('MORPHOLOGY_MATRIX ek türü seçimi ve ek gösterimi ayarlarını dinler', async () => {
    const [page] = await generateOfflineMorphologyMatrix({
      difficulty: 'Orta',
      itemCount: 6,
      selectedAffixTypes: ['yapım'],
      topic: 'isimler',
      showSuffixBuilding: true,
      layout: 'single',
    });
    expect(page.items).toHaveLength(6);
    expect(page.items.every((i) => i.suffixes.length > 0)).toBe(true);
    expect(page.settings?.layout).toBe('single');
    expect((page.settings as unknown as Record<string, unknown>).showSuffixBuilding).toBe(true);

    const [hidden] = await generateOfflineMorphologyMatrix({
      difficulty: 'Orta',
      itemCount: 4,
      showSuffixBuilding: false,
    });
    expect(hidden.items.every((i) => i.suffixes.length === 0)).toBe(true);
  });

  it('FAMILY_RELATIONS varyant ve görsel ipucu ayarlarını uygular', async () => {
    const [categorize] = await generateOfflineFamilyRelations({
      difficulty: 'Orta',
      itemCount: 6,
      variant: 'categorize',
      showImage: true,
    });
    expect(categorize.variant).toBe('categorize');
    expect(categorize.momRelatives.length + categorize.dadRelatives.length).toBeGreaterThan(0);

    const [matching] = await generateOfflineFamilyRelations({
      difficulty: 'Orta',
      itemCount: 6,
      variant: 'matching',
    });
    expect(matching.momRelatives).toHaveLength(0);
    expect(matching.dadRelatives).toHaveLength(0);
    expect(matching.instruction).toContain('eşleştirin');

    const [writing] = await generateOfflineFamilyRelations({
      difficulty: 'Orta',
      itemCount: 4,
      variant: 'writing',
      showImage: false,
    });
    expect(writing.pairs.every((p) => p.label === '')).toBe(true);
    expect(writing.showImage).toBe(false);
  });

  it('SYLLABLE_WORD_BUILDER uygun kelime bulunamazsa boş sayfa üretmez', async () => {
    const [page] = await generateOfflineSyllableWordBuilder({
      difficulty: 'Orta',
      itemCount: 4,
      topic: 'animals',
      syllableRange: '3-5',
    });
    expect(page.words.length).toBeGreaterThan(0);
    expect(page.words.length).toBeLessThanOrEqual(4);
  });

  it('READING_SUDOKU / SYNONYM_ANTONYM / READING_STROOP ayarlarını döndürür', async () => {
    const [sudoku] = await generateOfflineReadingSudoku({
      difficulty: 'Orta',
      variant: 'words',
      gridSize: 4,
      fontFamily: 'Lexend',
      showAnswerKey: true,
    });
    expect(sudoku.settings.fontFamily).toBe('Lexend');
    expect(sudoku.showAnswerKey).toBe(true);
    expect(sudoku.settings.variant).toBe('words');

    const [syn] = await generateOfflineSynonymAntonymMatch({
      difficulty: 'Orta',
      variant: 'antonym',
      itemCount: 5,
      includeSentences: false,
      showAnswerKey: true,
    });
    expect(syn.mode).toBe('antonym');
    expect(syn.pairs).toHaveLength(5);
    expect(syn.sentences).toHaveLength(0);
    expect(syn.showAnswerKey).toBe(true);

    const [stroop] = await generateOfflineReadingStroop({
      difficulty: 'Zor',
      variant: 'verbs',
      itemCount: 12,
      gridSize: 5,
      showAnswerKey: true,
    });
    expect(stroop.grid).toHaveLength(12);
    expect(stroop.settings.cols).toBe(5);
    expect(stroop.showAnswerKey).toBe(true);
  });

  it('KAVRAM_HARITASI depth ve branchCount sınırlarını uygular', async () => {
    const [shallow] = (await generateOfflineKavramHaritasi({
      difficulty: 'Orta',
      itemCount: 8,
      topic: 'Güneş Sistemi',
      depth: 1,
      branchCount: 2,
    })) as unknown as Array<{ conceptMapData: { nodes: Array<{ level: number }> } }>;
    expect(shallow.conceptMapData.nodes.every((n) => n.level <= 1)).toBe(true);
  });
});
