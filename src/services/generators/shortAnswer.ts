import { generateCreativeMultimodal } from '../geminiClient';
import { GeneratorOptions } from '../../types/core';
import { AppError } from '../../utils/AppError';

export const generateShortAnswerFromAI = async (
  options: GeneratorOptions
): Promise<Record<string, unknown>> => {
  const opts = options as unknown as Record<string, unknown>;
  const cp = (opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>;
  const topic = String(cp.topic || opts.topic || 'Genel Kültür');
  const difficulty = options.difficulty || 'Orta';
  const count = Number(opts.itemCount ?? cp.itemCount ?? opts.itemCountShort ?? 8);
  const activityType = (opts.activityType as string) || 'SHORT_ANSWER';
  const answerLineCount = Number(opts.answerLineCount ?? cp.answerLineCount ?? 3);
  const columns = String(opts.columns ?? cp.columns ?? '2');
  const lineStyle = String(opts.lineStyle ?? cp.lineStyle ?? 'single');
  const fontSize = String(opts.fontSize ?? cp.fontSize ?? 'medium');
  const includeHints = (opts.includeHints ?? cp.includeHints) !== false;
  const includePoints = (opts.includePoints ?? cp.includePoints) !== false;
  const includeSelfEval = (opts.includeSelfEval ?? cp.includeSelfEval) !== false;

  const prompt = `
Uzman: Eğitim Teknoloğu & Soru Hazırlama Uzmanı
Görev: "${topic}" temalı, "${difficulty}" zorluk seviyesinde ${count} adet kısa cevaplı (açık uçlu) soru üret.

KURAL 1: Veri Yapısı (JSON)
{
  "id": "sa_ai_v2",
  "activityType": "${activityType}",
  "title": "${topic} - Soru Bankası",
  "instruction": "Soruları dikkatle oku ve kutucuklara cevaplarını yaz.",
  "content": {
    "questions": [
      { "id": "1", "text": "Soru cümlesi?", "answer": "Doğru cevap"${includeHints ? ', "hint": "Küçük bir ipucu"' : ''}${includePoints ? ', "points": 10' : ''} }
    ],
    "insight": {
       "title": "Bunu Biliyor musun?",
       "text": "Soru konusu ile ilgili ilginç bir kısa bilgi."
    }
  }
}

KURAL 2: Pedagojik Kalite & Ayarlar
- Sorular net, anlaşılır ve tek bir doğru cevabı olan türden olmalı.
- ${difficulty === 'Zor' ? 'Analitik düşünme gerektiren sorular seç.' : 'Hatırlama ve tanıma düzeyinde sorular seç.'}
- İpucu: ${includeHints ? 'Her soruya kısa ipucu ekle.' : 'İpucu ekleme.'}
- Puanlama: ${includePoints ? 'Her soruya puan değeri ekle.' : 'Puanlama ekleme.'}
- Cevap satır sayısı: ${answerLineCount}, sütun düzeni: ${columns}.

ZORUNLU: Sadece JSON döndür.
  `;

  const parsedData = await generateCreativeMultimodal({
    prompt: prompt,
    temperature: 0.6,
  });

  const data = parsedData as unknown as Record<string, unknown>;
  const content = data?.content as Record<string, unknown> | undefined;

  if (!content || !Array.isArray(content.questions) || content.questions.length === 0) {
    throw new AppError('Kısa Cevaplı Sorular AI çıktısı geçersiz (content.questions eksik).', 'GENERATION_FAILED', 500);
  }

  return {
    id: (data.id as string) || `sa_ai_${Date.now()}`,
    activityType: activityType,
    title: (data.title as string) || `${topic} - Soru Bankası`,
    instruction: (data.instruction as string) || 'Soruları dikkatle oku ve kutucuklara cevaplarını yaz.',
    pedagogicalNote: `Kısa cevaplı sorular (${topic}, ${difficulty} seviye, ${count} soru); okuduğunu anlama ve yazılı ifade becerisini destekler.`,
    settings: {
      ...options,
      topic,
      answerLineCount,
      columns,
      lineStyle,
      fontSize,
      includeHints,
      includePoints,
      includeSelfEval,
    },
    content: {
      questions: content.questions,
      insight: content.insight || {
        title: 'Bunu Biliyor musun?',
        text: 'Soru konusu ile ilgili ilginç bir kısa bilgi.'
      }
    }
  };
};
