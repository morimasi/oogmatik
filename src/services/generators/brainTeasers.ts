import { generateCreativeMultimodal } from '../geminiClient';
import { ActivityType, GeneratorOptions, WorksheetData } from '../../types';
import { BaseGenerator } from './core/BaseGenerator';

export class BrainTeasersGenerator extends BaseGenerator<WorksheetData> {
  constructor() {
    super();
  }

  protected async execute(options: GeneratorOptions): Promise<WorksheetData> {
    const opts = options as Record<string, unknown>;
    const nested = (opts.brainTeasers && typeof opts.brainTeasers === 'object' ? opts.brainTeasers : {}) as Record<string, unknown>;
    const customParams = (opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>;
    const customSettings = (opts.customSettings && typeof opts.customSettings === 'object' ? opts.customSettings : {}) as Record<string, unknown>;
    // Öncelik: customParams > options (üst düzey) > customSettings > nested (brainTeasers)
    const pick = <T,>(key: string, fallback: T): T => {
      const sources: Record<string, unknown>[] = [customParams, opts, customSettings, nested];
      for (const src of sources) {
        const val = src[key];
        if (val !== undefined && val !== null && val !== '') return val as T;
      }
      return fallback;
    };
    const difficulty = String(pick('difficulty', 'Orta'));
    const topic = String(pick('topic', 'Genel Mantık'));
    // Üst düzey itemCount, nested puzzleCount'tan önce gelir.
    const rawPuzzleCount = customParams.puzzleCount ?? opts.puzzleCount ?? customParams.itemCount ?? opts.itemCount
      ?? customSettings.puzzleCount ?? customSettings.itemCount ?? nested.puzzleCount ?? nested.itemCount ?? 8;
    const puzzleCount = Math.max(1, Math.min(12, Number(rawPuzzleCount) || 8));
    const showHints = pick<boolean>('showHints', true) !== false;
    const layoutCols = Number(pick('layoutCols', 2)) === 3 ? 3 : 2;
    const cardStyle = String(pick('cardStyle', 'modern'));
    const hintLevel = String(pick('hintLevel', 'medium'));
    const allCategories = ['Dil', 'Mantık', 'Sayı', 'Görsel', 'Kibrit', 'Şifre'];
    const categorySource = [
      customParams.selectedCategories,
      opts.selectedCategories,
      customSettings.selectedCategories,
      nested.selectedCategories,
    ].find((value) => Array.isArray(value) && (value as unknown[]).length > 0);
    const selectedCategories: string[] = Array.isArray(categorySource)
      ? (categorySource as string[])
      : allCategories;
    const ageGroup = String(pick('ageGroup', '8-10'));

    const prompt = `
Sen "Zeka ve Mantık Oyunları" alanında uzman bir eğitmensin.
Disleksi ve DEHB dostu, bilişsel yükü dengelenmiş ama içerik olarak DOPDOLU bir çalışma sayfası üretmelisin.

GÖREV: ${puzzleCount} adet birbirinden farklı, yüksek kaliteli Türkçe zeka sorusu üret.

PARAMETRELER:
- Konu/Tür: ${topic}
- Zorluk: ${difficulty}
- Yaş Grubu: ${ageGroup}
- SEÇİLEN KATEGORİLER: ${selectedCategories.join(', ')} (Her sorunun "category" alanı bu listeden biri olmalı; listede olmayan kategori kullanma.)
- İpucu Düzeyi: ${hintLevel} (düşük = sadece küçük yönlendirme, yüksek = belirgin ipucu)
- Kart Stili: ${cardStyle}
${selectedCategories.includes('Görsel') ? "- Görsel Mantık kategorisinde emoji örüntüleri/şekil dizileri soruları mutlaka bulunsun." : ''}

SORU TİPLERİ (SEÇİLİ KATEGORİLERE GÖRE):
- Dil: Kelime Oyunları (Bilmeceler, harf yer değiştirme)
- Mantık: Yanal Düşünme (Lateral Thinking - şaşırtmacalı mantık)
- Sayı: Sayısal Zeka (Basit örüntüler, görsel matematik)
- Görsel: Emoji/şekil örüntüleri, "gruba uymayan" görseller
- Kibrit: Kibrit çöpü denklem bulmacaları
- Şifre: Basit şifre/ kod kırma bulmacaları

TASARIM KURALLARI:
- Her soru için mutlaka bir "hint" (ipucu) ekle.${showHints ? '' : ' Ancak ipucu metni boş bırakılacak (showHints kapalı).'}
- "visual" alanına soruyu betimleyen 1-2 emoji ekle.
- "category" alanı seçilen kategorilerden biri olsun.
- Çıktı sadece JSON formatında olmalı.

ZORUNLU JSON ÇIKTISI:
{
    "id": "bt_uuid",
    "activityType": "BRAIN_TEASERS",
    "title": "Kafayı Çalıştır: Zeka ve Mantık Atölyesi",
    "instruction": "Aşağıdaki gizemleri çözmek için yaratıcılığını kullan.",
    "difficultyLevel": "${difficulty}",
    "ageGroup": "${ageGroup}",
    "puzzles": [
        {
            "id": "p1",
            "type": "riddle",
            "category": "Dil",
            "difficulty_stars": 2,
            "q": "Soru metni",
            "hint": "Küçük bir ipucu",
            "visual": "🧩",
            "a": "Cevap"
        }
    ]
}
    `;

    const parsedData = await generateCreativeMultimodal({
      prompt: prompt,
      temperature: 0.7
    }) as unknown as Record<string, unknown>;

    let puzzles = Array.isArray(parsedData.puzzles) ? [...(parsedData.puzzles as Record<string, unknown>[])] : [];

    if (selectedCategories.length < allCategories.length) {
      const filtered = puzzles.filter(p => selectedCategories.includes(String(p.category)));
      if (filtered.length > 0) puzzles = filtered;
    }
    puzzles = puzzles.slice(0, puzzleCount).map((p, idx) => {
      const next: Record<string, unknown> = { ...p, id: p.id || `p${idx + 1}` };
      if (!showHints) next.hint = '';
      return next;
    });

    const result = {
      ...parsedData,
      id: parsedData.id || crypto.randomUUID(),
      activityType: ActivityType.BRAIN_TEASERS,
      difficultyLevel: difficulty,
      ageGroup,
      puzzles,
      settings: {
        layoutCols,
        showHints,
        cardStyle,
        difficulty,
        hintLevel,
        puzzleCount: puzzles.length,
        selectedCategories
      }
    };

    return [result] as unknown as WorksheetData;
  }
}

// Standalone function for registry compatibility
export const generateBrainTeasersFromAI = async (options: GeneratorOptions): Promise<WorksheetData> => {
  const generator = new BrainTeasersGenerator();
  const res = await generator.generate(options);
  return res as unknown as WorksheetData;
};
