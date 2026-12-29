export interface StyleSettings {
    fontSize: number | string;
    scale: number;
    borderColor: string;
    borderWidth: number;
    margin: number;
    columns: number;
    gap: number;
    orientation: 'portrait' | 'landscape';
    themeBorder: 'none' | 'simple' | 'math' | 'verbal' | 'stars' | 'geo';
    contentAlign: 'left' | 'center' | 'right' | 'justify';
    fontWeight: 'normal' | 'bold';
    fontStyle: 'normal' | 'italic';
    visualStyle: 'card' | 'minimal';
    showMascot: boolean;
    showStudentInfo: boolean;
    showTitle: boolean;
    showInstruction: boolean;
    showImage: boolean;
    showFooter: boolean;
    showAnswers: boolean;
    showClues: boolean;
    footerText: string;
    smartPagination: boolean;
    fontFamily: string;
    lineHeight: number;
    letterSpacing: number;
    wordSpacing: number;
    paragraphSpacing: number;
    compact?: boolean;
    title?: string;
    paperTexture?: 'none' | 'ruled' | 'grid' | 'dotted' | 'parchment' | 'sepia' | 'saman';
    gutter?: number;
    contentScale?: number;
    includeClinicalNotes?: boolean;
    /** Cevap anahtarı görünümü: kapalı / düzenleme üstünde rozet / ayrı sayfa. */
    answerKeyMode?: 'off' | 'overlay' | 'appendix';
    /** Kağıt ekonomisi: tek sayfa veya yaprak başına iki sayfa (N-up). */
    printLayout?: 'single' | 'nup2';
    /** Baskıda kesme/katlama çizgileri. */
    cutLines?: boolean;
    /** Güvenli kenar boşluğu alt sınırı (mm) — baskı taşmasını önler. */
    safeMarginMm?: number;
}

export interface BaseActivityData {
    title: string;
    instruction: string;
    targetSkills?: string[];
    imagePrompt?: string;
    imageBase64?: string;
    targetedErrors?: string[];
    pedagogicalNote?: string;
    showAnswerKey?: boolean;
    includeSelfEval?: boolean;
}

export type CognitiveDomain =
    | 'visual_spatial_memory'
    | 'processing_speed'
    | 'selective_attention'
    | 'phonological_loop'
    | 'logical_reasoning'
    | 'visual_search'
    | 'working_memory'
    | 'planning'
    | 'auditory_processing'
    | 'visual_motor_integration'
    | 'verbal_comprehension';

export type ShapeType =
    | 'circle'
    | 'square'
    | 'triangle'
    | 'hexagon'
    | 'star'
    | 'diamond'
    | 'pentagon'
    | 'octagon';

export type VisualMathType = 'ten-frame' | 'dice' | 'blocks' | 'objects' | 'number-bond' | 'mixed';

export type Difficulty = 'Kolay' | 'Orta' | 'Zor';
