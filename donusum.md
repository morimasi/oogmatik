# Hibrit Belge & Vektör Stüdyosu ↔ Global Etkinlik Dönüşümü

> **Durum:** Faz 0–14 uygulandı. Hibrit regresyon paketi 19 dosya / 130 test; TypeScript ve üretim derlemesi doğrulandı.
> **Sözleşme:** Bu belge, global etkinliklerin Hibrit Stüdyo içinde canlı düzenlenmesini sağlayan
> mimarinin kalıcı referansıdır. Yeni bir etkinlik türü eklendiğinde §14 kontrol listesi uygulanır.

---

## 1. Amaç

Öğretmenin AI/offline jeneratörle ürettiği çalışma kâğıdı, statik çıktı olmaktan çıkar:

- Her hücre, kart, metin ve şekil **tek tek** seçilip düzenlenir (Fabric.js v6 nesneleri).
- Üzerine fosforlu vurgu, el çizimi, yapışkan not, KaTeX formülü, QR kod, ek sayfa ve
  dikkat çerçevesi eklenir.
- **Sol paneldeki etkinlik ayarları canlı kalır**; "Zorluğu Artır" / "Yeniden Üret" dendiğinde
  yeni içerik gelir ama öğretmenin kendi eklemeleri silinmez.

Yeni paket eklenmedi: Fabric.js 6.9.1, Tiptap 3.31.2, html2canvas, jsPDF, Zod hâlihazırda kurulu.

---

## 2. Mevcut mimari (dönüşüm öncesi, doğrulanmış)

**Global etkinlik hattı**

```
Sidebar → GeneratorView (sol panel: useActivitySettings + registry.getActivityConfigComponent)
        → ActivityService.generate()  (GenericActivityGenerator; AI/offline)
        → worksheetData
        → ContentArea (paginationService + UniversalPreviewFrame + UniversalWorksheetWrapper)
        → SheetRenderer (özel render'lar → layoutArchitecture.blocks → LegacyRenderer 91 dal
                         → UnifiedContentRenderer)
        → A4PageShell
```

- `src/constants/activities.ts` → 61 `ACTIVITIES` kaydı; `ActivityType` enum'u bundan geniştir
  (`INFOGRAPHIC_*` dinamik olarak `ActivityService` içinde kaydedilir).
- Kategori/registry: `src/constants.ts`, `src/registry.ts`, `src/components/activity-configs`.

**A4 Tasarımcısı** (gömülü düzenlemenin kanıtlanmış örneği)

`A4EditorPanel` + `useA4EditorStore` (`registerBridge({get,set})`, 40 adım/4 MB geçmiş) +
`a4EditorService` (immutable mutasyonlar) + `a4LegacyBridge` (`legacySource`, `syncLegacyMirror`) +
`materializeWorksheetBlocks` + 15 blok tipli `BlockRenderer`.

**Hibrit Stüdyo** (dönüşüm öncesi)

`HybridEditor` tek ekran `hybrid-studio`; `HybridDocumentSchema` = `pages[].doc` (Tiptap JSON) +
`pages[].canvas` (Fabric snapshot). `VectorCanvas` `hxId`/`hxKind` ile serileştiriyor; imperatif
handle (`addSvg`, `addImage`, `getSnapshot`, `loadSnapshot`), 50 adımlık geçmiş,
`hybridEditorDraftService` (localStorage, 900 ms, 4 MB), `useHybridCollaboration`
(whole-document LWW, 700 KB sınırı).

---

## 3. Kapatılan beş mimari boşluk

