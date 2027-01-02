import { ActivityType } from '../../types/activity';
import { GeneratorOptions } from '../../types/core';
import * as aiGenerators from './index';
import * as offlineGenerators from '../offlineGenerators/index';
import { generateOfflineMatProblemSeti } from '../offlineGenerators/mathProblemOffline';
import type { MatProblemAyarlari } from '../../types/matProblem';


import { generateSemanticLinkerAI, generateSemanticLinkerOffline } from '../../modules/activities/semantic-linker/generators';
import { generateLETTER_CONNECTFromAI } from '../../modules/activities/letter-connect/generators';
import { generateOfflineLETTER_CONNECT } from '../../modules/activities/letter-connect/offlineGenerators';
import { generateHARF_BAGLAMAFromAI } from '../../modules/activities/harf-baglama/generators';
import { generateOfflineHARF_BAGLAMA } from '../../modules/activities/harf-baglama/offlineGenerators';
import { generateOfflineProceduralMaze } from '../offlineGenerators/proceduralMaze';

// AUTONOM_IMPORTS_START
// AUTONOM_IMPORTS_END



/**
 * Aktivite Jeneratör Haritası
 * Hangi ActivityType'ın hangi AI ve Offline fonksiyonuna karşılık geldiğini tanımlar.
 */
export interface GeneratorMapping {
  ai?: (options: GeneratorOptions) => Promise<unknown>;
  offline?: (options: GeneratorOptions) => Promise<unknown>;
  defaultOptions?: Partial<GeneratorOptions>;
}

const withAI = (type: ActivityType) => (options: GeneratorOptions) =>
  aiGenerators.generateSmartFallbackAI(type, options);
const withOffline = (type: ActivityType) => (options: GeneratorOptions) =>
  offlineGenerators.generateOfflineFallback(type, options);

export const getGeneratorMapping = async (type: ActivityType): Promise<GeneratorMapping | null> => {
  // 1. Önce statik registry'e bak
  const staticMapping = ACTIVITY_GENERATOR_REGISTRY[type];
  if (staticMapping) return staticMapping;

  // 2. Dinamik / Akıllı Fallback mapping
  if (type) {
    return {
      ai: withAI(type),
      offline: withOffline(type),
    };
  }

  return null;
};

