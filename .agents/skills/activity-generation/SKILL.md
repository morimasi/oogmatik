---
name: activity-generation
description: bdmind platformunda sıfır hata ve sıfır boş sayfa garantili 5 aşamalı otonom etkinlik üretim, doğrulama, render ve A4 baskı becerisi.
---

# Etkinlik Üretim Becerisi (5 Aşamalı Üretim Hattı)

Bu beceri, bdmind platformunda yeni etkinlik üretirken veya mevcut jeneratörleri güncellerken uyulması gereken zorunlu 5 aşamalı mimariyi tanımlar.

## Aşama 1: Girdi & ZPD Doğrulaması
- Tüm girdiler `utils/schemas.ts` içindeki Zod şemalarından geçer.
- `LearningDisabilityProfile` (`dyslexia | dyscalculia | adhd | mixed`) ve `AgeGroup` (`5-7 | 8-10 | 11-13 | 14+`) zorunludur.
- `options.activityType` değeri `ActivityService.generate()` tarafından otomatik enjekte edilir.

## Aşama 2: AI / Offline Üretim
- **AI Hattı**: `withAI()` → `SmartFallbackGenerator` → `WorksheetBuilder.build()`. Büyük batch (>10) istekleri `ActivityService` tarafından 5'erli paralel alt gruplara bölünür.
- **Yapılandırılmış Çıktı**: Gemini JSON şemaları için `zod-to-json-schema` ile Zod şemalarından doğrudan JSON Schema üretilir; halüsinasyon ve eksik alan riski sıfırlanır.
- **Offline Hattı**: `src/services/offlineGenerators/` altındaki üreticiler `WorksheetBuilder` veya domain-özgü tiplerle zengin A4 blokları üretir; `as any` kullanımı yasaktır.

## Aşama 3: Şema & Pedagojik Koruma
- Her aktivite çıktısında `pedagogicalNote` (öğretmene "neden" açıklaması) **zorunludur**.
- Tanı koyucu dil ("disleksisi var") yasaktır; bunun yerine "disleksi desteği odaklı" kullanılır.
- Hatalı veya eksik AI çıktıları sessizce boş sayfa üretmez; `AppError` (`utils/AppError.ts`) fırlatılır.

## Aşama 4: Sheet & İnfografik Yönlendirmesi
- `src/constants.ts`: Her yeni aktivite `ACTIVITY_CATEGORIES` içinde kategorize edilmelidir (%100 tam kapsam).
- `SheetRenderer.tsx`:
  - `INFOGRAPHIC_*` türleri `InfographicRenderer` ile korunur (`INFOGRAPHIC_CONCEPT_MAP` → `ConceptMapSheet`).
  - `SemanticLinkerSheet`, `LegacyRenderer` ve `UnifiedContentRenderer` yönlendirmeleri doğrulanır.

## Aşama 5: Tek Sayfa A4 Baskı & KVKK
- `UnifiedPrintEngine` (`printService.generatePdf` / `api/export-pdf.ts`) kullanılır.
- `fitToSinglePage` ve `SINGLE_PAGE_ITEM_BUDGET` ile A4 taşmaları engellenir.
- KVKK DOM maskeleme, vektör QR ve Türkçe font (`Latin-1`) normalizasyonu korunur.

---

## 6. Entegre Edilmiş Profesyonel Kütüphane & Araç Matrisi

Ajanlar etkinlik üretirken sıfırdan mantık yazmak yerine projede kurulu aşağıdaki profesyonel kütüphaneleri kullanmalıdır:

