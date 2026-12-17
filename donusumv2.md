# Hibrit Stüdyo v2 — Headless Etkinlik Üretimi (Faz 15–24)

> **Durum:** Uygulandı (çekirdek kapsam) · `tsc` 0 hata · 130 test dosyası / 1491 test · build başarılı
> **Tarih:** 2026-12-05 · **Stack:** React 19, Vite 6, TS strict, Fabric **6.9.1**
> **Önceki sözleşme:** `donusum.md` (Faz 0–14). Bu belge onu geçersiz kılmaz.

---

## 0. Özet

`vector` modu artık alan adına özgü bileşenleri de üretiyor: labirent, kelime avı, çengel
bulmaca, Türkçe heceleme, boolean geometri, kes-yapıştır paketleme, vektörel QR, WCAG kontrast
koruması ve Fabric tarafında mıknatıslı hizalama. Tüm üreticiler **DOM/Canvas kurmadan** saf
`HybridObjectSpec[]` üretir; jsdom'da test edilir.

Temel ilkeler korunur:

1. `src/services/hybridStudio/**` içinde `document`, `window`, canvas, Fabric importu yok.
2. Her üretici Fabric uyumlu JSON döndürür; `hxOrigin: 'generator'`, `hxKind`, `hxGenerator` zorunlu.
3. Aynı imza + aynı tohum → aynı çıktı (`mulberry32`; `Math.random()` yok).
4. Cevaplar spec'e yazılmaz; `answerKey` ayrı döner (§4).
5. A4 (794×1123) ve marjlar (64/56) dışına taşma yok.
6. Lexend, WCAG AA, `pedagogicalNote` tuvale basılmaz, tanı koyucu dil yok, `any` yok.

---

## 1. Gerçek sözleşmeler (koddan doğrulandı)

### 1.1 Belge modeli — `src/components/hybrid-editor/types/editor.types.ts`

```ts
export type HybridGeneratorStrategy =
  | 'grid' | 'cards' | 'text' | 'svg' | 'raster' | 'tracing' | 'math-visual';

export interface HybridObjectSpec {
  type: string;
  hxId: string;
  hxKind: string;            // serbest metin — yeni türler burada
  hxOrigin: 'generator' | 'user' | 'generator-bg';
  hxLayer?: 'content' | 'annotation';
  hxGenerator?: HybridGeneratorMeta;
  [key: string]: unknown;
}
```

**Düzeltme (plan v1 yanlıştı):** `maze`, `word-search`, `crossword` gibi **yeni strateji değerleri
eklenmedi.** `HybridGeneratorStrategy` birleşimi tüm editör/switch yollarında kullanılıyor; yeni
değer eklemek kırılgan olurdu. Yeni üreticiler veri odaklı olarak mevcut `grid` / `cards` /
`text` / `svg` / `math-visual` yollarına bağlanır; ayrım `hxKind` ile yapılır.

### 1.2 A4 motoru — `src/services/hybridStudio/layout.ts`

Mevcut: `A4_WIDTH=794`, `A4_HEIGHT=1123`, `PAGE_MARGIN={top:64,right:56,bottom:64,left:56}`,
`PageFlow` (`heading`, `text`, `rule`, `ensure`, `newPage`, `addObjects`, `spacer`, `nextId`),
`measureTextWidth` (Lexend `getAdvanceWidth`, yoksa 0.54 tahmini), `wrapText`.

v2'de eklenenler:

```ts
// Fabric Path — QR, geometri, ikon üretiminin ortak yüzeyi
export const createPathSpec = (
  id: string,
  options: { path: string; meta: HybridGeneratorMeta; left?: number; top?: number;
             fill?: string; stroke?: string; strokeWidth?: number;
             fillRule?: 'nonzero' | 'evenodd'; strokeUniform?: boolean;
             kind?: string; layer?: HybridLayer }
): HybridObjectSpec;

class PageFlow {
  placeObjects(specs: HybridObjectSpec[]): void;
  consumeRemaining(): void;
  columns<T>(options: { columns: 1 | 2 | 3; gap?: number },
             write: (column: ColumnFlow) => T): T;
}

class ColumnFlow {
  get column(): number; get left(): number; get width(): number;
  get y(): number; get remaining(): number;
  ensure(height: number): boolean;
  text(text: string, options?: TextFlowOptions): number;
  addObjects(specs: HybridObjectSpec[], height: number): void;
  spacer(height: number): void;
}
```

