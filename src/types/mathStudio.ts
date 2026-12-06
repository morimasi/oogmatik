export type LgsDifficulty = 'Temel' | 'Orta' | 'LGS_Yeni_Nesil';

export interface RubricStep {
  stepNumber: number;
  description: string;
  points: number;
  expectedExpression?: string;
}

export interface MathProblemScenario {
  id: string;
  seed: string;
  mebCode: string;
  difficulty: LgsDifficulty;
  title: string;
  storyText: string;
  questionText: string;
  questionLatex?: string;
  verifiedAnswer: string;
  answerLatex?: string;
  hints: [string, string, string];
  solutionSteps: string[];
  rubric: RubricStep[];
  pedagogicalNote: string;
  visualSpec?: {
    kind: 'geometry' | 'chart' | 'coordinate' | 'fraction';
    payload: Record<string, unknown>;
  };
}
