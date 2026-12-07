# Ultra Etkinlik Stüdyosu (UES) — Kapsamlı Kullanım ve Mimari Rehberi

**Ultra Etkinlik Stüdyosu**, bdmind platformunda disleksi, DEHB ve özel öğrenme güçlüğü desteği alan öğrenciler için kişiselleştirilmiş, A4 baskıya hazır ve yüksek kaliteli eğitim materyalleri üreten modüldür.

---

## 1. Nasıl Çalışır? (4 Adımlı Üretim Akışı)

Stüdyo arayüzü [ActivityStudio/index.tsx](file:///c:/Users/Administrator/Desktop/oogmatik/src/components/ActivityStudio/index.tsx) üzerinden yönetilir ve [App.tsx](file:///c:/Users/Administrator/Desktop/oogmatik/src/App.tsx) içindeki `activity-studio` rotasıyla açılır:

1. **1. Hedef (Goal):**
   - Öğretmen etkinlik konusunu, kullanılacak deterministik motoru (`Kelime Avı`, `Sudoku`, `Labirent`, `Türkçe Heceleme`, `Matematik Alıştırması`) ve ZPD zorluk seviyesini (1–10) seçer.
   - [activityStudioService.ts](file:///c:/Users/Administrator/Desktop/oogmatik/src/services/activityStudioService.ts) içindeki `generateActivityStudio()` ve `buildStudioBlocks()` çalışarak her biri `pedagogicalNote` ve A4 koordinatları (`x, y, width, height`) içeren `ContentBlock[]` blokları üretir.
2. **2. İçerik Düzenleme (Tiptap):**
   - [TiptapBlockEditor.tsx](file:///c:/Users/Administrator/Desktop/oogmatik/src/components/ActivityStudio/TiptapBlockEditor.tsx) ile üretilen metin ve yönergeler `Lexend` font standardı korunarak doğrudan düzenlenir.
3. **3. A4 Yerleşim (Fabric.js):**
   - [FabricA4Canvas.tsx](file:///c:/Users/Administrator/Desktop/oogmatik/src/components/ActivityStudio/FabricA4Canvas.tsx) ile bloklar `794×1123` (A4 96 DPI) sahnesi üzerinde sürükle-bırak ile konumlandırılır.
4. **4. A4 Önizleme & Dışa Aktarım (Paged.js + PDF + Word):**
   - [PagedA4Preview.tsx](file:///c:/Users/Administrator/Desktop/oogmatik/src/components/ActivityStudio/PagedA4Preview.tsx) ile `pagedjs` sayfalama önizlemesi yapılır, kelime avı / Sudoku / labirent ızgaraları render edilir.
   - **A4 PDF İndir:** `jsPDF` ile sağ üst köşeye dijital QR kod gömülü, KVKK Madde 6 uyumlu (öğrenci adı, tanı ve skor ayrımı korunarak) PDF indirilir.
   - **Word (.docx) İndir:** [docxExporter.ts](file:///c:/Users/Administrator/Desktop/oogmatik/src/services/activityStudio/docxExporter.ts) ile `Lexend` fontlu düzenlenebilir Word belgesi indirilir.

---

## 2. Entegre Edilen Motorlar ve Kütüphaneler

### Üretim & Algoritma Motorları ([puzzleEngines.ts](file:///c:/Users/Administrator/Desktop/oogmatik/src/services/activityStudio/puzzleEngines.ts))
- **`sudoku-core`:** ZPD seviyesine (1–10) göre çözümlü Sudoku üretimi ve anlık fallback.
- **`generate-maze`:** Deterministik labirent ızgarası üretimi.
- **`hypher` + `hyphenation.tr`:** Disleksi dostu Türkçe heceleme (`syllabifyTurkishText`).
- **`mathjs`:** ZPD seviyesine göre negatif sonuç çıkarmayan matematik alıştırmaları (`generateMathExercises`).
- **`qrcode`:** Basılı çalışma kâğıdını dijital cevap anahtarına bağlayan QR kod üretimi (`generateActivityQrCode`).
- **`isomorphic-dompurify`:** XSS ve zararlı HTML etiketlerine karşı metin temizleme (`sanitizeStudioText`).
- **`@dagrejs/dagre`:** Konu ve becerilerden otomatik hizalı kavram haritası yerleşimi (`generateConceptMapLayout`).

### Premium Yardımcı Araç Seti ([premiumToolbelt.ts](file:///c:/Users/Administrator/Desktop/oogmatik/src/services/activityStudio/premiumToolbelt.ts))
- **`seedrandom`:** Tekrarlanabilir etkinlik üretimi için tohumlu rastgele sayı üreteci.
- **`colord` (a11y):** WCAG AA/AAA kontrast doğrulaması (`isAccessibleContrast`).
- **`simple-statistics`:** Zorluk skorlarının ortalama ve standart sapma analizi.
- **`d3-scale` & `d3-shape`:** ZPD ölçekleme ve saf SVG eğri yolu üretimi.
- **`potpack`:** A4 bloklarının çakışmasız paketlenmesi (`packA4Blocks`).
- **`katex`:** Matematik ifadelerinin erişilebilir HTML/MathML çıktısına dönüştürülmesi.
- **`jszip`:** Çoklu etkinlik dosyalarının tek `.zip` paketinde toplanması.
- **`pdf-lib`:** PDF metadata sanitizasyonu.
- **`ts-fsrs`:** Öğrenci performansına göre aralıklı tekrar (Spaced Repetition) planlaması.
- **`polygon-clipping`:** Geometri etkinlikleri için çokgen kesişim hesaplaması.

### Görsel & Editör Bileşenleri
- **`@tiptap/react`:** Inline metin editörü.
- **`fabric`:** A4 sürükle-bırak canvas sahnesi.
- **`roughjs`:** [RoughSvgBlock.tsx](file:///c:/Users/Administrator/Desktop/oogmatik/src/components/ActivityStudio/RoughSvgBlock.tsx) ile yüksek kontrastlı el çizimi hissiyatlı SVG çerçeveler.
- **`pagedjs` & `jspdf` & `docx` & `file-saver`:** Baskıya hazır A4 sayfalama, PDF ve Word çıktıları.

---

## 3. Doğrulama
- **TypeScript (`npx tsc --noEmit`):** 0 hata.
- **Vitest ([activityStudioSmoke.test.ts](file:///c:/Users/Administrator/Desktop/oogmatik/tests/activityStudioSmoke.test.ts)):** 10/10 duman testi geçer durumda.