| # | Boşluk | Çözüm |
|---|--------|-------|
| 1 | Etkinlik verisini düzenlenebilir katmana çeviren üretici yok | `src/services/hybridStudio/` dönüştürücü motoru (izgara / kart / vektör / raster) |
| 2 | Kaynak (provenance) yok → yeniden üretimde kullanıcı katmanı silinir | `hxOrigin` + `hxGenerator.signature` + belge düzeyi `generatorSource` |
| 3 | Gömülü mod yok (sol ayar paneli stüdyoda görünmüyor) | `HybridEditor embedded` + `HybridStudioEmbed` + `useHybridStudioStore` |
| 4 | Etkinlik ↔ belge bağı yok | Etkinlik başına taslak yuvası (`scopeKey`), JSON/PDF çıktısı, `generatorSource` |
| 5 | Imperatif API yetersiz | `addObjectsFromJson`, `replaceLayerByOrigin`, `removeByOrigin`, `getObjectsByOrigin`, `selectByOrigin`, `groupByOrigin`, `getGeneratorSignature`, `getSnapshotObjects` |

---

## 4. Veri sözleşmeleri

`src/components/hybrid-editor/types/editor.types.ts`

```ts
type HybridOrigin = 'generator' | 'user' | 'generator-bg';
type HybridLayer  = 'content' | 'annotation';
type HybridGeneratorStrategy = 'grid' | 'cards' | 'text' | 'svg' | 'raster';

interface HybridGeneratorMeta {
  activityType: string;
  signature: string;          // buildWorksheetSignature(...) → FNV-1a
  strategy?: HybridGeneratorStrategy;
  itemIndex?: number;
  blockType?: string;
  sourceField?: string;
}

interface HybridGeneratorSource {   // belge düzeyi
  activityType: string;
  signature: string;
  strategy: HybridGeneratorStrategy;
  updatedAt: string;
}

interface HybridObjectSpec {        // Fabric uyumlu nesne tanımı
  type: string; hxId: string; hxKind: string;
  hxOrigin: HybridOrigin; hxLayer?: HybridLayer; hxGenerator?: HybridGeneratorMeta;
  [key: string]: unknown;
}

interface HybridDocumentSchema {
  schemaVersion: 1 | 2;             // v2 = kaynak etiketli üretim belgesi
  // … pages / whiteboard / vectorStyle / updatedAt
  generatorSource?: HybridGeneratorSource;
}
```

**Kurallar**

1. `hxOrigin` taşımayan nesne **kullanıcı** sayılır (`readSnapshotObjects` böyle normalize eder).
   Böylece `schemaVersion: 1` eski belgeler açıldığında içerik yanlışlıkla silinmez.
2. Serileştirme listesi: `CUSTOM_SERIALIZE_PROPS = ['hxId','hxKind','hxOrigin','hxGenerator','hxLayer']`
   (`VectorCanvas.tsx`). Etiketler `toObject`/`loadFromJSON` turunda korunur.
3. `schemaVersion: 2` belgeler `parseHybridDocumentJson` tarafından kabul edilir; v1 belgeler
   okunmaya devam eder (geriye uyumlu).

---

## 5. Strateji matrisi (veri odaklı)

`src/services/hybridStudio/strategyRegistry.ts` — tür adına değil **veri şekline** bakar, çünkü aynı
tür AI ve offline modda farklı şekil döndürebiliyor:

| Öncelik | Koşul | Strateji | Üretici |
|--------:|-------|----------|---------|
| 1 | `tracingItems`, `tracing`, `handwriting`, `harfCalismasi` | `tracing` | `buildTracingRowSpecs` (opentype glif yolu + 4 çizgili kılavuz) |
| 2 | `mathVisuals`, `fraction`, `symmetry`, `kesir` | `math-visual` | `buildFractionVisual`, `buildSymmetryGrid`, `buildPatternRow`, `buildAngleVisual`, `buildBarModel` |
| 3 | SVG işaretlemesi / görsel URL / `grafik.veri` | `svg` | `buildSvgSpecs`, `buildInlineSvgSplitSpecs`, `buildChartSpecs`, `buildAvatarSpecs`, `buildIconSpecs` |
| 4 | `grid`, `cells`, `puzzles[].grid`, `rows[][]` | `grid` | `buildGridSpecs`, `buildTableSpecs` |
| 5 | `items`, `questions`, `pairs`, `sorular`, `cards` … | `cards` | `buildCardSpecs` |
| 6 | `paragraphs`, `story`, `text >120` | `text` | `PageFlow.text` |
| 7 | Yalnız `title`/`instruction` | `text` | `PageFlow.heading/text` |
| 8 | Hiçbiri | `cards` | Başlık + açıklayıcı yönlendirme (asla boş sayfa) |

