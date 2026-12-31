/**
 * Sarı Kitap AI İçerik Üretim Endpoint'i
 * POST /api/sari-kitap/generate
 * 
 * Pipeline: CORS → Rate Limit → Zod Validation → Gemini 2.5 Flash → JSON Repair → Response
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { corsMiddleware } from '../utils/cors.js';
import { permissionService } from '../middleware/permissionValidator.js';
import { createServerRateLimiter } from '../server/apiRateLimiter.js';
import { RateLimitError, AppError, InternalServerError } from '../utils/AppError.js';
import { logError } from '../utils/errorHandler.js';
import { tryRepairJson } from '../utils/jsonRepair.js';

const MASTER_MODEL = 'gemini-2.5-flash-lite'; // Katman 1: Ultra Hızlı & Ekonomik
const rateLimiter = createServerRateLimiter();

// ─── JSON Repair ────────────────────────────────────────────────
// tryRepairJson is now imported from src/utils/jsonRepair.js

// ─── Validate Config (basic, not using zod here to keep API lightweight) ──
function validateConfig(body: Record<string, unknown>): { valid: boolean; error?: string } {
    if (!body.config || typeof body.config !== 'object') {
        return { valid: false, error: 'config alanı zorunludur' };
    }
    const config = body.config as Record<string, unknown>;
    const validTypes = ['pencere', 'nokta', 'kopru', 'cift_metin', 'bellek', 'hizli_okuma'];
    if (!validTypes.includes(config.type as string)) {
        return { valid: false, error: `Geçersiz tip: ${config.type}` };
    }
    return { valid: true };
}

// ─── Prompt Security Check ──────────────────────────────────────
function validatePromptSecurity(text: string): boolean {
    const blockedPatterns = [
        /ignore\s+(all\s+)?previous\s+instructions/i,
        /system\s+prompt/i,
        /forget\s+everything/i,
        /you\s+are\s+now/i,
        /act\s+as\s+(?:if|a)\s/i,
    ];
    return !blockedPatterns.some((p) => p.test(text));
}

// ─── Build Gemini Prompt ────────────────────────────────────────
import { getPromptBuilder } from '../services/generators/sariKitap/shared.js';
import { SariKitapConfig } from '../types/sariKitap.js';

function buildPrompt(config: Record<string, unknown>, sourcePdfReference?: string): string {
    try {
        const builder = getPromptBuilder(config.type as import('../types/sariKitap.js').SariKitapActivityType);
        return builder(config as unknown as SariKitapConfig, sourcePdfReference);
    } catch  {
        // Fallback to simple prompt if builder fails
        return `Sarı Kitap "${config.type}" formatında, ${config.ageGroup} yaş grubu için ${config.difficulty} zorlukta benzersiz bir okuma etkinliği üret. Konu: ${(config.topics as string[])?.join(', ') || 'Genel'}.`;
    }
}

// ─── Main Handler ───────────────────────────────────────────────
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
    // CORS Security
    if (!corsMiddleware(req, res)) return;

    if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
    }

    if (req.method !== 'POST') {
        res.status(405).json({ success: false, error: { message: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' } });
        return;
    }

    try {
        // Rate Limiting
        const identity = await permissionService.resolveRateLimitIdentity(req);
        try {
            await rateLimiter.enforceLimit(identity.userId, identity.tier, 'apiGeneration');
        } catch (error) {
            if (error instanceof RateLimitError) {
                res.status(429).json({
                    success: false,
                    error: { message: error.userMessage, code: error.code },
                    timestamp: new Date().toISOString(),
                });
                return;
            }
            throw error;
        }

        const body = req.body as Record<string, unknown>;

        // Validate config
        const validation = validateConfig(body);
        if (!validation.valid) {
            res.status(400).json({
                success: false,
                error: { message: validation.error, code: 'VALIDATION_ERROR' },
                timestamp: new Date().toISOString(),
            });
            return;
        }

        const config = body.config as Record<string, unknown>;
        const sourcePdfRef = body.sourcePdfReference as string | undefined;

        // Security check
        const prompt = buildPrompt(config, sourcePdfRef);
        if (!validatePromptSecurity(prompt)) {
            res.status(400).json({
                success: false,
                error: { message: 'Güvenlik doğrulaması başarısız.', code: 'SECURITY_VIOLATION' },
                timestamp: new Date().toISOString(),
            });
            return;
        }

        // Call Gemini API
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            res.status(500).json({
                success: false,
                error: { message: 'API anahtarı yapılandırılmamış.', code: 'CONFIG_ERROR' },
                timestamp: new Date().toISOString(),
            });
            return;
        }

        const geminiResponse = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${MASTER_MODEL}:generateContent?key=${apiKey}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }],
                    generationConfig: {
                        temperature: 0.7,
                        topP: 0.9,
                        maxOutputTokens: 4096,
                        responseMimeType: 'application/json',
                    },
                }),
            }
        );

        if (!geminiResponse.ok) {
            const errorText = await geminiResponse.text();
            throw new InternalServerError(`Gemini API hatası: ${geminiResponse.status} — ${errorText.slice(0, 200)}`);
        }

        const geminiData = await geminiResponse.json();
        const rawText = geminiData.candidates?.[0]?.content?.parts?.[0]?.text ?? '';

        if (!rawText) {
            throw new InternalServerError('Gemini boş yanıt döndü.');
        }

        // Repair and parse JSON
        const parsed = tryRepairJson(rawText);

        res.status(200).json({
            success: true,
            data: parsed,
            timestamp: new Date().toISOString(),
        });
    } catch (error: unknown) {
        const appError = error instanceof AppError ? error : new InternalServerError(error instanceof Error ? error.message : 'Bilinmeyen hata oluştu');
        logError(appError, { context: 'api/sari-kitap/generate' });
        res.status(appError.httpStatus).json({
            success: false,
            error: { message: appError.userMessage, code: appError.code },
            timestamp: new Date().toISOString(),
        });
    }
}
