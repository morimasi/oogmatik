import { BaseActivityData, ShapeType } from './common';

// GeneratorOptions core.ts'den taşındı.

export interface SearchFieldItem {
    id: string;
    type: ShapeType;
    color: string;
    rotation: number;
    size: number;
    x: number; // 0-100 arası koordinat
    y: number; // 0-100 arası koordinat
}

export interface ShapeCountingData extends BaseActivityData {
    settings?: {
        difficulty: 'beginner' | 'intermediate' | 'expert' | 'clinical';
        layout: 'single' | 'grid_2x1' | 'grid_2x2';
        targetShape: ShapeType;
        overlapping: boolean; // Şekillerin iç içe geçme durumu
        isProfessionalMode: boolean;
        showClinicalNotes?: boolean;
    };
    sections: {
        searchField: SearchFieldItem[];
        correctCount: number;
        title: string;
        clinicalMeta?: {
            figureGroundComplexity: number;
            overlappingRatio: number;
        };
    }[];
}

export interface FindTheDifferenceData extends BaseActivityData {
    settings?: {
        difficulty: 'beginner' | 'intermediate' | 'expert' | 'clinical';
        layout: 'side_by_side' | 'stacked' | 'grid_2x2' | 'compact';
        itemType: 'visual' | 'char' | 'number' | 'word' | 'abstract' | 'mixed';
        differenceType: 'visual' | 'character' | 'morphological' | 'symbolic' | 'numeric' | 'semantic' | 'mirror';
        isProfessionalMode: boolean;
        showClinicalNotes?: boolean;
        puzzleCount?: number;
        gridSize?: number;
        differenceCount?: number;
        aestheticMode?: 'standard' | 'premium' | 'glassmorphism' | 'ultra-compact';
    };
    puzzles: {
        gridA: unknown[][];
        gridB: unknown[][];
        diffCount: number;
        title: string;
        clinicalMeta?: {
            discriminationFactor?: number;
            targetCognitiveSkill?: string;
            perceptualLoad?: number;
            errorType?: string;
            isMirrored?: boolean;
        };
    }[];
    // Legacy support
    gridA?: unknown[][];
    gridB?: unknown[][];
    diffCount?: number;
    rows?: unknown[];
}

export interface WordComparisonData extends BaseActivityData {
    groups: {
        target: string;
        options: string[];
        answer: string;
    }[];
}

export interface ShapeMatchingData extends BaseActivityData {
    leftColumn: { id: string; shapes: ShapeType[] }[];
    rightColumn: { id: string; shapes: ShapeType[] }[];
}

export interface FindIdenticalWordData extends BaseActivityData {
    groups: {
        words: string[];
        distractors: string[];
    }[];
}

export interface VisualOddOneOutItem {
    svg?: string; // Inline SVG content for clinical precision
    svgPaths?: { d: string; fill?: string; stroke?: string }[];
    imagePrompt?: string;
    label?: string;
    rotation?: number;
    scale?: number;
    isMirrored?: boolean;
    segments?: boolean[];
    clinicalMeta?: {
        isModified?: boolean;
        modifiedPart?: string;
        strokeDifference?: number;
        detailComplexity?: number; // 0-1
    };
}

export interface VisualOddOneOutData extends BaseActivityData {
    settings?: {
        difficulty: 'beginner' | 'intermediate' | 'expert' | 'clinical';
        layout: 'single' | 'grid_compact' | 'ultra_dense' | 'ultra_full' | 'protocol';
        itemType: 'svg' | 'text' | 'image' | 'character' | 'emoji' | 'mixed' | 'abstract';
        subType?: 'character_discrimination' | 'symbolic_logic' | 'object_recognition' | 'foveal_scan';
        isProfessionalMode: boolean;
        showClinicalNotes?: boolean;
        puzzleCount?: number;
        rowCount?: number;
        itemsPerRow?: number;
        aestheticMode?: 'standard' | 'premium' | 'glassmorphism' | 'ultra-compact';
        visualStyle?: string;
    };
    puzzles?: {
        rows: {
            items: unknown[];
            oddIndex: number;
            clinicalNote?: string;
        }[];
        title?: string;
        description?: string;
        targetSkill?: string;
    }[];
    rows?: {
        items: VisualOddOneOutItem[];
        correctIndex: number;
        reason?: string;
        clinicalMeta?: {
            discriminationFactor?: number; // 0-1
            isMirrorTask?: boolean;
            targetCognitiveSkill?: string;
            targetedError?: string;
            cognitiveLoad?: number;
        };
    }[];
}

export interface GridDrawingData extends BaseActivityData {
    settings?: {
        difficulty: 'beginner' | 'intermediate' | 'expert' | 'clinical';
        layout: 'side_by_side' | 'stacked' | 'grid_2x2';
        gridType: 'dots' | 'squares' | 'crosses';
        transformMode: 'copy' | 'mirror_v' | 'mirror_h' | 'rotate_90' | 'rotate_180';
        showCoordinates: boolean;
        isProfessionalMode: boolean;
        showClinicalNotes?: boolean;
        puzzleCount?: number;
    };
    gridDim: number;
    drawings: {
        lines: [number, number][][];
        complexityLevel?: string;
        title: string;
        clinicalMeta?: {
            crossingPoints: number;
            angleTypes: string[];
            isSymmetric: boolean;
        };
    }[];
}

