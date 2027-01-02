import { ActivityType } from '../../types';
import { MathMemoryCardsConfig } from './MathMemoryCardsConfig';
import { ProceduralMazeConfig } from './ProceduralMazeConfig';
import { FindLetterPairConfig } from './FindLetterPairConfig';
import { ReadingSudokuConfig } from './ReadingSudokuConfig';
import { SyllableMasterLabConfig } from './SyllableMasterLabConfig';
import { MathPuzzleConfig } from './MathPuzzleConfig';
import { ReadingStroopConfig } from './ReadingStroopConfig';
import { MapInstructionConfig } from './MapInstructionConfig';
import { ClockReadingConfig } from './ClockReadingConfig';
import { AlgorithmConfig } from './AlgorithmConfig';
import { VisualPerceptionConfig } from './VisualPerceptionConfig';
import { HiddenPasswordConfig } from './HiddenPasswordConfig';
import { FinancialMathConfig } from './FinancialMathConfig';
import { StoryStudioConfig } from './StoryStudioConfig';
import { FamilyLogicConfig } from './FamilyLogicConfig';
import { DrawingSkillConfig } from './DrawingSkillConfig';
import { VerbalSkillConfig } from './VerbalSkillConfig';
import { FamilyRelationsConfig } from './FamilyRelationsConfig';
import { WordSearchConfig } from './WordSearchConfig';
import { FindDifferenceConfig } from './FindDifferenceConfig';
import { ShapeCountingConfig } from './ShapeCountingConfig';
import { MorphologyConfig } from './MorphologyConfig';
import { ReadingPyramidConfig } from './ReadingPyramidConfig';
import { NumberPathLogicConfig } from './NumberPathLogicConfig';
import { DirectionalTrackingConfig } from './DirectionalTrackingConfig';
import { FutoshikiConfig } from './FutoshikiConfig';
import { AbcConnectConfig } from './AbcConnectConfig';
import { SentenceFiveWOneHConfig } from './SentenceFiveWOneHConfig';
import { StoryAnalysisConfig } from './StoryAnalysisConfig';
import { StorySequencingConfig } from './StorySequencingConfig';
import { MissingPartsConfig } from './MissingPartsConfig';
import { QueueOrderingConfig } from './QueueOrderingConfig';
import { SymmetryDrawingConfig } from './SymmetryDrawingConfig';
import { LetterConnectConfig } from '../../modules/activities/letter-connect/ui/ConfigPanel';
import { HarfBaglamaConfig } from '../../modules/activities/harf-baglama/ui/ConfigPanel';
import { MorphologicalLabConfig } from './MorphologicalLabConfig';
import { ProsodyRhythmLabConfig } from './ProsodyRhythmLabConfig';
import { PhonemeContrastStudioConfig } from './PhonemeContrastStudioConfig';
import { InferenceDetectiveConfig } from './InferenceDetectiveConfig';
import { PerspectiveSwitcherConfig } from './PerspectiveSwitcherConfig';
import { NumberLineJumperConfig } from './NumberLineJumperConfig';
import { BudgetPlannerLabConfig } from './BudgetPlannerLabConfig';
import { DualTaskMemoryConfig } from './DualTaskMemoryConfig';
import { ExecutivePlannerLabConfig } from './ExecutivePlannerLabConfig';
import { MentalRotationBlocksConfig } from './MentalRotationBlocksConfig';
import { CoordinatePathfinderConfig } from './CoordinatePathfinderConfig';
import { VisualEquationScaleConfig } from './VisualEquationScaleConfig';
import { LogicalDeductionMatrixConfig } from './LogicalDeductionMatrixConfig';
import { InfographicMathStepConfig } from './InfographicMathStepConfig';
import { InfographicNumberLineConfig } from './InfographicNumberLineConfig';
import { InfographicMultiplicationMapConfig } from './InfographicMultiplicationMapConfig';
import { InfographicCompareConfig } from './InfographicCompareConfig';
import { InfographicVennConfig } from './InfographicVennConfig';
import { InfographicMindMapConfig } from './InfographicMindMapConfig';
import { InfographicStoryMapConfig } from './InfographicStoryMapConfig';
import { InfographicCharacterAnalysisConfig } from './InfographicCharacterAnalysisConfig';
import { InfographicSyllableMapConfig } from './InfographicSyllableMapConfig';
import { InfographicVocabTreeConfig } from './InfographicVocabTreeConfig';
import { InfographicSentenceBuilderConfig } from './InfographicSentenceBuilderConfig';