Ek olarak `INFOGRAPHIC_*` türleri `svg`, ızgara türleri (`FUTOSHIKI`, `KENDOKU`, `WORD_SEARCH`,
`ABC_CONNECT`, `LOGIC_GRID_PUZZLE` …) `grid` ipuçlarıyla eşlenir.

**Raster** stratejisi otomatik değildir: kullanıcı "Raster arka plan" düğmesine bastığında
`buildRasterPage.capturePagesToBackgroundSpecs` ekrandaki `.worksheet-page` düğümlerini
`html2canvas` ile yakalar ve **en alt katmana** (`hxOrigin: 'generator-bg'`) yerleştirir.

---

## 6. Dönüştürücü motor — dosya haritası

| Dosya | İşlev |
|-------|-------|
| `services/hybridStudio/layout.ts` | A4 794×1123, marjlar (64/56), `PageFlow` (otomatik sayfa bölme), metin sarma, `createTextSpec/RectSpec/LineSpec/CircleSpec/ImageSpec`, `PALETTE`, `snapshotFromObjects` |
| `services/hybridStudio/normalizeWorksheet.ts` | 61+ etkinlik şeklini ortak `NormalizedSheet` yapısına indirger (başlık, yönerge, paragraf, madde, ızgara, tablo, grafik, SVG/görsel, `pedagogicalNote`); modern 15 blok tipini de çözer |
| `services/hybridStudio/strategyRegistry.ts` | Veri → strateji eşlemesi + kullanıcıya gösterilen strateji etiketi |
| `services/hybridStudio/hybridImportService.ts` | `WorksheetData` → `HybridDocumentSchema` (sayfa başına akış), `attachBackgroundSpecs` (raster), `toPageList` |
| `services/hybridStudio/hybridSyncService.ts` | `mergeGeneratorLayer`, `clampUserObjects`, `shouldRefreshGenerator`, `countObjectsByOrigin` |
| `services/hybridStudio/settingsSignature.ts` | `stableStringify`, `hashString` (FNV-1a), `buildWorksheetSignature` |
| `services/hybridStudio/strategies/buildFabricGrid.ts` | Hücre hücre `Rect` + `Textbox` ızgara; `buildTableSpecs` |
| `services/hybridStudio/strategies/buildHybridCards.ts` | Numaralı kart + şıklar + cevap satırları; cevap asla basılmaz |
| `services/hybridStudio/strategies/buildSvgLayer.ts` | SVG → data-URL görsel katman; `grafik` verisinden **saf Fabric** sütun/çizgi/pasta grafik |
| `services/hybridStudio/strategies/buildRasterPage.ts` | `html2canvas` ile 2.4× yakalama → `generator-bg` katmanı |
| `services/hybridStudio/strategies/buildSketchPrimitives.ts` | `roughjs` el çizimi çerçeve/ayırıcı; lokal (0,0) orijin, `strokeUniform`, deterministik `seed` |
| `services/hybridStudio/strategies/buildTracingLayer.ts` | `opentype.js` + Lexend ile noktalı yazı; 4 çizgili kılavuz; font yoksa soluk metin + kesikli taban |
| `services/hybridStudio/strategies/buildMathVisuals.ts` | Kesir, simetri, örüntü, açı, çubuk model ve normalize edilmiş görsel matris için düzenlenebilir Fabric nesneleri |
| `services/hybridStudio/strategies/buildMathCharts.ts` | Üretim akışında `buildSvgLayer` tarafından çağrılan sütun grafik üreticisi; eksen ve her sütun ayrı Fabric nesnesidir |
| `services/hybridStudio/specs/buildCutoutSpecs.ts` | Normalize edilmiş `cutouts` girdisini kesilebilir vektör parçalara dönüştürür; geçersiz/sığmayan parçalar aktarım notlarında görünür |
| `services/hybridStudio/matSinavToHybridBridge.ts` | Kaydedilmiş MAT_SINAV soru verisini öğrenci nüshasına dönüştürür; gerçek metin/şıklar ve desteklenen sayısal grafikler korunur, cevap ve çözüm alanları dışarıda kalır |
| `services/hybridStudio/vectorAssetRegistry.ts` | Lexend TTF + Phosphor ikon senkron önbelleği (`preloadVectorAssets`, `getLexendFont`) |
| `services/hybridStudio/vectorExportPlan.ts` | Sayfa başına vektör/raster kararı, PDF metadata temizliği (saf fonksiyonlar) |
| `services/hybridStudio/vectorPdfExport.ts` | Fabric `toSVG()` → `svg2pdf.js` vektörel PDF; `generator-bg` varsa raster yakalama |

