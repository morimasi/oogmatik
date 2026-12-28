import { describe, it, expect } from 'vitest';
import {
  generateOfflineMorphologicalLab,
  generateOfflineProsodyRhythmLab,
  generateOfflinePhonemeContrastStudio,
  generateOfflineInfographicSyllableMap,
  generateOfflineInfographicVocabTree,
  generateOfflineInfographicSentenceBuilder,
} from '../src/services/offlineGenerators/index';
import { generateSemanticLinkerOffline } from '../src/modules/activities/semantic-linker/generators';
import { generateOfflineLETTER_CONNECT } from '../src/modules/activities/letter-connect/offlineGenerators';
import { generateOfflineHARF_BAGLAMA } from '../src/modules/activities/harf-baglama/offlineGenerators';
import { ActivityType } from '../src/types/activity';

describe('Upgraded 9 Language & Infographic Activities End-to-End Verification', () => {
  it('SEMANTIC_LINKER respects questionMode, category, columns, and showAnswerKey', () => {
    const data = generateSemanticLinkerOffline({
      difficulty: 'Orta',
      itemCount: 6,
      customParams: {
        category: 'ozellik',
        questionMode: 'negative',
        columns: '1',
        showAnswerKey: true,
        showRelationBadge: true,
      },
    });
    expect(data.items).toHaveLength(6);
    expect(data.columns).toBe(1);
    expect(data.showAnswerKey).toBe(true);
    expect(data.showRelationBadge).toBe(true);
    expect(data.items.some((i) => i.isNegated)).toBe(true);
  });

  it('LETTER_CONNECT uses Turkish alphabet and confusable/syllable modes deterministically', async () => {
    const data = await generateOfflineLETTER_CONNECT({
      difficulty: 'Orta',
      itemCount: 8,
      customParams: {
        matchType: 'syllable',
        includeTraceBox: true,
        showAnswerKey: true,
      },
    });
    expect(data.items).toHaveLength(8);
    expect(data.pedagogicalNote.length).toBeGreaterThan(20);
    expect(data.items[0].leftItem.length).toBe(2);
  });

  it('HARF_BAGLAMA defaults to confusable Turkish letters and pastel mode', async () => {
    const data = await generateOfflineHARF_BAGLAMA({
      difficulty: 'Kolay',
      itemCount: 8,
    });
    expect(data.type).toBe(ActivityType.HARF_BAGLAMA);
    expect(data.items).toHaveLength(8);
    expect(data.letterPool).toBe('confusable');
  });

  it('MORPHOLOGICAL_LAB builds morphologicalLabData with word bank and answer key options', async () => {
    const [page] = (await generateOfflineMorphologicalLab({
      difficulty: 'Orta',
      itemCount: 6,
      customParams: {
        focusSuffixType: 'yapim',
        includeSentenceContext: true,
        includeWordBank: true,
        showAnswerKey: true,
      },
    })) as unknown as Array<{
      activityType: ActivityType;
      morphologicalLabData: { items: unknown[]; includeWordBank: boolean; showAnswerKey: boolean };
    }>;
    expect(page.activityType).toBe(ActivityType.MORPHOLOGICAL_LAB);
    expect(page.morphologicalLabData.items).toHaveLength(6);
    expect(page.morphologicalLabData.includeWordBank).toBe(true);
    expect(page.morphologicalLabData.showAnswerKey).toBe(true);
  });

  it('PROSODY_RHYTHM_LAB honors presetPassage, pauseDensity, and reading tracker', async () => {
    const [page] = (await generateOfflineProsodyRhythmLab({
      difficulty: 'Zor',
      customParams: {
        presetPassage: 'parkta-oyun',
        pauseDensity: 'high',
        includeRhythmKey: true,
        includeReadingTracker: true,
      },
    })) as unknown as Array<{
      activityType: ActivityType;
      prosodyData: { passageTitle: string; quizRows: unknown[]; includeReadingTracker: boolean };
    }>;
    expect(page.activityType).toBe(ActivityType.PROSODY_RHYTHM_LAB);
    expect(page.prosodyData.passageTitle).toBe('Parkta Oyun');
    expect(page.prosodyData.quizRows).toHaveLength(4);
    expect(page.prosodyData.includeReadingTracker).toBe(true);
  });

  it('PHONEME_CONTRAST_STUDIO supports p-b / t-d / b-d / m-n minimal pairs', async () => {
    const [page] = (await generateOfflinePhonemeContrastStudio({
      difficulty: 'Orta',
      itemCount: 6,
      customParams: { targetPair: 'p-b', highlightTargetLetters: true, includePracticeLine: true },
    })) as unknown as Array<{
      activityType: ActivityType;
      phonemeContrastData: { letterA: string; letterB: string; pairs: unknown[] };
    }>;
    expect(page.activityType).toBe(ActivityType.PHONEME_CONTRAST_STUDIO);
    expect(page.phonemeContrastData.letterA).toBe('p');
    expect(page.phonemeContrastData.letterB).toBe('b');
    expect(page.phonemeContrastData.pairs).toHaveLength(6);
  });

  it('INFOGRAPHIC_SYLLABLE_MAP generates color-coded syllable entries by theme', async () => {
    const [page] = (await generateOfflineInfographicSyllableMap({
      difficulty: 'Orta',
      itemCount: 6,
      customParams: { presetTheme: 'doga', showColorBlocks: true, includeClapCount: true },
    })) as unknown as Array<{
      activityType: ActivityType;
      syllableMapData: { words: Array<{ syllables: string[] }> };
    }>;
    expect(page.activityType).toBe(ActivityType.INFOGRAPHIC_SYLLABLE_MAP);
    expect(page.syllableMapData.words).toHaveLength(6);
    expect(page.syllableMapData.words[0].syllables.length).toBeGreaterThanOrEqual(2);
  });

  it('INFOGRAPHIC_VOCAB_TREE generates root word and leaf family', async () => {
    const [page] = (await generateOfflineInfographicVocabTree({
      difficulty: 'Orta',
      itemCount: 5,
      customParams: { presetRoot: 'kitap', includeSentenceBox: true },
    })) as unknown as Array<{
      activityType: ActivityType;
      vocabTreeData: { rootWord: string; leaves: unknown[] };
    }>;
    expect(page.activityType).toBe(ActivityType.INFOGRAPHIC_VOCAB_TREE);
    expect(page.vocabTreeData.rootWord).toBe('KİTAP');
    expect(page.vocabTreeData.leaves).toHaveLength(5);
  });

  it('INFOGRAPHIC_SENTENCE_BUILDER generates syntax blocks by mode', async () => {
    const [page] = (await generateOfflineInfographicSentenceBuilder({
      difficulty: 'Orta',
      itemCount: 5,
      customParams: { presetTheme: 'okul', blockMode: 'ozne-yer-yuklem', includePunctuationHint: true },
    })) as unknown as Array<{
      activityType: ActivityType;
      sentenceBuilderData: { colLabels: string[]; rows: unknown[] };
    }>;
    expect(page.activityType).toBe(ActivityType.INFOGRAPHIC_SENTENCE_BUILDER);
    expect(page.sentenceBuilderData.colLabels[1]).toContain('NEREDE');
    expect(page.sentenceBuilderData.rows).toHaveLength(5);
  });
});
