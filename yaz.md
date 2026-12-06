# bdmind Yazdırma & PDF Modülleri Analizi ve Geliştirme Planı

> **Tarih:** 2026-12-06  
> **Kapsam:** `src/utils/print/`, `src/utils/printService.ts`, `src/utils/sinavPdfGenerator.ts`, `src/utils/buildFasciclePdf.tsx`, `src/services/pdf/` ve ilişkili UI/Export bileşenleri.

---

## 1. Mevcut Yazdırma ve PDF Mimarisi Nasıl Çalışıyor?

Uygulamada şu an **4 farklı** yazdırma / PDF üretim hattı bulunmaktadır:

1. **Ana Yazdırma & PDF Motoru (`src/utils/print/` + `src/utils/printService.ts`)**
   - **`CSSInjector.ts`**: `@page` kurallarını (`8mm` margin), `body.printing-mode` izolasyonunu ve Print Lock CSS kurallarını DOM'a enjekte eder.
   - **`CaptureEngine.ts`**: `preloadFontsForCapture()` ile `Lexend`, `Inter`, `OpenDyslexic` vb. web fontlarını önceden yükler; `onCloneForCapture()` ile stilleri ve `@font-face` kurallarını klon dokümana taşır; `pixelLockElement()` ve `stripScalesAndTransforms()` ile `html2canvas` öncesi piksel sabitleme yapar.
   - **`SmartLayout.ts` & `SmartGridPaginator.ts`**: İçeriği kağıt boyutuna göre sayfalara böler; soru/kart/tablo satırlarının ortadan kesilmesini önler.
   - **`OverlayPrinter.ts`**: DOM klonlama veya `html2canvas` yakalaması sonrası `#print-overlay` katmanı oluşturup `window.print()` tetikler (tablet uyumluluğu için 350ms gecikme ile).
   - **`PDFGenerator.ts` (v4.0)**: `html2canvas` + `jsPDF` kullanarak sayfaları raster görüntüye (PNG/JPEG) çevirir, `pdfChrome.ts` ile alt bilgi ("Sayfa x / y"), yer imleri (outline) ve KVKK Madde 6 uyumlu güvenli metadata ekler.
2. **Sınav PDF Üreticisi (`src/utils/sinavPdfGenerator.ts`)**
   - Doğrudan `jsPDF` API'si ile metin/çizim basar. Çok sütunlu (`1 | 2` sütun) A4 sınav kağıdı üretir.
3. **Fasikül & Stüdyo Vektör PDF (`src/utils/buildFasciclePdf.tsx`, `src/services/pdf/superStudioPdf.tsx`)**
   - `@react-pdf/renderer` (`^4.3.2`) kullanarak React bileşenlerinden (`<Document>`, `<Page>`, `<View>`, `<Text>`) vektörel PDF üretir.
4. **Hibrit Stüdyo Vektör Export (`src/services/hybridStudio/vectorPdfExport.ts`) & Okuma Değerlendirme PDF (`ReadingAssessmentPdfGenerator.ts`)**
   - Özel stüdyo çıktıları için özelleşmiş PDF/SVG dışa aktarım modülleri.

---

## 2. Tespit Edilen Eksikler ve Hatalar

1. **Raster (Görüntü) Tabanlı PDF Kalitesi ve Boyutu (`PDFGenerator.ts`)**
   - `html2canvas` (`^1.4.1`) çıktıyı piksel tabanlı (PNG/JPEG) ürettiği için PDF içinde **metin seçimi/kopyalama yapılamıyor**, yakınlaştırmada bulanıklaşma oluyor ve çok sayfalı fasiküllerde dosya boyutu hızla büyüyor.
2. **Modern CSS Uyumsuzluğu (`html2canvas` v1.4.1)**
   - `html2canvas` uzun süredir güncellenmiyor; Tailwind CSS v4'te varsayılan olan `oklch()` / `lab()` / `color-mix()` renk fonksiyonlarını, `backdrop-blur` efektlerini ve bazı karmaşık CSS Grid/SVG özelliklerini parse ederken hata fırlatabiliyor veya boş/bozuk render üretebiliyor.
3. **Türkçe Karakter Kaybı (`sinavPdfGenerator.ts`)**
   - `jsPDF` içinde yerleşik `helvetica` (WinAnsi) fontu kullanıldığı için `Ğ, Ş, İ, ı` karakterleri `pdfSafeText()` ile ASCII'ye (`G, S, I, i`) dönüştürülüyor. Gerçek Türkçe karakterler ve disleksi dostu `Lexend` fontu sınav PDF'lerinde basılamıyor.