**Üretim kuralları:** Lexend tek yazı tipi, WCAG AA kontrast, 300 DPI baskıda taşma yok, cevap
sızdırmaz, deterministik kimlikler (`g_<imza>_p<sayfa>_<sıra>_<tür>`), `any` yok.

---

## 7. Gömülü stüdyo modu

- `HybridEditor` → `embedded?: boolean` (varsayılan yükseklik `100%`, katman paneli ve mini harita
  kapalı başlar; tam ekran `hybrid-studio` davranışı değişmez).
- `ContentArea` üst çubuğunda **"Hibrit Düzenleme Modu"** düğmesi; stüdyo, çalışma kâğıdı
  önizlemesinin üzerine `absolute inset-0 z-40` katman olarak açılır → `GeneratorView` ve
  dolayısıyla **sol ayarlar paneli canlı kalır**.
- **Tek panel kuralı:** A4 tasarımcısı açılınca hibrit stüdyo kapanır; hibrit stüdyo açılırken
  A4 paneli kapatılır (`useHybridStudioStore` + `useA4EditorStore` koordinasyonu).
- Durum: `src/store/useHybridStudioStore.ts` (`isOpen`, `activityType`, `renderMode`,
  `rasterBackground`, `sketchStyle`, `lastReport`).
- **Varsayılan görünüm: `fidelity` (birebir).** Etkinliğin kendi React bileşenleriyle çizilmiş
  sayfaları `generator-bg` raster katmanı olarak basılır; saat, harita, grafik gibi alan adına özgü
  bileşenler eksik görünmez. Üstteki vektör katmanı (vurgu, not, şekil) düzenlenebilir kalır.
  `vector` moduna geçildiğinde arka plan kaldırılır ve jeneratör katmanı yeniden üretilir.
  `renderMode` bu seçimin tek state kaynağıdır; kullanılmayan ayrı `rasterBackground` bayrağı kaldırılmıştır.
- Gömülü modda A4 sayfa, panel boyutuna **otomatik sığdırılır** (`fitDocumentZoom` + `ResizeObserver`).
  Sayfa `transform: scale()` ile küçültüldüğü için Fabric işaretçi koordinatları upper-canvas
  gerçek/genişlik oranına bölünür; aksi halde nesneler yanlış yerde seçiliyordu.

---

## 8. Senkronizasyon algoritması

`hybridSyncService.mergeGeneratorLayer(current, generated)`

1. Her sayfa için mevcut nesneler **kaynağa göre** ayrılır: `user`, `generator`, `generator-bg`.
2. Kullanıcı nesneleri A4 içine normalize edilir (`clampUserObjects`: 8 … W-48 / H-48).
   Taşan sayısı raporlanır (`stats.clampedUser`).
