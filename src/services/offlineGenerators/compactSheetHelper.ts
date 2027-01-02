import { GeneratorOptions, SingleWorksheetData } from '../../types';

export const resolveCompactCount = (options: GeneratorOptions, fallback = 6): number => {
  const raw = options.itemCount ?? (options.customParams as Record<string, unknown> | undefined)?.itemCount;
  if (raw !== undefined && raw !== null && raw !== '') {
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed > 0) {
      return Math.min(Math.max(Math.round(parsed), 1), 20);
    }
  }
  const diff = String(options.difficulty || '').trim().toLowerCase();
  if (diff === 'kolay' || diff === 'başlangıç' || diff === 'baslangic') return 4;
  if (diff === 'zor' || diff === 'uzman') return 8;
  return fallback;
};

export const resolveEffectiveDifficulty = (options: GeneratorOptions): string => {
  if (options.difficulty) {
    const d = String(options.difficulty).trim();
    if (d.toLowerCase() === 'başlangıç' || d.toLowerCase() === 'baslangic') return 'Kolay';
    if (d.toLowerCase() === 'uzman') return 'Zor';
    return d;
  }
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