import { FiveWOneHConfig } from './FiveWOneHConfig';
import { ColorfulSyllableReadingConfig } from './ColorfulSyllableReadingConfig';
import { FamilyTreeMatrixConfig } from './FamilyTreeMatrixConfig';
import { ApartmentLogicConfig } from './ApartmentLogicConfig';
import { FinancialMarketConfig } from './FinancialMarketConfig';
import { DirectionalCodeReadingConfig } from './DirectionalCodeReadingConfig';
import { LogicErrorHunterConfig } from './LogicErrorHunterConfig';
import { PatternCompletionConfig } from './PatternCompletionConfig';
import { VisualInterpretationConfig } from './VisualInterpretationConfig';
import { BrainTeasersConfig } from './BrainTeasersConfig';
import { KavramHaritasiConfig } from './KavramHaritasiConfig';
import { EsAnlamliKelimelerConfig } from './EsAnlamliKelimelerConfig';
import { BoxMathConfig } from './BoxMathConfig';
import { LetterVisualMatchingConfig } from './LetterVisualMatchingConfig';
import { InfographicShortAnswerConfig } from './InfographicShortAnswerConfig';
import { SyllableWordBuilderConfig } from './SyllableWordBuilderConfig';
import { RealLifeMathConfig } from './RealLifeMathConfig';
import { NumberPatternConfig } from './NumberPatternConfig';
import { KendokuConfig } from './KendokuConfig';
import { NumberPyramidConfig } from './NumberPyramidConfig';
import { SemanticLinkerConfig } from './SemanticLinkerConfig';
import { SariKitapStudioConfig } from './SariKitapStudioConfig';
import { LetterMazeTestConfig } from './LetterMazeTestConfig';
import { InfographicConceptMapConfig } from './InfographicConceptMapConfig';
import { Infographic5W1HBoardConfig } from './Infographic5W1HBoardConfig';

import {
  OddEvenSudokuConfig,
  MagicPyramidConfig,
  CapsuleGameConfig
} from './MathLogicConfigs';

import { GizemliSayilarConfig } from './GizemliSayilarConfig';
import { NumberSenseConfig } from './NumberSenseConfig';

