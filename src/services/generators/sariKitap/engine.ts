/**
 * BursaDisleksi Hızlı Okuma AI Engine
 * Gemini 2.5 Flash üzerinden AI içerik üretimi + JSON repair + hece post-processing
 * Sadece AI mod - Benzersiz içerik üretimi
 */
import type { SariKitapConfig, SariKitapGeneratedContent, MemoryPhaseData, HeceRow } from '../../../types/sariKitap';
import { getPromptBuilder } from './shared';
import { metniHecele, metniKelimele } from '../../../utils/heceAyirici';
import { generateWithSchema } from '../../geminiClient';
import { processPencereContent, processNoktaContent, processKopruContent } from '../../offlineGenerators/sariKitap/heceMotoru';

interface GenerateOptions {
    config: SariKitapConfig;
    sourcePdfReference?: string;
}

/**
 * AI ile BursaDisleksi Hızlı Okuma içerik üretimi
 * Pipeline: Prompt build → Gemini Client (Client-Side) → Hece post-processing
 * Sadece AI mod - Her seferinde benzersiz içerik
 */
export async function generateSariKitapContent(
    options: GenerateOptions
): Promise<SariKitapGeneratedContent> {
    const { config, sourcePdfReference } = options;

    // Her seferinde benzersiz üretim için yeni bir seed enjekte et
    const updatedConfig = { 
        ...config, 
        isUnique: true,
        seed: Math.random().toString(36).substring(7) + Date.now().toString() 
    };

    const promptBuilder = getPromptBuilder(updatedConfig.type);
    const prompt = promptBuilder(updatedConfig, sourcePdfReference);

    // Define expected schema for JSON repair and type safety
    const schema = {
        type: 'OBJECT',
        properties: {
                 pedagogicalNote: { type: 'STRING', description: 'Öğretmen için aktivitenin eğitsel amacı ve özel öğrenme güçlüğü olan öğrenciye (Disleksi/DEHB) faydası üzerine pedagojik not' },

            title: { type: 'STRING' },
            rawText: { type: 'STRING' },
            instructions: { type: 'STRING' },
            targetSkills: { type: 'ARRAY', items: { type: 'STRING' } },
            sourceTexts: { type: 'OBJECT' },
            wordBlocks: { type: 'ARRAY', items: { type: 'ARRAY', items: { type: 'STRING' } } },
            memoryData: { type: 'OBJECT' }
        },
        required: ['pedagogicalNote', 'title']
    };

    // Use the robust geminiClient instead of direct fetch
    const aiData = await generateWithSchema(prompt, schema);

    if (!aiData || (!aiData.rawText && !aiData.wordBlocks && !aiData.sourceTexts)) {
        throw new Error('AI yanıtı geçersiz veya boş.');
    }

    // 3. Hece/Kelime post-processing
    const rawText = (aiData.rawText as string) ?? '';
    
    let heceRows: HeceRow[] = [];
    if (config.type === 'pencere') {
        heceRows = processPencereContent(config, rawText);
    } else if (config.type === 'nokta') {
        heceRows = processNoktaContent(config, rawText);
    } else if (config.type === 'kopru') {
        heceRows = processKopruContent(config, rawText);
    } else {
        // Diğer tipler için standart fallback
        const useWordLevel = false;
        heceRows = useWordLevel ? metniKelimele(rawText) : metniHecele(rawText);
    }

    const content: SariKitapGeneratedContent = {
        title: aiData.title ?? 'BursaDisleksi Hızlı Okuma Etkinliği',
        instructions: (aiData.instructions as string) ?? '',
        targetSkills: (aiData.targetSkills as string[] | undefined) ?? [...config.targetSkills],
        rawText,
        heceRows,
        sourceTexts: aiData.sourceTexts as SariKitapGeneratedContent['sourceTexts'],
        wordBlocks: aiData.wordBlocks as string[][] | undefined,
        memoryData: aiData.memoryData as MemoryPhaseData | undefined,
        generatedAt: new Date().toISOString(),
        model: 'gemini-2.5-flash-lite',
    };

    return content;
}
