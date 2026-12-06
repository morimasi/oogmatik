# Matematik Problem Stüdyosu — Premium LGS & MEB Açık Uçlu Senaryo Mimarisi (Master Plan)

> **Durum:** Uygulamaya Hazır Master Plan (Faz M1–M6)
> **Kapsam:** Matematik Problem Stüdyosu (LGS & MEB Uyumlu Açık Uçlu Senaryolar)
> **Mimari Uyum:** TypeScript Strict (`any` yasak), `AppError` standardı, Headless `HybridObjectSpec[]` (lokal `(0, 0)` orijin, `strokeUniform: true`), `Lexend` + `KaTeX` tipografisi, `pedagogicalNote` zorunluluğu, KVKK Madde 6 & cevap anahtarı sızdırmazlığı.

---

## 1. Yüksek Bilim & İcra Konseyi (10 Ordinaryüs Lider Onayı)

Bu mimari, projenin 10 lider uzmanının ortak denetiminden geçirilerek tasarlanmıştır:

| Lider Uzman | Sorumluluk & Onay Kriteri |
| :--- | :--- |
| **Prof. Dr. Görkem Çetin** *(Baş Grafiker & Vektör Mimarı)* | Tüm geometri, koordinat sistemi ve veri analizi grafikleri DOM'dan bağımsız, lokal `(0,0)` orijinli `HybridObjectSpec[]` ve `strokeUniform: true` ile üretilir; `WCAG AA` kontrastı korunur. |
| **Prof. Dr. Zafer Aydın** *(PDF & Baskı Başmühendisi)* | KaTeX formülleri ve vektör diyagramlar `svg2pdf.js` + `Lexend` VFS gömme ile 300/600 DPI vektörel A4 PDF'e basılır; taşma ve kırpılma sıfırdır. |
| **Elif Yıldız** *(Pedagoji Direktörü)* | Her problemde `pedagogicalNote`, ZPD uyumlu 3 kademeli ipucu ve ilk soruda özgüven inşası bulunur. |
| **Dr. Ahmet Kaya** *(Klinik & MEB Direktörü)* | MEB 2024–2025 kazanım kodlarına (`M.4`–`M.8`) tam uyum; tanı koyucu dil ve öğrenci başarısızlığını görünür kılan UI kesinlikle yoktur. |
| **Bora Demir** *(Sistem Mimarı & Güvenlik)* | `any` tipi yasak; tüm hatalar `AppError` ile döner; API katmanında `RateLimiter` ve `Zod` doğrulaması zorunludur. |
| **Selin Arslan** *(AI Mimarisi & Orkestrasyon)* | "Sıfır Halüsinasyon" ilkesi: Sayısal değerler ve çözüm `mathjs` + `nerdamer` ile deterministik hesaplanır; `gemini-3.8-flash` yalnızca doğrulanmış sayıları MEB senaryosuna giydirir. |
| **Emre Tan** *(UI/UX & Bilişsel Ergonomi)* | Sıfır bilişsel yük; öğrenci kâğıdında ferah kareli/noktalı çözüm alanı (`roughjs`). |
| **Dr. Canan Kaya** *(Psikometri & Ölçme)* | MEB açık uçlu puanlama rubriği (Adım 1, Adım 2, Sonuç) ve kazanım bazlı ölçme göstergeleri. |
| **Doç. Dr. Leyla Korkmaz** *(KVKK & Yasal Mevzuat)* | Öğrenci adı + tanı + skor asla birlikte export edilmez; `showSolution: false` iken cevap anahtarı öğrenci katmanına sızmaz. |
| **Kaan Arslan** *(Sıfır Hata & QA Lead)* | `npx tsc --noEmit` 0 hata, `vitest` birim testleri ve `npm run build` yeşil olmadan faz kapanmaz. |

---

## 2. Entegre Edilecek Açık Kaynak GitHub Repoları

| Katman | GitHub Reposu & Paket | Hedef Modül | Çözdüğü Sorun & Ürettiği Çıktı |
| :--- | :--- | :--- | :--- |
| **Tekrarlanabilir Rastgelelik** | `davidbau/seedrandom` (`seedrandom`) | `mathSeedEngine.ts` | Öğretmenin ürettiği bir LGS kâğıdını aynı tohum koduyla (ör. `LGS-8492`) birebir yeniden üretmesini ve A/B grubu paralel varyantlar oluşturmasını sağlar. |
| **Sayısal Doğrulama & Birim** | `josdejong/mathjs` (`mathjs`) | `mathVerifier.ts` | AI çıktısındaki tüm aritmetik, üslü/köklü ifade ve birim dönüşümlerini (`cm² -> m²`, `dk -> sa`) deterministik doğrular; uyuşmazlıkta soruyu reddeder. |
| **Sembolik Cebir (CAS)** | `jiggzson/nerdamer` (`nerdamer`) | `symbolicSolver.ts` | Denklem çözme, çarpanlara ayırma, özdeşlikler ve eşitsizlikleri sembolik çözerek %100 doğru cevap anahtarı üretir. |
| **Adım Adım Çözüm** | `google/mathsteps` (`mathsteps`) | `stepBreakdown.ts` | 7–8. sınıf cebirsel ifadeler ve denklem çözümlerini pedagojik ara adımlara böler. |
| **Matematik Tipografisi** | `KaTeX/KaTeX` (`katex`) | `mathLatexRenderer.ts` | Kesir, karekök, üslü ifade ve denklemleri A4 kâğıtta matbaa kalitesinde render eder. |
| **Analitik Geometri** | `jsxgraph/jsxgraph` (`jsxgraph`) | `buildGeometryDiagram.ts` | Üçgen, benzerlik, dönüşüm geometrisi ve koordinat düzlemi çizimlerini headless SVG olarak üretir. |
| **Veri Analizi Grafikleri** | `d3/d3-shape` + `d3/d3-scale` | `buildMathCharts.ts` | LGS veri analizi (daire, sütun, çizgi grafiği) sorularını düzenlenebilir `<path d="...">` vektörlerine çevirir. |

