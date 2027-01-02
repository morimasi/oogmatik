import { generateCreativeMultimodal } from '../geminiClient';
import { GeneratorOptions } from '../../types/core';

export const generateEsAnlamliKelimelerFromAI = async (
  options: GeneratorOptions
): Promise<Record<string, unknown>> => {
  const opts = options as unknown as Record<string, unknown>;
  const topic = String(opts.topic || 'Genel Türkçe');
  const difficulty = options.difficulty || 'Orta';
  const wordCount = Number(opts.wordCount ?? opts.itemCount ?? 6);
  const includeAntonyms = opts.includeAntonyms !== false;
  const includeExamples = opts.includeExamples !== false;
  const layoutType = String(opts.layoutType || 'card_grid');
  const syllableColoring = Boolean(opts.syllableColoring);

  const prompt = `
Görev: "${topic}" temalı, disleksi dostu bir "Eş Anlamlı Kelimeler" etkinliği üret.

VERİ YAPISI (JSON):
{
  "activityType": "ES_ANLAMLI_KELIMELER",
  "title": "${topic} - Anlam Yolculuğu",
  "instruction": "Her kelimenin eş anlamlılarını incele ve cümleyi tamamla.",
  "settings": {
    "layout": "${layoutType}",
    "wordCount": ${wordCount},
    "includeAntonyms": ${includeAntonyms},
    "includeExamples": ${includeExamples},
    "syllableColoring": ${syllableColoring},
    "includeEtymology": false,
    "topic": "${topic}"
  },
  "items": [
    {
      "id": "eak_1",
      "sourceWord": "örnek_kelime",
      "synonyms": ["anlamdaş1", "anlamdaş2"],
      "antonym": "zıt_anlam",
      "exampleSentence": "Cümle _______ ile tamamlanır.",
      "correctAnswer": "doğru_cevap",
      "emoji": "🌸",
      "etymologyNote": "Köken bilgisi (opsiyonel)",
      "usageContext": "Resmi | Günlük | Edebi"
    }
  ]
}

ZORLUK: ${difficulty}
- ${difficulty === 'Zor' ? 'Akademik ve edebi kelimeler seç.' : 'Basit ve günlük kelimeler seç.'}
- Tam ${wordCount} adet item üret.
- Her item'in sourceWord benzersiz olsun.
- exampleSentence içinde doğru cevabın yerine _______(6 alt çizgi) koy.
- usageContext: "Resmi", "Günlük" veya "Edebi" değerlerinden birini kullan.
- emoji: kelimeyle ilgili bir emoji seç.
- etymologyNote: sadece ilginç bir köken varsa ekle, yoksa boş string bırak.

ZORUNLU: Sadece JSON döndür.
  `;

  const parsedData = await generateCreativeMultimodal({
    prompt: prompt,
    temperature: 0.4,
  });

  return parsedData;
};

export class EsAnlamliKelimelerGenerator {
  generate(options: Record<string, unknown>) {
    return generateEsAnlamliKelimelerFromAI(options);
  }
}