| Alan | Kurulu Paketler | Kullanım Amacı |
|------|-----------------|----------------|
| **Şema & AI Çıktı** | `zod`, `zod-to-json-schema`, `@google/generative-ai` | Gemini yapılandırılmış JSON şemaları ve kesin tip doğrulama |
| **Matematik & Adım Çözüm** | `mathjs`, `mathsteps`, `nerdamer`, `@cortex-js/compute-engine`, `katex`, `simple-statistics`, `seedrandom` | Deterministik soru üretimi, adım adım çözüm, cebir ve istatistik |
| **Geometri, Grafik & Çizim** | `jsxgraph`, `roughjs`, `@xyflow/react`, `@dagrejs/dagre`, `@visx/scale`, `d3-shape`, `recharts`, `potpack`, `rot-js`, `colord` | İnteraktif geometri, el çizimi (hand-drawn) SVG, kavram haritası yerleşimi, labirent/ızgara üretimi, WCAG kontrast |
| **Türkçe Heceleme & Font** | `hyphenation.tr`, `hypher`, `opentype.js` | Disleksi dostu Türkçe heceleme, satır sonu bölme ve font metrikleri |
| **Baskı, PDF & Dışa Aktarım** | `pdf-lib`, `jspdf`, `@react-pdf/renderer`, `svg2pdf.js`, `html2canvas-pro`, `html-to-image`, `docx`, `qrcode` | Vektörel PDF, A4 MediaBox normalizasyonu, SVG→PDF, DOCX ve vektör QR |
| **Zengin Metin & İş Birliği** | `@tiptap/react`, `@tiptap/starter-kit`, `yjs`, `y-indexeddb` | Editör tabanlı etkinlikler ve çevrimdışı/gerçek zamanlı senkronizasyon |
| **Adaptif Öğrenme & Arama** | `ts-fsrs`, `glicko2.ts`, `@orama/orama`, `isomorphic-dompurify` | Aralıklı tekrar (FSRS), ZPD/zorluk kalibrasyonu, hızlı arama ve XSS temizliği |

---

## 7. Önerilen Açık Kaynak GitHub Repoları (Yeni Etkinlik Becerileri)

Yeni etkinlik türleri geliştirirken aşağıdaki TypeScript/React uyumlu açık kaynak repolar referans veya modül olarak entegre edilebilir:

| Kategori | GitHub Reposu | Kullanım Alanı |
|----------|---------------|----------------|
| **Matematik Görev Üretimi** | `ArtemZhyto/math-tasks-generator` | Kısıtlı değişkenlerle dinamik matematik sorusu, şık ve kesir üretimi |
| **Labirent & Mekansal** | `generate-maze` *(kurulu)* / `rot-js` *(kurulu)* | Prosedürel labirent üretimi (Görsel & Mekansal etkinlikler için) |
| **Çapraz Bulmaca** | `@jaredreisinger/react-crossword` *(kurulu)* | İnteraktif ve A4 uyumlu kelime/kavram bulmacaları |
| **Erişilebilir SVG & Ses** | `maidr` *(kurulu)* | Karmaşık SVG grafiklerin klavye, ses ve alternatif metinle erişilebilir kılınması |


---

## 8. Zorunlu 6-Nokta Modüler Etkinlik Kayıt Protokolü

Yeni bir etkinlik eklerken tüm ajanlar aşağıdaki 6 dosyayı **tek seferde ve modüler olarak** tamamlamak zorundadır (aksi halde etkinlik menüde veya ayarlar panelinde görünmez):

1. `src/types/activity.ts` → `ActivityType` enum içine benzersiz anahtar ekle.
2. `src/constants.ts` → `ACTIVITY_CATEGORIES` içindeki uygun kategoriye (`reading-verbal`, `reading-comprehension`, `math-logic`, `visual-perception` vb.) ekle.
3. `src/constants/activities.ts` → `ACTIVITIES` dizisine `id`, `title`, `description`, `icon`, `defaultStyle` ekle.
4. `src/services/offlineGenerators/<etkinlik>.ts` + `index.ts` → `compactSheetHelper.ts` (`buildCompactWorksheet`, `resolveCompactCount`, `resolveEffectiveDifficulty`) kullanarak A4 kompakt uyumlu (`printProfile: 'worksheet'`, `singlePageFit: true`, `pedagogicalNote`) kendi modüler üreticisini oluştur ve `index.ts`'ten export et.
   - **Gerçek Zorluk & Öğrenci Profili Standardı**: `Kolay / Orta / Zor` zorluk seviyeleri yalnızca başlıkta yazı olarak kalmaz; madde sayısını, kelime/sayı büyüklüğünü, çeldirici varlığını ve ipucu desteğini gerçekten ölçekler. Ayrıca `options.studentProfile` (`ageGroup`, `learningDisabilityProfile`) bilgisi verildiğinde içerik ve `pedagogicalNote` atanan öğrencinin ZPD seviyesine göre otomatik uyarlanır.
