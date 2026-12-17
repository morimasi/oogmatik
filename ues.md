# Ultra Etkinlik Stüdyosu (UES) — Final Mimari, Ekosistem ve Entegrasyon Planı

> **Hazırlayan:** bdmind Ordinaryüs AI Konseyi  
> **Hedef Modül:** Ultra Etkinlik Stüdyosu (`activity-studio` / `useActivityStudioStore.ts` / `activityStudioService.ts`)  
> **Durum:** `package.json` Envanteri ile %100 Senkronize Edilmiş Final Plan  
> **Amaç:** Mevcut iskelet/orkestratör yapısını; sıfır gereksiz bağımlılıkla, gerçek zamanlı sürükle-bırak A4 editörüne, deterministik bulmaca/matematik/vektör üretim motorlarına ve taşmasız A4 PDF/baskı sistemine dönüştürmek.

---

## 1. Mevcut Durum Analizi (Modül & Bağımlılık Denetimi)

Kod tabanı incelemesinde **Ultra Etkinlik Stüdyosu** için altyapı tiplerinin ve store'un hazır olduğu, ancak üretim ve görsel editör katmanlarının henüz bağlanmadığı görülmüştür:

- **Kayıtlı Stüdyo Girişi:** [studios.ts](file:///c:/Users/Administrator/Desktop/oogmatik/src/constants/studios.ts#L104-L110) (`id: 'activity-studio'`, *Ultra Etkinlik Stüdyosu*).
- **State Yönetimi:** [useActivityStudioStore.ts](file:///c:/Users/Administrator/Desktop/oogmatik/src/store/useActivityStudioStore.ts) — 5 adımlı sihirbaz (`goal` → `content` → `customize` → `preview` → `approval`), `ContentBlock[]` (koordinatlı `x, y, width, height, zIndex`), `ThemeConfig`, `CompactA4Config` ve `ExportSettings`.
- **Servis Katmanı:** [activityStudioService.ts](file:///c:/Users/Administrator/Desktop/oogmatik/src/services/activityStudioService.ts) — Şu anda yalnızca `agentService.coordinateAgents(...)` çağırıp `blocks: []` döndüren bir iskelet durumundadır.
- **Tip Tanımları:** [activityStudio.ts](file:///c:/Users/Administrator/Desktop/oogmatik/src/types/activityStudio.ts) — `UltraDifficultyConfig` (1–10 içsel seviye, `scaffoldIntensity`), `StudioGoalConfig`, `ContentBlock` ve `OrchestratorResult` tipleri eksiksiz tanımlanmıştır.

**Kritik Tespit:** Projenin `package.json` dosyasında zaten çok güçlü kütüphaneler (`@tiptap/react` v3, `@excalidraw/excalidraw`, `fabric` v6, `@xyflow/react`, `jsxgraph`, `roughjs`, `d3-shape`, `generate-maze`, `@jaredreisinger/react-crossword`, `hyphenation.tr`, `@react-pdf/renderer`, `jspdf`, `svg2pdf.js`) **halihazırda kurulu** durumdadır. Bu nedenle yeni paket eklemeden önce mevcut envanter UES'ye bağlanmalı, yalnızca gerçekten eksik olan deterministik motorlar eklenmelidir.

---

## 2. Kurulu Envanter vs. Yeni Eklenecek GitHub Repoları

### A. Zaten Kurulu Olan Güçlü Araçlar (Sıfır Ek Maliyetle Hemen Bağlanacaklar)

| Kurulu Paket (`package.json`) | Lisans | UES'deki Rolü ve Entegrasyon Amacı |
| :--- | :--- | :--- |
| **`@tiptap/react` + `@tiptap/starter-kit`** (v3.31.2) | MIT | `content` adımında AI'ın ürettiği metin, soru, tablo ve yönerge bloklarının inline düzenlenmesi. *(Not: BlockNote kurmaya gerek yoktur, Tiptap v3 zaten kurulu.)* |
| **`fabric`** (v6.9.1) | MIT | `customize` adımında `ContentBlock[]` (`x, y, width, height, zIndex`) elemanlarının A4 sahnesi üzerinde sürükle-bırak, döndürme, hizalama ve SVG import/export işlemleri. |
| **`@excalidraw/excalidraw`** (v0.18.1) | MIT | Serbest çizim, altını çizme ve zihin haritası gerektiren açık uçlu etkinlik blokları. |
| **`@xyflow/react` + `@dagrejs/dagre`** (v13 / v3) | MIT | 5N1K akış şemaları, kavram haritaları ve neden-sonuç diyagramlarının otomatik hizalı (Dagre) üretimi. |
| **`jsxgraph` + `roughjs` + `d3-shape` + `katex`** | MIT | Matematik/Geometri etkinliklerinde koordinat sistemi, fonksiyon grafikleri, el çizimi görünümlü şekiller ve kesir/denklem gösterimi. |
| **`generate-maze` + `@jaredreisinger/react-crossword`** | MIT | Labirent ve çengel bulmaca etkinliklerinin deterministik ızgara üretimi. |
| **`hyphenation.tr` + `hypher`** | MIT | Disleksi dostu Türkçe heceleme ve renkli hece (`colorfulSyllable`) bloklarının otomatik ayrıştırılması. |
| **`@react-pdf/renderer` + `jspdf` + `svg2pdf.js`** | MIT | `approval` adımında HTML rasterize etmeden doğrudan **vektörel A4 PDF** çıktısı üretimi. |

### B. Dışarıdan Eklenecek Eksik GitHub Repoları (Yalnızca Gerçek İhtiyaçlar)

| GitHub Reposu / Paket | Lisans | Neden Gerekli? | UES'ye Nasıl Entegre Edilir? |
| :--- | :--- | :--- | :--- |
| **`pagedjs/pagedjs`** | MIT | CSS `@page` kurallarını tarayıcıda uygulayarak uzun etkinlikleri soru ortadan bölünmeden A4 sayfalarına ayırır. | `preview` adımında `CompactA4Config` ayarlarını `@page { size: A4; margin: ... }` kurallarına bağlar. |
| **`rrickgauer/word-search-generator`** | MIT | `package.json`'da kelime avı (word search) motoru yok. AI koordinat hatası yapabilir. | AI'dan sadece konuya uygun kelimeleri alıp, disleksi dostu (yalnızca soldan sağa / yukarıdan aşağıya) ızgarayı deterministik üretir. |
| **`komeilmehranfar/sudoku-core`** | MIT | `package.json`'da adım adım çözümlü Sudoku motoru yok. | `UltraDifficultyConfig.internalLevel` (1–10) değerine göre 4x4, 6x6 veya 9x9 mantık bulmacaları ve cevap anahtarı üretir. |
| **`RenaissancePhilanthropy/geometry-diagram-generator`** *(Opsiyonel API/Mikroservis)* | MIT | Doğal dilden SymPy ile %100 kesin geometrik SVG üretir. | İleri düzey LGS/Geometri çizimlerinde `jsxgraph` ile birlikte referans SVG üretici olarak kullanılır. |

---

## 3. Ultra Etkinlik Stüdyosu İçin 5 Katmanlı Kusursuz Mimari

```text
[1. Hedef & Hibrit Üretim (activityStudioService.ts)]
   ├── Gemini 3.8 Flash / 2.5 Pro → Konu, Yönerge, Sorular, PedagogicalNote (ZPD uyumlu)
   └── Deterministik Motorlar (generate-maze, word-search-generator, sudoku-core, hyphenation.tr)
          │
          ▼
[2. Tip Güvenli Blok Modeli (ContentBlock[] — any yasağı)]
   ├── Blok Tipleri: 'title' | 'question' | 'puzzle-grid' | 'svg-diagram' | 'tracing' | 'flow-map'
   └── Zorunlu Alanlar: id, x, y, width, height, zIndex, pedagogicalNote
          │
          ▼
[3. İnteraktif Editör Katmanı (content & customize adımları)]
   ├── Metin/Soru Düzenleme: @tiptap/react (Lexend font kilitli)
   ├── A4 Sahne & Yerleşim: fabric.js (210x297mm oranlı Snap-to-Grid)
   └── Kavram Haritası/Çizim: @xyflow/react + @excalidraw/excalidraw
          │
          ▼
[4. A4 Sayfalama & Bilişsel Ergonomi (preview adımı)]
   ├── Paged.js → Otomatik A4 sayfa bölme (break-inside: avoid)
   └── Disleksi Kalkanı → Lexend font, WCAG AA/AAA kontrast, sıfır görsel gürültü
          │
          ▼
[5. Sıfır Hata Vektörel Çıktı & KVKK (approval & export)]
   ├── Vektörel PDF: @react-pdf/renderer + jspdf + svg2pdf.js (300 DPI netlik)
   └── KVKK Madde 6: Öğrenci adı + tanı + skor asla aynı PDF metadata'sında birleşmez
```

---

## 4. Uygulama Yol Haritası (Sıfır Hata Protokolü)

1. **Faz 1 — Gerçek Blok Fabrikası (`activityStudioService.ts`):**
   - `blocks: []` yerine `ActivityType` ve `StudioGoalConfig` verisine göre gerçek `ContentBlock[]` üreten fabrika fonksiyonlarını yaz.
   - `word-search-generator` ve `sudoku-core` paketlerini kur; `generate-maze` ve `hyphenation.tr` ile birleştirerek AI + Deterministik hibrit üretimini başlat.
2. **Faz 2 — A4 Canvas & Tiptap Editörü (`fabric` + `@tiptap/react`):**
   - `useActivityStudioStore` içindeki `ContentBlock` koordinatlarını (`x, y, width, height`) `fabric` A4 sahnesine bağla.
   - Öğretmenin blokları sürükleyip boyutlandırabilmesini, kilitleyebilmesini ve Tiptap ile metinleri düzenleyebilmesini sağla.
3. **Faz 3 — Taşmasız A4 Sayfalama & Vektörel PDF (`pagedjs` + `svg2pdf.js`):**
   - `CompactA4Config` ayarlarını `Paged.js` CSS `@page` kurallarına bağla.
   - `ExportSettings` üzerinden tek tıkla vektörel A4 PDF çıktısı al; KVKK metadata sanitizasyonunu doğrula.
4. **Faz 4 — Doğrulama & Kalite Kapısı:**
   - `npx tsc --noEmit` (sıfır hata, sıfır `any`).
   - `npm run test:run` (Vitest ile UES blok üretimi ve A4 yerleşim duman testleri).