export interface SymmetryDrawingData extends BaseActivityData {
    settings?: {
        difficulty: 'beginner' | 'intermediate' | 'expert' | 'clinical';
        axis: 'vertical' | 'horizontal' | 'diagonal' | 'both';
        gridType: 'dots' | 'squares' | 'crosses';
        layout: 'single' | 'grid_2x1' | 'grid_2x2';
        showGhostPoints: boolean;
        showCoordinates: boolean;
        isProfessionalMode: boolean;
        showClinicalNotes?: boolean;
        puzzleCount?: number;
        colorMode?: 'bw' | 'premium' | 'educational';
    };
    gridDim: number;
    drawings: {
        lines: { x1: number; y1: number; x2: number; y2: number; color?: string }[];
        dots: { x: number; y: number; color?: string }[];
        title: string;
        clinicalMeta?: {
            asymmetryIndex: number; // 0-1 range
            complexity: number;
            targetCognitiveSkill: string;
        };
    }[];
}

export interface DirectionalTrackingData extends BaseActivityData {
    settings?: {
        difficulty: 'beginner' | 'intermediate' | 'expert' | 'clinical';
        layout: 'single' | 'grid_2x1' | 'grid_compact';
        rotationEnabled: boolean;
        pathComplexity: number;
        isProfessionalMode: boolean;
        showClinicalNotes?: boolean;
        gridSize?: number;
        contentType?: 'letters' | 'numbers' | 'mixed' | 'words';
        aestheticMode?: 'standard' | 'premium' | 'glassmorphism' | 'uzay' | 'gizli' | 'hazine' | 'ultra-compact';
    };
    puzzles: {
        grid: string[][];
        path: string[];
        steps?: { step: number; count: number; dir?: string; direction?: string }[];
        startPos: { r: number; c: number };
        targetWord: string;
        title: string;
        answerLength?: number;
        cipherAnswer?: string;
        clinicalMeta?: {
            perceptualLoad: number;
            attentionShiftCount: number;
        };
    }[];
}

export interface MapInstructionData extends BaseActivityData {
    instructions: string[];
    cities: {
        id: string;
        name: string;
        x: number;
        y: number;
        region?: string;
        isCoastal?: boolean;
        neighbors?: string[];
        gridCode?: string;
    }[];
    emphasizedRegion?: string;
    questionType?:
    | 'spatial_logic'
    | 'linguistic_geo'
    | 'attribute_search'
    | 'neighbor_path'
    | 'route_planning';
    difficultyLevel?: 1 | 2 | 3 | 4 | 5;
    settings?: {
        showCityNames: boolean;
        markerStyle: 'circle' | 'star' | 'target' | 'dot' | 'none';
        difficulty: string;
        mapType?: 'turkey' | 'world' | 'treasure';
        includeCompass?: boolean;
        useGridSystem?: boolean;
        showRegionLabels?: boolean;
        mapColorMode?: 'renkli' | 'siyahbeyaz' | 'pastel';
        ageGroup?: string;
        profile?: string;
        mapInstructionTypes?: ('spatial_logic' | 'linguistic_geo' | 'attribute_search' | 'neighbor_path' | 'route_planning')[];
    };
    gridConfig?: { rows: number; cols: number };
    pedagogicalNote?: string;
}

export interface SymbolCipherData extends BaseActivityData {
    key: Record<string, string>;
    puzzles: string[];
}

export interface BlockPaintingData extends BaseActivityData {
    grid: number[][];
    colorMap: Record<number, string>;
}

export interface FindDifferentStringData extends BaseActivityData {
    rows: { items: string[] }[];
}

export interface DotPaintingData extends BaseActivityData {
    grid: number[][];
}

export interface AbcConnectVisualData extends BaseActivityData {
    points: { x: number; y: number; label: string }[];
}

export interface CoordinateCipherData extends BaseActivityData {
    grid: string[][];
    coords: { r: number; c: number }[];
}

export interface WordConnectData extends BaseActivityData {
    left: string[];
    right: string[];
}

export interface ProfessionConnectData extends BaseActivityData {
    professions: { name: string; tool: string }[];
}

export interface MatchstickSymmetryData extends BaseActivityData {
    sticks: { x1: number; y1: number; x2: number; y2: number }[];
}

export interface VisualOddOneOutThemedData extends BaseActivityData {
    rows: { items: { imagePrompt: string }[]; correctIndex: number }[];
}

export interface PunctuationColoringData extends BaseActivityData {
    text: string;
    marks: string[];
}

export interface SynonymAntonymColoringData extends BaseActivityData {
    words: { text: string; type: 'synonym' | 'antonym' }[];
}

export interface StarHuntData extends BaseActivityData {
    grid: string[][];
    target: string;
}

