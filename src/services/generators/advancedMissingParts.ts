import { generateCreativeMultimodal } from '../geminiClient';
import { GeneratorOptions } from '../../types/core';
import { AppError } from '../../utils/AppError';

export const generateAdvancedMissingPartsFromAI = async (
  options: GeneratorOptions
): Promise<Record<string, unknown>> => {
  const opts = options as unknown as Record<string, unknown>;
  const topic = String(opts.topic || 'Genel Kültür');
  const difficulty = options.difficulty || 'Orta';
  const blankType = String(opts.blankType || 'word');
  const ageGroup = String(opts.ageGroup || '8-10');
  const gradeLevel = String(opts.gradeLevel || '');
  const blankCount = Number(opts.blankCount ?? opts.itemCount ?? 8);
  const blankSize = String(opts.blankSize || 'medium');
  const blankStyle = String(opts.blankStyle || 'underline');
  const includeDistractors = Boolean(opts.includeDistractors);
  const distractorCount = Number(opts.distractorCount ?? 3);
  const fontSize = String(opts.fontSize || 'medium');
  const lineHeight = String(opts.lineHeight || 'relaxed');
  const columnLayout = String(opts.columnLayout || 'single');

  const prompt = `
Uzman: Dil Bilgisi Profesörü & Özel Eğitim Uzmanı
Görev: "${topic}" temalı, "${difficulty}" zorluk seviyesinde, ${ageGroup} yaş grubuna uygun ${blankCount} maddelik bir "Eksik Parçaları Tamamla" (Cloze Test) etkinliği üret.

KURAL 1: Veri Yapısı (JSON)
{
  "id": "amp_ai_v2",
  "activityType": "MISSING_PARTS",
  "title": "${topic} - Eksik Parçaları Tamamla",
  "instruction": "Cümlelerdeki boşlukları anlam bütünlüğünü bozmayacak şekilde tamamla.",
  "content": {
    "items": [
      { "id": "1", "text": "Cümle yapısı (boşluk için ........... kullan)", "answer": "eksik_kelime", "hint": "İpucu" }
    ],
    "wordBank": ["kelime1", "kelime2"],
    "insight": {
       "title": "İpucu",
       "text": "Eksik parçayı bulmak için cümlenin genel akışına bak."
    }
  }
}

KURAL 2: Zorluk (${difficulty}) & Ayarlar
- ${blankType === 'phrase' ? 'Eksik parçalar sadece kelime değil, 2-3 kelimelik öbekler olmalı.' : 'Eksik parçalar tek bir kelime olmalı.'}
- Tam ${blankCount} adet item üret.
- ${includeDistractors ? `wordBank içine ${distractorCount} adet çeldirici kelime ekle.` : 'wordBank içine sadece doğru cevapları ekle.'}
- ${gradeLevel ? `Sınıf seviyesi: ${gradeLevel}.` : ''}
- Dil bilgisi kurallarına (ekler, uyumlar) %100 uyumlu olmalı.

ZORUNLU: Sadece JSON döndür.
  `;

  const parsedData = await generateCreativeMultimodal({
    prompt: prompt,
    temperature: 0.5,
  });

  const data = parsedData as unknown as Record<string, unknown>;
  const content = data?.content as Record<string, unknown> | undefined;

  if (!content || !Array.isArray(content.items)) {
    throw new AppError('Eksik Parçalar AI çıktısı geçersiz (content.items eksik).', 'GENERATION_FAILED', 500);
  }

  return {
    id: (data.id as string) || `amp_ai_${Date.now()}`,
    activityType: 'MISSING_PARTS',
    title: (data.title as string) || `${topic} - Eksik Parçaları Tamamla`,
    instruction: (data.instruction as string) || 'Cümlelerdeki boşlukları anlam bütünlüğünü bozmayacak şekilde tamamla.',
    pedagogicalNote: `Eksik parçalar (${topic}, ${difficulty} seviye, ${blankCount} boşluk, ${ageGroup} yaş); bağlamdan anlam çıkarma ve dil bilgisi farkındalığını destekler.`,
    settings: {
      difficulty,
      blankType,
      blankCount,
      blankSize,
      blankStyle,
      ageGroup,
      gradeLevel,
      includeDistractors,
      distractorCount,
      fontSize,
      lineHeight,
      columnLayout,
      showWordBank: opts.showWordBank !== false,
      topic,
    },
    content: {
      title: (data.title as string) || `${topic} - Eksik Parçaları Tamamla`,
      items: content.items,
      wordBank: Array.isArray(content.wordBank) ? content.wordBank : [],
      insight: content.insight || {
        title: 'İpucu',
        text: 'Eksik parçayı bulmak için cümlenin genel akışına bak.'
      }
    }
  };
};