### Kurulum Komutu

```bash
npm install seedrandom mathjs nerdamer mathsteps katex jsxgraph d3-scale
npm install --save-dev @types/seedrandom @types/katex @types/d3-scale
```

---

## 3. "Sıfır Halüsinasyon" 4 Katmanlı Üretim Boru Hattı

```
[1] Parametrik Şablon (seedrandom)
         ↓ (deterministik sayılar + değişkenler)
[2] Sembolik & Sayısal Çözüm (nerdamer + mathjs + mathsteps)
         ↓ (kesin sonuç + ara adımlar + puanlama rubriği)
[3] MEB/LGS Gerçek Hayat Senaryosu (gemini-3.8-flash + Zod)
         ↓ (doğrulanmış sayılarla hikâye + pedagogicalNote + 3 ipucu)
[4] Headless Vektör & A4 Çıktı (jsxgraph + d3 + roughjs + KaTeX)
         ├── Öğrenci Nüshası (showSolution: false, kareli çözüm alanı)
         └── Öğretmen Nüshası (showSolution: true, rubrik + pedagogicalNote)
```

---

## 4. Veri Sözleşmeleri (`types/mathStudio.ts`)

```typescript
export type LgsDifficulty = 'Temel' | 'Orta' | 'LGS_Yeni_Nesil';

export interface RubricStep {
  stepNumber: number;
  description: string;
  points: number;
  expectedExpression?: string;
}

export interface MathProblemScenario {
  id: string;
  seed: string;
  mebCode: string; // Örn: 'M.8.1.2.1'
  difficulty: LgsDifficulty;
  title: string;
  storyText: string;
  questionText: string;
  questionLatex?: string;
  /** Deterministik doğrulama sonucu */
  verifiedAnswer: string;
  answerLatex?: string;
  /** 3 kademeli ZPD ipucu */
  hints: [string, string, string];
  /** Adım adım çözüm (google/mathsteps veya şablon) */
  solutionSteps: string[];
  /** MEB Açık Uçlu Puanlama Rubriği */
  rubric: RubricStep[];
  /** Zorunlu öğretmen notu */
  pedagogicalNote: string;
  /** Opsiyonel vektör görsel verisi */
  visualSpec?: {
    kind: 'geometry' | 'chart' | 'coordinate' | 'fraction';
    payload: Record<string, unknown>;
  };
}
```

---

## 5. Dosya Mimarisi ve Uygulama Fazları

| Faz | Hedef Dosyalar | Sorumluluk |
| :---: | :--- | :--- |
| **M1** | `src/types/mathStudio.ts`, `src/services/mathStudio/mathSeedEngine.ts` | `seedrandom` tabanlı deterministik tohum üretimi ve A/B grubu paralel varyant motoru. |
| **M2** | `src/services/mathStudio/mathVerifier.ts`, `symbolicSolver.ts`, `stepBreakdown.ts` | `mathjs` + `nerdamer` + `mathsteps` ile AI halüsinasyon doğrulayıcı ve adım adım çözüm kırılımı. |
| **M3** | `src/services/mathStudio/lgsScenarioGenerator.ts` | `gemini-3.8-flash` + Zod şeması ile MEB kazanımlı açık uçlu senaryo, `pedagogicalNote`, 3 ipucu ve rubrik üretimi. |
| **M4** | `src/services/hybridStudio/strategies/buildMathCharts.ts`, `buildGeometryDiagram.ts` | `d3-scale` / `jsxgraph` ile lokal `(0,0)` orijinli headless `HybridObjectSpec[]` geometri ve veri analizi grafikleri. |
| **M5** | `src/components/MathStudio/` | Kazanım ağacı seçici, A/B grubu butonu, KaTeX önizleme, Hibrit Stüdyo'ya aktarım ve vektörel PDF export. |
| **M6** | `tests/mathVerifier.test.ts`, `tests/lgsScenario.test.ts`, `tests/mathVisuals.test.ts` | Deterministik doğrulama, seed tekrarlanabilirliği, `showSolution: false` sızdırmazlık ve rubrik toplam puan testleri. |

