import React from 'react';
import { ActivityType, StyleSettings } from '../../types';

import { AlgorithmSheet } from '../sheets/logic/AlgorithmSheet';
import { MathPuzzleSheet } from '../sheets/math/MathPuzzleSheet';
import { NumberPatternSheet } from '../sheets/math/NumberPatternSheet';
import { RealLifeMathProblemsSheet } from '../sheets/math/RealLifeMathProblemsSheet';
import { LogicGridPuzzleSheet } from '../sheets/math/LogicGridPuzzleSheet';
import { FutoshikiSheet } from '../sheets/math/FutoshikiSheet';
import { NumberPyramidSheet } from '../sheets/math/NumberPyramidSheet';
import { KendokuSheet } from '../sheets/MathLogicSheets';
import { OddOneOutSheet } from '../sheets/math/OddOneOutSheet';
import { GizemliSayilarSheet } from '../sheets/math/GizemliSayilarSheet';
import { NumberPathLogicSheet } from '../sheets/math/NumberPathLogicSheet';
import { VisualArithmeticSheet } from '../sheets/math/VisualArithmeticSheet';
import { ClockReadingSheet } from '../sheets/math/ClockReadingSheet';
import { NumberSenseSheet } from '../sheets/math/NumberSenseSheet';
import { MoneyCountingSheet } from '../sheets/math/MoneyCountingSheet';
import { MathMemoryCardsSheet } from '../sheets/math/MathMemoryCardsSheet';
import { SpatialGridSheet } from '../sheets/math/SpatialGridSheet';
import { ConceptMatchSheet } from '../sheets/math/ConceptMatchSheet';
import { EstimationSheet } from '../sheets/math/EstimationSheet';
import { AbcConnectSheet } from '../sheets/math/AbcConnectSheet';
import { OddEvenSudokuSheet } from '../sheets/math/OddEvenSudokuSheet';
import { MagicPyramidSheet } from '../sheets/math/MagicPyramidSheet';
import { CapsuleGameSheet } from '../sheets/math/CapsuleGameSheet';
import {
  WordMemorySheet,
  VisualMemorySheet,
  CharacterMemorySheet,
  ColorWheelSheet,
  ImageComprehensionSheet,
} from '../sheets/attention/MemorySheets';
import { StroopTestSheet } from '../sheets/attention/StroopTestSheet';
import {
  BurdonTestSheet,
  NumberSearchSheet,
  AttentionDevelopmentSheet,
  ChaoticNumberSearchSheet,
  AttentionFocusSheet,
  LetterGridTestSheet,
  TargetSearchSheet,
} from '../sheets/attention/AttentionSheets';
import { StoryComprehensionSheet } from '../sheets/verbal/StoryComprehensionSheet';
import { StoryAnalysisSheet } from '../sheets/verbal/StoryAnalysisSheet';
import { StorySequencingSheet } from '../sheets/verbal/StorySequencingSheet';
import { AdvancedMissingPartsSheet } from '../sheets/verbal/AdvancedMissingPartsSheet';
import { ShortAnswerSheet } from '../sheets/verbal/ShortAnswerSheet';
import { ReadingFlowSheet } from '../sheets/verbal/ReadingFlowSheet';
import {
  PhonologicalAwarenessSheet,
  RapidNamingSheet,
  LetterDiscriminationSheet,
  MirrorLettersSheet,
  SyllableTrainSheet,
  VisualTrackingLinesSheet,
  BackwardSpellingSheet,
  CodeReadingSheet,
  AttentionToQuestionSheet,
  HandwritingPracticeSheet,
} from '../sheets/verbal/ReadingSupportSheets';
import { SentenceFiveWOneHSheet } from '../sheets/verbal/SentenceFiveWOneHSheet';
import {
  AnagramSheet,
  WordSearchSheet,
  HiddenPasswordGridSheet,
  CrosswordSheet,
} from '../sheets/verbal/WordGameSheets';
import {
  SyllableMasterLabSheet,
  ReadingSudokuSheet,
  ReadingStroopSheet,
  SynonymAntonymMatchSheet,
  SyllableWordBuilderSheet,
  LetterVisualMatchingSheet,
  FamilyLogicSheet,
  FamilyRelationsSheet,
  FindLetterPairSheet,
  MorphologyMatrixSheet,
  ReadingPyramidSheet,
} from '../sheets/verbal/ReadingSheets';
import { FiveWOneHSheet } from '../sheets/verbal/FiveWOneHSheet';
import { ColorfulSyllableReadingSheet } from '../sheets/verbal/ColorfulSyllableReadingSheet';
import { FamilyTreeMatrixSheet } from '../sheets/verbal/FamilyTreeMatrixSheet';
import { ApartmentLogicSheet } from '../sheets/math/ApartmentLogicSheet';
import { FinancialMarketSheet } from '../sheets/math/FinancialMarketSheet';
import { DirectionalCodeReadingSheet } from '../sheets/visual/DirectionalCodeReadingSheet';
import { MapDetectiveSheet } from '../sheets/visual/MapDetectiveSheet';
import { FindTheDifferenceSheet } from '../sheets/visual/FindTheDifferenceSheet';
import { VisualOddOneOutSheet } from '../sheets/visual/VisualOddOneOutSheet';
import { LogicErrorHunterSheet } from '../sheets/verbal/LogicErrorHunterSheet';
import { PatternCompletionSheet } from '../sheets/visual/PatternCompletionSheet';
import { GridDrawingSheet } from '../sheets/visual/GridDrawingSheet';
import { SymmetryDrawingSheet } from '../sheets/visual/SymmetryDrawingSheet';
import { ShapeCountingSheet } from '../sheets/visual/ShapeCountingSheet';
import { DirectionalTrackingSheet } from '../sheets/visual/DirectionalTrackingSheet';
import { VisualInterpretationSheet } from '../sheets/visual/VisualInterpretationSheet';
import { BoxMathSheet } from '../sheets/math/BoxMathSheet';
import { ConceptMapSheet } from '../sheets/visual/ConceptMapSheet';
import { QueueOrderingSheet } from '../sheet-renderers/QueueOrderingSheet';
import { SemanticLinkerSheet } from '../sheets/verbal/SemanticLinkerSheet';