export interface AlgorithmStep {
    id: number;
    type: 'start' | 'process' | 'decision' | 'input' | 'output' | 'end' | 'loop' | 'parallel';
    text: string;
    subSteps?: string[];
    hint?: string;
    timeEstimate?: number;
    yesPath?: string;
    noPath?: string;
    cognitiveLoad?: 'low' | 'medium' | 'high';
}

export interface AlgorithmLegendItem {
    type: string;
    label: string;
    color: string;
    shape: string;
}

export interface AlgorithmData extends BaseActivityData {
    challenge: string;
    steps: AlgorithmStep[];
    algorithmType?: 'lineer' | 'dallanmalı' | 'döngüsel' | 'paralel';
    category?: 'günlük_yaşam' | 'matematik' | 'fen' | 'sosyal' | 'teknoloji';
    legendItems?: AlgorithmLegendItem[];
    totalEstimatedTime?: number;
    progressCheckpoints?: string[];
    colorTheme?: 'varsayılan' | 'okyanus' | 'orman' | 'şeker';
    pedagogicalNote?: string;
}

export interface DirectionalCodeReadingData extends BaseActivityData {
    id: string;
    activityType: string;
    settings?: {
        difficulty: 'çok kolay' | 'kolay' | 'orta' | 'zor' | string;
        gridSize: number;
        obstacleDensity: number;
        cipherType: 'arrows' | 'letters' | 'colors' | string;
        puzzleCount?: number;
        codeLength?: number;
        aestheticMode?: 'standard' | 'premium' | 'glassmorphism' | 'ultra-compact';
        compactMode?: boolean;
    };
    content: {
        title: string;
        storyIntro?: string;
        puzzles: {
            id: string;
            title: string;
            grid: {
                x: number;
                y: number;
                type: 'empty' | 'obstacle' | 'start' | 'target' | 'path';
                icon?: string;
            }[][];
            startPos: { x: number; y: number };
            targetPos: { x: number; y: number };
            instructions: {
                step: number;
                count: number;
                direction: 'up' | 'down' | 'left' | 'right' | string;
                label?: string;
                compactLabel?: string;
            }[];
            clinicalMeta?: {
                cognitiveLoad: number;
                planningComplexity: string;
                estimatedTime?: number;
                skillFocus?: string[];
            };
        }[];
        ultraMode?: {
            compactLayout: boolean;
            showGridLines: boolean;
            minimalPadding: boolean;
            densePacking: boolean;
            premiumStyling: boolean;
        };

        visualHints?: {
            startIcon: string;
            targetIcon: string;
            obstacleIcon: string;
            pathColor: string;
            backgroundColor: string;
            gridStyle: string;
        };
    };
}

export interface PatternCell {
    x: number;
    y: number;
    isMissing: boolean; // Eksik (Soru İşareti) olan parça bu mu?
    shapes?: { type: ShapeType; color: string; rotation: number }[]; // Geometrik tipler için (Hücre içinde birden fazla şekil olabilir)
    color?: string; // Sadece color block modunda hücre rengi
    content?: string; // Logic mode modunda veya özel semboller (, sayı, harf)
}

export interface PatternCompletionData extends BaseActivityData {
    settings?: {
        difficulty: 'çok kolay' | 'kolay' | 'orta' | 'zor';
        patternType: 'geometric' | 'color_blocks' | 'logic_sequence';
        gridSize: number;
        compactLayout?: boolean;
        showNumbers?: boolean;
        compact?: boolean;
    };
    content: {
        title: string;
        instruction: string;
        matrix: PatternCell[];
        options: {
            id: string;
            isCorrect: boolean;
            cell: PatternCell;
        }[];
        puzzles?: {
            id: string;
            gridSize: number;
            patternType: string;
            matrix: PatternCell[];
            options: { id: string; isCorrect: boolean; cell: PatternCell }[];
        }[];
    };
}

export interface VisualInterpretationQuestion {
    id: string;
    type: 'true_false' | 'multiple_choice' | 'open_ended' | '5n1k';
    text: string;
    options?: string[];
    answer?: string;
    isTrue?: boolean;
}

export interface VisualInterpretationData extends BaseActivityData {
    settings?: {
        difficulty: 'çok kolay' | 'kolay' | 'orta' | 'zor' | 'uzman';
        topic: string;
        ageGroup: '5-7' | '8-10' | '11-13' | '14+';
        gradeLevel: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
        itemCountVisual: number;
        visualInterpretationStyle: 'true_false' | 'multiple_choice' | 'open_ended' | 'mixed';
        includeDetailQuestions: boolean;
        includeInferentialVisualQuestions: boolean;
        includeCreativeVisualQuestions: boolean;
        visualComplexityLevel: 'simple' | 'medium' | 'complex' | 'ultra';
        includeAnswerKey: boolean;
        includeObservationNotes: boolean;
        generateImage: boolean;
        visualStyle: string;
        compactLayout: boolean;
        useIcons: boolean;
        fontSize: 'small' | 'medium' | 'large';
    };
    content: {
        imagePrompt: string;
        imageBase64?: string;
        altText: string;
    };
    questions: VisualInterpretationQuestion[];
    observationNotesArea?: boolean;
}