3. Yeni belgede varsa yeni raster arka plan, yoksa mevcut arka plan korunur.
4. Z sırası: **arka plan → jeneratör içeriği → kullanıcı katmanı**.
5. Belge alanları: sayfa kimlikleri yeni üretimden, `title`/`mode`/`vectorStyle` mevcut belgeden
   (kullanıcı başlık değiştirdiyse korunur), `generatorSource` yeni üretimden, `schemaVersion: 2`.
6. Rapor: `keptUser`, `replacedGenerator`, `keptBackground`, `clampedUser`, `pages`, `signature`.

Tetikleme: `HybridStudioEmbed` içinde `buildHybridDocument(...)` imzası değiştiğinde effect çalışır.
**Sayfa sayısı korunuyorsa tuval yeniden mount edilmez:** `HybridEditor` `generatorSync` prop'u her
sayfada `replaceLayerByOrigin('generator', …)` çağırır; anlık görüntü commit'leri `generator-sync`
anahtarıyla birleşir → **tek Ctrl+Z** üretim öncesine döner ve kullanıcı katmanı yerinde kalır.
Sayfa sayısı değişirse belge yeniden mount edilir (`key = activityType + revision`).
Tek elle tetikleme: **"Katmanı yenile"**.

---

## 9. Kalıcılık, çıktı ve uyum

- **Taslak:** `hybridEditorDraftService` artık `scopeKey` kabul eder →
  `bdmind.hybrid.editor.draft.v1:<ownerId>:activity:<ActivityType>`.
  Etkinlik başına ayrı yuva; 900 ms debounce, 4 MB kota koruması. Stüdyo açılışında yalnız aynı
  `activityType` için kaydedilmiş taslak geri yüklenir.
- **Çıktı:** `exportEngine` PDF/PNG/DOCX/SVG/JSON üretir. PDF artık **vektörel** yoldan geçer:
  sayfa `toSVG()` çıktısı `svg2pdf.js` ile basılır (Lexend TTF gömülü), `generator-bg` taşıyan
  sayfalar 300 DPI raster yakalanır. Vektör yolu başarısız olursa sayfa raster'a düşer; boş sayfa
  basılmaz, düşen sayfa numarası raporlanır (`VectorPdfResult.failedPages`).
- **Cevap anahtarı / öğretmen notu:** `NormalizedSheet` çıkarımı `answer`, `correctAnswer`,
  `solution` alanlarını **hiç okumaz**; `pedagogicalNote` tuvale yazılmaz, stüdyo başlığındaki
  `no-print` "Öğretmen notu ve üretim özeti" panelinde gösterilir.
- **KVKK:** ad + tanı + skor birlikte export edilmez; tuval yalnız etkinlik içeriğini taşır;
  PDF metadata sanitizasyonu `ExportEngine` tarafında korunur. Tanı koyucu dil kullanılmaz.

---

## 10. Test matrisi