export const ACTIVITY_GENERATOR_REGISTRY: Partial<Record<ActivityType, GeneratorMapping>> = {
  [ActivityType.HECE_PARKURU]: {
    ai: withAI(ActivityType.HECE_PARKURU),
    offline: offlineGenerators.generateHeceParkuru,
  },
  // 1. OKUMA & DİL BECERİLERİ
  [ActivityType.FIVE_W_ONE_H]: {
    ai: aiGenerators.generateFiveWOneHFromAI,
    offline: offlineGenerators.generateOfflineFiveWOneH,
  
    defaultOptions: { difficulty: 'Orta', worksheetCount: 1 }
  },
  [ActivityType.SENTENCE_5W1H]: {
    ai: aiGenerators.generateSentenceFiveWOneHFromAI,
    offline: offlineGenerators.generateOfflineSentenceFiveWOneH,
  
    defaultOptions: { difficulty: 'Orta', worksheetCount: 1 }
  },
  [ActivityType.LOGIC_ERROR_HUNTER]: {
    ai: aiGenerators.generateLogicErrorHunterFromAI,
    offline: offlineGenerators.generateOfflineLogicErrorHunter,
  
    defaultOptions: { difficulty: 'Orta', worksheetCount: 1 }
  },
  [ActivityType.COLORFUL_SYLLABLE_READING]: {
    ai: aiGenerators.generateColorfulSyllableReadingFromAI,
    offline: offlineGenerators.generateOfflineColorfulSyllableReading,
  
    defaultOptions: { difficulty: 'Orta', worksheetCount: 1, topic: '', textLength: 'kısa', wpmTarget: 60, colorPalette: 'red_blue', highlightType: 'syllables' }
  },
  [ActivityType.FIND_LETTER_PAIR]: {
    ai: withAI(ActivityType.FIND_LETTER_PAIR),
    offline: offlineGenerators.generateOfflineFindLetterPair,
  
    defaultOptions: {
      difficulty: 'Orta',
      worksheetCount: 1,
      targetPair: '',
      case: 'lower',
      gridRows: 10,
      gridCols: 10,
      itemCount: 1,
      targetFrequency: 'medium',
      distractorStrategy: 'similar',
    }
  },
  [ActivityType.READING_SUDOKU]: {
    ai: aiGenerators.generateReadingSudokuFromAI,
    offline: offlineGenerators.generateOfflineReadingSudoku,
  
    defaultOptions: { difficulty: 'Orta', worksheetCount: 1, variant: 'letters', gridSize: 4, fontFamily: 'OpenDyslexic', showAnswerKey: false }
  },
  [ActivityType.SYLLABLE_MASTER_LAB]: {
    ai: aiGenerators.generateSyllableMasterLabFromAI,
    offline: offlineGenerators.generateOfflineSyllableMasterLab,
  
    defaultOptions: {
      difficulty: 'Orta',
      worksheetCount: 1,
      variant: 'split',
      syllableRange: '2-3',
      case: 'lower',
      topic: 'karma',
      gridCols: 5,
      itemCount: 32,
    }
  },
  [ActivityType.READING_STROOP]: {
    ai: aiGenerators.generateReadingStroopFromAI,
    offline: offlineGenerators.generateOfflineReadingStroop,
  
    defaultOptions: { difficulty: 'Orta', worksheetCount: 1, variant: 'colors', gridSize: 4, itemCount: 24, showAnswerKey: false }
  },
  [ActivityType.SYNONYM_ANTONYM_MATCH]: {
    ai: aiGenerators.generateSynonymAntonymMatchFromAI,
    offline: offlineGenerators.generateOfflineSynonymAntonymMatch,
  
    defaultOptions: { difficulty: 'Orta', worksheetCount: 1, variant: 'mixed', itemCount: 12, includeSentences: true, showAnswerKey: false }
  },
  [ActivityType.LETTER_VISUAL_MATCHING]: {
    ai: aiGenerators.generateLetterVisualMatchingFromAI,
    offline: offlineGenerators.generateOfflineLetterVisualMatching,
  
    defaultOptions: {
      difficulty: 'Orta',
      worksheetCount: 1,
      itemCount: 12,
      case: 'upper',
      imageStyle: 'colorful',
      columnLayout: '3-col',
      showTracing: true,
      fontFamily: 'Lexend',
    }
  },
  [ActivityType.SYLLABLE_WORD_BUILDER]: {
    ai: withAI(ActivityType.SYLLABLE_WORD_BUILDER),
    offline: offlineGenerators.generateOfflineSyllableWordBuilder,
  
    defaultOptions: { difficulty: 'Orta', worksheetCount: 1, itemCount: 8, topic: 'animals', syllableRange: '2-3', showAnswerKey: false }
  },
  [ActivityType.FAMILY_RELATIONS]: {
    ai: withAI(ActivityType.FAMILY_RELATIONS),
    offline: offlineGenerators.generateOfflineFamilyRelations,
  
    defaultOptions: { difficulty: 'Orta', worksheetCount: 1, itemCount: 8, variant: 'categorize', showImage: true }
  },
  [ActivityType.FAMILY_LOGIC_TEST]: {
    ai: withAI(ActivityType.FAMILY_LOGIC_TEST),
    offline: offlineGenerators.generateOfflineFamilyLogicTest,
  
    defaultOptions: { difficulty: 'Orta', worksheetCount: 1, variant: 'extended', itemCount: 8, shuffleStatements: true, showAnswerKey: false }
  },
  [ActivityType.READING_PYRAMID]: {
    ai: offlineGenerators.generateOfflineReadingPyramid,
    offline: offlineGenerators.generateOfflineReadingPyramid,
  
    defaultOptions: {
      difficulty: 'Orta',
      worksheetCount: 1,
      pyramidHeight: 5,
      topic: '',
      colorPalette: 'indigo',
      fontSize: 'medium',
      layoutDensity: 'normal',
    }
  },
  [ActivityType.READING_FLOW]: {
    ai: offlineGenerators.generateOfflineReadingFlow,
    offline: offlineGenerators.generateOfflineReadingFlow,
  },
  [ActivityType.PHONOLOGICAL_AWARENESS]: {
    ai: offlineGenerators.generateOfflinePhonologicalAwareness,
    offline: offlineGenerators.generateOfflinePhonologicalAwareness,
  },
  [ActivityType.RAPID_NAMING]: {
    ai: offlineGenerators.generateOfflineRapidNaming,
    offline: offlineGenerators.generateOfflineRapidNaming,
  },
  [ActivityType.LETTER_DISCRIMINATION]: {
    ai: offlineGenerators.generateOfflineLetterDiscrimination,
    offline: offlineGenerators.generateOfflineLetterDiscrimination,
  },
  [ActivityType.LETTER_MAZE_TEST]: {
    ai: offlineGenerators.generateOfflineLetterMazeTest,
    offline: offlineGenerators.generateOfflineLetterMazeTest,
    defaultOptions: {
      difficulty: 'Orta',
      customParams: {
        gridSize: '5x5',
        letterSet: 'turkish',
        targetLetter: '',
        showAnswerKey: false,
        includeSelfEval: true,
      },
    },
  },
  [ActivityType.PROCEDURAL_MAZE]: {
    ai: generateOfflineProceduralMaze,
    offline: generateOfflineProceduralMaze,
    defaultOptions: {
      difficulty: 'Orta',
      itemCount: 2,
      mazeTheme: 'hazine',
      mazeWidth: 12,
      mazeHeight: 12,
      wallThickness: 'normal',
      showSolutionHint: false,
      customParams: {
        mazePattern: 'standart',
        includeCheckpoints: true,
        includeTimerBox: true,
        includeSelfEval: true,
        showCoordinates: false,
      },
    },
  },
  [ActivityType.MIRROR_LETTERS]: {
    ai: offlineGenerators.generateOfflineMirrorLetters,
    offline: offlineGenerators.generateOfflineMirrorLetters,
  },
  [ActivityType.SYLLABLE_TRAIN]: {
    ai: offlineGenerators.generateOfflineSyllableTrain,
    offline: offlineGenerators.generateOfflineSyllableTrain,
  },
  [ActivityType.BACKWARD_SPELLING]: {
    ai: offlineGenerators.generateOfflineBackwardSpelling,
    offline: offlineGenerators.generateOfflineBackwardSpelling,
  },
  [ActivityType.CODE_READING]: {
    ai: offlineGenerators.generateOfflineCodeReading,
    offline: offlineGenerators.generateOfflineCodeReading,
  },
  [ActivityType.HANDWRITING_PRACTICE]: {
    ai: offlineGenerators.generateOfflineHandwritingPractice,
    offline: offlineGenerators.generateOfflineHandwritingPractice,
  },
  [ActivityType.MORPHOLOGY_MATRIX]: {
    ai: offlineGenerators.generateOfflineMorphologyMatrix,
    offline: offlineGenerators.generateOfflineMorphologyMatrix,
  
    defaultOptions: {
      difficulty: 'Orta',
      worksheetCount: 1,
      itemCount: 10,
      selectedAffixTypes: ['çekim'],
      topic: 'isimler',
      showSuffixBuilding: true,
      layout: 'grid_2x1',
    }
  },
  [ActivityType.MISSING_PARTS]: {
    ai: aiGenerators.generateAdvancedMissingPartsFromAI,
    offline: offlineGenerators.generateOfflineMissingParts,
  
    defaultOptions: { difficulty: 'Orta', worksheetCount: 1 }
  },
  [ActivityType.READING_COMPREHENSION]: {
    ai: withAI(ActivityType.READING_COMPREHENSION),
    offline: withOffline(ActivityType.READING_COMPREHENSION),
  },

  // 2. MATEMATİK & MANTIK
  [ActivityType.NUMBER_PATTERN]: {
    ai: aiGenerators.generateNumberPatternFromAI,
    offline: offlineGenerators.generateOfflinePremiumNumberPattern,
    defaultOptions: {
      difficulty: 'Orta',
      worksheetCount: 1,
      itemCount: 6,
      problemCount: 8,
      numberPattern: {
        patternKind: 'mixed',
        showRuleClue: true,
        missingCount: 1,
        problemCount: 8,
      },
    },
  },
  [ActivityType.MATH_BASIC_OPERATIONS]: {
    ai: aiGenerators.generateBasicOperationsFromAI,
    offline: offlineGenerators.generateOfflineBasicOperations,
  },
  [ActivityType.MATH_WORD_PROBLEMS]: {
    ai: aiGenerators.generateMathWordProblemsFromAI,
    offline: offlineGenerators.generateOfflineMathWordProblems,
  },
  [ActivityType.ABC_CONNECT]: {
    ai: aiGenerators.generateAbcConnectFromAI,
    offline: offlineGenerators.generateOfflineAbcConnect,
    defaultOptions: {
      difficulty: 'Orta',
      worksheetCount: 1,
      gridSize: 5,
      variant: 'roman',
      density: 'medium',
      abcConnect: {
        gridSize: 5,
        variant: 'roman',
        pairCount: 4,
        density: 'medium',
      },
    },
  },
  [ActivityType.MAGIC_PYRAMID]: {
    ai: aiGenerators.generateMagicPyramidFromAI,
    offline: offlineGenerators.generateOfflineMagicPyramid,
    defaultOptions: {
      difficulty: 'Orta',
      worksheetCount: 1,
      pyramidHeight: 5,
      magicPyramid: {
        layers: 5,
        mode: 'rhythmic',
        step: 2,
        theme: 'classic',
        showHints: true,
        compactLayout: true,
      },
    },
  },
  [ActivityType.CAPSULE_GAME]: {
    ai: aiGenerators.generateNumberCapsuleFromAI,
    offline: offlineGenerators.generateOfflineCapsuleGame,
    defaultOptions: {
      difficulty: 'Orta',
      worksheetCount: 1,
      gridSize: 4,
      capsuleGame: {
        gridSize: 4,
        puzzleCount: 2,
        numberSet: 'mixed',
        operation: 'addition',
        aestheticMode: 'crystal',
      },
    },
  },
  [ActivityType.ODD_EVEN_SUDOKU]: {
    ai: aiGenerators.generateOddEvenSudokuFromAI,
    offline: offlineGenerators.generateOfflineOddEvenSudoku,
    defaultOptions: {
      difficulty: 'Orta',
      worksheetCount: 1,
      gridSize: 4,
      density: 'medium',
      aestheticMode: 'premium',
      showPositionNumbers: true,
      oddEvenSudoku: {
        gridSize: 4,
        density: 'medium',
        aestheticMode: 'premium',
        showPositionNumbers: true,
      },
    },
  },
  [ActivityType.FUTOSHIKI]: {
    ai: aiGenerators.generateFutoshikiFromAI,
    offline: offlineGenerators.generateOfflineFutoshiki,
    defaultOptions: {
      difficulty: 'Orta',
      worksheetCount: 1,
      gridSize: 4,
      density: 'medium',
      hintLevel: 'medium',
      futoshiki: {
        gridSize: 4,
        density: 'medium',
        hintLevel: 'medium',
      },
    },
  },
  [ActivityType.KENDOKU]: {
    ai: aiGenerators.generateKendokuFromAI,
    offline: offlineGenerators.generateOfflinePremiumKendoku,
    defaultOptions: {
      difficulty: 'Orta',
      worksheetCount: 1,
      gridSize: 4,
      hintRatio: 15,
      kendoku: {
        gridSize: 4,
        operationSet: 'add_sub',
        cageComplexity: 'medium',
        showOperators: true,
        hintRatio: 15,
      },
    },
  },
  [ActivityType.NUMBER_PYRAMID]: {
    ai: aiGenerators.generateNumberPyramidFromAI,
    offline: offlineGenerators.generateOfflinePremiumNumberPyramid,
    defaultOptions: {
      difficulty: 'Orta',
      worksheetCount: 1,
      pyramidHeight: 4,
      numberPyramid: {
        pyramidHeight: 4,
        operation: 'addition',
      },
    },
  },
  [ActivityType.APARTMENT_LOGIC_PUZZLE]: {
    ai: aiGenerators.generateApartmentLogicPuzzleFromAI,
    offline: offlineGenerators.generateOfflineApartmentLogicPuzzle,
    defaultOptions: {
      difficulty: 'Orta',
      worksheetCount: 1,
      apartmentFloors: 2,
      apartmentRoomsPerFloor: 3,
      buildingTheme: 'modern',
      puzzleCount: 1,
      variableCount: 2,
      negativeClues: true,
    },
  },
  [ActivityType.NUMBER_LOGIC_RIDDLES]: {
    ai: aiGenerators.generateNumberLogicRiddlesFromAI,
    offline: offlineGenerators.generateOfflineGizemliSayilar,
    defaultOptions: {
      difficulty: 'Orta',
      itemCount: 6,
      customParams: { clueCount: 3, showIcons: true, numberRangeMode: 'auto' },
    },
  },
  [ActivityType.MATH_PUZZLE]: {
    ai: aiGenerators.generateMathPuzzleFromAI,
    offline: offlineGenerators.generateOfflinePremiumMathPuzzle,
    defaultOptions: {
      difficulty: 'Orta',
      worksheetCount: 1,
      itemCount: 6,
      puzzleType: 'visual',
      operationType: 'mixed',
      numberRange: '1-20',
      storyMode: true,
      colorfulText: false,
      compactLayout: true,
      fastMode: false,
    },
  },
  [ActivityType.CLOCK_READING]: {
    ai: aiGenerators.generateClockReadingFromAI,
    offline: offlineGenerators.generateOfflineClockReading,
    defaultOptions: {
      difficulty: 'Orta',
      worksheetCount: 1,
      itemCount: 12,
      clockType: 'analog',
      customParams: {
        variant: 'analog-to-digital',
        subVariant: 'standard',
        precision: '15-min',
        showNumbers: true,
        showTicks: true,
        is24Hour: false,
        mixedMode: false,
        includeElapsed: false,
        includeRoutine: false,
        showAnswerKey: false,
        includeSelfEval: true,
      },
    },
  },
  [ActivityType.MONEY_COUNTING]: {
    ai: aiGenerators.generateMoneyCountingFromAI,
    offline: offlineGenerators.generateOfflineMoneyCounting,
    defaultOptions: {
      difficulty: 'Orta',
      worksheetCount: 1,
      itemCount: 8,
      currency: 'TRY',
      variant: 'Karışık',
      numberRange: '1-100',
      customParams: {
        variant: 'Karışık',
        numberRange: '1-100',
        difficulty: 'Orta',
        itemCount: 8,
        includeSelfEval: true,
        showAnswerKey: false,
      },
    },
  },
  [ActivityType.MATH_MEMORY_CARDS]: {
    ai: aiGenerators.generateMathMemoryCardsFromAI,
    offline: offlineGenerators.generateOfflineMathMemoryCards,
    defaultOptions: {
      difficulty: 'Orta',
      worksheetCount: 1,
      itemCount: 16,
      variant: 'op-res',
      selectedOperations: ['add', 'sub'],
      visualStyle: 'ten-frame',
      showNumbers: true,
      fastMode: false,
    },
  },
  [ActivityType.NUMBER_PATH_LOGIC]: {
    ai: aiGenerators.generateNumberPathLogicFromAI,
    offline: offlineGenerators.generateOfflineNumberPathLogic,
    defaultOptions: {
      difficulty: 'Orta',
      worksheetCount: 1,
      itemCount: 6,
      codeLength: 4,
    },
  },
  [ActivityType.VISUAL_ARITHMETIC]: {
    ai: aiGenerators.generateVisualArithmeticFromAI,
    offline: offlineGenerators.generateOfflineVisualArithmetic,
  },
  [ActivityType.NUMBER_SENSE]: {
    ai: aiGenerators.generateNumberSenseFromAI,
    offline: offlineGenerators.generateOfflineNumberSense,
    defaultOptions: {
      difficulty: 'Orta',
      worksheetCount: 1,
      itemCount: 8,
      customParams: {
        difficulty: 'Orta',
        itemCount: 8,
        exerciseType: 'mixed',
        numberRange: 'auto',
        visualStyle: 'ten-frame',
        step: 1,
        showAnswerKey: false,
        includeSelfEval: true,
      },
    },
  },
  [ActivityType.FINANCIAL_MARKET_CALCULATOR]: {
    ai: aiGenerators.generateFinancialMarketCalculatorFromAI,
    offline: offlineGenerators.generateOfflineFinancialMarketCalculator,
    defaultOptions: {
      difficulty: 'Orta',
      worksheetCount: 1,
      currency: 'TRY',
      useCents: false,
      budgetLimit: 100,
      marketTheme: 'grocery',
      taskCount: 4,
      showAnswerKey: false,
      includeSelfEval: true,
      customParams: {
        marketTheme: 'grocery',
        taskCount: 4,
        showAnswerKey: false,
        includeSelfEval: true,
      },
    },
  },
  [ActivityType.LOGIC_GRID_PUZZLE]: {
    ai: aiGenerators.generateLogicGridPuzzleFromAI,
    offline: offlineGenerators.generateOfflinePremiumLogicGridPuzzle,
  },
  [ActivityType.PUNCTUATION_MAZE]: {
    ai: aiGenerators.generatePunctuationMazeFromAI,
    offline: offlineGenerators.generateOfflinePremiumPunctuationMaze,
  },
  [ActivityType.MATH_STUDIO]: {
    ai: (options) => aiGenerators.generateMathProblemsAI(options as unknown as import('../../types/math').MathProblemConfig),
    offline: offlineGenerators.generateOfflinePremiumMathStudio,
  },
  [ActivityType.ALGORITHM_GENERATOR]: {
    ai: aiGenerators.generateAlgorithmGeneratorFromAI,
    offline: offlineGenerators.generateOfflineAlgorithmGenerator,
    defaultOptions: {
      difficulty: 'Orta',
      worksheetCount: 1,
      category: 'günlük_yaşam',
      algorithmType: 'lineer',
      ageGroup: '8-10',
      colorTheme: 'varsayılan',
      stepCount: 6,
      showHints: true,
      showTime: false,
      showSubSteps: false,
    },
  },
  [ActivityType.AI_WORKSHEET_CONVERTER]: {
    ai: (options) => aiGenerators.generateSmartFallbackAI(ActivityType.AI_WORKSHEET_CONVERTER, options),
    offline: (options) => offlineGenerators.generateOfflineFallback(ActivityType.AI_WORKSHEET_CONVERTER, options),
  },
  [ActivityType.HIDDEN_PASSWORD_GRID]: {
    ai: aiGenerators.generateHiddenPasswordGridFromAI,
    offline: offlineGenerators.generateOfflineHiddenPasswordGrid,
    defaultOptions: {
      difficulty: 'Orta',
      worksheetCount: 1,
      case: 'upper',
      gridSize: 5,
      itemCount: 9,
      variant: 'square',
    },
  },

  // 3. GÖRSEL ALGI & DİKKAT
  [ActivityType.PATTERN_COMPLETION]: {
    ai: aiGenerators.generatePatternCompletionFromAI,
    offline: offlineGenerators.generateOfflinePatternCompletion,
  
    defaultOptions: { difficulty: 'Orta', worksheetCount: 1 }
  },
  [ActivityType.KAVRAM_HARITASI]: {
    ai: aiGenerators.generateKavramHaritasiFromAI,
    offline: offlineGenerators.generateOfflineKavramHaritasi,
    defaultOptions: {
      difficulty: 'Orta',
      itemCount: 6,
      customParams: {
        topic: 'Güneş Sistemi',
        layoutStyle: 'dyslexic-high-contrast',
        workMode: 'guided',
        includeWordBank: true,
        includeSummaryBox: true,
        includeSelfEval: true,
        showAnswerKey: false,
      },
    },
  },
  [ActivityType.ES_ANLAMLI_KELIMELER]: {
    ai: aiGenerators.generateEsAnlamliKelimelerFromAI,
    offline: offlineGenerators.generateOfflineEsAnlamliKelimeler,
    defaultOptions: {
      difficulty: 'Orta',
      worksheetCount: 1,
      itemCount: 8,
      topic: '',
      includeAntonyms: false,
      includeExamples: true,
      syllableColoring: false,
      layoutType: 'match_columns',
    },
  },
  [ActivityType.DIRECTIONAL_CODE_READING]: {
    ai: aiGenerators.generateDirectionalCodeReadingFromAI,
    offline: offlineGenerators.generateOfflineDirectionalCodeReading,
  
    defaultOptions: { difficulty: 'Orta', worksheetCount: 1 }
  },
  [ActivityType.MAP_INSTRUCTION]: {
    ai: aiGenerators.generateMapInstructionFromAI,
    offline: offlineGenerators.generateOfflineMapInstruction,
  
    defaultOptions: { difficulty: 'Orta', worksheetCount: 1 }
  },
  [ActivityType.FIND_THE_DIFFERENCE]: {
    ai: aiGenerators.generateFindTheDifferenceFromAI,
    offline: offlineGenerators.generateOfflineFindTheDifference,
  
    defaultOptions: { difficulty: 'Orta', worksheetCount: 1 }
  },
  [ActivityType.VISUAL_ODD_ONE_OUT]: {
    ai: aiGenerators.generateVisualOddOneOutFromAI,
    offline: offlineGenerators.generateOfflineVisualOddOneOut,
  
    defaultOptions: { difficulty: 'Orta', worksheetCount: 1 }
  },
  [ActivityType.GRID_DRAWING]: {
    ai: offlineGenerators.generateOfflineGridDrawing,
    offline: offlineGenerators.generateOfflineGridDrawing,
  
    defaultOptions: { difficulty: 'Orta', worksheetCount: 1 }
  },
  [ActivityType.MORPHOLOGICAL_LAB]: {
    offline: offlineGenerators.generateOfflineMorphologicalLab,
    ai: offlineGenerators.generateOfflineMorphologicalLab,
    defaultOptions: {
      difficulty: 'Orta',
      itemCount: 6,
      customParams: {
        focusSuffixType: 'karma',
        showSyllableColoring: true,
        includeSentenceContext: true,
        includeWordBank: true,
        showAnswerKey: false,
        includeSelfEval: true,
      },
    },
  },
  [ActivityType.PROSODY_RHYTHM_LAB]: {
    offline: offlineGenerators.generateOfflineProsodyRhythmLab,
    ai: offlineGenerators.generateOfflineProsodyRhythmLab,
    defaultOptions: {
      difficulty: 'Orta',
      customParams: {
        presetPassage: 'kar-sabahi',
        stressMode: 'syllable',
        pauseDensity: 'medium',
        includeRhythmKey: true,
        includeReadingTracker: true,
        includeSelfEval: true,
      },
    },
  },
  [ActivityType.PHONEME_CONTRAST_STUDIO]: {
    offline: offlineGenerators.generateOfflinePhonemeContrastStudio,
    ai: offlineGenerators.generateOfflinePhonemeContrastStudio,
    defaultOptions: {
      difficulty: 'Orta',
      itemCount: 6,
      customParams: {
        targetPair: 'b-d',
        highlightTargetLetters: true,
        includePracticeLine: true,
        includeSelfEval: true,
      },
    },
  },
  [ActivityType.INFERENCE_DETECTIVE]: {
    offline: offlineGenerators.generateOfflineInferenceDetective,
    ai: offlineGenerators.generateOfflineInferenceDetective,
    defaultOptions: {
      difficulty: 'Orta',
      itemCount: 4,
      customParams: {
        theme: 'karma',
        responseFormat: 'hybrid',
        clueHighlight: true,
        includePriorKnowledge: true,
        showConfidenceMeter: true,
        includeSelfEval: true,
      },
    },
  },
  [ActivityType.PERSPECTIVE_SWITCHER]: {
    offline: offlineGenerators.generateOfflinePerspectiveSwitcher,
    ai: offlineGenerators.generateOfflinePerspectiveSwitcher,
    defaultOptions: {
      difficulty: 'Orta',
      customParams: {
        scenarioKey: 'kirilan-saksi',
        characterCount: 3,
        showWordBank: true,
        includeEmotionTag: true,
        includeStarterSentence: true,
        includeBridgeQuestion: true,
        includeSelfEval: true,
      },
    },
  },
  [ActivityType.NUMBER_LINE_JUMPER]: {
    offline: offlineGenerators.generateOfflineNumberLineJumper,
    ai: offlineGenerators.generateOfflineNumberLineJumper,
    defaultOptions: {
      difficulty: 'Orta',
      itemCount: 5,
      customParams: {
        range: '0-100',
        showGuideTicks: true,
        includeHints: true,
        includeSelfEval: true,
        showAnswerKey: false,
      },
    },
  },
  [ActivityType.BUDGET_PLANNER_LAB]: {
    offline: offlineGenerators.generateOfflineBudgetPlannerLab,
    ai: offlineGenerators.generateOfflineBudgetPlannerLab,
    defaultOptions: {
      difficulty: 'Orta',
      itemCount: 4,
      customParams: {
        budgetLimit: 100,
        discountRate: 0,
        theme: 'stationery',
        itemCount: 4,
        includeChangeBox: true,
        includeReceipt: true,
        includeSelfEval: true,
        showAnswerKey: false,
      },
    },
  },
  [ActivityType.DUAL_TASK_MEMORY]: {
    offline: offlineGenerators.generateOfflineDualTaskMemory,
    ai: offlineGenerators.generateOfflineDualTaskMemory,
    defaultOptions: {
      difficulty: 'Orta',
      itemCount: 5,
      customParams: {
        taskType: 'math-symbol',
        setCount: 2,
        recallOrder: 'forward',
        foldLine: true,
        includeDistractor: true,
        includeTimerBox: true,
        includeSelfEval: true,
      },
    },
  },
  [ActivityType.EXECUTIVE_PLANNER_LAB]: {
    offline: offlineGenerators.generateOfflineExecutivePlannerLab,
    ai: offlineGenerators.generateOfflineExecutivePlannerLab,
    defaultOptions: {
      difficulty: 'Orta',
      customParams: {
        errorCount: 2,
        stepCount: 6,
        taskCount: 2,
        scenario: 'morning_routine',
        includeFlowDiagram: true,
        includeCorrectionBox: true,
        includeSelfEval: true,
      },
    },
  },
  [ActivityType.MENTAL_ROTATION_BLOCKS]: {
    offline: offlineGenerators.generateOfflineMentalRotationBlocks,
    ai: offlineGenerators.generateOfflineMentalRotationBlocks,
    defaultOptions: {
      difficulty: 'Orta',
      itemCount: 6,
      customParams: {
        rotationAngle: 'mixed',
        blockComplexity: 'mixed',
        colorMode: 'accent',
        includeMirrorTrap: true,
        showRotationArrow: true,
        showAnswerKey: false,
        includeSelfEval: true,
      },
    },
  },
  [ActivityType.COORDINATE_PATHFINDER]: {
    offline: offlineGenerators.generateOfflineCoordinatePathfinder,
    ai: offlineGenerators.generateOfflineCoordinatePathfinder,
    defaultOptions: {
      difficulty: 'Orta',
      itemCount: 5,
      customParams: {
        gridSize: 6,
        mode: 'follow-code',
        theme: 'hazine',
        includeObstacles: true,
        includeCollectibles: true,
        showAnswerKey: false,
        includeSelfEval: true,
      },
    },
  },
  [ActivityType.VISUAL_EQUATION_SCALE]: {
    offline: offlineGenerators.generateOfflineVisualEquationScale,
    ai: offlineGenerators.generateOfflineVisualEquationScale,
    defaultOptions: {
      difficulty: 'Orta',
      itemCount: 6,
      customParams: {
        maxWeight: 20,
        includeInequality: false,
        includeBalanceVisuals: true,
        showStepHints: true,
        includeSelfEval: true,
        showAnswerKey: false,
      },
    },
  },
  [ActivityType.LOGICAL_DEDUCTION_MATRIX]: {
    offline: offlineGenerators.generateOfflineLogicalDeductionMatrix,
    ai: offlineGenerators.generateOfflineLogicalDeductionMatrix,
    defaultOptions: {
      difficulty: 'Orta',
      customParams: {
        matrixSize: '3x3',
        includeEliminationGrid: true,
        includeSelfEval: true,
        showAnswerKey: false,
      },
    },
  },
  [ActivityType.INFOGRAPHIC_COMPARE]: {
    offline: offlineGenerators.generateOfflineInfographicCompare,
    ai: offlineGenerators.generateOfflineInfographicCompare,
    defaultOptions: {
      difficulty: 'Orta',
      itemCount: 5,
      customParams: {
        presetPair: 'kedi-kopek',
        workMode: 'guided',
        layoutStyle: 'dyslexic-high-contrast',
        includeSimDiff: true,
        includeSummaryBox: true,
        includeSelfEval: true,
      },
    },
  },
  [ActivityType.INFOGRAPHIC_VENN_DIAGRAM]: {
    offline: offlineGenerators.generateOfflineInfographicVenn,
    ai: offlineGenerators.generateOfflineInfographicVenn,
    defaultOptions: {
      difficulty: 'Orta',
      itemCount: 9,
      customParams: {
        presetKey: 'balik-kus',
        workMode: 'sort-bank',
        layoutStyle: 'dyslexic-high-contrast',
        includeWordBank: true,
        includeSummaryBox: true,
        includeSelfEval: true,
      },
    },
  },
  [ActivityType.INFOGRAPHIC_MIND_MAP]: {
    offline: offlineGenerators.generateOfflineInfographicMindMap,
    ai: offlineGenerators.generateOfflineInfographicMindMap,
    defaultOptions: {
      difficulty: 'Orta',
      itemCount: 6,
      customParams: {
        presetKey: 'su-dongusu',
        subBranchCount: 3,
        workMode: 'guided',
        layoutStyle: 'dyslexic-high-contrast',
        includeSummaryBox: true,
        includeSelfEval: true,
      },
    },
  },
  [ActivityType.INFOGRAPHIC_STORY_MAP]: {
    offline: offlineGenerators.generateOfflineInfographicStoryMap,
    ai: offlineGenerators.generateOfflineInfographicStoryMap,
    defaultOptions: {
      difficulty: 'Orta',
      customParams: {
        presetStory: 'deniz-feneri',
        workMode: 'guided',
        layoutStyle: 'dyslexic-high-contrast',
        includeStoryBox: true,
        includeConflictResolution: true,
        includeSummaryBox: true,
        includeSelfEval: true,
      },
    },
  },
  [ActivityType.INFOGRAPHIC_CHARACTER_ANALYSIS]: {
    offline: offlineGenerators.generateOfflineInfographicCharacterAnalysis,
    ai: offlineGenerators.generateOfflineInfographicCharacterAnalysis,
    defaultOptions: {
      difficulty: 'Orta',
      customParams: {
        presetCharacter: 'kaptan-tarik',
        workMode: 'guided',
        layoutStyle: 'dyslexic-high-contrast',
        includeBioBox: true,
        includeEvidence: true,
        includeChangeBox: true,
        includeSelfEval: true,
      },
    },
  },
  [ActivityType.INFOGRAPHIC_SYLLABLE_MAP]: {
    offline: offlineGenerators.generateOfflineInfographicSyllableMap,
    ai: offlineGenerators.generateOfflineInfographicSyllableMap,
    defaultOptions: {
      difficulty: 'Orta',
      itemCount: 6,
      customParams: {
        presetTheme: 'okul',
        workMode: 'guided',
        layoutStyle: 'dyslexic-high-contrast',
        showColorBlocks: true,
        includeClapCount: true,
        includeSelfEval: true,
      },
    },
  },
  [ActivityType.INFOGRAPHIC_VOCAB_TREE]: {
    offline: offlineGenerators.generateOfflineInfographicVocabTree,
    ai: offlineGenerators.generateOfflineInfographicVocabTree,
    defaultOptions: {
      difficulty: 'Orta',
      itemCount: 6,
      customParams: {
        presetRoot: 'goz',
        workMode: 'guided',
        layoutStyle: 'dyslexic-high-contrast',
        includeSentenceBox: true,
        includeSelfEval: true,
      },
    },
  },
  [ActivityType.INFOGRAPHIC_SENTENCE_BUILDER]: {
    offline: offlineGenerators.generateOfflineInfographicSentenceBuilder,
    ai: offlineGenerators.generateOfflineInfographicSentenceBuilder,
    defaultOptions: {
      difficulty: 'Orta',
      itemCount: 5,
      customParams: {
        presetTheme: 'gunluk',
        blockMode: 'ozne-nesne-yuklem',
        layoutStyle: 'dyslexic-high-contrast',
        includeWordTiles: true,
        includePunctuationHint: true,
        includeSelfEval: true,
      },
    },
  },
  [ActivityType.INFOGRAPHIC_MATH_STEPS]: {
    offline: offlineGenerators.generateOfflineInfographicMathStep,
    ai: offlineGenerators.generateOfflineInfographicMathStep,
    defaultOptions: {
      difficulty: 'Orta',
      itemCount: 4,
      customParams: {
        problemType: 'problem',
        layoutStyle: 'dyslexic-high-contrast',
        workedExample: true,
        includeSummaryBox: true,
        includeSelfEval: true,
        showAnswerKey: false,
      },
    },
  },
  [ActivityType.INFOGRAPHIC_NUMBER_LINE]: {
    offline: offlineGenerators.generateOfflineInfographicNumberLine,
    ai: offlineGenerators.generateOfflineInfographicNumberLine,
    defaultOptions: {
      difficulty: 'Orta',
      itemCount: 4,
      customParams: {
        numberType: 'integer',
        range: '0-20',
        layoutStyle: 'dyslexic-high-contrast',
        includeSummaryBox: true,
        includeSelfEval: true,
        showAnswerKey: false,
      },
    },
  },
  [ActivityType.INFOGRAPHIC_MULTIPLICATION_MAP]: {
    offline: offlineGenerators.generateOfflineInfographicMultiplicationMap,
    ai: offlineGenerators.generateOfflineInfographicMultiplicationMap,
    defaultOptions: {
      difficulty: 'Orta',
      itemCount: 3,
      customParams: {
        tableSize: '10x10',
        tableMode: 'filled',
        highlightMode: 'row',
        includeRhythmPattern: true,
        layoutStyle: 'dyslexic-high-contrast',
        includeSummaryBox: true,
        includeSelfEval: true,
        showAnswerKey: false,
      },
    },
  },
  [ActivityType.SEMANTIC_LINKER]: {
    ai: (opt: Record<string, unknown>) => generateSemanticLinkerAI((opt.prompt as string) || '', (opt.itemCount as number) || (opt.count as number) || 8),
    offline: (opt: Record<string, unknown>) => Promise.resolve(generateSemanticLinkerOffline(opt as GeneratorOptions)),
    defaultOptions: {
      difficulty: 'Orta',
      itemCount: 8,
      customParams: {
        category: 'karma',
        questionMode: 'mixed',
        columns: '2',
        showRelationBadge: true,
        showAnswerKey: false,
        includeSelfEval: true,
      },
    },
  },

  [ActivityType.SYMMETRY_DRAWING]: {
    ai: offlineGenerators.generateOfflineSymmetryDrawing,
    offline: offlineGenerators.generateOfflineSymmetryDrawing,
  
    defaultOptions: { difficulty: 'Orta', worksheetCount: 1 }
  },
  [ActivityType.WORD_SEARCH]: {
    ai: aiGenerators.generateWordSearchFromAI,
    offline: offlineGenerators.generateOfflineWordSearch,
  
    defaultOptions: { difficulty: 'Orta', worksheetCount: 1 }
  },
  [ActivityType.SHAPE_COUNTING]: {
    ai: aiGenerators.generateShapeCountingFromAI,
    offline: offlineGenerators.generateOfflineShapeCounting,
  
    defaultOptions: { difficulty: 'Orta', worksheetCount: 1 }
  },
  [ActivityType.DIRECTIONAL_TRACKING]: {
    ai: offlineGenerators.generateOfflineDirectionalTracking,
    offline: offlineGenerators.generateOfflineDirectionalTracking,
  
    defaultOptions: { difficulty: 'Orta', worksheetCount: 1 }
  },
  [ActivityType.VISUAL_TRACKING_LINES]: {
    ai: offlineGenerators.generateOfflineVisualTrackingLines,
    offline: offlineGenerators.generateOfflineVisualTrackingLines,
  },
  [ActivityType.ATTENTION_TO_QUESTION]: {
    ai: offlineGenerators.generateOfflineAttentionToQuestion,
    offline: offlineGenerators.generateOfflineAttentionToQuestion,
  },
  [ActivityType.WORD_MEMORY]: {
    ai: aiGenerators.generateWordMemoryFromAI,
    offline: offlineGenerators.generateOfflineWordMemory,
  },
  [ActivityType.VISUAL_MEMORY]: {
    ai: aiGenerators.generateVisualMemoryFromAI,
    offline: offlineGenerators.generateOfflineVisualMemory,
  },
  [ActivityType.CHARACTER_MEMORY]: {
    ai: aiGenerators.generateCharacterMemoryFromAI,
    offline: offlineGenerators.generateOfflineCharacterMemory,
  },
  [ActivityType.COLOR_WHEEL_MEMORY]: {
    ai: aiGenerators.generateColorWheelMemoryFromAI,
    offline: offlineGenerators.generateOfflineColorWheelMemory,
  },
  [ActivityType.IMAGE_COMPREHRENSION]: {
    ai: aiGenerators.generateImageComprehensionFromAI,
    offline: offlineGenerators.generateOfflineImageComprehension,
  },
  [ActivityType.STROOP_TEST]: {
    ai: aiGenerators.generateStroopTestFromAI,
    offline: offlineGenerators.generateOfflineStroopTest,
  },
  [ActivityType.BURDON_TEST]: {
    ai: aiGenerators.generateBurdonTestFromAI,
    offline: offlineGenerators.generateOfflineBurdonTest,
  },
  [ActivityType.NUMBER_SEARCH]: {
    ai: aiGenerators.generateNumberSearchFromAI,
    offline: offlineGenerators.generateOfflineNumberSearch,
  },
  [ActivityType.CHAOTIC_NUMBER_SEARCH]: {
    ai: aiGenerators.generateChaoticNumberSearchFromAI,
    offline: offlineGenerators.generateOfflineChaoticNumberSearch,
  },
  [ActivityType.FIND_IDENTICAL_WORD]: {
    ai: aiGenerators.generateFindTheDuplicateInRowFromAI,
    offline: offlineGenerators.generateOfflineFindTheDuplicateInRow,
  },
  [ActivityType.LETTER_GRID_TEST]: {
    ai: aiGenerators.generateLetterGridTestFromAI,
    offline: offlineGenerators.generateOfflineLetterGridTest,
  },
  [ActivityType.TARGET_SEARCH]: {
    ai: aiGenerators.generateTargetSearchFromAI,
    offline: offlineGenerators.generateOfflineTargetSearch,
  },
  [ActivityType.THEMATIC_ODD_ONE_OUT]: {
    ai: aiGenerators.generateThematicOddOneOutFromAI,
    offline: offlineGenerators.generateOfflinePremiumThematicOddOneOut,
  },
  [ActivityType.VISUAL_INTERPRETATION]: {
    ai: aiGenerators.generateVisualInterpretationFromAI,
    offline: offlineGenerators.generateOfflineVisualInterpretation,
  
    defaultOptions: { difficulty: 'Orta', worksheetCount: 1 }
  },
  [ActivityType.BRAIN_TEASERS]: {
    ai: aiGenerators.generateBrainTeasersFromAI,
    offline: offlineGenerators.generateOfflineBrainTeasers,
    defaultOptions: {
      difficulty: 'Orta',
      worksheetCount: 1,
      itemCount: 8,
      topic: 'mixed',
      hintLevel: 'medium',
    },
  },

  // 4. HİKAYE & SÖZEL MANTIK
  [ActivityType.STORY_COMPREHENSION]: {
    ai: aiGenerators.generateStoryComprehensionFromAI,
    offline: offlineGenerators.generateOfflineStoryComprehension,
  
    defaultOptions: { difficulty: 'Orta', worksheetCount: 1, topic: '', genre: 'Macera', tone: 'Eğlenceli', include5N1K: true, focusVocabulary: true, includeCreativeTask: true, showAnswerKey: false }
  },
  [ActivityType.STORY_ANALYSIS]: {
    ai: aiGenerators.generateStoryAnalysisFromAI,
    offline: async (opts) => {
      const results = await offlineGenerators.generateOfflineStoryAnalysis(opts);
      return results[0];
    },
  
    defaultOptions: { difficulty: 'Orta', worksheetCount: 1 }
  },
  [ActivityType.STORY_CREATION_PROMPT]: {
    ai: aiGenerators.generateStoryCreationPromptFromAI,
    offline: offlineGenerators.generateOfflineStoryCreationPrompt,
  },
  [ActivityType.WORDS_IN_STORY]: {
    ai: aiGenerators.generateWordsInStoryFromAI,
    offline: offlineGenerators.generateOfflineWordsInStory,
  },
  [ActivityType.STORY_SEQUENCING]: {
    ai: aiGenerators.generateStorySequencingFromAI,
    offline: offlineGenerators.generateOfflineStorySequencing,
  
    defaultOptions: { difficulty: 'Orta', worksheetCount: 1 }
  },
  [ActivityType.PROVERB_SAYING_SORT]: {
    ai: aiGenerators.generateProverbSayingSortFromAI,
    offline: offlineGenerators.generateOfflineProverbSayingSort,
  },
  [ActivityType.PROVERB_WORD_CHAIN]: {
    ai: aiGenerators.generateProverbWordChainFromAI,
    offline: offlineGenerators.generateOfflineProverbWordChain,
  },
  [ActivityType.PROVERB_FILL_IN_THE_BLANK]: {
    ai: aiGenerators.generateProverbFillInTheBlankFromAI,
    offline: offlineGenerators.generateOfflineProverbFillInTheBlank,
  },
  [ActivityType.PROVERB_SEARCH]: {
    ai: aiGenerators.generateProverbSearchFromAI,
    offline: offlineGenerators.generateOfflineProverbSearch,
  },
  [ActivityType.PROVERB_SENTENCE_FINDER]: {
    ai: aiGenerators.generateProverbSentenceFinderFromAI,
    offline: offlineGenerators.generateOfflineProverbSentenceFinder,
  },
  [ActivityType.FAMILY_TREE_MATRIX]: {
    ai: aiGenerators.generateFamilyTreeMatrixFromAI,
    offline: offlineGenerators.generateOfflineFamilyTreeMatrix,
  
    defaultOptions: {
      difficulty: 'Orta',
      worksheetCount: 1,
      familySize: 'nuclear',
      clueComplexity: 'direct',
      emptyNodesCount: 2,
    }
  },

  // 5. BOŞ / TANIMSIZ AKTİVİTELER (Placeholder)
  // Bu aktivitelerin henüz spesifik bir generator fonksiyonu olmayabilir.
  [ActivityType.OCR_CONTENT]: {
    ai: withAI(ActivityType.OCR_CONTENT),
    offline: withOffline(ActivityType.OCR_CONTENT),
  },
  [ActivityType.ASSESSMENT_REPORT]: {
    ai: withAI(ActivityType.ASSESSMENT_REPORT),
    offline: withOffline(ActivityType.ASSESSMENT_REPORT),
  },
  [ActivityType.BOX_MATH]: {
    ai: aiGenerators.generateBoxMathFromAI,
    offline: offlineGenerators.generateOfflineBoxMath,
    defaultOptions: {
      difficulty: 'Orta',
      worksheetCount: 1,
      itemCount: 12,
      variant: 'reverse',
      fontSizePreference: 'medium',
    },
  },
  [ActivityType.QUEUE_ORDERING]: {
    ai: aiGenerators.generateQueueOrderingFromAI,
    offline: offlineGenerators.generateOfflineQueueOrdering,
    defaultOptions: {
      difficulty: 'Orta',
      worksheetCount: 1,
      itemCount: 1,
      queueOrdering: {
        locationType: 'school',
        theme: 'indigo',
        problemCount: 4,
        minQueueSize: 5,
        maxQueueSize: 10,
        showScenario: true,
        showVisualClues: true,
        showPositionNumbers: true,
        iconStyle: 'emoji',
      },
    },
  },
  [ActivityType.INFOGRAPHIC_SHORT_ANSWER]: {
    ai: aiGenerators.generateShortAnswerFromAI,
    offline: offlineGenerators.generateOfflineShortAnswer,
    defaultOptions: {
      difficulty: 'Orta',
      worksheetCount: 1,
      topic: 'Genel Kültür',
      itemCount: 8,
      fontSize: 'medium',
      lineStyle: 'single',
      answerLineCount: 3,
      includeHints: true,
      includePoints: true,
      customParams: {
        topic: 'Genel Kültür',
        columns: '2',
        includeHints: true,
        includePoints: true,
        includeSelfEval: true,
      },
    },
  },
  [ActivityType.INFOGRAPHIC_CONCEPT_MAP]: {
    ai: withAI(ActivityType.INFOGRAPHIC_CONCEPT_MAP),
    offline: offlineGenerators.generateOfflineKavramHaritasi,
    defaultOptions: {
      difficulty: 'Orta',
      itemCount: 6,
      customParams: {
        topic: 'Güneş Sistemi',
        layoutStyle: 'dyslexic-high-contrast',
        workMode: 'guided',
        includeWordBank: true,
        includeSummaryBox: true,
        includeSelfEval: true,
        showAnswerKey: false,
      },
    },
  },
  [ActivityType.INFOGRAPHIC_5W1H_BOARD]: {
    ai: offlineGenerators.generateOfflineInfographic5W1HBoard,
    offline: offlineGenerators.generateOfflineInfographic5W1HBoard,
    defaultOptions: {
      difficulty: 'Orta',
      customParams: {
        presetTopic: 'kayip-pusula',
        workMode: 'guided',
        layoutStyle: 'dyslexic-high-contrast',
        includeStoryBox: true,
        includeHintQuestions: true,
        includeSummaryBox: true,
        includeSelfEval: true,
      },
    },
  },
  [ActivityType.SINAV]: {
    ai: aiGenerators.generateSinavFromAI,
    offline: offlineGenerators.generateOfflineSinav,
  },
  [ActivityType.MAT_SINAV]: {
    ai: aiGenerators.generateMatSinavFromAI,
    offline: offlineGenerators.generateOfflineMatSinav,
  },
  [ActivityType.MAT_PROBLEM]: {
    ai: aiGenerators.generateMatProblemFromAI,
    offline: async (options: GeneratorOptions) => generateOfflineMatProblemSeti(options as unknown as MatProblemAyarlari),
  },
  [ActivityType.REAL_LIFE_MATH_PROBLEMS]: {
    ai: aiGenerators.generateRealLifeMathProblemsFromAI,
    offline: offlineGenerators.generateOfflineRealLifeMath,
    defaultOptions: {
      difficulty: 'Orta',
      worksheetCount: 1,
      itemCount: 5,
      topic: 'gunluk_hayat',
      customParams: {
        topic: 'gunluk_hayat',
        showSteps: true,
        includeHints: true,
        includeSelfEval: true,
        showAnswerKey: false,
      },
    },
  },
  [ActivityType.ATTENTION_DEVELOPMENT]: {
    ai: withAI(ActivityType.ATTENTION_DEVELOPMENT),
    offline: offlineGenerators.generateOfflinePremiumAttentionDevelopment,
  },
  [ActivityType.ATTENTION_FOCUS]: {
    ai: withAI(ActivityType.ATTENTION_FOCUS),
    offline: offlineGenerators.generateOfflinePremiumAttentionFocus,
  },
  [ActivityType.ANAGRAM]: {
    ai: withAI(ActivityType.ANAGRAM),
    offline: offlineGenerators.generateOfflinePremiumAnagram,
  },
  [ActivityType.CROSSWORD]: {
    ai: withAI(ActivityType.CROSSWORD),
    offline: offlineGenerators.generateOfflinePremiumCrossword,
  },
  [ActivityType.ODD_ONE_OUT]: {
    ai: withAI(ActivityType.ODD_ONE_OUT),
    offline: offlineGenerators.generateOfflinePremiumOddOneOut,
  },
  [ActivityType.CONCEPT_MATCH]: {
    ai: withAI(ActivityType.CONCEPT_MATCH),
    offline: offlineGenerators.generateOfflinePremiumConceptMatch,
  },
  [ActivityType.ESTIMATION]: {
    ai: aiGenerators.generateEstimationFromAI,
    offline: offlineGenerators.generateOfflinePremiumEstimation,
  },
  [ActivityType.SPATIAL_GRID]: {
    ai: aiGenerators.generateSpatialGridFromAI,
    offline: offlineGenerators.generateOfflinePremiumSpatialGrid,
  },
  [ActivityType.DOT_PAINTING]: {
    ai: withAI(ActivityType.DOT_PAINTING),
    offline: offlineGenerators.generateOfflinePremiumDotPainting,
  },
  [ActivityType.SHAPE_SUDOKU]: {
    ai: aiGenerators.generateShapeSudokuFromAI,
    offline: offlineGenerators.generateOfflinePremiumShapeSudoku,
  },


  [ActivityType.HARF_BAGLAMA]: {
    ai: generateHARF_BAGLAMAFromAI,
    offline: generateOfflineHARF_BAGLAMA,
    defaultOptions: {
      difficulty: 'Orta',
      worksheetCount: 1,
      itemCount: 10,
      activityMode: 'standard',
    },
  },
  [ActivityType.LETTER_CONNECT]: {
    ai: generateLETTER_CONNECTFromAI,
    offline: generateOfflineLETTER_CONNECT,
    defaultOptions: {
      difficulty: 'Orta',
      worksheetCount: 1,
      itemCount: 10,
      activityMode: 'standard',
    },
  },

  // 6. DİĞER & EKSİKSİZ YAPILANDIRILMIŞ AKTİVİTELER
  [ActivityType.WORKBOOK]: { ai: withAI(ActivityType.WORKBOOK), offline: withOffline(ActivityType.WORKBOOK) },
  [ActivityType.SHORT_ANSWER]: { ai: aiGenerators.generateShortAnswerFromAI, offline: offlineGenerators.generateOfflineShortAnswer },
  [ActivityType.PREMIUM_STUDIO]: { ai: withAI(ActivityType.PREMIUM_STUDIO), offline: withOffline(ActivityType.PREMIUM_STUDIO) },
  [ActivityType.SUPER_STUDIO]: { ai: withAI(ActivityType.SUPER_STUDIO), offline: withOffline(ActivityType.SUPER_STUDIO) },
  [ActivityType.ACTIVITY_STUDIO]: { ai: withAI(ActivityType.ACTIVITY_STUDIO), offline: withOffline(ActivityType.ACTIVITY_STUDIO) },
  [ActivityType.KELIME_CUMLE]: { ai: withAI(ActivityType.KELIME_CUMLE), offline: withOffline(ActivityType.KELIME_CUMLE) },
  [ActivityType.CURRICULUM]: { ai: withAI(ActivityType.CURRICULUM), offline: withOffline(ActivityType.CURRICULUM) },
  [ActivityType.FASCICLE]: { ai: withAI(ActivityType.FASCICLE), offline: withOffline(ActivityType.FASCICLE) },
  [ActivityType.MATH_GEOMETRY]: { ai: withAI(ActivityType.MATH_GEOMETRY), offline: withOffline(ActivityType.MATH_GEOMETRY) },
  [ActivityType.GRAMMAR_EXERCISE]: { ai: withAI(ActivityType.GRAMMAR_EXERCISE), offline: withOffline(ActivityType.GRAMMAR_EXERCISE) },
  [ActivityType.VOCABULARY_BUILDING]: { ai: withAI(ActivityType.VOCABULARY_BUILDING), offline: withOffline(ActivityType.VOCABULARY_BUILDING) },
  [ActivityType.LOGIC_PUZZLE]: { ai: withAI(ActivityType.LOGIC_PUZZLE), offline: withOffline(ActivityType.LOGIC_PUZZLE) },
  [ActivityType.PATTERN_RECOGNITION]: { ai: withAI(ActivityType.PATTERN_RECOGNITION), offline: withOffline(ActivityType.PATTERN_RECOGNITION) },
  [ActivityType.VISUAL_PERCEPTION]: { ai: withAI(ActivityType.VISUAL_PERCEPTION), offline: withOffline(ActivityType.VISUAL_PERCEPTION) },
  [ActivityType.DYSLEXIA_SYLLABLE_BREAK]: { ai: withAI(ActivityType.DYSLEXIA_SYLLABLE_BREAK), offline: withOffline(ActivityType.DYSLEXIA_SYLLABLE_BREAK) },
  [ActivityType.DYSLEXIA_WORD_RECOGNITION]: { ai: withAI(ActivityType.DYSLEXIA_WORD_RECOGNITION), offline: withOffline(ActivityType.DYSLEXIA_WORD_RECOGNITION) },
  [ActivityType.DYSLEXIA_SUPPORT]: { ai: withAI(ActivityType.DYSLEXIA_SUPPORT), offline: withOffline(ActivityType.DYSLEXIA_SUPPORT) },
  [ActivityType.ANAGRAM_PUZZLE]: { ai: withAI(ActivityType.ANAGRAM_PUZZLE), offline: withOffline(ActivityType.ANAGRAM_PUZZLE) },
  [ActivityType.DYSCALCULIA_NUMBER_SENSE]: { ai: withAI(ActivityType.DYSCALCULIA_NUMBER_SENSE), offline: withOffline(ActivityType.DYSCALCULIA_NUMBER_SENSE) },
  [ActivityType.DYSCALCULIA_MAGNITUDE_COMPARISON]: { ai: withAI(ActivityType.DYSCALCULIA_MAGNITUDE_COMPARISON), offline: withOffline(ActivityType.DYSCALCULIA_MAGNITUDE_COMPARISON) },
  [ActivityType.MEMORY_GAME]: { ai: withAI(ActivityType.MEMORY_GAME), offline: withOffline(ActivityType.MEMORY_GAME) },
  [ActivityType.QUICK_RECALL]: { ai: withAI(ActivityType.QUICK_RECALL), offline: withOffline(ActivityType.QUICK_RECALL) },
  [ActivityType.MATH_ALGEBRA]: { ai: withAI(ActivityType.MATH_ALGEBRA), offline: withOffline(ActivityType.MATH_ALGEBRA) },
  [ActivityType.TEXT_ANALYSIS]: { ai: withAI(ActivityType.TEXT_ANALYSIS), offline: withOffline(ActivityType.TEXT_ANALYSIS) },
  [ActivityType.SCIENCE_EXPERIMENT]: { ai: withAI(ActivityType.SCIENCE_EXPERIMENT), offline: withOffline(ActivityType.SCIENCE_EXPERIMENT) },
  [ActivityType.LOGIC_REASONING]: { ai: withAI(ActivityType.LOGIC_REASONING), offline: withOffline(ActivityType.LOGIC_REASONING) },
  [ActivityType.SPELLING_PRACTICE]: { ai: withAI(ActivityType.SPELLING_PRACTICE), offline: withOffline(ActivityType.SPELLING_PRACTICE) },
  [ActivityType.WRITING_PROMPT]: { ai: withAI(ActivityType.WRITING_PROMPT), offline: withOffline(ActivityType.WRITING_PROMPT) },
  [ActivityType.DIAGNOSTIC_TEST]: { ai: withAI(ActivityType.DIAGNOSTIC_TEST), offline: withOffline(ActivityType.DIAGNOSTIC_TEST) },
  [ActivityType.SKILL_ASSESSMENT]: { ai: withAI(ActivityType.SKILL_ASSESSMENT), offline: withOffline(ActivityType.SKILL_ASSESSMENT) },
  [ActivityType.PROGRESS_MONITORING]: { ai: withAI(ActivityType.PROGRESS_MONITORING), offline: withOffline(ActivityType.PROGRESS_MONITORING) },
  [ActivityType.SELF_ASSESSMENT]: { ai: withAI(ActivityType.SELF_ASSESSMENT), offline: withOffline(ActivityType.SELF_ASSESSMENT) },
  [ActivityType.CREATIVE_WRITING]: { ai: withAI(ActivityType.CREATIVE_WRITING), offline: withOffline(ActivityType.CREATIVE_WRITING) },
  [ActivityType.STORY_STARTER]: { ai: withAI(ActivityType.STORY_STARTER), offline: withOffline(ActivityType.STORY_STARTER) },
  [ActivityType.DRAWING_EXERCISE]: { ai: withAI(ActivityType.DRAWING_EXERCISE), offline: withOffline(ActivityType.DRAWING_EXERCISE) },
  [ActivityType.COLLAGE_ACTIVITY]: { ai: withAI(ActivityType.COLLAGE_ACTIVITY), offline: withOffline(ActivityType.COLLAGE_ACTIVITY) },
  [ActivityType.REFLECTION_PROMPT]: { ai: withAI(ActivityType.REFLECTION_PROMPT), offline: withOffline(ActivityType.REFLECTION_PROMPT) },
  [ActivityType.OBSERVATION_TASK]: { ai: withAI(ActivityType.OBSERVATION_TASK), offline: withOffline(ActivityType.OBSERVATION_TASK) },
  [ActivityType.HISTORY_TIMELINE]: { ai: withAI(ActivityType.HISTORY_TIMELINE), offline: withOffline(ActivityType.HISTORY_TIMELINE) },
  [ActivityType.MAP_READING]: { ai: withAI(ActivityType.MAP_READING), offline: withOffline(ActivityType.MAP_READING) },
  [ActivityType.GOAL_SETTING]: { ai: withAI(ActivityType.GOAL_SETTING), offline: withOffline(ActivityType.GOAL_SETTING) },
  [ActivityType.SARI_KITAP_STUDIO]: {
    ai: withAI(ActivityType.SARI_KITAP_STUDIO),
    offline: offlineGenerators.generateOfflineSariKitapStudio,
    defaultOptions: {
      difficulty: 'Orta',
      customParams: {
        moduleType: 'pencere',
        textTheme: 'okul',
        wordCount: 10,
        showGuides: true,
        includeSelfEval: true,
      },
    },
  },

  // AUTONOM_REGISTRY_START
  // AUTONOM_REGISTRY_END
};


export { applySinglePageBudget, SINGLE_PAGE_ITEM_BUDGET } from './singlePageBudget';
