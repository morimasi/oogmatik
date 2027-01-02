import { generateWithSchema } from '../geminiClient.js';
import { GeneratorOptions } from '../../types.js';

/**
 * Kutularla Matematik (Ters İşlem & Yerine Koyma) AI Üretici
 */
export const generateBoxMathFromAI = async (options: GeneratorOptions) => {
  const opts = options as Record<string, unknown>;
  const cp = (opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>;
  const nested = (opts.boxMath && typeof opts.boxMath === 'object' ? opts.boxMath : {}) as Record<string, unknown>;
  const difficulty = String(cp.difficulty ?? opts.difficulty ?? 'Orta');
  const rawItemCount = Number(cp.itemCount ?? opts.itemCount ?? nested.itemCount ?? 12);
  const itemCount = Math.max(4, Math.min(30, Number.isFinite(rawItemCount) ? rawItemCount : 12));
  const variant = String(cp.variant ?? opts.variant ?? nested.variant ?? 'reverse');
  const fontSizePreference = String(cp.fontSizePreference ?? opts.fontSizePreference ?? nested.fontSizePreference ?? 'medium');

  const variantDesc =
    variant === 'reverse'
      ? 'Ters İşlem (Verilen denklemde kutunun (□) değerini bulma)'
      : variant === 'substitution'
        ? 'Yerine Koyma (Verilen kutu değerine göre ifadeyi hesaplama)'
        : 'İşlem Sadeleştirme (Kutu terimlerini birleştirme)';

  const prompt = `
    [ROL: MATEMATİK MÜFREDAT UZMANI]
    GÖREV: Kutularla Matematik etkinliği için ${itemCount} adet özgün soru üret.
    MOD: ${variantDesc}
    ZORLUK: ${difficulty}

    KURALLAR:
    1. İfadelerde '□' sembolünü kullan.
    2. İşlemler: Toplama (+), Çıkarma (-), Çarpma (x). (Bölme şimdilik yok)
    3. 'reverse' modunda: "3x□ + 2 - 2x□ = 10" gibi denklemler üret. □=? sorusunu sorma, biz ekleyeceğiz.
    4. 'substitution' modunda: "4x□ + 2 - 2x□ =" gibi ifadeler üret ve yanına "□=3" gibi bir değer ver.
    5. Sayılar tam sayı olmalı. Negatif sonuçlara ve ondalıklı sayılara girme.
    6. Zorluk seviyeleri:
       - Başlangıç: Tek işlem, katsayılar 1-3, sonuçlar 1-20.
       - Orta: 2-3 işlem, katsayılar 1-5, sonuçlar 1-50.
       - Zor: 4+ işlem, katsayılar 1-10, sonuçlar 1-100.
    7. 'simplification' modunda: kutu terimleri pozitif katsayılı ve sabit toplamı sıfır veya pozitif olsun. 'givenValue' kutu yerine konan sayıdır, 'result' ifadenin sayısal sonucudur; 'answer' ise sadeleştirilmiş ifadedir (örn: "5x□ + 7").
    
    ÇIKTI FORMATI (JSON):
    {
      "instruction": "Kısa, net bir Türkçe yönerge",
      "problems": [
        {
          "expression": "4x□ + 2 + 2x□",
          "targetValue": 10, // Sadece reverse modunda
          "givenValue": 3,   // substitution ve simplification modlarında
          "result": 20,      // simplification modunda sayısal sonuç
          "answer": 2        // Reverse ise kutunun değeri, substitution ise sayısal sonuç, simplification ise sadeleşmiş ifade
        }
      ]
    }
    
    [KRİTİK]: Döndürülen JSON, 'pedagogicalNote' isimli öğretmen geri bildirim notunu kesinlikle içermelidir.
    `;

const schema = {
    type: 'OBJECT',
    properties: {
                 pedagogicalNote: { type: 'STRING', description: 'Öğretmen için aktivitenin eğitsel amacı ve özel öğrenme güçlüğü olan öğrenciye (Disleksi/DEHB) faydası üzerine pedagojik not' },

      instruction: { type: 'STRING', description: 'Öğrenci yönergesi' },
      problems: {
        type: 'ARRAY', description: 'Kutu problemleri dizisi',
        items: {
          type: 'OBJECT',
          properties: {
            expression: { type: 'STRING', description: 'Kutulu denklem ifadesi' },
            targetValue: { type: 'NUMBER', description: 'Denklemin hedef değeri' },
            givenValue: { type: 'NUMBER', description: 'Verilen kutu değeri' },
            result: { type: 'NUMBER', description: 'İfadenin sayısal sonucu (simplification)' },
            answer: { type: 'STRING', description: 'Doğru cevap (metin veya sayı)' },
          },
          required: ['expression', 'answer'],
        },
      },
    },
    required: ['instruction', 'problems'],
  };

  const res = await generateWithSchema(prompt, schema) as Record<string, unknown>;
  return {
    ...res,
    settings: {
      difficulty,
      itemCount,
      variant,
      fontSizePreference,
    },
  };
};