`ColumnFlow` tek yazma yüzeyidir; taşma olduğunda sıradaki sütuna, son sütunda yeni sayfaya geçer.
`PageFlow.columns` bitince `consumeRemaining()` çağrılır; sonraki içerik yeni sayfada başlar.
`balance` seçeneği **yok** (plan v1'de vardı; uygulanmadı, API'ye de eklenmedi).

### 1.3 Köprü — `src/services/hybridStudio/hybridImportService.ts`

```ts
export interface HybridImportInput {
  activityType: string; data: unknown; title?: string; signature?: string;
  settings?: { compact?: boolean; sketch?: boolean; vectorLayer?: boolean;
               syllables?: boolean } | null;
}

export interface HybridAnswerKeyEntry {
  pageIndex: number;
  blockType: 'maze' | 'word-search' | 'crossword' | 'geometry';
  payload: Record<string, unknown>;
}

export interface HybridImportResult {
  doc: HybridDocumentSchema; strategy: HybridGeneratorStrategy;
  strategies: HybridGeneratorStrategy[]; pages: number; objects: number;
  sheets: number; signature: string; notes: string[];
  answerKey?: HybridAnswerKeyEntry[];   // v2
}
```

`answerKey` **yalnız sonuçta** yaşar; `HybridDocumentSchema` içine yazılmaz. Test:
`JSON.stringify(result.doc)` içinde `solution`, `placements`, `answerKey` yok.

### 1.4 Normalizasyon — `src/services/hybridStudio/normalizeWorksheet.ts`

`NormalizedSheet`'e eklenen alanlar (mevcut alanlar değişmedi):

```ts
mazes: NormalizedMazeSource[];
wordSearchSources: NormalizedWordSearchSource[];
crosswordSources: NormalizedCrosswordSource[];
syllableTexts: string[];
geometryTasks: NormalizedGeometrySource[];
qrCodes: NormalizedQrSource[];
```

Yalnız açık anahtarlardan okunur: `maze|labyrinth|labirent`, `wordSearch|kelimeAvi`,
`crossword|cengelBulmaca`, `syllableText|heceler|heceleme`, `geometry|geometri`,
`qr|qrCode|qrKod`. Mevcut etkinliklerin yorumu değişmedi (12 dosya / 86 mevcut test geçiyor).

---

## 2. Repo kararları — uygulama durumu

Sürümler `npm install` sonrası `package.json` / `node_modules` ile doğrulandı.

| Repo | Sürüm | Karar | Uygulama |
|------|-------|-------|----------|
| `ondras/rot.js` | 2.2.1 | Ekle | ✅ `algorithms/maze.ts`; `RNG.setSeed`, `Map.EllerMaze/DividedMaze/Uniform/Cellular`, callback tabanlı `create` |
| `bunkat/wordfind` | npm 0.0.1 | Reddet | ✅ Yerine `algorithms/wordSearch.ts` (8 yön, Türk alfabesi, 500 deneme/kelime, 24 tohum turu) |
| `crossword-layout-generator` | 0.1.1 | Reddet | ✅ Yerine `algorithms/crossword.ts` (kesişim skorlu greedy, 21×21 sınır, `unplaced` raporu) |
| `Hyphenopoly` | — | Reddet | ✅ Yerine `hypher` 0.2.5 + `hyphenation.tr` 0.2.1 |
| `paper.js` / `paper-jsdom` | 0.17.0 | Reddet | ✅ Yerine `polygon-clipping` 0.15.7 (64-gen daire yaklaşımı) |
| `yoga-layout` | 3.2.1 | Ertele | ⏸ WASM + async `loadYoga()`; senkron sözleşmeyi bozmamak için çekirdeğe alınmadı. `ColumnFlow` ihtiyacı karşılıyor |
| `potpack` | 2.1.0 | Ekle | ✅ `algorithms/packing.ts`; kompakt blok şeride sığmazsa deterministik raf fallback |
| `node-qrcode` | — | Reddet | ✅ Repodaki `buildQrMatrix` + `qrModulePath` |
| `colord` + a11y | 2.14.1 | Ekle | ✅ `guard/contrastGuard.ts` (`contrast`, `luminance`, 3 kademeli düzeltme) |
| `@tabler/icons` / `lucide-static` | 3.55.0 / 1.88.0 | Ertele | ⏸ Mevcut Phosphor altyapısı korunuyor; ikon seti genişletmesi ayrı iş |
| `KaTeX` | node_modules'da var | Koru | ✅ Editör içi `mathRenderer.ts`; **`package.json`'da bildirilmemiş** (transitive) — ayrı iş olarak eklenmeli |
| `mathjax-full` | 3.2.2 | Ertele | ⏸ ~1 MB ve dinamik import gerektiriyor; KaTeX HTML'i Fabric'e basılamadığı için baskı formülü henüz vektör değil |
| Fabric aligning_guidelines | — | Kendi modül | ✅ `components/hybrid-editor/utils/aligningGuidelines.ts` |

