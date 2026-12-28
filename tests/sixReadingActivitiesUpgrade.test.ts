import { describe, it, expect } from 'vitest';
import {
  generateOfflineInfographic5W1HBoard,
  generateOfflineShortAnswer,
  generateOfflineInferenceDetective,
  generateOfflinePerspectiveSwitcher,
  generateOfflineInfographicStoryMap,
  generateOfflineInfographicCharacterAnalysis,
} from '../src/services/offlineGenerators/index';
import { ActivityType } from '../src/types/activity';

describe('Upgraded 6 Reading & Infographic Activities End-to-End Verification', () => {
  it('INFOGRAPHIC_5W1H_BOARD honors presetTopic, workMode, and toggles', async () => {
    const [page] = (await generateOfflineInfographic5W1HBoard({
      difficulty: 'Orta',
      customParams: {
        presetTopic: 'uzay-gozlemevi',
        workMode: 'guided',
        includeStoryBox: true,
        includeHintQuestions: true,
        includeSummaryBox: true,
        includeSelfEval: true,
      },
    })) as unknown as Array<{
      activityType: ActivityType;
      fiveWOneHBoardData: {
        topicTitle: string;
        cards: Array<{ key: string; isBlank: boolean; answer: string }>;
        includeStoryBox: boolean;
      };
    }>;

    expect(page.activityType).toBe(ActivityType.INFOGRAPHIC_5W1H_BOARD);
    expect(page.fiveWOneHBoardData.topicTitle).toBe('Uzay Gözlemevi');
    expect(page.fiveWOneHBoardData.cards).toHaveLength(6);
    expect(page.fiveWOneHBoardData.cards[0].isBlank).toBe(false);
    expect(page.fiveWOneHBoardData.cards[2].isBlank).toBe(true);
    expect(page.fiveWOneHBoardData.includeStoryBox).toBe(true);
  });

  it('INFOGRAPHIC_SHORT_ANSWER propagates printable hints, lineStyle, columns, and points', async () => {
    const [page] = (await generateOfflineShortAnswer({
      difficulty: 'Orta',
      topic: 'Bilim & Teknoloji',
      itemCount: 6,
      activityType: ActivityType.INFOGRAPHIC_SHORT_ANSWER,
      customParams: {
        lineStyle: 'square',
        answerLineCount: 4,
        columns: '1',
        includeHints: true,
        includePoints: true,
        includeSelfEval: true,
      },
    })) as Array<{
      activityType: ActivityType;
      settings: Record<string, unknown>;
      content: { questions: Array<{ hint: string; points: number }> };
    }>;

    expect(page.activityType).toBe(ActivityType.INFOGRAPHIC_SHORT_ANSWER);
    expect(page.content.questions).toHaveLength(6);
    expect(page.settings.lineStyle).toBe('square');
    expect(page.settings.columns).toBe(1);
    expect(page.settings.includeHints).toBe(true);
    expect(page.settings.includePoints).toBe(true);
  });

  it('INFERENCE_DETECTIVE filters cases by theme and respects hybrid/clue settings', async () => {
    const [page] = (await generateOfflineInferenceDetective({
      difficulty: 'Orta',
      itemCount: 3,
      customParams: {
        theme: 'okul',
        responseFormat: 'hybrid',
        clueHighlight: false,
        includePriorKnowledge: true,
        showConfidenceMeter: true,
      },
    })) as unknown as Array<{
      activityType: ActivityType;
      inferenceDetectiveData: {
        cases: Array<{ theme: string }>;
        clueHighlight: boolean;
        responseFormat: string;
        includePriorKnowledge: boolean;
      };
    }>;

    expect(page.activityType).toBe(ActivityType.INFERENCE_DETECTIVE);
    expect(page.inferenceDetectiveData.cases).toHaveLength(3);
    expect(page.inferenceDetectiveData.cases.every((c) => c.theme === 'okul')).toBe(true);
    expect(page.inferenceDetectiveData.clueHighlight).toBe(false);
    expect(page.inferenceDetectiveData.responseFormat).toBe('hybrid');
    expect(page.inferenceDetectiveData.includePriorKnowledge).toBe(true);
  });

  it('PERSPECTIVE_SWITCHER builds scenario with requested character count and supports', async () => {
    const [page] = (await generateOfflinePerspectiveSwitcher({
      difficulty: 'Orta',
      customParams: {
        scenarioKey: 'kayip-kalemlik',
        characterCount: 2,
        includeEmotionTag: true,
        includeStarterSentence: true,
        includeBridgeQuestion: true,
        showWordBank: true,
      },
    })) as unknown as Array<{
      activityType: ActivityType;
      perspectiveData: {
        scenarioTitle: string;
        characters: unknown[];
        includeEmotionTag: boolean;
        includeStarterSentence: boolean;
        includeBridgeQuestion: boolean;
      };
    }>;

    expect(page.activityType).toBe(ActivityType.PERSPECTIVE_SWITCHER);
    expect(page.perspectiveData.scenarioTitle).toBe('Sınıfta Kaybolan Kalemlik');
    expect(page.perspectiveData.characters).toHaveLength(2);
    expect(page.perspectiveData.includeEmotionTag).toBe(true);
    expect(page.perspectiveData.includeStarterSentence).toBe(true);
    expect(page.perspectiveData.includeBridgeQuestion).toBe(true);
  });

  it('INFOGRAPHIC_STORY_MAP generates plot elements and supports blank/filled modes', async () => {
    const [page] = (await generateOfflineInfographicStoryMap({
      difficulty: 'Orta',
      customParams: {
        presetStory: 'ucurtma-yarisi',
        workMode: 'filled',
        includeConflictResolution: true,
        includeStoryBox: true,
      },
    })) as unknown as Array<{
      activityType: ActivityType;
      storyMapData: {
        storyTitle: string;
        problem: string;
        solution: string;
        workMode: string;
      };
    }>;

    expect(page.activityType).toBe(ActivityType.INFOGRAPHIC_STORY_MAP);
    expect(page.storyMapData.storyTitle).toBe('Uçurtma Yarışı');
    expect(page.storyMapData.workMode).toBe('filled');
    expect(page.storyMapData.problem.length).toBeGreaterThan(5);
    expect(page.storyMapData.solution.length).toBeGreaterThan(5);
  });

  it('INFOGRAPHIC_CHARACTER_ANALYSIS generates 6 aspects with evidence and transformation', async () => {
    const [page] = (await generateOfflineInfographicCharacterAnalysis({
      difficulty: 'Orta',
      customParams: {
        presetCharacter: 'mucit-ece',
        workMode: 'guided',
        includeBioBox: true,
        includeEvidence: true,
        includeChangeBox: true,
      },
    })) as unknown as Array<{
      activityType: ActivityType;
      characterAnalysisData: {
        characterName: string;
        aspects: Array<{ evidence: string }>;
        includeEvidence: boolean;
        includeChangeBox: boolean;
      };
    }>;

    expect(page.activityType).toBe(ActivityType.INFOGRAPHIC_CHARACTER_ANALYSIS);
    expect(page.characterAnalysisData.characterName).toBe('Mucit Ece');
    expect(page.characterAnalysisData.aspects).toHaveLength(6);
    expect(page.characterAnalysisData.aspects[0].evidence.length).toBeGreaterThan(5);
    expect(page.characterAnalysisData.includeEvidence).toBe(true);
    expect(page.characterAnalysisData.includeChangeBox).toBe(true);
  });
});