| Dosya | Kapsam | Test |
|-------|--------|-----:|
| `tests/hybridImport.test.ts` | Dönüşüm şekli, etiketler, cevap sızdırmama, A4 sınırları, çok sayfa, modern blok katmanı, raster yerleşimi | 8 |
| `tests/hybridDocumentMigration.test.ts` | v2 belge geri okuma (`generatorSource` korunumu) + v1 geriye uyumluluk | 2 |
| `tests/hybridGridBuilder.test.ts` | Hücre modeli, `0 = boş` kuralı, hücre/metin sayıları, kimlik tekilliği, A4 genişliği | 6 |
| `tests/hybridOriginSync.test.ts` | Kullanıcı katmanı korunumu, arka plan korunumu, clamp, imza karşılaştırması, kaynak sayımı | 6 |
| `tests/hybridStrategyCoverage.test.ts` | Her `ActivityType` için ≥1 nesne (Kural #0), strateji seçimi, imza bütünlüğü | 4 |
| `tests/hybridSketchAndTracing.test.ts` | roughjs lokal orijin + deterministik seed; Türkçe glif, kılavuz, fallback ve akış entegrasyonu | 4 |
| `tests/hybridMathVisuals.test.ts` | Kesir, simetri, örüntü, açı, çubuk model ve görsel matrisin uçtan uca aktarımı | 7 |
| `tests/hybridVectorExport.test.ts` | Vektör/raster sayfa kararı, PDF metadata ve dosya adı sanitizasyonu | 2 |
| `tests/hybridEditor.test.ts` | Belge fabrikaları, taslak yaşam döngüsü, kullanıcı yalıtımı, kota ve bozuk kayıtlar | 20 |
| `tests/hybridCollaboration.test.ts` | Oda kodu, katılımcı doğrulama, uzak değişiklik ve belge birleştirme | 14 |
| Ek regresyon | `hybridAligningGuidelines`, `hybridEmbeddedZoom`, `hybridFidelityCapture`, `hybridFidelityMode`, `hybridGeneratorsV2`, `hybridImageGeometry`, `hybridStudioWiring`, `hybridV2Wiring` | 52 |
| **Toplam hibrit** | 19 dosya | **130** |

Komutlar:

```powershell
$tests = Get-ChildItem .\tests -Filter 'hybrid*.test.ts' | ForEach-Object { $_.FullName }
npx vitest run $tests
# yeni üreticiler özelinde:
npx vitest run tests\hybridSketchAndTracing.test.ts tests\hybridMathVisuals.test.ts `
  tests\hybridVectorExport.test.ts
npx tsc --noEmit
npm run build
```

**Neden saf JSON testi:** Fabric tuvali jsdom'da gerçek canvas gerektirir. Bu yüzden tüm
dönüştürücüler canvas'a dokunmadan `HybridObjectSpec[]` üretir ve testler bu JSON üzerinden
çalışır (hızlı, deterministik, tarayıcısız). Görsel/etkileşim doğrulaması tarayıcıda yapılır.

---

## 11. Kabul kriterleri → durum

| # | Kriter | Durum |
|---|--------|-------|
| 1 | Her etkinlikte "Hibrit Düzenleme Modu" tek tıkla açılır, sol ayarlar çalışır | Uygulandı (tarayıcıda gözle doğrulanmadı) |
| 2 | Hücre/kart/metin ayrı düzenlenir; vurgu, el çizimi, not, KaTeX, QR, ek sayfa, çerçeve eklenir | Mevcut `VectorCanvas` + `TopToolbar` üzerinden açık; dönüştürücü her öğeyi ayrı nesne üretiyor |
| 3 | Ayar değişince yalnız jeneratör katmanı yenilenir, kullanıcı eklemeleri korunur | Uygulandı + testli (`hybridOriginSync`) |
| 4 | Boş sayfa yok | Uygulandı + testli (tüm `ActivityType` × boş veri) |
| 5 | 300 DPI PDF'te taşma yok, Lexend korunur | Akış motoru A4 sınırlarına sayfalıyor; baskı çıktısı tarayıcıda doğrulanmalı |
| 6 | `tsc`, testler, build temiz | `tsc` 0 hata, hibrit testleri 130/130, build başarılı |

---

## 12. Riskler ve dürüst sınırlar

1. **Raster arka plan metni düzenlenemez.** Bilinçli tercih: legacy şablon sadakati. Varsayılan
   değildir, düğmeyle açılır ve arayüzde "Raster arka plan" olarak etiketlenir.
2. **Uzak görsellerin en-boy oranı** veride ölçü olmadığı için sabit çerçeveye yerleştirilir;
   kullanıcı köşe tutamacıyla düzeltir.
3. **Eşleştirme (`pairs`) verisi**: sol terim kartlara, sağ terimler karıştırılmış "Seçenek Havuzu"
   bloğuna yazılır — böylece eşleşme cevabı doğrudan gösterilmez.
4. **Yeniden üretimde geri alma geçmişi sıfırlanır** (belge yeniden mount edilir). Belge içeriği ve
   kullanıcı katmanı korunur; sadece undo yığını yenilenir.
5. **Collaboration (LWW)**: 700 KB üzeri belgelerde yayın durur; origin etiketleri birleştirmede
   korunur ama eşzamanlı iki kişi aynı sayfayı düzenlerse son yazan geçerlidir.
6. **UI etkileşim testi yazılmadı**: Fabric canvas jsdom'da kurulamadığı için düğme/tuval akışı
   tarayıcıda elle doğrulanmalıdır (aşağıdaki adımlar).

**Tarayıcıda doğrulama adımları (önerilen):**
1. Bir etkinlik üret → "Hibrit Düzenleme Modu".
2. Bir hücreye çift tıkla, rakamı değiştir; fosforlu vurgu ve yapışkan not ekle.
3. Soldan zorluğu artır → üret. Kullanıcı nesneleri yerinde mi? (rozet: Kullanıcı N)
4. "Raster arka plan" → arkada görüntü, üstte vektör düzenlenebilir mi?
5. PDF indir → 300 DPI, taşma yok, cevap/öğretmen notu basılmamış.

---

## 13. Faz günlüğü

| Faz | İçerik | Dosyalar |
|-----|--------|----------|
| 0 | Envanter + bu belge | `donusum.md` |
| 1 | Veri modeli, `hxOrigin`, `schemaVersion: 2`, serileştirme, v1→v2 kabul | `editor.types.ts`, `VectorCanvas.tsx`, `exportEngine.ts` |
| 2 | Imperatif origin API'si | `VectorCanvas.tsx` |
| 3 | Dönüştürücü motor + strateji kayıt defteri | `services/hybridStudio/**` |
| 4 | Gömülü mod, tek panel kuralı | `HybridStudioEmbed.tsx`, `useHybridStudioStore.ts`, `HybridEditor.tsx`, `ContentArea.tsx` |
| 5 | Kaynak etiketli senkronizasyon | `hybridSyncService.ts`, `HybridStudioEmbed.tsx` |
| 6 | Etkinlik başına taslak, çıktı, KVKK | `hybridEditorDraftService.ts`, `hybridImportService.ts` |
| 7 | Testler + kapılar | `tests/hybrid*.test.ts` |
| 8 | Dokümantasyon | `MODULE_KNOWLEDGE.md`, `AGENTS.md`, bu belge |
| 9 | El çizimi vektörler | `strategies/buildSketchPrimitives.ts`, `strategies/buildSvgLayer.ts` |
| 10 | Noktalı yazı (tracing) | `vectorAssetRegistry.ts`, `strategies/buildTracingLayer.ts`, `public/fonts/Lexend-Regular.ttf` |
| 11 | Matematik görselleri | `strategies/buildMathVisuals.ts`, `normalizeWorksheet.ts`, `strategyRegistry.ts` |
| 12 | Vektörel PDF | `vectorExportPlan.ts`, `vectorPdfExport.ts`, `utils/exportEngine.ts`, `HybridEditor.tsx` |
| 13 | Undo korumalı senkron | `HybridEditor.tsx` (`generatorSync`), `HybridStudioEmbed.tsx` |
| 14 | Yeni testler + kapılar | `tests/hybridSketchAndTracing|MathVisuals|VectorExport.test.ts` |

---

## 14. Yeni etkinlik eklerken kontrol listesi

```
□ Generator çıktısı items/questions/grid/paragraphs/rows/grafik alanlarından en az birini dolduruyor
□ tests/hybridStrategyCoverage.test.ts otomatik kapsıyor (ActivityType eklendiğinde çalışır)
□ pedagogicalNote üretiliyor ama tuvale yazılmıyor
□ Cevap alanları (answer/correctAnswer/solution) normalizeWorksheet tarafından okunmuyor
□ Noktalı yazı verisi `tracingItems` / `mathVisuals` alanlarından birini dolduruyorsa strateji otomatik seçiliyor
□ Lexend + WCAG AA kontrast korunuyor
□ Vektör nesnelerde `strokeUniform: true` ve lokal (0,0) orijin kullanılıyor
□ npm run build ve npx tsc --noEmit temiz
```

---

## 15. Faz 9–14 — premium vektör & baskı katmanı

### Üreticiler ve sözleşmeleri

| Üretici | Girdi | Çıktı | Kritik kural |
|---------|-------|-------|--------------|
| `createSketchRectSpecs` / `createSketchDividerSpecs` | kutu + `seed` + meta | `Path` (`hxKind: sketch-frame/sketch-divider`) | Lokal (0,0) orijin, `strokeUniform`, deterministik seed |
| `buildTracingRowSpecs` | kelime + punto + tekrar | 4 kılavuz `Line` + `Path` glif (`tracing-glyph`) | Türkçe glifler Lexend TTF'ten; font yoksa soluk `Textbox` + kesikli taban |
| `buildFractionVisual` / `buildSymmetryGrid` / `buildPatternRow` / `buildAngleVisual` / `buildBarModel` | sayısal model | `Path`/`Rect`/`Circle`/`Line` (`math-*`) | Her parça ayrı seçilebilir; d3 yayı `originX/originY: center` |
| `buildAvatarSpecs` / `buildIconSpecs` | `seed` / ikon adı | `Image` (`avatar`, `vector-icon`) | DiceBear deterministik; ikon yoksa metin rozet |
| `buildInlineSvgSplitSpecs` | çok `<path>`'li SVG | her `path` için ayrı `Image` (`svg-part`) | Aynı `viewBox` → parçalar üst üste tam oturur |

### Vektörel PDF (`exportVectorPdf`)

1. Sayfa `hxOrigin: 'generator-bg'` taşıyorsa → 300 DPI raster (`captureRaster`).
2. Aksi halde `VectorCanvas.exportSvg()` → `svg2pdf.js` → A4 210×297 mm.
3. `svg2pdf.js` UMD'si `jsPDF` global'ini import anında arar; bu yüzden eklenti **tembel**
   yüklenir (`ensureSvgPlugin`), test/SSR importu patlamaz.
4. Lexend TTF base64 olarak VFS'e gömülür; gömme başarısız olursa jsPDF yerleşik fontu kullanılır.
5. Hata → sayfa raster'a düşer; o da yoksa beyaz sayfa basılır ve `failedPages` raporlanır.

### Senkron ve geri alma

`HybridStudioEmbed` yeni üretimde `generatorSync = { signature, pages }` geçer. `HybridEditor`
imza değişiminde **mount etmeden** her sayfada `replaceLayerByOrigin('generator', …)` çağırır ve
commit'leri `generator-sync` anahtarıyla birleştirir → tek Ctrl+Z. Sayfa sayısı değişirse
güvenli yol olarak belge yeniden mount edilir.

### Doğrulanan / doğrulanmayan

- ✅ `npx tsc --noEmit` temiz, `npm run test:run` tüm testler, `npm run build` başarılı.
- ✅ Birebir mod: jeneratörsüz boş A4 sayfaları, arka planın en alt katmana eklenmesi,
  mod geçişinde katman temizliği ve Lexend glif ölçümü test edildi (`tests/hybridFidelityMode.test.ts`).
- ✅ Türkçe glif yolu (`çğıöşü`) gerçek TTF'ten üretildi (test).
- ⚠️ Tarayıcıda görsel doğrulama (roughjs çizimi, PDF çıktısı, undo davranışı) bu ortamda
  yapılmadı; Fabric tuvali jsdom'da kurulamıyor. Kabul öncesi tarayıcıda tek tur önerilir.
- ⚠️ `svg2pdf.js` + `jsPDF 4` eşleşmesi derleme ve tip düzeyinde doğrulandı; gerçek PDF
  üretimi tarayıcı gerektirir.
