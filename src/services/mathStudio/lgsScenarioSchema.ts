import { z } from 'zod';

export const lgsScenarioSchema = z.object({
  mebCode: z.string().regex(/^M\.\d+\.\d+\.\d+\.\d+$/),
  difficulty: z.enum(['Temel', 'Orta', 'LGS_Yeni_Nesil']),
  title: z.string().min(5),
  storyText: z.string().min(20),
  questionText: z.string().min(10),
  verifiedAnswer: z.string().min(1),
  hints: z.tuple([z.string().min(5), z.string().min(5), z.string().min(5)]),
  solutionSteps: z.array(z.string().min(3)).min(1),
  rubric: z
    .array(
      z.object({
        stepNumber: z.number().int().positive(),
        description: z.string().min(5),
        points: z.number().positive(),
      })
    )
    .min(1),
  pedagogicalNote: z.string().min(15),
});

export type ValidatedLgsScenario = z.infer<typeof lgsScenarioSchema>;