4. **İstemci (Client-Side) Bellek Sınırları ve `api/export-pdf.ts` Eksikliği**
   - Dokümanlarda adı geçmesine rağmen `api/export-pdf.ts` sunucu endpoint'i mevcut değil. Tüm ağır çoklu sayfa PDF üretimi tarayıcı RAM'inde yapılıyor; düşük bellekli tablet/mobil cihazlarda sekme çökmesi (OOM) riski var.
5. **Çoklu Motor Parçalanması (Bakım Maliyeti)**
   - 4 farklı PDF/yazdırma hattı farklı kenar boşlukları, farklı font yükleme davranışları ve farklı hata yönetimi kullanıyor; bu da tutarsız çıktı riskini artırıyor.
6. **Test Ortamı Kısıtı**
   - `tests/printService.test.ts` (25 test), `tests/printPdfChrome.test.ts` (22 test) ve `tests/printPagination.test.ts` (5 test) geçiyor; ancak jsdom ortamında `HTMLCanvasElement.getContext()` ve `toDataURL()` implemente edilmediği için gerçek canvas/PDF piksel doğrulaması yalnızca E2E (`tests/e2e/print*.spec.ts`) ile yapılabiliyor.

---

## 3. Tek Merkezli & Özelleştirilebilir Yazdırma Mimarisi İçin Popüler GitHub Repoları

Uygulamanın **tek bir ana yazdırma çekirdeği (`UnifiedPrintEngine`)** üzerinden yönetilmesi, ancak her modülün (Sınav, Fasikül, Çalışma Kâğıdı, Hibrit Stüdyo, Değerlendirme) kendi ihtiyacına göre **özelleştirilebilir adaptör/profil (`PrintProfile` & `PrintAdapter`)** kullanabilmesi için taranan popüler GitHub repoları:

| Araç / GitHub Reposu | Rolü (Tek Merkez İçindeki Yeri) | Özelleştirilebilirlik & Avantajları |
| :--- | :--- | :--- |
| **`yorickshan/html2canvas-pro`** | **Raster Adapter (v2)** | `html2canvas` yerine drop-in replacement. `oklch()`, `lab()`, `color-mix()` desteğiyle Tailwind v4 ve modern CSS'i hatasız yakalar. |
| **`bubkoo/html-to-image`** | **Hızlı SVG/PNG Adapter** | DOM → SVG `<foreignObject>` dönüşümü. `GraphicRenderer` ve yoğun SVG/Vektör sayfaları için piksel keskinliğinde, yüksek hızlı yakalama sağlar. |
| **`MatthewHerbst/react-to-print`** | **Native Print Dialog Adapter** | React bileşenlerini gizli iframe üzerinden `window.print()`'e gönderir. Mevcut `OverlayPrinter.ts` ile birleştirilerek tarayıcı önizlemesini standartlaştırır. |
| **`pagedjs/pagedjs`** | **Sayfalama & W3C Paged Media Motoru** | `@page`, running header/footer, sayfa numarası ve taşma kontrolünü W3C standardına taşır. `SmartLayout.ts`'in özelleştirilebilir sayfa kurallarıyla birleşir. |
| **`@react-pdf/renderer`** *(Mevcut)* | **Vektör PDF Adapter** | Sınav, Fasikül ve Değerlendirme gibi yapılandırılmış belgelerde %100 seçilebilir metin, küçük dosya boyutu ve `Lexend` font gömme imkânı sunar. |
| **`Hopding/pdf-lib`** | **PDF Birleştirme & Damgalama Motoru** | Farklı adaptörlerden (ör. 1. sayfa `@react-pdf`, 2. sayfa `html2canvas-pro` görseli) gelen PDF'leri tek dosyada birleştirir, KVKK güvenli metadata ve alt bilgi damgalar. |
| **`microsoft/playwright` / `puppeteer`** | **Serverless Ağır PDF Adapter (`api/export-pdf.ts`)** | 10+ sayfalık fasikül ve kitapçıklar için istemci RAM'ini yormadan headless Chromium ile %100 birebir vektörel PDF üretir. |

---

## 4. Tek Merkezli & Özelleştirilebilir Ana Yazdırma Modülü Planı (`UnifiedPrintEngine`)