export function renderLegacySheet(
  activityType: ActivityType | null,
  activeData: unknown,
  settings?: StyleSettings,
): React.ReactNode {
  let renderedSheet = null;

  if (!activeData) return null;

  // Universal Unwrapping: hem sarmalanmış (content) hem de doğrudan veri yapılarını destekler
  const data = (activeData as Record<string, unknown>)?.content || activeData;

  switch (activityType) {
    case ActivityType.ALGORITHM_GENERATOR:
      renderedSheet = (
        <AlgorithmSheet data={data as never} settings={settings as unknown as never} />
      );
      break;
    case ActivityType.MATH_STUDIO:
    case ActivityType.MATH_PUZZLE:
      renderedSheet = (
        <MathPuzzleSheet data={data as never} settings={settings as unknown as never} />
      );
      break;
    case ActivityType.NUMBER_PATTERN:
      renderedSheet = (
        <NumberPatternSheet data={activeData as never} />
      );
      break;
    case ActivityType.REAL_LIFE_MATH_PROBLEMS:
      renderedSheet = (
        <RealLifeMathProblemsSheet
          data={data as never}
         
        />
      );
      break;
    case ActivityType.LOGIC_GRID_PUZZLE:
      renderedSheet = (
        <LogicGridPuzzleSheet data={data as never} />
      );
      break;
    case ActivityType.FUTOSHIKI:
      renderedSheet = (
        <FutoshikiSheet data={data as never} />
      );
      break;
    case ActivityType.KENDOKU:
      renderedSheet = (
        <KendokuSheet data={data as never} />
      );
      break;
    case ActivityType.NUMBER_PYRAMID:
      renderedSheet = (
        <NumberPyramidSheet data={data as never} />
      );
      break;
    case ActivityType.ODD_ONE_OUT:
      renderedSheet = (
        <OddOneOutSheet data={data as never} />
      );
      break;
    case ActivityType.NUMBER_LOGIC_RIDDLES:
      renderedSheet = (
        <GizemliSayilarSheet
          data={data as never}
          settings={settings as unknown as never}
        />
      );
      break;
    case ActivityType.NUMBER_PATH_LOGIC:
      renderedSheet = (
        <NumberPathLogicSheet data={data as never} />
      );
      break;
    case ActivityType.VISUAL_ARITHMETIC:
      renderedSheet = (
        <VisualArithmeticSheet
          data={data as never}
         
        />
      );
      break;
    case ActivityType.CLOCK_READING:
      renderedSheet = (
        <ClockReadingSheet data={data as never} />
      );
      break;
    case ActivityType.NUMBER_SENSE:
      renderedSheet = (
        <NumberSenseSheet data={data as never} />
      );
      break;
    case ActivityType.MONEY_COUNTING:
      renderedSheet = (
        <MoneyCountingSheet data={data as never} />
      );
      break;
    case ActivityType.MATH_MEMORY_CARDS:
      renderedSheet = (
        <MathMemoryCardsSheet data={data as never} />
      );
      break;
    case ActivityType.SPATIAL_GRID:
      renderedSheet = (
        <SpatialGridSheet data={data as never} />
      );
      break;
    case ActivityType.CONCEPT_MATCH:
      renderedSheet = (
        <ConceptMatchSheet data={data as never} />
      );
      break;
    case ActivityType.ESTIMATION:
      renderedSheet = (
        <EstimationSheet data={data as never} />
      );
      break;
    case ActivityType.ABC_CONNECT:
      renderedSheet = (
        <AbcConnectSheet data={data as never} />
      );
      break;
    case ActivityType.ODD_EVEN_SUDOKU:
      renderedSheet = (
        <OddEvenSudokuSheet data={data as never} />
      );
      break;
    case ActivityType.MAGIC_PYRAMID:
      renderedSheet = (
        <MagicPyramidSheet data={data as never} />
      );
      break;
    case ActivityType.CAPSULE_GAME:
      renderedSheet = (
        <CapsuleGameSheet data={data as never} settings={settings as never} />
      );
      break;
    case ActivityType.WORD_MEMORY:
      renderedSheet = (
        <WordMemorySheet data={data as never} />
      );
      break;
    case ActivityType.VISUAL_MEMORY:
      renderedSheet = (
        <VisualMemorySheet data={data as never} />
      );
      break;
    case ActivityType.CHARACTER_MEMORY:
      renderedSheet = (
        <CharacterMemorySheet data={data as never} />
      );
      break;
    case ActivityType.COLOR_WHEEL_MEMORY:
      renderedSheet = (
        <ColorWheelSheet data={data as never} />
      );
      break;
    case ActivityType.IMAGE_COMPREHRENSION:
      renderedSheet = (
        <ImageComprehensionSheet
          data={data as never}
         
        />
      );
      break;
    case ActivityType.STROOP_TEST:
      renderedSheet = (
        <StroopTestSheet data={data as never} />
      );
      break;
    case ActivityType.BURDON_TEST:
      renderedSheet = <BurdonTestSheet data={data as never} />;
      break;
    case ActivityType.LETTER_GRID_TEST:
      renderedSheet = (
        <LetterGridTestSheet data={data as never} />
      );
      break;
    case ActivityType.NUMBER_SEARCH:
      renderedSheet = (
        <NumberSearchSheet data={data as never} />
      );
      break;
    case ActivityType.CHAOTIC_NUMBER_SEARCH:
      renderedSheet = (
        <ChaoticNumberSearchSheet
          data={data as never}
         
        />
      );
      break;
    case ActivityType.ATTENTION_DEVELOPMENT:
      renderedSheet = (
        <AttentionDevelopmentSheet
          data={data as never}
         
        />
      );
      break;
    case ActivityType.ATTENTION_FOCUS:
      renderedSheet = (
        <AttentionFocusSheet data={data as never} />
      );
      break;
    case ActivityType.FIND_LETTER_PAIR:
      renderedSheet = (
        <FindLetterPairSheet data={data as never} />
      );
      break;
    case ActivityType.TARGET_SEARCH:
      renderedSheet = (
        <TargetSearchSheet data={data as never} />
      );
      break;
    case ActivityType.SYLLABLE_MASTER_LAB:
      renderedSheet = (
        <SyllableMasterLabSheet
          data={data as never}
         
        />
      );
      break;
    case ActivityType.READING_SUDOKU:
      renderedSheet = (
        <ReadingSudokuSheet data={data as never} />
      );
      break;
    case ActivityType.READING_STROOP:
      renderedSheet = (
        <ReadingStroopSheet data={data as never} />
      );
      break;
    case ActivityType.SYNONYM_ANTONYM_MATCH:
      renderedSheet = (
        <SynonymAntonymMatchSheet
          data={data as never}
         
        />
      );
      break;
    case ActivityType.SYLLABLE_WORD_BUILDER:
      renderedSheet = (
        <SyllableWordBuilderSheet
          data={data as never}
         
        />
      );
      break;
    case ActivityType.LETTER_VISUAL_MATCHING:
      renderedSheet = (
        <LetterVisualMatchingSheet
          data={data as never}
         
        />
      );
      break;
    case ActivityType.FAMILY_RELATIONS:
      renderedSheet = (
        <FamilyRelationsSheet data={data as never} />
      );
      break;
    case ActivityType.FAMILY_LOGIC_TEST:
      renderedSheet = (
        <FamilyLogicSheet data={data as never} />
      );
      break;
    case ActivityType.MORPHOLOGY_MATRIX:
      renderedSheet = (
        <MorphologyMatrixSheet
          data={data as never}
         
        />
      );
      break;
    case ActivityType.READING_PYRAMID:
      renderedSheet = (
        <ReadingPyramidSheet data={data as never} settings={settings as never} />
      );
      break;
    case ActivityType.READING_FLOW:
      renderedSheet = (
        <ReadingFlowSheet data={data as never} />
      );
      break;
    case ActivityType.PHONOLOGICAL_AWARENESS:
      renderedSheet = (
        <PhonologicalAwarenessSheet
          data={data as never}
         
        />
      );
      break;
    case ActivityType.RAPID_NAMING:
      renderedSheet = (
        <RapidNamingSheet data={data as never} />
      );
      break;
    case ActivityType.LETTER_DISCRIMINATION:
      renderedSheet = (
        <LetterDiscriminationSheet
          data={data as never}
         
        />
      );
      break;
    case ActivityType.MIRROR_LETTERS:
      renderedSheet = (
        <MirrorLettersSheet data={data as never} />
      );
      break;
    case ActivityType.SYLLABLE_TRAIN:
      renderedSheet = (
        <SyllableTrainSheet data={data as never} />
      );
      break;
    case ActivityType.VISUAL_TRACKING_LINES:
      renderedSheet = (
        <VisualTrackingLinesSheet data={data as never} />
      );
      break;
    case ActivityType.BACKWARD_SPELLING:
      renderedSheet = (
        <BackwardSpellingSheet data={data as never} />
      );
      break;
    case ActivityType.CODE_READING:
      renderedSheet = (
        <CodeReadingSheet data={data as never} />
      );
      break;
    case ActivityType.ATTENTION_TO_QUESTION:
      renderedSheet = (
        <AttentionToQuestionSheet data={data as never} />
      );
      break;
    case ActivityType.HANDWRITING_PRACTICE:
      renderedSheet = (
        <HandwritingPracticeSheet data={data as never} />
      );
      break;
    case ActivityType.MAP_INSTRUCTION:
      renderedSheet = (
        <MapDetectiveSheet data={data as never} />
      );
      break;
    case ActivityType.FIVE_W_ONE_H:
      renderedSheet = <FiveWOneHSheet data={data as never} />;
      break;
    case ActivityType.SENTENCE_5W1H:
      renderedSheet = <SentenceFiveWOneHSheet data={data as never} />;
      break;
    case ActivityType.STORY_COMPREHENSION: {
      const sd = data as Record<string, unknown>;
      renderedSheet = (
        <StoryComprehensionSheet
          data={{
            ...sd,
            syllabifiedStory: sd.story || '',
            fiveW1H: (sd as Record<string, unknown>).fiveW1H || [],
            trueFalse: Array.isArray((sd as Record<string, unknown>).questions)
              ? ((sd as Record<string, unknown>).questions as Array<Record<string, unknown>>).filter((q) => q.type === 'true-false')
              : [],
            multipleChoice: Array.isArray((sd as Record<string, unknown>).questions)
              ? ((sd as Record<string, unknown>).questions as Array<Record<string, unknown>>).filter((q) => q.type === 'multiple-choice')
              : [],
            fillBlanks: Array.isArray((sd as Record<string, unknown>).questions)
              ? ((sd as Record<string, unknown>).questions as Array<Record<string, unknown>>).filter((q) => q.type === 'open-ended')
              : [],
            logicQuestions: [],
            inferenceQuestions: [],
          } as never}
        />
      );
      break;
    }
    case ActivityType.STORY_ANALYSIS:
      renderedSheet = <StoryAnalysisSheet data={data as never} settings={settings as unknown as never} />;
      break;
    case ActivityType.STORY_SEQUENCING: {
      const ssd = data as Record<string, unknown>;
      const items = Array.isArray(ssd.items) ? (ssd.items as Array<Record<string, unknown>>) : [];
      const panels = items.map((item, i) => ({
        id: `panel_${i}`,
        text: item.text || '',
        imagePrompt: item.imagePrompt as string | undefined,
      }));
      renderedSheet = (
        <StorySequencingSheet
          data={{
            ...ssd,
            content: {
              title: ssd.title || 'Olay Sıralama',
              panels,
              transitionWords: [],
              fullStory: '',
            },
          } as never}
        />
      );
      break;
    }
    case ActivityType.MISSING_PARTS:
      renderedSheet = <AdvancedMissingPartsSheet data={data as never} />;
      break;
    case ActivityType.INFOGRAPHIC_SHORT_ANSWER:
      renderedSheet = <ShortAnswerSheet data={data as never} settings={settings as unknown as never} />;
      break;
    case ActivityType.COLORFUL_SYLLABLE_READING:
      renderedSheet = <ColorfulSyllableReadingSheet data={data as never} />;
      break;
    case ActivityType.FAMILY_TREE_MATRIX:
      renderedSheet = <FamilyTreeMatrixSheet data={data as never} />;
      break;
    case ActivityType.APARTMENT_LOGIC_PUZZLE:
      renderedSheet = <ApartmentLogicSheet data={data as never} />;
      break;
    case ActivityType.FINANCIAL_MARKET_CALCULATOR:
      renderedSheet = <FinancialMarketSheet data={data as never} />;
      break;
    case ActivityType.DIRECTIONAL_CODE_READING:
      renderedSheet = <DirectionalCodeReadingSheet data={data as never} />;
      break;
    case ActivityType.LOGIC_ERROR_HUNTER:
      renderedSheet = <LogicErrorHunterSheet data={data as never} />;
      break;
    case ActivityType.PATTERN_COMPLETION:
      renderedSheet = <PatternCompletionSheet data={data as never} settings={settings as unknown as never} />;
      break;
    case ActivityType.FIND_THE_DIFFERENCE: {
      const ftd = data as Record<string, unknown>;
      renderedSheet = (
        <FindTheDifferenceSheet
          data={{
            ...ftd,
            puzzles: Array.isArray(ftd.gridA)
              ? [{
                gridA: ftd.gridA as string[][],
                gridB: (ftd.gridB || ftd.gridA) as string[][],
                diffCount: (ftd.diffCount as number) || 0,
                title: (ftd.title as string) || '',
                clinicalMeta: (Array.isArray(ftd.rows) ? (ftd.rows as Record<string, unknown>[])[0]?.clinicalMeta : {}) || {},
              }]
              : (ftd.puzzles || []),
          } as never}
         
        />
      );
      break;
    }
    case ActivityType.VISUAL_ODD_ONE_OUT:
      renderedSheet = (
        <VisualOddOneOutSheet data={data as never} settings={settings as never} />
      );
      break;
    case ActivityType.GRID_DRAWING:
      renderedSheet = (
        <GridDrawingSheet data={data as never} />
      );
      break;
    case ActivityType.SYMMETRY_DRAWING:
      renderedSheet = (
        <SymmetryDrawingSheet data={data as never} />
      );
      break;
    case ActivityType.SHAPE_COUNTING:
      renderedSheet = (
        <ShapeCountingSheet data={data as never} settings={settings as unknown as never} />
      );
      break;
    case ActivityType.DIRECTIONAL_TRACKING:
      renderedSheet = (
        <DirectionalTrackingSheet data={data as never} />
      );
      break;
    case ActivityType.HIDDEN_PASSWORD_GRID:
      renderedSheet = (
        <HiddenPasswordGridSheet data={data as never} />
      );
      break;
    case ActivityType.WORD_SEARCH:
      renderedSheet = (
        <WordSearchSheet data={data as never} />
      );
      break;
    case ActivityType.INFOGRAPHIC_STUDIO:
    case ActivityType.ANAGRAM:
      renderedSheet = <AnagramSheet data={data as never} />;
      break;
    case ActivityType.CROSSWORD:
      renderedSheet = (
        <CrosswordSheet data={data as never} />
      );
      break;
    case ActivityType.BOX_MATH:
      renderedSheet = <BoxMathSheet data={data as never} />;
      break;
    case ActivityType.QUEUE_ORDERING:
      renderedSheet = <QueueOrderingSheet data={activeData as never} settings={settings as unknown as never} />;
      break;
    case ActivityType.VISUAL_INTERPRETATION:
      renderedSheet = <VisualInterpretationSheet data={activeData as never} settings={settings as never} />;
      break;

    case ActivityType.SEMANTIC_LINKER:
      renderedSheet = <SemanticLinkerSheet data={activeData as never} settings={settings as never} />;
      break;

    case ActivityType.KAVRAM_HARITASI:
      renderedSheet = <ConceptMapSheet data={activeData as never} />;
      break;

    // AUTONOM_CASES_START
    // AUTONOM_CASES_END

    default:
      return null;
  }

  return renderedSheet;
}