5. `src/services/generators/registry.ts` → `offline` (modüler offline üretici), `ai` (varsa `withAI()` destekli `src/services/generators/<etkinlik>.ts` veya hibrit fallback) ve `defaultOptions` (`difficulty`, `itemCount`, `customParams`) kaydını ekle.
6. `src/components/activity-configs/<Etkinlik>Config.tsx` + `index.ts` → `SharedConfigComponents` kullanarak kendi modüler ayar panelini oluştur ve `index.ts` kayıt haritasına ekle.
   - **Ayar Paneli Zenginlik Standardı**: Ayar paneli asla 1–2 basit seçenekten ibaret olamaz. En az **3–5 anlamlı ve üretimi doğrudan değiştiren** kontrol (`CompactToggleGroup`, `CompactCounter`, `ConfigToggleRow`, `ConfigInput`) içermelidir (ör. konu/senaryo, madde sayısı, görsel/düzen stili, ipucu/destek aç-kapa, çeldirici/ayna tuzağı veya format seçimi). Paneldeki her kontrol `customParams` üzerinden hem Offline hem AI çıktısına doğrudan etki etmelidir.


---

## 9. Tariften veya PDF/Görselden Birebir Global Etkinlik Üretim Protokolü

Kullanıcı **"şu etkinliği ekle"** diye tarif ettiğinde veya **"bu PDF/görseldeki etkinliğin birebir aynısını global etkinlik olarak ekle"** dediğinde ajanlar şu sırayı otomatik uygular:

1. **Mimari DNA Çıkarma (PDF / Görsel / Tarif Analizi)**:
   - Kaynak PDF/görseldeki **bölüm hiyerarşisini**, **tablo/ızgara yapısını**, **yönerge dilini**, **SVG/geometrik şekil ihtiyacını**, **özelleştirilebilir parametreleri** (`customParams`) ve **pedagojik hedefi** çıkar.
   - Birebir kopyalama yapılırken telifli marka/isim varsa temizlenir; ancak görsel düzen, sütun sayısı, soru tipi ve A4 kompakt yerleşimi birebir korunur.
2. **6-Nokta Modüler Etkinlik Kurulumu** (Bölüm 8'deki tüm 6 dosya tek seferde oluşturulur):
   - Modüler generator (`src/services/offlineGenerators/<etkinlik>.ts`) hem **Hızlı/Offline** hem **AI (`withAI` / `registry.ts`)** modunda seçilen tüm ayarlara (`difficulty`, `itemCount`, `customParams`) birebir tepki verir.
   - Eğer etkinlik özel bir görsel/SVG/interaktif tablo gerektiriyorsa `layoutArchitecture.blocks` (`header`, `table`, `grid`, `cloze_test`, `svg_shape`, `dual_column`) veya özel `SheetRenderer` bileşeni ile sıfır boş sayfa garantilenir.
3. **Tek Sayfa A4 & Yazdırma Motoru Kilidi**:
   - Çıktıda `printProfile: 'worksheet'`, `singlePageFit: true`, `layoutArchitecture.compact: true` ve `pedagogicalNote` zorunludur.
4. **Otomatik Doğrulama**:
   - Yeni etkinlik için `tests/<etkinlik>.test.ts` yazılarak `npm run test:run` çalıştırılır; 6-nokta denetimi (enum, kategori, `ACTIVITIES`, generator, `registry.ts`, modüler `Config.tsx`) sıfır eksikle geçmeden işlem tamamlanmış sayılmaz.
