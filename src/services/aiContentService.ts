import { generateWithSchema, resolveOptimalModel } from './geminiClient.js';
import { ActivityType, SingleWorksheetData } from '../types.js';
import { AppError } from '../utils/AppError.js';

import { logError, logWarn } from '../utils/logger.js';
/**
 * AI-Powered Content Generation Service
 * Automatically generates worksheet content (questions, exercises, etc.) using AI
 */
export const aiContentService = {
  /**
   * Generate AI-powered content for a specific activity type
   * @param activityType The type of activity to generate content for
   * @param options Generation options (difficulty, count, etc.)
   * @param studentProfile Optional student profile for personalization
   * @returns Promise with generated content
   */
  generateContent: async (
    activityType: ActivityType,
    options: {
      difficulty?: 'Başlangıç' | 'Orta' | 'Zor' | 'Uzman';
      questionCount?: number;
      focusAreas?: string[];
      theme?: string;
    },
    studentProfile?: { age: number; grade: string; weaknesses?: string[]; strengths?: string[] }
  ) => {
    // Get activity title for context
    const activities: Record<string, string> = {
      'PZW4TWcMW7eB89z1M2EB': 'Eş Anlamlı Kelimeler',
      'L0L6Y9PrZNzsiJ2Ott7g': 'Meyveli Toplama Bulmacası',
      'vY3R8kM9z1P2Q3R4S5T6': 'Gizemli Sayılar',
      'MfH9I6jyuvHJWTadIb91': 'Sayı Dedektifi Macerası',
      'ücgwen_1769002912962': 'Kaç Tane Üçgen Var?',
      [ActivityType.FIND_LETTER_PAIR]: 'Harf İkilisi Dedektifi',
      [ActivityType.READING_SUDOKU]: 'Dil ve Mantık Sudokusu',
      [ActivityType.SYLLABLE_MASTER_LAB]: 'Hece Ustası Laboratuvarı',
      [ActivityType.READING_STROOP]: 'Sözel Stroop Testi',
      [ActivityType.FAMILY_RELATIONS]: 'Akrabalık İlişkileri',
      [ActivityType.FAMILY_LOGIC_TEST]: 'Akrabalık Mantık Testi',
      [ActivityType.SYNONYM_ANTONYM_MATCH]: 'Eş ve Zıt Anlamlılar',
      [ActivityType.LETTER_VISUAL_MATCHING]: 'Harf-Görsel Eşleme',
      [ActivityType.SYLLABLE_WORD_BUILDER]: 'Hece Dedektifi',
      [ActivityType.MAP_INSTRUCTION]: 'Harita Dedektifi',
      [ActivityType.ALGORITHM_GENERATOR]: 'Algoritma Üretici',
      [ActivityType.HIDDEN_PASSWORD_GRID]: 'Gizli Şifre Matrisi',
      [ActivityType.NUMBER_LOGIC_RIDDLES]: 'Sayısal Mantık Bilmeceleri',
      [ActivityType.MATH_PUZZLE]: 'Matematik Bulmacaları',
      [ActivityType.CLOCK_READING]: 'Saat Okuma',
      [ActivityType.MONEY_COUNTING]: 'Paralarımız',
      [ActivityType.MATH_MEMORY_CARDS]: 'Matematik Hafıza Kartları',
      [ActivityType.FIND_THE_DIFFERENCE]: 'Farkı Bul',
      [ActivityType.VISUAL_ODD_ONE_OUT]: 'Görsel Farklıyı Bul',
      [ActivityType.GRID_DRAWING]: 'Kare Kopyalama',
      [ActivityType.SYMMETRY_DRAWING]: 'Simetri Tamamlama',
      [ActivityType.WORD_SEARCH]: 'Kelime Bulmaca',
      [ActivityType.SHAPE_COUNTING]: 'Kaç Tane Üçgen Var?',
      [ActivityType.MORPHOLOGY_MATRIX]: 'Morfolojik Kelime İnşaatı',
      [ActivityType.READING_PYRAMID]: 'Akıcı Okuma Piramidi',
      [ActivityType.NUMBER_PATH_LOGIC]: 'Sembolik İşlem Zinciri',
      [ActivityType.DIRECTIONAL_TRACKING]: 'Yönsel İz Sürme (Kod Çözme)',
      [ActivityType.ABC_CONNECT]: 'ABC Bağlama (Romenler)',
      [ActivityType.ODD_EVEN_SUDOKU]: 'Tek ve Çift Sudoku',
      [ActivityType.FUTOSHIKI]: 'Futoşhiki',
      [ActivityType.MAGIC_PYRAMID]: 'Sihirli Piramit',
      [ActivityType.CAPSULE_GAME]: 'Kapsül Oyunu',
      [ActivityType.FIVE_W_ONE_H]: '5N1K Okuma Anlama Simülatörü',
      [ActivityType.COLORFUL_SYLLABLE_READING]: 'Renkli Hece / Odaklı Okuma',
      [ActivityType.FAMILY_TREE_MATRIX]: 'Akrabalık ve Soy Ağacı Matrisi',
      [ActivityType.APARTMENT_LOGIC_PUZZLE]: 'Nerede Oturuyor? (Einstein Apartmanı)',
      [ActivityType.FINANCIAL_MARKET_CALCULATOR]: 'Pazar Yeri & Finans',
      [ActivityType.DIRECTIONAL_CODE_READING]: 'Şifreli Kod & Rota',
      [ActivityType.LOGIC_ERROR_HUNTER]: 'Mantık Hataları Avcısı',
      [ActivityType.PATTERN_COMPLETION]: 'Kafayı Çalıştır (Desen Tamamla)',
      [ActivityType.VISUAL_INTERPRETATION]: 'Resim Yorumlama ve Analiz',
      [ActivityType.BRAIN_TEASERS]: 'Kafayı Çalıştır (Zeka Oyunları)',
      [ActivityType.BOX_MATH]: 'Kutularla Matematik',
      [ActivityType.SENTENCE_5W1H]: 'Cümlede 5N1K',
      [ActivityType.STORY_ANALYSIS]: 'Hikaye Analizi (Ultra Pro)',
      [ActivityType.MISSING_PARTS]: 'Eksik Parçaları Tamamlama',
      [ActivityType.STORY_COMPREHENSION]: 'Hikaye Kavrama',
      [ActivityType.INFOGRAPHIC_SHORT_ANSWER]: 'Kısa Cevaplı Sorular (Premium)',
    };

    const activityTitle = activities[activityType] || 'Bilinmeyen Etkinlik';

    try {
      // Set defaults
      const difficulty = options.difficulty || 'Orta';
      const questionCount = options.questionCount || 10;
      const focusAreas = options.focusAreas || [];
      const theme = options.theme || 'Genel';

      // Create student context
      const studentContext = studentProfile
        ? `Öğrenci Profili: Yaş ${studentProfile.age}, Sınıf ${studentProfile.grade}, 
           Zayıflıklar: ${studentProfile.weaknesses?.join(', ') || 'Belirtilmedi'}, 
           Güçlü Yönler: ${studentProfile.strengths?.join(', ') || 'Belirtilmedi'}`
        : 'Öğrenci profili belirtilmemiş, genel içerik üretilecek.';

      const prompt = `
[ROL: Uzman Eğitim İçerik Geliştirici ve Disleksi Uzmanı] [DEPLOY: 2025_07_v6]
[PLATFORM: bdmind — 10 modüllü AI eğitim sistemi]

GÖREV: ${activityTitle} etkinliği türü için disleksi dostu, eğitimsel olarak etkili ve yaşına uygun alıştırmalar, sorular ve içerik üret. İçerik A4 baskıya (html2canvas) ve dijital arşive uygun olmalıdır.

${studentContext}
İstenen Özellikler:
- Zorluk Seviyesi: ${difficulty}
- Soru/Alıştırma Sayısı: ${questionCount}
- Odak Alanları: ${focusAreas.length > 0 ? focusAreas.join(', ') : 'Belirtilmedi'}
- Tema: ${theme}

İSTENEN ÇIKTI:
${questionCount} adet disleksi dostu alıştırma/soru (aktivite tipine göre uygun formatta)
Her öğe için:
- İçerik/metin (aktiviteye göre uygun)
- Görsel açıklama (varsa)
- Cevap anahtarı (aktiviteye göre uygun)
- Öğretmen notları
- Zorluk işareti (kolay/orta/zor)

ÇIKTI FORMATI (JSON):
{
  "content": [
    {
      "id": "unique-id-1",
      "type": "exercise/question/image/etc",
      "content": "Alıştırma veya soru içeriği",
      "visualDescription": "Görsel açıklama (varsa)",
      "answerKey": "Cevap veya çözüm",
      "difficulty": "Kolay/Orta/Zor",
      "focusArea": "odak-alani"
    }
  ]
}

UYARI: 
- Sadece disleksi dostu içerik üret (net talimatlar, yüksek kontrast, minimal görsel yük)
- Yaş ve sınıf seviyesine uygun dil kullan (5-7: max 2 hece, 8-10: max 3 hece, 11-13: karmaşık, 14+: akademik)
- Karmaşık yönergelerden kaçın, basit ve net talimatlar ver (max 12 kelime/cümle)
- b-d, p-q karışıklığına duyarlı kelime seçimi yap
- Görsel ve grafik öğeler (Prof. Dr. Görkem Çetin standardı): Yüksek kontrastlı, disleksi dostu (#4F46E5, #0D9488, #E11D48 vb.), sıfır bilişsel yüklü ve A4 kâğıt baskısına (html2canvas) tam uyumlu tasarla
- 33 tip HD grafik motoruna (GraphicRenderer.tsx) veya saf SVG formatına uygun görsel açıklamalar sağla
- Scaffolding: zor kavramlar için kısa hatırlatıcı bilgi notu ekle
- Tanı koyucu dil KESİNLİKLE KULLANMA
- JSON formatında sadece geçerli veri döndür, ek açıklama verme
`;

      const schema = {
        type: 'OBJECT',
        properties: {
          content: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                id: { type: 'STRING' },
                type: { type: 'STRING' },
                content: { type: 'STRING' },
                visualDescription: { type: 'STRING' },
                answerKey: { type: 'STRING' },
                difficulty: { type: 'STRING' },
                focusArea: { type: 'STRING' },
              },
              required: [
                'id',
                'type',
                'content',
                'answerKey',
                'difficulty',
                'focusArea',
              ],
            },
          },
        },
        required: ['content'],
      };

      const optimalModel = resolveOptimalModel({ activityType });
      const result = await generateWithSchema(prompt, schema, { model: optimalModel, activityType }) as { content?: Array<SingleWorksheetData> };
      return result.content as Array<SingleWorksheetData>;
    } catch (error) {
      logError(error instanceof Error ? error : String(error));
      // Fallback to basic content generation
      const fallbackContent: Array<SingleWorksheetData> = [];
      for (let i = 1; i <= (options.questionCount || 10); i++) {
        fallbackContent.push({
          id: `content-${activityType}-${i}`,
          title: `${activityTitle} Alıştırma ${i}`,
          instruction: `Bu alıştırma ${activityTitle} becerilerinizi geliştirmek için tasarlanmıştır.`,
          sections: [
            {
              type: 'instruction',
              content: `Bu alıştırma ${activityTitle} becerilerinizi geliştirmek için tasarlanmıştır.`,
            },
          ],
        } as SingleWorksheetData);
      }
      return fallbackContent;
    }
  },
};

