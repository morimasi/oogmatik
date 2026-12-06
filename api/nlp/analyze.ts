import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { evaluateTurkishReadability, syllabifyTurkishWord } from '../../src/utils/turkishReadability';

const AnalyzeRequestSchema = z.object({
  text: z.string().min(1).max(10000),
  targetGrade: z.number().int().min(1).max(12).optional().default(4),
});

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      error: { message: 'Yalnızca POST isteği desteklenir.', code: 'METHOD_NOT_ALLOWED' },
      timestamp: new Date().toISOString(),
    });
  }

  const parsed = AnalyzeRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: { message: 'Geçersiz metin veya sınıf seviyesi.', code: 'VALIDATION_FAILED' },
      timestamp: new Date().toISOString(),
    });
  }

  const { text, targetGrade } = parsed.data;
  const readability = evaluateTurkishReadability(text, targetGrade);
  const sampleSyllables = text
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 20)
    .map((word) => ({ word, syllables: syllabifyTurkishWord(word) }));

  return res.status(200).json({
    success: true,
    data: {
      readability,
      sampleSyllables,
    },
    timestamp: new Date().toISOString(),
  });
}