export const ActivityConfigRegistry: Record<string, unknown> = {
  [ActivityType.MATH_MEMORY_CARDS]: MathMemoryCardsConfig,
  [ActivityType.FIND_LETTER_PAIR]: FindLetterPairConfig,
  [ActivityType.READING_SUDOKU]: ReadingSudokuConfig,
  [ActivityType.SYLLABLE_MASTER_LAB]: SyllableMasterLabConfig,
  [ActivityType.MATH_PUZZLE]: MathPuzzleConfig,
  [ActivityType.READING_STROOP]: ReadingStroopConfig,
  [ActivityType.MAP_INSTRUCTION]: MapInstructionConfig,
  [ActivityType.CLOCK_READING]: ClockReadingConfig,
  [ActivityType.ALGORITHM_GENERATOR]: AlgorithmConfig,
  [ActivityType.VISUAL_ODD_ONE_OUT]: VisualPerceptionConfig,
  [ActivityType.HIDDEN_PASSWORD_GRID]: HiddenPasswordConfig,
  [ActivityType.NUMBER_LOGIC_RIDDLES]: GizemliSayilarConfig,
  [ActivityType.MONEY_COUNTING]: FinancialMathConfig,
  [ActivityType.STORY_COMPREHENSION]: StoryStudioConfig,
  [ActivityType.FAMILY_LOGIC_TEST]: FamilyLogicConfig,
  [ActivityType.GRID_DRAWING]: DrawingSkillConfig,
  [ActivityType.SYNONYM_ANTONYM_MATCH]: VerbalSkillConfig,
  [ActivityType.FAMILY_RELATIONS]: FamilyRelationsConfig,
  [ActivityType.WORD_SEARCH]: WordSearchConfig,
  [ActivityType.FIND_THE_DIFFERENCE]: FindDifferenceConfig,
  [ActivityType.SHAPE_COUNTING]: ShapeCountingConfig,
  [ActivityType.MORPHOLOGY_MATRIX]: MorphologyConfig,
  [ActivityType.READING_PYRAMID]: ReadingPyramidConfig,
  [ActivityType.NUMBER_PATH_LOGIC]: NumberPathLogicConfig,
  [ActivityType.DIRECTIONAL_TRACKING]: DirectionalTrackingConfig,
  [ActivityType.FUTOSHIKI]: FutoshikiConfig,
  [ActivityType.ABC_CONNECT]: AbcConnectConfig,
  [ActivityType.SYMMETRY_DRAWING]: SymmetryDrawingConfig,
  [ActivityType.LETTER_CONNECT]: LetterConnectConfig,
  [ActivityType.HARF_BAGLAMA]: HarfBaglamaConfig,

  [ActivityType.FIVE_W_ONE_H]: FiveWOneHConfig,
  [ActivityType.COLORFUL_SYLLABLE_READING]: ColorfulSyllableReadingConfig,
  [ActivityType.FAMILY_TREE_MATRIX]: FamilyTreeMatrixConfig,
  [ActivityType.APARTMENT_LOGIC_PUZZLE]: ApartmentLogicConfig,
  [ActivityType.FINANCIAL_MARKET_CALCULATOR]: FinancialMarketConfig,
  [ActivityType.DIRECTIONAL_CODE_READING]: DirectionalCodeReadingConfig,
  [ActivityType.LOGIC_ERROR_HUNTER]: LogicErrorHunterConfig,
  [ActivityType.PATTERN_COMPLETION]: PatternCompletionConfig,
  [ActivityType.VISUAL_INTERPRETATION]: VisualInterpretationConfig,
  [ActivityType.BRAIN_TEASERS]: BrainTeasersConfig,
  [ActivityType.BOX_MATH]: BoxMathConfig,
  [ActivityType.KAVRAM_HARITASI]: KavramHaritasiConfig,
  [ActivityType.ES_ANLAMLI_KELIMELER]: EsAnlamliKelimelerConfig,
  [ActivityType.SENTENCE_5W1H]: SentenceFiveWOneHConfig,
  [ActivityType.STORY_ANALYSIS]: StoryAnalysisConfig,
  [ActivityType.STORY_SEQUENCING]: StorySequencingConfig,
  [ActivityType.MISSING_PARTS]: MissingPartsConfig,

  [ActivityType.QUEUE_ORDERING]: QueueOrderingConfig,

  [ActivityType.ODD_EVEN_SUDOKU]: OddEvenSudokuConfig,
  [ActivityType.MAGIC_PYRAMID]: MagicPyramidConfig,
  [ActivityType.CAPSULE_GAME]: CapsuleGameConfig,
  [ActivityType.LETTER_VISUAL_MATCHING]: LetterVisualMatchingConfig,
  [ActivityType.INFOGRAPHIC_SHORT_ANSWER]: InfographicShortAnswerConfig,
  [ActivityType.SYLLABLE_WORD_BUILDER]: SyllableWordBuilderConfig,
  [ActivityType.REAL_LIFE_MATH_PROBLEMS]: RealLifeMathConfig,
  [ActivityType.NUMBER_PATTERN]: NumberPatternConfig,
  [ActivityType.KENDOKU]: KendokuConfig,
  [ActivityType.NUMBER_PYRAMID]: NumberPyramidConfig,
  [ActivityType.SEMANTIC_LINKER]: SemanticLinkerConfig,
  [ActivityType.SARI_KITAP_STUDIO]: SariKitapStudioConfig,
  [ActivityType.LETTER_MAZE_TEST]: LetterMazeTestConfig,
  [ActivityType.PROCEDURAL_MAZE]: ProceduralMazeConfig,
  [ActivityType.INFOGRAPHIC_CONCEPT_MAP]: InfographicConceptMapConfig,
  [ActivityType.INFOGRAPHIC_5W1H_BOARD]: Infographic5W1HBoardConfig,
  [ActivityType.MORPHOLOGICAL_LAB]: MorphologicalLabConfig,
  [ActivityType.PROSODY_RHYTHM_LAB]: ProsodyRhythmLabConfig,
  [ActivityType.PHONEME_CONTRAST_STUDIO]: PhonemeContrastStudioConfig,
  [ActivityType.INFERENCE_DETECTIVE]: InferenceDetectiveConfig,
  [ActivityType.PERSPECTIVE_SWITCHER]: PerspectiveSwitcherConfig,
  [ActivityType.NUMBER_LINE_JUMPER]: NumberLineJumperConfig,
  [ActivityType.BUDGET_PLANNER_LAB]: BudgetPlannerLabConfig,
  [ActivityType.DUAL_TASK_MEMORY]: DualTaskMemoryConfig,
  [ActivityType.EXECUTIVE_PLANNER_LAB]: ExecutivePlannerLabConfig,
  [ActivityType.MENTAL_ROTATION_BLOCKS]: MentalRotationBlocksConfig,
  [ActivityType.COORDINATE_PATHFINDER]: CoordinatePathfinderConfig,
  [ActivityType.VISUAL_EQUATION_SCALE]: VisualEquationScaleConfig,
  [ActivityType.LOGICAL_DEDUCTION_MATRIX]: LogicalDeductionMatrixConfig,
  [ActivityType.INFOGRAPHIC_COMPARE]: InfographicCompareConfig,
  [ActivityType.INFOGRAPHIC_VENN_DIAGRAM]: InfographicVennConfig,
  [ActivityType.INFOGRAPHIC_MIND_MAP]: InfographicMindMapConfig,
  [ActivityType.INFOGRAPHIC_STORY_MAP]: InfographicStoryMapConfig,
  [ActivityType.INFOGRAPHIC_CHARACTER_ANALYSIS]: InfographicCharacterAnalysisConfig,
  [ActivityType.INFOGRAPHIC_SYLLABLE_MAP]: InfographicSyllableMapConfig,
  [ActivityType.INFOGRAPHIC_VOCAB_TREE]: InfographicVocabTreeConfig,
  [ActivityType.INFOGRAPHIC_SENTENCE_BUILDER]: InfographicSentenceBuilderConfig,
  [ActivityType.INFOGRAPHIC_MATH_STEPS]: InfographicMathStepConfig,
  [ActivityType.INFOGRAPHIC_NUMBER_LINE]: InfographicNumberLineConfig,
  [ActivityType.INFOGRAPHIC_MULTIPLICATION_MAP]: InfographicMultiplicationMapConfig,
  [ActivityType.NUMBER_SENSE]: NumberSenseConfig,
  // AUTONOM_CONFIG_REGISTRY_START
  // AUTONOM_CONFIG_REGISTRY_END
};

export { EsAnlamliKelimelerConfig } from './EsAnlamliKelimelerConfig';
export { LetterConnectConfig } from '../../modules/activities/letter-connect/ui/ConfigPanel';
export { HarfBaglamaConfig } from '../../modules/activities/harf-baglama/ui/ConfigPanel';
export { SymmetryDrawingConfig } from './SymmetryDrawingConfig';


// AUTONOM_CONFIG_EXPORTS_START
// AUTONOM_CONFIG_EXPORTS_END