/**
 * tryGenerateWithCorrection: Hata durumunda AI'a geri bildirim veren ve düzeltme isteği atan döngüsel üretim.
 * 
 * Bora Demir (Engineering) ve Selin Arslan (AI) iş birliğiyle hata toleransını %0'a çeker.
 */
export const tryGenerateWithCorrection = async <T>(
  prompt: string,
  schema: Record<string, unknown>,
  validator: (data: T) => { valid: boolean; error?: string },
  maxRetries = 2
): Promise<T> => {
  let lastResult: T | null = null;
  let currentPrompt = prompt;

  for (let i = 0; i <= maxRetries; i++) {
    try {
      lastResult = await generateWithSchema(currentPrompt, schema) as T;
      const validation = validator(lastResult as T);

      if (validation.valid) {
        return lastResult as T;
      }

      logWarn(`AI Üretim Hatası Saplandı — Deneme: ${i + 1}`, { error: validation.error });

      // Prompt'u iyileştir (Hata bilgisini ekle)
      currentPrompt = `${prompt}
      
      KRİTİK DÜZELTME GEREKİYOR: Son denemeniz şu hatayı verdi: "${validation.error}". 
      Lütfen bu hatayı giderin ve şemaya %100 uyumlu, sentaktik olarak hatasız bir kod/veri kümesi döndürün.`;

    } catch (error: unknown) {
      if (i === maxRetries) throw error;
      logWarn(`API Bağlantı Hatası — Deneme: ${i + 1}`, { error: error instanceof Error ? error.message : String(error) });
      await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, i)));
    }
  }

  throw new AppError(`AI Otonom Düzeltme başarısız oldu (${maxRetries + 1} deneme sonunda).`, 'AI_AUTO_FIX_FAILED');
};
