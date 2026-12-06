# Global Etkinlikler — Tek Sayfa (1x A4) Sığdırma & Yazdırma Uyum Planı (Ayrıntılı Final)

> **Tarih:** 2026-12-06  
> **Hedef:** Tüm global etkinliklerin (6 kategori, 65+ aktivite, 87 sheet bileşeni) varsayılan üretimde **tek bir A4 çalışma sayfasına** (`210mm x 297mm`, `8mm` marj, `contentWidthPx ≈ 732px`, `contentHeightPx ≈ 1010px` footer hariç) hatasız sığması; kullanıcı `worksheetCount > 1` seçtiğinde ise çoklu varyasyon üretebilmesi.

---

## 1. Kod Tabanından Doğrulanan Kök Nedenler

1. **Merkezi Tek Sayfa Bütçesi (`SINGLE_PAGE_ITEM_BUDGET`) Eksikliği:**
   - `src/services/generators/registry.ts` içinde varsayılan yoğunluklar her jeneratöre dağılmış durumda (ör. `opt.itemCount || opt.count || 6`). Tek A4 (`~1010px`) yüksekliğine göre kalibre edilmiş merkezi bir üst sınır/varsayılan tablosu yok.
2. **Sheet Bileşenlerinde `min-h-[297mm]` ve Geniş Boşluk Kilidi:**
   - `SmartLayout.ts` (satır 463, 490, 1256) notlarında da görüldüğü üzere, bazı stüdyo/etkinlik sayfaları `minHeight: 297mm` veya `h-[297mm] overflow-hidden` ile kilitleniyor; ayrıca `p-8`, `gap-6`, `mb-8` gibi ekran boşlukları içeriği `1010px` sınırının dışına itip 2. sayfaya taşırıyor.
3. **Yazdırma Motorunda `fitToSinglePage` Kompaktlaştırma Katmanı Eksikliği:**
   - `UnifiedPrintEngine.ts` ve `CSSInjector.ts` içinde 1–2 satırlık (20–60px) taşmalarda otomatik kompakt boşluk/padding daraltması yapan bir kural yok; `SmartLayout` bu durumda içeriği doğrudan 2. sayfaya bölüyor.

---

## 2. Ayrıntılı Uygulama Planı (3 Faz)

### Faz 1: `UnifiedPrintEngine` & `CSSInjector` Tek Sayfa A4 Sığdırma Katmanı

1. **`src/utils/print/types.ts`**
   - `PrintProfile` arayüzüne `fitToSinglePage?: boolean` alanı eklenir (`WORKSHEET_PRINT_PROFILE` ve `STUDIO_PRINT_PROFILE` için varsayılan `true`, `FASCICLE_PRINT_PROFILE` için `false`).
2. **`src/utils/print/CSSInjector.ts`**
   - `ensurePrintStyle()` içine `.bdmind-single-page-fit` CSS kuralları eklenir:
     ```css
     .bdmind-single-page-fit {
       min-height: 0 !important;
       height: auto !important;
       padding: 4mm !important;
     }
     .bdmind-single-page-fit .grid {
       gap: 0.5rem !important;
     }
     .bdmind-single-page-fit > * + * {
       margin-top: 0.4rem !important;
     }
     ```
3. **`src/utils/print/UnifiedPrintEngine.ts`**
   - `applySinglePageFit(selector: string, enabled?: boolean): () => void` yardımcısı eklenir.
   - `executeUnifiedPrint` içinde `profile.fitToSinglePage` aktifse hedef DOM elemanlarına `.bdmind-single-page-fit` sınıfı eklenir, `finally` bloğunda temizlenir.

---

### Faz 2: Merkezi Tek Sayfa Bütçesi (`SINGLE_PAGE_ITEM_BUDGET`) & Generator Kalibrasyonu

1. **Yeni Dosya: `src/services/generators/singlePageBudget.ts`**
   - Tüm global etkinlik kategorileri için `1x A4` madde/soru/bulmaca bütçesini tanımlayan `SINGLE_PAGE_ITEM_BUDGET` ve `applySinglePageBudget(activityType, options)` fonksiyonu yazılır:
     - **Okuduğunu Anlama** (`STORY_COMPREHENSION`, `FIVE_W_ONE_H`, `MISSING_PARTS`, `LOGIC_ERROR_HUNTER`, `STORY_ANALYSIS`, `VISUAL_INTERPRETATION`, `SENTENCE_5W1H`, `INFOGRAPHIC_SHORT_ANSWER`): `defaultItems: 4`, `maxItems: 5`.
     - **Matematik & Mantık** (`FUTOSHIKI`, `KENDOKU`, `ODD_EVEN_SUDOKU`, `MAGIC_PYRAMID`, `CAPSULE_GAME`, `ALGORITHM_GENERATOR`): `defaultItems: 4`, `maxItems: 4` (`2x2` grid).
     - **Görsel & Mekansal** (`VISUAL_ODD_ONE_OUT`, `GRID_DRAWING`, `SYMMETRY_DRAWING`, `ABC_CONNECT`, `FIND_THE_DIFFERENCE`): `defaultItems: 6`, `maxItems: 8`, `maxSvgHeightPx: 420`.
     - **Okuma & Dil / Sosyal & SpLD** (`SEMANTIC_LINKER`, `COLORFUL_SYLLABLE`, `MAP_INSTRUCTION`, `FAMILY_TREE_MATRIX`): `defaultItems: 6`, `maxItems: 8` (2 sütunlu kompakt grid).
   - **Çoklu Sayfa Kuralı:** `options.worksheetCount > 1` ise kullanıcı çoklu varyasyon/sayfa istemiştir; her sayfa yine kendi içinde `maxItems` bütçesine uyar.
2. **Entegrasyon (`src/services/ActivityService.ts` veya `src/services/generators/registry.ts`)**
   - Generator çağrılmadan önce `applySinglePageBudget(activityType, options)` ile `itemCount` / `questionCount` / `count` değerleri tek A4 bütçesine normalize edilir.

---

### Faz 3: Doğrulama & Kabul Kriterleri

1. **Birim Testleri (`tests/unifiedPrintEngine.test.ts` & `tests/singlePageBudget.test.ts`):**
   - `applySinglePageBudget` fonksiyonunun `worksheetCount = 1` iken bütçeyi aşan `itemCount` değerlerini `maxItems` sınırına çektiği doğrulanır.
   - `executeUnifiedPrint` içinde `fitToSinglePage: true` iken `.bdmind-single-page-fit` sınıfının uygulanıp `finally` bloğunda temizlendiği doğrulanır.
2. **Derleme & Build:**
   - `npx tsc --noEmit` → 0 hata.
   - `npx vitest run` (ilgili tüm print ve budget testleri) → %100 geçer.
   - `npm run build` → 0 hata.