**Eklenen bağımlılıklar:** `rot-js`, `hypher`, `hyphenation.tr`, `polygon-clipping`, `potpack`,
`colord`, `@types/rot-js` (dev). `any` kullanılmadı; `hypher` ve `hyphenation.tr` için
`src/types/hypher-shim.d.ts` yazıldı.

---

## 3. Üreticiler — gerçek API'ler

### 3.1 Labirent

```ts
generateMazeGrid(options: { cols?: number; rows?: number;
  algorithm?: 'eller' | 'divided' | 'uniform' | 'cellular';
  seed?: number }): MazeGrid
mazeFromMatrix(matrix: unknown, seed?: number, algorithm?: MazeAlgorithm): MazeGrid | null
mazeWallPath(maze: MazeGrid, cellSize: number, inset?: number): string
buildMazeSpecs(flow: PageFlow, maze: MazeGrid,
  options?: { cellSize?: number; caption?: string; maxHeight?: number;
              wallColor?: string; wallThickness?: number }): MazeSpecResult
```

- `cells[y][x]`: `0` geçit, `1` duvar. Başlangıç/hedef BFS ile; `solution` yalnız `answerKey`.
- Duvarlar yatay koşular hâlinde **tek `Path`** (`maze-wall`); başlangıç/hedef `Circle`
  (`maze-start` / `maze-goal`).
- Sınırlar: 7–31 hücre; hücre boyu A4 içerik genişliği ve 520 px yüksekliğe göre kırpılır.
- Not: `Uniform` rot.js'te oda/corridor tabanlıdır; "garantili tek çözüm" yalnız `eller` ve
  `divided` için geçerlidir.

### 3.2 Kelime avı

```ts
generateWordSearch(options: { words: string[]; cols?: number; rows?: number;
  seed?: number; allowDiagonal?: boolean; allowReverse?: boolean }): WordSearchPuzzle
buildWordSearchSpecs(flow: PageFlow, puzzle: WordSearchPuzzle,
  options?: { caption?: string; cellSize?: number; maxHeight?: number;
              showBank?: boolean }): WordSearchSpecResult
```