---

## 6. Üretime Hazır Uygulama Şablonları

### 6.1. Deterministik Tohum & A/B Grubu Motoru (`mathSeedEngine.ts`)

```typescript
import seedrandom from 'seedrandom';

export class MathSeedEngine {
  private rng: seedrandom.PRNG;

  constructor(public readonly seed: string) {
    this.rng = seedrandom(seed);
  }

  public int(min: number, max: number): number {
    return Math.floor(this.rng() * (max - min + 1)) + min;
  }

  public pick<T>(items: readonly T[]): T {
    return items[this.int(0, items.length - 1)];
  }

  /** Aynı kazanımdan A/B grubu paralel sınav varyantı üretir */
  public static createVariantSeed(baseSeed: string, group: 'A' | 'B'): string {
    return `${baseSeed}::GROUP_${group}`;
  }
}
```

### 6.2. Sıfır Halüsinasyon Doğrulayıcı (`mathVerifier.ts`)

```typescript
import { evaluate } from 'mathjs';
import nerdamer from 'nerdamer';
import 'nerdamer/Algebra';
import { AppError } from '../../utils/AppError';

export function verifyNumericOrSymbolic(
  expression: string,
  expectedAnswer: string
): { valid: boolean; computed: string } {
  try {
    const computed = String(evaluate(expression));
    const normalizedExpected = String(evaluate(expectedAnswer));
    if (computed === normalizedExpected) {
      return { valid: true, computed };
    }
  } catch {
    // Sayısal değilse sembolik CAS (nerdamer) ile doğrula
    try {
      const diff = nerdamer(`simplify((${expression}) - (${expectedAnswer}))`).text();
      if (diff === '0') {
        return { valid: true, computed: expectedAnswer };
      }
    } catch {
      // Doğrulama başarısız
    }
  }

  throw new AppError(
    'Üretilen matematiksel ifade doğrulanamadı.',
    'MATH_VERIFICATION_FAILED',
    422,
    { expression, expectedAnswer },
    true
  );
}
```

### 6.3. Zod Şeması & `pedagogicalNote` Zorunluluğu (`lgsScenarioSchema.ts`)

```typescript
import { z } from 'zod';

export const lgsScenarioSchema = z.object({
  mebCode: z.string().regex(/^M\.\d+\.\d+\.\d+\.\d+$/),
  difficulty: z.enum(['Temel', 'Orta', 'LGS_Yeni_Nesil']),
  title: z.string().min(5),
  storyText: z.string().min(20),
  questionText: z.string().min(10),
  verifiedAnswer: z.string().min(1),
  hints: z.tuple([z.string().min(5), z.string().min(5), z.string().min(5)]),
  solutionSteps: z.array(z.string().min(3)).min(1),
  rubric: z
    .array(
      z.object({
        stepNumber: z.number().int().positive(),
        description: z.string().min(5),
        points: z.number().positive(),
      })
    )
    .min(1),
  pedagogicalNote: z.string().min(15),
});
```

---

## 7. Test Matrisi ve Kalite Kapıları (Faz M6)

| Test Dosyası | Doğrulanan Kurallar | Hedef Test |
| :--- | :--- | :---: |
| `tests/mathVerifier.test.ts` | `mathjs` birim/işlem doğrulama, `nerdamer` sembolik denklem kontrolü, hatalı AI çıktısında `AppError` fırlatma | 6 |
| `tests/lgsScenario.test.ts` | `seedrandom` ile A/B grubu tekrarlanabilirliği, `pedagogicalNote` zorunluluğu, `showSolution: false` iken cevap gizliliği | 6 |
| `tests/mathVisuals.test.ts` | `jsxgraph` / `d3-scale` lokal `(0,0)` orijin kuralı, `strokeUniform: true`, A4 marj sınırları | 5 |

### Zorunlu Çalıştırma Komutları

```bash
npx vitest run tests/math*.test.ts tests/lgs*.test.ts
npx tsc --noEmit
npm run build
```

---

## 8. Zorunlu Kalite & Kabul Kapıları

1. **Sıfır Halüsinasyon:** AI tarafından üretilen her sayısal cevap `mathjs` / `nerdamer` doğrulamasından geçemezse `AppError('MATH_VERIFICATION_FAILED')` fırlatılır ve otomatik yeniden denenir.
2. **Sızdırmazlık:** Öğrenci A4 çıktısında `verifiedAnswer`, `solutionSteps` ve `rubric` alanları kesinlikle render edilmez (`showSolution === false`).
3. **Seed Tekrarlanabilirliği:** Aynı `seed` ile üretilen iki kâğıt birebir aynı sayısal değerleri ve cevap anahtarını üretir.
4. **Derleme & Test:** `npx tsc --noEmit` (0 hata), `npx vitest run tests/math*.test.ts` (%100 yeşil) ve `npm run build` başarılı olmalıdır.
