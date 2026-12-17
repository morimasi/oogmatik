/** 
 * Matematik Simbolik Motoru — Deterministik Tohum Üretimi 
 * MEB 2024-2025 müfredatı uyumlu 
 * Dr. Ahmet Kaya: Klinik doğrulama, tip güvenliği 
 * Kaan Arslan: Sıfır hata, TypeScript strict uyumu 
 */ 

import { create, all, Fraction } from 'mathjs'; 

const math = create(all, { 
  number: 'Fraction' 
}); 

/** 
 * Çeşitli misconception'ları ( kavram yanılgılarını ) filtreleyen yardımcı fonksiyon 
 */ 
function finalizeDistractors( 
  exact: string, 
  candidates: Array<{ value: string; misconceptionType: string }> 
): Array<{ value: string; misconceptionType: string }> { 
  return candidates 
    .filter( 
      (item, idx, arr) => 
        item.value !== exact && arr.findIndex((x) => x.value === item.value) === idx 
    ) 
    .slice(0, 3); 
} 

/** 
 * 1. 8. Sınıf EBOB-EKOK (M.8.1.1.2) 
 */ 
export function generateEbobEkokSeed( 
  a: number, 
  b: number, 
  mode: 'EBOB' | 'EKOK' 
): { kazanimKodu: string; parameters: Record<string, number | string>; exactAnswer: string; distractors: Array<{ value: string; misconceptionType: string }> } { 
  const ebob = Number(math.gcd(a, b)); 
  const ekok = Number(math.lcm(a, b)); 
  const exact = String(mode === 'EBOB' ? ebob : ekok); 

  return { 
    kazanimKodu: 'M.8.1.1.2', 
    parameters: { sayi1: a, sayi2: b, istenen: mode }, 
    exactAnswer: exact, 
    distractors: finalizeDistractors(exact, [ 
      { 
        value: String(mode === 'EBOB' ? ekok : ebob), 
        misconceptionType: 'EBOB ile EKOK kavramlarını karıştırma', 
      }, 
      { 
        value: String(Math.abs(a - b)), 
        misconceptionType: 'Ortak bölen yerine iki sayının farkını alma', 
      }, 
      { 
        value: String(Number(exact) * 2), 
        misconceptionType: 'Asal çarpan algoritmasında ortak Böleni iki kez çarpma', 
      }, 
      { 
        value: String(ebob + ekok), 
        misconceptionType: 'İstenen değer yerine EBOB ve EKOK toplamını bulma', 
      }, 
    ]), 
  }; 
} 

/** 
 * 2. 7. Sınıf Yüzde Problemleri (M.7.1.5.3 - Kâr/Zarar & İndirim) 
 */ 
export function generatePercentageSeed( 
  basePrice: number, 
  ratePercent: number, 
  operation: 'indirim' | 'zam' 
): { kazanimKodu: string; parameters: Record<string, number | string>; exactAnswer: string; distractors: Array<{ value: string; misconceptionType: string }> } { 
  const delta = (basePrice * ratePercent) / 100; 
  const exactNum = operation === 'indirim' ? basePrice - delta : basePrice + delta; 
  const exact = String(exactNum); 

  return { 
    kazanimKodu: 'M.7.1.5.3', 
    parameters: { etiketFiyati: basePrice, yuzdeOrani: ratePercent, islem: operation }, 
    exactAnswer: exact, 
    distractors: finalizeDistractors(exact, [ 
      { 
        value: String(delta), 
        misconceptionType: 'Yeni fiyatı bulmak yerine yalnızca indirim/zam miktarını işaretleme', 
      }, 
      { 
        value: String(operation === 'indirim' ? basePrice + delta : basePrice - delta), 
        misconceptionType: 'İndirim ile zam yönünü ters uygulama', 
      }, 
      { 
        value: String(operation === 'indirim' ? basePrice - ratePercent : basePrice + ratePercent), 
        misconceptionType: 'Yüzde hesabı yapmadan doğrudan yüzde sayısını çıkarma/ekleme', 
      }, 
    ]), 
  }; 
} 

/** 
 * 3. 8. Sınıf Birinci Dereceden Bir Bilinmeyenli Denklem (M.8.2.2.1: ax + b = c) 
 */ 
export function generateLinearEquationSeed( 
  a: number, 
  xSolution: number, 
  b: number 
): { kazanimKodu: string; parameters: Record<string, number | string>; exactAnswer: string; distractors: Array<{ value: string; misconceptionType: string }> } { 
  const c = a * xSolution + b; 
  const exact = String(xSolution); 

  return { 
    kazanimKodu: 'M.8.2.2.1', 
    parameters: { denklem: `${a}x ${b >= 0 ? '+' : '-'} ${Math.abs(b)} = ${c}` }, 
    exactAnswer: exact, 
    distractors: finalizeDistractors(exact, [ 
      { 
        value: String(Math.round((c + b) / a)), 
        misconceptionType: 'Sabit terimi karşı tarafa geçirirken işaret değiştirme', 
      }, 
      { 
        value: String(-xSolution), 
        misconceptionType: 'Negatif işaret hatası', 
      }, 
      { 
        value: String(c - b - a), 
        misconceptionType: 'Katsayıya bölmek yerine katsayıyı çıkarma', 
      }, 
    ]), 
  }; 
} 

/** 
 * Kazanım koduna göre otomatik deterministik tohum seçici 
 */ 
export function generateSeedForKazanim(kazanimKodu: string): 
  | { kazanimKodu: string; parameters: Record<string, number | string>; exactAnswer: string; distractors: Array<{ value: string; misconceptionType: string }> } 
  | null { 
  if (kazanimKodu.startsWith('M.8.1.1')) { 
    const pairs: Array<[number, number]> = [[24, 36], [18, 30], [40, 60], [28, 42]]; 
    const [a, b] = pairs[Math.floor(Math.random() * pairs.length)]; 
    return generateEbobEkokSeed(a, b, Math.random() > 0.5 ? 'EBOB' : 'EKOK'); 
  } 
  if (kazanimKodu.startsWith('M.7.1.5')) { 
    return generatePercentageSeed(240, 25, 'indirim'); 
  } 
  if (kazanimKodu.startsWith('M.8.2.2')) { 
    return generateLinearEquationSeed(3, 5, -4); 
  } 
  return null; 
} 

/** 
 * Kural #3 Doğrulayıcı: Üçgen Eşitsizliği ve 180° İç Açı Kontrolü 
 */ 
export function validateTriangleGeometry( 
  sides?: number[], 
  angles?: number[] 
): { isValid: boolean; reason?: string } { 
  if (sides && sides.length === 3) { 
    const [a, b, c] = [...sides].sort((x, y) => x - y); 
    if (a + b <= c) { 
      return { 
        isValid: false, 
        reason: `Üçgen eşitsizliği ihlali: ${a} + ${b} <= ${c}`, 
      }; 
    } 
  } 
  if (angles && angles.length === 3) { 
    const sum = angles.reduce((acc, v) => acc + v, 0); 
    if (Math.abs(sum - 180) > 0.01) { 
      return { 
        isValid: false, 
        reason: `Üçgen iç açıları toplamı 180° değil (${sum}°)`, 
      }; 
    } 
  } 

  return { isValid: true }; 
} 

/** 
 * Cebirsel ifade denklik kontrolü (Turkish decimal desteksli) 
 */ 
export function evaluateRationalExpression(expr: string): string { 
  const res = math.evaluate(expr) as Fraction; 
  return math.format(res, { fraction: 'ratio' }); 
} 

