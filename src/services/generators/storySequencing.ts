import { generateCreativeMultimodal } from '../geminiClient';
import { GeneratorOptions } from '../../types/core';
import { AppError } from '../../utils/AppError';

/**
 * Olay Sıralama (Hikaye) Aktivite Üreticisi
 * Mantıksal ve zamansal sıralama becerilerini geliştirir.
 */
export const generateStorySequencingFromAI = async (options: GeneratorOptions): Promise<Record<string, unknown>> => {
  const opts = options as Record<string, unknown>;
  const { difficulty = 'orta', ageGroup = '8-10' } = options;
  const panelCount = Number(opts.panelCount ?? options.itemCount ?? 6);
  const topic = String(options.topic || 'Günlük Yaşam Macerası');
  const showTransitionWords = opts.showTransitionWords !== false;
  const compact = opts.compact !== false;
  const useIcons = opts.useIcons !== false;

  const prompt = `
    Sen bir Özel Eğitim Uzmanısın. Disleksi ve DEHB olan çocuklar için "Olay Sıralama" (Story Sequencing) etkinliği hazırlayacaksın.

    GÖREV:
    1. "${topic}" temasında kısa ve net bir olay örgüsü olan ${panelCount} adımlık zengin bir hikaye kurgula.
    2. Her adımı detaylı betimlemelerle dolu bir cümleyle açıkla. (A4 SAYFASINI DOLDURACAK YOĞUNLUKTA)
    3. Cümleleri KARIŞIK bir sırada sun, ancak doğru sırayı (correctOrder) belirt.

    KURALLAR:
    - Geçiş kelimeleri (Önce, Sonra, Daha Sonra, En Sonunda): ${showTransitionWords ? 'BELİRGİN KULLAN.' : 'Zorunlu değil.'}
    - Tasarım: Sayfa dopdolu görünmeli, kompakt yerleşim: ${compact ? 'Evet' : 'Hayır'}, ikon önerisi: ${useIcons ? 'Evet' : 'Hayır'}.
    - Yaş grubu: ${ageGroup}, Zorluk: ${difficulty}.
    - Çıktı MUTLAKA aşağıdaki JSON formatında olmalı.

    JSON FORMATI:
    {
      "title": "Olayları Sırala: ${topic}",
      "instruction": "Aşağıdaki karışık verilen olayları doğru sıraya koyunuz.",
      "items": [
        { "id": "s1", "text": "Olay cümlesi 1", "correctOrder": 1 },
        { "id": "s2", "text": "Olay cümlesi 2", "correctOrder": 2 }
      ]
    }
  `;

  try {
    const result = await generateCreativeMultimodal({ prompt });
    
    if (!result || !result.items) {
      throw new AppError('AI Olay Sıralama üretilemedi.', 'GENERATION_FAILED', 500);
    }

    return {
      success: true,
      data: result,
      pedagogicalNote: `Olay sıralama (${topic}, ${panelCount} adım, ${difficulty} seviye); zamansal-mantıksal sıralama ve okuduğunu anlama becerisini destekler.`,
      settings: { topic, panelCount, showTransitionWords, compact, useIcons, difficulty, ageGroup },
      metadata: { difficulty, ageGroup, topic, panelCount }
    };
  } catch (error: unknown) {
    throw new AppError('Olay Sıralama üretilirken hata: ' + (error instanceof Error ? error.message : String(error)), 'AI_ERROR', 500);
  }
};
