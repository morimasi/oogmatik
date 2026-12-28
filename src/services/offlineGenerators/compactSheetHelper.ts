import { GeneratorOptions, SingleWorksheetData } from '../../types';

export const resolveCompactCount = (options: GeneratorOptions, fallback = 6): number => {
  if (options.itemCount) return Math.min(Math.max(Number(options.itemCount), 3), 10);
  if (options.difficulty === 'Kolay') return 4;
  if (options.difficulty === 'Zor') return 8;
  return fallback;
};

export const resolveEffectiveDifficulty = (options: GeneratorOptions): string => {
  if (options.difficulty) return options.difficulty;
  const ageGroup = (options.studentProfile as { ageGroup?: string } | undefined)?.ageGroup;
  if (ageGroup === '5-7') return 'Kolay';
  if (ageGroup === '11-13' || ageGroup === '14+') return 'Zor';
  return 'Orta';
};

export const buildCompactWorksheet = (params: {
  title: string;
  instruction: string;
  pedagogicalNote: string;
  difficulty: string;
  targetSkills: string[];
  blocks: Array<Record<string, unknown>>;
  options?: GeneratorOptions;
}): SingleWorksheetData[] => {
  const sp = params.options?.studentProfile as
    | { ageGroup?: string; learningDisabilityProfile?: string; learningProfile?: string }
    | undefined;
  const profileTag = sp?.learningDisabilityProfile || sp?.learningProfile;
  const profileSuffix = profileTag
    ? ` [Öğrenci Odak: ${profileTag}${sp?.ageGroup ? ` · ${sp.ageGroup} yaş` : ''}]`
    : '';

  return [
    {
      title: params.title,
      instruction: params.instruction,
      pedagogicalNote: `${params.pedagogicalNote}${profileSuffix}`,
      difficultyLevel: params.difficulty,
      targetSkills: params.targetSkills,
      studentProfile: params.options?.studentProfile,
      printProfile: 'worksheet',
      singlePageFit: true,
      layoutArchitecture: {
        compact: true,
        blocks: params.blocks,
      },
    } as unknown as SingleWorksheetData,
  ];
};
