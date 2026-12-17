import { GeneratorOptions, SingleWorksheetData } from '../../types';

export const resolveCompactCount = (options: GeneratorOptions, fallback = 6): number => {
  if (options.itemCount) return Math.min(Math.max(Number(options.itemCount), 3), 10);
  if (options.difficulty === 'Kolay') return 4;
  if (options.difficulty === 'Zor') return 8;
  return fallback;
};

export const buildCompactWorksheet = (params: {
  title: string;
  instruction: string;
  pedagogicalNote: string;
  difficulty: string;
  targetSkills: string[];
  blocks: Array<Record<string, unknown>>;
}): SingleWorksheetData[] => [
  {
    title: params.title,
    instruction: params.instruction,
    pedagogicalNote: params.pedagogicalNote,
    difficultyLevel: params.difficulty,
    targetSkills: params.targetSkills,
    printProfile: 'worksheet',
    singlePageFit: true,
    layoutArchitecture: {
      compact: true,
      blocks: params.blocks,
    },
  } as unknown as SingleWorksheetData,
];