Tüm dağınık yazdırma yollarını (`print/`, `sinavPdfGenerator.ts`, `buildFasciclePdf.tsx`, `superStudioPdf.tsx`, `vectorPdfExport.ts`) **tek bir merkezde** toplayıp, her modülün kendi ayarlarını geçebildiği **Plugin/Adapter** mimarisi:

### Hedef Mimari (`src/utils/print/UnifiedPrintEngine.ts`)
```text
[Herhangi Bir Modül: Sınav / Fasikül / Çalışma Kâğıdı / Stüdyo]
                          │
                          ▼  (PrintRequest + PrintProfile)
            ┌─────────────────────────────┐
            │    UnifiedPrintEngine       │  ← Tek Merkez (KVKK, Font, Margin, Progress, AppError)
            └─────────────────────────────┘
                          │
        ┌─────────────────┼─────────────────┬─────────────────┐
        ▼                 ▼                 ▼                 ▼
  [NativePrint]     [RasterPDF]       [VectorPDF]       [ServerPDF]
  OverlayPrinter   html2canvas-pro   @react-pdf /      Playwright
  + Paged.js       + html-to-image   pdf-lib (TTF)     api/export-pdf
```

### Özelleştirilebilirlik Katmanı (`PrintProfile`)
Her modül tek merkezi çağırırken yalnızca kendi profilini verir:
- **`paperSize` & `orientation`**: `'A4' | 'Extreme_Dikey' | 'Extreme_Yatay' | 'Letter'`
- **`engine`**: `'auto' | 'native-print' | 'raster-pdf' | 'vector-pdf' | 'server-pdf'`
- **`marginsMm` & `columns`**: Modüle özel kenar boşluğu ve sütun sayısı (ör. Sınav için `1 | 2` sütun)
- **`headerFooter` & `watermark`**: Özelleştirilebilir üst/alt bilgi, sayfa numarası ve filigran
- **`hooks`**: `beforeCapture`, `afterPaginate`, `onProgress` gibi yaşam döngüsü kancaları

---

## 5. Uygulama Fazları (Güncellenmiş)

### Faz 1: Tek Merkez İskeleti & Kritik Hata Giderimi (1–2 Gün)
1. **`html2canvas` → `html2canvas-pro` Geçişi:** `CaptureEngine.ts` ve `PDFGenerator.ts` içindeki `oklch()` / modern CSS hataları sıfırlanır.
2. **`UnifiedPrintEngine` Giriş Noktası:** `printService.ts` tüm modüllerin çağırdığı tek merkez (`printService.execute(request, profile)`) haline getirilir.
3. **`sinavPdfGenerator.ts` Türkçe Font Desteği:** `Lexend-Regular.ttf` ve `Lexend-Bold.ttf` gömülerek `pdfSafeText` ASCII kaybı giderilir.

### Faz 2: Adaptörlerin Bağlanması & Özelleştirilebilir Profiller (1 Hafta)
1. **`pdf-lib` + `@react-pdf/renderer` Entegrasyonu:** Yapılandırılmış metinler vektörel üretilir; karmaşık görsel sayfalarla `pdf-lib` üzerinden tek PDF'te birleştirilir.
2. **`html-to-image` & `Paged.js` Adaptörleri:** SVG/Grafik yoğun sayfalar `html-to-image` ile, çok sayfalı tarayıcı yazdırmaları `Paged.js` + `OverlayPrinter` ile standartlaştırılır.
3. **Modül Profilleri:** `ExamPrintProfile`, `FasciclePrintProfile`, `WorksheetPrintProfile`, `StudioPrintProfile` tanımlanarak tüm eski bağımsız generator'lar bu profillere yönlendirilir.

### Faz 3: Serverless Ağır PDF & Tam Test Kapsamı (1–2 Hafta)
1. **`api/export-pdf.ts` (Playwright/Chromium):** 10+ sayfalık fasiküller için sunucu tarafı vektörel PDF hattı (`RateLimiter` + `AppError` uyumlu) eklenir.
2. **Merkezi KVKK & Pedagojik Denetim:** Tüm adaptörler `buildSafePdfMetadata` (KVKK Madde 6) ve `pedagogicalNote` kontrolünden tek merkezde geçer.
3. **E2E Regresyon Paketi:** `tests/e2e/print*.spec.ts` testleri CI/CD hattına bağlanır.
