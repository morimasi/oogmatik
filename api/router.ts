import type { VercelRequest, VercelResponse } from '@vercel/node';
import aiGenerateImage from '../src/api-handlers/ai-generate-image.js';
import nlpAnalyze from '../src/api-handlers/nlp-analyze.js';
import ocrGenerateVariations from '../src/api-handlers/ocr-generate-variations.js';
import sariKitapGenerate from '../src/api-handlers/sari-kitap-generate.js';
import visionStudioAnalyze from '../src/api-handlers/vision-studio-analyze.js';

export const maxDuration = 60;

type Handler = (req: VercelRequest, res: VercelResponse) => unknown;

const ROUTES: Record<string, Handler> = {
  'ai-generate-image': aiGenerateImage,
  'nlp-analyze': nlpAnalyze,
  'ocr-generate-variations': ocrGenerateVariations,
  'sari-kitap-generate': sariKitapGenerate,
  'vision-studio-analyze': visionStudioAnalyze,
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const rawRoute = req.query?.route;
  const routeKey = Array.isArray(rawRoute) ? rawRoute[0] : rawRoute;

  const targetHandler = routeKey ? ROUTES[routeKey] : undefined;
  if (!targetHandler) {
    return res.status(404).json({
      success: false,
      error: { message: 'İstenen API rotası bulunamadı.', code: 'NOT_FOUND' },
      timestamp: new Date().toISOString(),
    });
  }

  return targetHandler(req, res);
}
