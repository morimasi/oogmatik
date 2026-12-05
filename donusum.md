# Hibrit Belge & Vektör Stüdyosu ↔ Global Etkinlik Dönüşümü

> **Durum:** Faz 0–8 uygulandı. `npx tsc --noEmit` temiz, yeni hibrit testleri (60) ve üretim derlemesi doğrulandı.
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
| 1 | SVG işaretlemesi / görsel URL / `grafik.veri` | `svg` | `buildSvgSpecs`, `buildChartSpecs` |
| 2 | `grid`, `cells`, `puzzles[].grid`, `rows[][]` | `grid` | `buildGridSpecs`, `buildTableSpecs` |
| 3 | `items`, `questions`, `pairs`, `sorular`, `cards` … | `cards` | `buildCardSpecs` |
| 4 | `paragraphs`, `story`, `text >120` | `text` | `PageFlow.text` |
| 5 | Yalnız `title`/`instruction` | `text` | `PageFlow.heading/text` |
| 6 | Hiçbiri | `cards` | Başlık + açıklayıcı yönlendirme (asla boş sayfa) |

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
- Durum: `src/store/useHybridStudioStore.ts` (`isOpen`, `activityType`, `rasterBackground`,
  `lastReport`).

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

Tetikleme: `HybridStudioEmbed` içinde `buildHybridDocument(...)` imzası değiştiğinde effect çalışır;
tüm belge yeniden mount edilir (`key = activityType + revision`) ve böylece tuval/geri alma
yığını temiz başlar. Tek elle tetikleme: **"Katmanı yenile"**.

---

## 9. Kalıcılık, çıktı ve uyum

- **Taslak:** `hybridEditorDraftService` artık `scopeKey` kabul eder →
  `bdmind.hybrid.editor.draft.v1:<ownerId>:activity:<ActivityType>`.
  Etkinlik başına ayrı yuva; 900 ms debounce, 4 MB kota koruması. Stüdyo açılışında yalnız aynı
  `activityType` için kaydedilmiş taslak geri yüklenir.
- **Çıktı:** mevcut `exportEngine` (300 DPI çok sayfalı PDF, PNG, DOCX, SVG, JSON) ve `printService`
  olduğu gibi çalışır; yeni katmanlar standart Fabric nesnesi olduğu için ek yol gerekmez.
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
| `tests/hybridOriginSync.test.ts` | Kullanıcı katmanı korunumu, arka plan korunumu, clamp, imza karşılaştırması, kaynak sayımı | 5 |
| `tests/hybridStrategyCoverage.test.ts` | Her `ActivityType` için ≥1 nesne (Kural #0), strateji seçimi, imza bütünlüğü | 4 |
| Mevcut | `hybridEditor`, `hybridCollaboration`, `hybridStudioWiring` regresyonu | 38 |
| **Toplam hibrit** | 8 dosya | **63** |

Komutlar:

```bash
npx vitest run tests/hybridImport.test.ts tests/hybridGridBuilder.test.ts \
  tests/hybridOriginSync.test.ts tests/hybridStrategyCoverage.test.ts \
  tests/hybridDocumentMigration.test.ts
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
| 6 | `tsc`, testler, build temiz | `tsc` 0 hata, hibrit testleri 60/60, build başarılı |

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

---

## 14. Yeni etkinlik eklerken kontrol listesi

```
□ Generator çıktısı items/questions/grid/paragraphs/rows/grafik alanlarından en az birini dolduruyor
□ tests/hybridStrategyCoverage.test.ts otomatik kapsıyor (ActivityType eklendiğinde çalışır)
□ pedagogicalNote üretiliyor ama tuvale yazılmıyor
□ Cevap alanları (answer/correctAnswer/solution) normalizeWorksheet tarafından okunmuyor
□ Lexend + WCAG AA kontrast korunuyor
□ npm run build ve npx tsc --noEmit temiz
```