- Türkçe büyük harf: `turkishUpper` (`i→İ`, `ı→I`), görüntü metni özgün.
- Izgara çizgileri tek `Path`; harfler `word-search-letter` `Textbox` (18×18'de 324 nesne).
- Yerleşemeyen kelime `unplaced` + sayfada uyarı; sessiz kayıp yok.

### 3.3 Çengel bulmaca

```ts
generateCrossword(entries: Array<{ answer: string; clue?: string }>, seed?: number): CrosswordPuzzle
buildCrosswordSpecs(flow: PageFlow, puzzle: CrosswordPuzzle,
  options?: { caption?: string; cellSize?: number; maxHeight?: number }): CrosswordSpecResult
```

- Yerleşim doğrulaması: çakışma yok, kelime öncesi/sonrası boş, paralel komşu yok, en az 1 kesişim.
- Yalnız dolu hücreler çizilir; **çözüm harfleri basılmaz**. Numaralar + ipuçları basılır.
- İpuçları tek `columns({columns:2})` akışında; taşarsa ikinci sütuna geçer.
- `unplaced` boş değilse sayfada kırmızı uyarı.

### 3.4 Heceleme (disleksi desteği)

```ts
hyphenateTr(word: string): string[]
hyphenateSentence(text: string): string[][]
splitSyllableSegments(text: string): SyllableSegment[]
buildSyllableSpecs(flow: PageFlow, input: { text: string; colorize?: boolean;
  fontSize?: number; caption?: string }): SyllableSpecResult
```

- `settings.syllables === true` **veya** veride açık `syllableText` varsa uygulanır.
- Her hece ayrı `syllable-token` `Textbox`; `SERIES_COLORS` ile renk döngüsü; satır sarma
  `measureTextWidth` ile.
- `hyphenateTr('kitap') → ['ki','tap']`; noktalama ve büyük harf korunur.

### 3.5 Boolean geometri

```ts
booleanGeometryPath(operation: 'subtract' | 'unite' | 'intersect' | 'xor',
  subject: GeometryShape, clip: GeometryShape): string
shapeToPolygon(shape: GeometryShape): GeometryPolygon
multiPolygonToPath(polygons: GeometryMultiPolygon): string
buildGeometrySpecs(flow: PageFlow, task: GeometryTaskInput): GeometrySpecResult
```

- Boş sonuç → `AppError('GEOMETRY_EMPTY_RESULT')`; sayfa boş kalmaz (köprüde `notes`'a yazılır).
- Delikli sonuç `fillRule: 'evenodd'` ile boyanır.
- Seçenek havuzu `geometry-option`; doğru indeks `task.correctOption` ile `answerKey`'e gider
  (otomatik çıkarım yok — veri sağlamalı).

### 3.6 Kes-yapıştır paketleme

```ts
packCutouts(items: PackItem[], options: { maxWidth: number; padding?: number;
  originX?: number; originY?: number; maxHeight?: number }): PackResult
buildCutoutSpecs(flow: PageFlow, items: CutoutItem[],
  options?: { caption?: string; padding?: number; maxHeight?: number }): CutoutSpecResult
```

- `potpack` kompakt blok; şeritten genişse raf yerleşimi. Çakışma testi mevcut.
- Kesim çerçevesi `strokeDashArray: [6,4]`. A4'e sığmayan parça `overflow` olarak döner.
- `normalizeWorksheet`'e bağlanmadı (veri sözleşmesi henüz yok); modül + test hazır.

### 3.7 Vektörel QR

```ts
qrModulePath(matrix: boolean[][], moduleSize: number, margin: number): string
buildQrSpecs(flow: PageFlow, options: { value: string; label?: string;
  size?: number; ecc?: 'L' | 'M' }): QrSpecResult
```

- Mevcut `buildQrMatrix` (ISO/IEC 18004, Reed–Solomon) kullanılır; yeni paket yok.
- Modül koşuları tek `Path` (`qr-code`); 300 DPI'da keskin.
- Şema allowlist: `http:`, `https:`, `mailto:`; `javascript:` → `AppError('QR_URL_SCHEME_BLOCKED')`.

### 3.8 Kontrast koruması

```ts
contrastRatio(foreground: string, background: string): number
ensureContrast(background: string, preferredText: string,
  candidates?: readonly string[]): { text: string; background: string;
  ratio: number; adjusted: boolean }
```

- Eşik 4.5; adaylar (`PALETTE.ink/paper/body/#FFFFFF`) sırayla denenir; hiçbiri yetmezse zemin
  %8 koyulaştırılır/açılır (en fazla 3 tur).
- Yeni üreticilerde kullanılıyor; mevcut kart/ızgara renklerini değiştirmemek için eski
  üreticilere dokunulmadı.

---

## 4. Cevap sızdırmazlığı

- Labirent çözümü, kelime yerleşimleri, çengel harfleri, doğru seçenek: `answerKey` içinde.
- `HybridDocumentSchema` / `canvas.json` / draft: cevap yok.
- Testler: `tests/hybridV2Wiring.test.ts` `JSON.stringify(result.doc)` içinde `solution`,
  `placements`, `answerKey` aramıyor; `tests/hybridGeneratorsV2.test.ts` spec'lerde `solution`
  yok.
- `pedagogicalNote` hâlâ yalnız `notes`'ta (tuvale basılmaz).

---

## 5. Mıknatıslı hizalama — `utils/aligningGuidelines.ts`

```ts
collectAlignTargets(boxes: BoxWithTags[], pageWidth: number, pageHeight: number,
  options?: AlignGuideOptions): AlignTargets
findSnapForBox(box: AlignBox, targets: AlignTargets, threshold: number): AlignSnap
attachAligningGuidelines(canvas: FabricCanvas,
  options?: AlignGuideOptions): AlignGuideSession
```

- Kılavuzlar tuvale **nesne eklenmez**; `contextTop` üzerine `after:render`'da çizilir.
  `toObject()`, undo, PDF/PNG/SVG etkilenmez.
- Yakalama: `getBoundingRect()` (sol/orta/sağ, üst/orta/alt) → hedefe delta → `left/top += delta`.
  `originX/originY`, dönüş ve ölçekten bağımsız.
- Hedefler: görünür/seçilebilir nesneler + sayfa merkezi (397, 561.5) + marjlar (56/64).
- Hariç: `hxOrigin === 'generator-bg'`, `hxKind === 'tracing-guide'`, `ActiveSelection`.
- Eşik `6 / zoom`; `snapToGrid` açıksa yakalanmayan eksende 16 px'e yuvarlanır.
- Hedefler `mouse:down`'da bir kez hesaplanır (her karede O(n) yok).
- `VectorCanvas`'taki eski `handleMoving` + React overlay kaldırıldı; oturum effect cleanup'ta
  `dispose()` edilir.
- **Düzeltilen hata:** eski kod `getCenterPoint()` + `getScaledWidth()/2` kullanıyordu; döndürülmüş
  veya `originX: 'center'` nesnelerde `left += delta` kayıyordu.

Test: `tests/hybridAligningGuidelines.test.ts` (7) — hedef filtresi, merkez/marj, eşik, dönmüş
bbox.

---

## 6. Faz durumu

| Faz | İçerik | Durum | Test |
|-----|--------|-------|------|
| F15 | Bağımlılıklar, tipler, şema | ✅ | `tsc` |
| F16 | Çok sütun + path spec | ✅ | `hybridGeneratorsV2` (2) |
| F17 | Labirent | ✅ | `hybridGeneratorsV2` (4) + wiring (2) |
| F18 | Kelime avı + çengel | ✅ | `hybridGeneratorsV2` (3+1) + wiring (2) |
| F19 | Heceleme | ✅ | `hybridGeneratorsV2` (2) + wiring (1) |
| F20 | Boolean geometri | ✅ | `hybridGeneratorsV2` (4) + wiring (1) |
| F21 | QR / ikon / matematik | ◐ QR ✅; ikon ve MathJax ⏸ | `hybridGeneratorsV2` (2) |
| F22 | Kontrast | ✅ | `hybridGeneratorsV2` (1) |
| F23 | Hizalama kılavuzları | ✅ | `hybridAligningGuidelines` (7) |
| F24 | Bağlama + belge | ✅ | tam suite |

**Yeni testler:** 36 (21 + 8 + 7). **Toplam:** 130 dosya / 1491 test (önceki 1455).

---

## 7. Doğrulama (bu makinede çalıştırıldı)

| Kapı | Komut | Sonuç |
|------|-------|-------|
| Tip | `npx tsc --noEmit` | 0 hata |
| Test | `npm run test:run` | 130 dosya / 1491 test geçti |
| Build | `npm run build` | başarılı (~42 s); yalnız mevcut chunk boyutu uyarıları |
| Odak | `npx vitest run tests/hybrid` | 15 dosya / 122 test |

Görsel/tarayıcı doğrulaması yapılmadı: giriş ve etkinlik verisi olmadan hibrit tuval açılmadı;
hizalama çizimi ve PDF çıktısı yalnız birim testleriyle (geometri) ve kod düzeyinde doğrulandı.

---

## 8. Bilinçli ertelenenler

| Konu | Neden | Sonraki adım |
|------|-------|--------------|
| MathJax `tex2svg` | ~1 MB, dinamik import; KaTeX HTML'i Fabric'e basılamıyor | `buildMathSpecs.ts` + `svgPathParser`, lazy chunk |
| Tabler/Lucide ikon seti | Mevcut Phosphor + `extract-phosphor-icons.mjs` yeterli | Aynı betiği genelleştir, 40 outline ikon |
| Yoga layout | WASM async; `buildHybridDocument` senkron | `buildHybridDocumentAsync` + `yoga-layout/load` |
| Kes-yapıştır köprüsü | Normalize veri sözleşmesi yok | `cutouts` alanı + `buildCutoutSpecs` bağlama |
| Geometri doğru seçenek | Şekil eşleştirme sezgisi güvenilir değil | Veri `correctOption` sağlamalı; alternatif alan/simetri karşılaştırması |
| `katex` bildirimi | `package.json`'da yok, transitive çalışıyor | Doğrudan bağımlılık olarak ekle veya kaldır |

---

## 9. Kabul kriterleri — sonuç

| # | Kriter | Sonuç |
|---|--------|-------|
| 1 | Headless | ✅ servis katmanında DOM/Fabric yok |
| 2 | Determinizm | ✅ aynı seed → aynı matris/ızgara/yerleşim |
| 3 | A4 taşma | ✅ spec testlerinde `left+width ≤ 794`, `top+height ≤ 1123` |
| 4 | Cevap sızdırmazlık | ✅ `doc` içinde çözüm/yerleşim yok |
| 5 | WCAG AA | ✅ `ensureContrast` ≥ 4.5 (test) |
| 6 | Türkçe | ✅ `KİTAP/ÖĞRETMEN/ŞİŞE/ÇIĞLIK/DEĞERLENDİRME` |
| 7 | Performans | ✅ labirent/kelime avı/çengel testleri < 20 ms |
| 8 | Baskı | ✅ QR ve geometri `Path` (raster değil) |
| 9 | Geri uyum | ✅ mevcut 86 hibrit testi geçiyor; `schemaVersion: 2` |
| 10 | Hizalama | ✅ kılavuz nesne eklemiyor; saf snap testleri geçiyor |

---

## 10. Riskler

| Risk | Etki | Azaltma |
|------|------|---------|
| `rot-js` `Uniform` tek çözüm garantisi vermez | Labirentte çok yol | Varsayılan `eller`; `Uniform` etiketli |
| Kelime avı büyük ızgarada nesne sayısı | Fabric performansı | 18×18 üst sınır; ızgara tek `Path` |
| Çengel greedy yerleşimi | Kelime yerleşemez | `unplaced` + görünür uyarı; 21×21 sınır |
| `polygon-clipping` tip bildirimi ambient | Sürüm yükseltmesinde kırılabilir | Tek `polygonClippingModule()` sarmalayıcısı |
| `contextTop` retina/ölçek | Kılavuz kayması | `setTransform(retina)` + `viewportTransform` |
| `mathjax`/ikon ertelendi | Baskıda formül raster | Faz 25'e planlandı |

---

## 11. Dosya haritası (yeni)

```
src/services/hybridStudio/
  algorithms/{maze,wordSearch,crossword,hyphenation,booleanGeometry,packing,turkishText}.ts
  guard/contrastGuard.ts
  specs/{buildMazeSpecs,buildWordSearchSpecs,buildCrosswordSpecs,buildSyllableSpecs,
         buildGeometrySpecs,buildCutoutSpecs,buildQrSpecs}.ts
src/components/hybrid-editor/utils/aligningGuidelines.ts
src/types/hypher-shim.d.ts
tests/{hybridGeneratorsV2,hybridV2Wiring,hybridAligningGuidelines}.test.ts
```

Değişen: `layout.ts`, `normalizeWorksheet.ts`, `strategyRegistry.ts`,
`hybridImportService.ts`, `VectorCanvas.tsx`, `package.json`.
