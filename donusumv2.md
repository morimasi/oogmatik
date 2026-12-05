# Hibrit Stüdyo v2 — Headless Etkinlik Üretim Mimarisi (Faz 15–24)

> **Durum:** Plan — henüz kod yok.
> **Kapsam:** Etkinlik üretimini bir üst seviyeye taşıyan algoritmik üreticiler; **DOM/Canvas
> gerektirmeyen (headless)**, doğrudan `HybridObjectSpec[]` üreten modüller ve tuval tarafında
> mıknatıslı hizalama.
> **Önceki sözleşme:** `donusum.md` (Faz 0–14). Bu belge onu **geçersiz kılmaz**, üzerine inşa eder.
> **Tarih:** 2026-12-05 · **Stack:** React 19, Vite 6, TS strict, Fabric **6.9.1**

---

## 0. Yönetici özeti

Hibrit Stüdyo bugün iki modda çalışıyor:

| Mod | Ne gösterir | Sınır |
|-----|-------------|-------|
| `fidelity` (varsayılan) | Etkinliğin **kendi React bileşenleriyle** çizilmiş gerçek sayfaları, raster arka plan olarak | Metin/bileşen düzenlenemez; yalnız üzerine vurgu/not/şekil eklenir |
| `vector` | `normalizeWorksheet` + `PageFlow` ile yeniden üretilmiş vektör katmanı | Alan adına özgü bileşenler (saat, harita, labirent, bulmaca) **yeniden üretilmiyor**; yalnız metin/ızgara/kart |

v2'nin amacı **`vector` modunu gerçekten güçlü hale getirmek**: labirent, kelime avı, çengel
bulmaca, heceleme, geometrik boolean, kes-yapıştır paketleme, vektörel QR, matematik formülü,
ikon ve WCAG kontrast koruması. Hepsi **saf fonksiyon** olarak, canvas kurmadan, jsdom'da test
edilebilir biçimde `HybridObjectSpec[]` üretir.

Temel ilkeler (mevcut mimariden miras, korunur):

1. **Headless:** `src/services/hybridStudio/**` içinde `document`, `window`, `HTMLCanvasElement`
   kullanılmaz. Algoritmalar saf veri üretir; Fabric yalnız `VectorCanvas` içinde devreye girer.
2. **Tek çıktı sözleşmesi:** her üretici `HybridObjectSpec[]` döndürür; `hxOrigin: 'generator'`,
   `hxKind`, `hxGenerator` zorunlu.
3. **Determinizm:** tüm rastgelelik `seed` (imza türevi) ile; aynı girdi → aynı JSON.
4. **Cevap sızdırmazlık:** cevaplar/çözüm yolları **spec içine yazılmaz**; ayrı `answerKey`
   döndürülür (bkz. §4.3).
5. **A4 ve baskı:** üretim 794×1123 px koordinat uzayında; 300 DPI'da taşma yok.
6. **Erişilebilirlik:** Lexend, WCAG AA (kontrast ≥ 4.5), disleksi paleti, sıfır görsel gürültü.
7. **`any` yok**, `AppError` deseni, `pedagogicalNote` tuvale basılmaz.

---

## 1. Mevcut durum — doğrulanmış envanter

| Dosya | Bugünkü işlev | v2'de rolü |
|-------|---------------|------------|
| `services/hybridStudio/layout.ts` | A4 sabitleri, `PageFlow` (tek sütun), `create*Spec`, palet | Çok sütun + packing + kontrast için genişletilir |
| `services/hybridStudio/normalizeWorksheet.ts` | 61+ etkinlik şekli → `NormalizedSheet` | `maze`, `wordSearch`, `crossword`, `syllables`, `geometry` alanları eklenir |
| `services/hybridStudio/strategyRegistry.ts` | `tracing → math-visual → svg → grid → cards → text` | Yeni türler: `maze`, `word-search`, `crossword` |
| `services/hybridStudio/hybridImportService.ts` | `WorksheetData` → `HybridDocumentSchema` | Yeni üreticiler burada akışa bağlanır; `answerKey` sonucu eklenir |
| `strategies/buildFabricGrid.ts` | Hücre ızgarası + tablo | Kelime avı/çengel hücreleri buradan türetilir |
| `strategies/buildMathVisuals.ts` | Kesir, simetri, örüntü, açı, çubuk model | Boolean geometri + tangram buraya |
| `strategies/buildSvgLayer.ts` | SVG/görsel, grafik, DiceBear, Phosphor, SVG parçalama | QR, matematik, ikon, `svgToPathSpecs` |
| `components/hybrid-editor/components/VectorCanvas.tsx` | Fabric köprüsü; **mevcut snapping** `object:moving` içinde (satır ~606–670) + React overlay kılavuzlar (satır ~1819) | Yeni `aligningGuidelines` modülüne devredilir |
| `components/hybrid-editor/utils/qrCodeGenerator.ts` | **Bağımlılıksız**, ISO 18004 SVG QR üretici | Yeni paket **gerekmez**; spec üreticisi eklenir |
| `components/hybrid-editor/utils/mathRenderer.ts` | KaTeX → HTML (editör içi) | Headless baskı için MathJax SVG yolu |
| `scripts/extract-phosphor-icons.mjs` | Phosphor ikonlarını TS kaydına aktarır | Tabler/Lucide için genelleştirilir |
| `tests/hybrid*.test.ts` | 12 dosya / 86 test | v2 testleri aynı desende eklenir |

### 1.1 Mevcut snapping'in gerçek kusuru (düzeltilecek)

`handleMoving` şu an `getCenterPoint()` + `getScaledWidth()/2` ile aday kenar üretiyor, sonra
`moving.left += delta` yapıyor. `left/top` **originX/originY'ye göre** tanımlı olduğundan, döndürülmüş
veya `originX: 'center'` olan nesnelerde bu delta kayar. Doğru yöntem:

```
bbox   = moving.getBoundingRect()          // sahne koordinatı, origin/angle/scale bağımsız
delta  = hedef - bbox.left                 // (veya bbox.left + bbox.width/2 ...)
moving.left += delta                       // bbox ile left aynı yönde kayar
```

Ayrıca kılavuzlar React state (`setGuides`) ile her `mousemove`'da render tetikliyor; 50 nesneli
sayfada gereksiz React render'ı ve serileştirme riski yok ama maliyet var. v2 bunu
`contextTop` + `after:render` çizimine taşır (§7).

---

## 2. Repo incelemesi — karar matrisi

Sürümler `npm view` ile **2026-12-05** tarihinde doğrulandı.

| # | Repo / paket | Sürüm | Karar | Gerekçe (muhakeme) |
|---|--------------|-------|-------|--------------------|
| 1 | `ondras/rot.js` → `rot-js` | 2.2.1 | **EKLE** | `ROT.Map.EllerMaze`, `DividedMaze`, `Uniform`, `Cellular` saf TS; `create(cb)` DOM'suz çalışır. `ROT.Display` kullanılmayacak. `ROT.RNG.setSeed` ile deterministik. BSD-3. |
| 2 | `bunkat/wordfind` → `wordfind` | 0.0.1 | **REDDET** | npm'deki 0.0.1 sürümü bakımsız/alan doldurma; alfabesi a–z, Türkçe `İ/ı/Ş/Ğ` büyük-harf dönüşümü yok. Kendi üreticimiz hem 8 yönü hem Türk alfabesini hem seed'i kontrol eder. |
| 3 | `derek-s/crossword-layout-generator` | 0.1.1 | **KOŞULLU EKLE** | Yerleşim algoritması işe yarar ama sürüm 0.1.1 ve "orientation: none" (yerleşemeyen kelime) üretebiliyor. Sarmalayıcı + doğrulama + greedy fallback zorunlu (§5.3). |
| 4 | `nater/Hyphenopoly` | — | **REDDET** | WASM + Web Worker + tarayıcı API'si; Node/jsdom headless değil. |
| 5 | `bramstein/hypher` + `hyphenation.tr` | 0.2.5 / 0.2.1 | **EKLE** | Saf JS, senkron, TeX desenleri; `new Hypher(tr).hyphenateText('kitap') → 'ki-tap'`. Türkçe desen paketi mevcut. |
| 6 | `paperjs/paper.js` (`paper-jsdom`) | 0.17.0 | **REDDET (şimdilik)** | Headless için `paper-jsdom` + jsdom bağımlılığı; bundle ve test maliyeti yüksek. İhtiyacımız **poligon** boolean'ı; bezier kesişimi değil. |
| 7 | `mfogel/polygon-clipping` | 0.15.7 | **EKLE** | Saf JS, senkron, MIT; `union/intersection/difference/xor`. Daire → 64-gen yaklaşımı baskı için yeterli (0.5 px hata). |
| 8 | `facebook/yoga` (`yoga-layout`) | 3.2.1 | **KOŞULLU (opsiyonel)** | WASM; `loadYoga()` **async**. Çekirdek `buildHybridDocument` senkron kalmalı (§3.2). Yoga yalnız `INFOGRAPHIC_*` çok sütunlu düzenlerde, önceden yüklenmiş modülle `buildHybridDocumentAsync` üzerinden kullanılır. |
| 9 | `mapbox/potpack` | 2.1.0 | **EKLE** | Senkron, 1.5 kB; kes-yapıştır parçalarını en az boşlukla paketler; kutuları `x,y` ile mutasyona uğratır. |
| 10 | `soldair/node-qrcode` | 1.5.4 | **REDDET** | Repoda **zaten bağımlılıksız** QR üreticisi var (`qrCodeGenerator.ts`). Yeni paket gereksiz; mevcut çıktı spec'e çevrilir. |
| 11 | `omgovich/colord` | 2.14.1 | **EKLE** | 3 kB, `colord/plugins/a11y` ile `contrast()`; WCAG AA denetimi ve otomatik metin tonu. |
| 12 | `lucide-static` / `@tabler/icons` | 1.88.0 / 3.55.0 | **KOŞULLU** | Runtime paket **eklenmez**. Mevcut Phosphor deseni genişletilir: `@tabler/icons` (outline, 2 px stroke, içi boş) ikonları derleme zamanında `assets/iconRegistry.ts`'e aktarılır. Tabler seçilir; Phosphor fallback kalır. |
| 13 | `KaTeX/KaTeX` | 0.16 (mevcut) | **KORU + MathJax ekle** | KaTeX HTML üretir; Fabric canvas'a basılamaz. Headless baskı için `mathjax-full` 3.2.2 `tex2svg` + `liteAdaptor` (DOM'suz) → SVG `path` → spec. Editör içi KaTeX aynen kalır. |
| 14 | `fabricjs/fabric.js` aligning_guidelines | — | **KENDİ MODÜL** | Harici eklenti v6 ile uyumsuz; kılavuzlar `contextTop`'a çizilir, serileştirmeye/undo'ya/PDF'e girmez (§7). |

### 2.1 Toplam bağımlılık etkisi (tahmini)

| Paket | Gzip (yaklaşık) | Yükleme |
|-------|-----------------|---------|
| `rot-js` | ~18 kB (map+rng+path) | Statik |
| `hypher` + `hyphenation.tr` | ~12 kB | Statik |
| `polygon-clipping` | ~11 kB | Statik |
| `potpack` | ~1.5 kB | Statik |
| `colord` + a11y | ~4 kB | Statik |
| `crossword-layout-generator` | ~9 kB | Statik |
| `mathjax-full` | ~600 kB–1 MB | **Dinamik** (`import()` yalnız formül üretilirken) |
| `@tabler/icons` | 0 (derleme zamanı) | — |

> Kural: `mathjax-full` dışındaki tüm yeni paketler senkron ve küçük; `hybridStudio` chunk'ına girer.
> MathJax asla ana bundle'a alınmaz.

---

## 3. Hedef mimari

### 3.1 Katmanlar

```
services/hybridStudio/
  algorithms/            ← saf algoritma, DOM yok
    maze.ts              (rot-js sarmalayıcı + duvar birleştirme)
    wordSearch.ts        (Türkçe 8 yön)
    crossword.ts         (sarmalayıcı + fallback)
    hyphenation.ts       (hypher + tr)
    booleanGeometry.ts   (polygon-clipping)
    packing.ts           (potpack)
    columns.ts           (senkron çok sütun akışı)
  specs/                 ← HybridObjectSpec üreticileri
    buildMazeSpecs.ts
    buildWordSearchSpecs.ts
    buildCrosswordSpecs.ts
    buildSyllableSpecs.ts
    buildGeometrySpecs.ts
    buildCutoutSpecs.ts
    buildQrSpecs.ts
    buildMathSpecs.ts
    buildIconSpecs.ts
  assets/
    iconRegistry.ts      (tabler + phosphor, üretilmiş)
    svgPathParser.ts     (SVG → Path spec, transform yığını)
  guard/
    contrastGuard.ts     (colord a11y)
  layout/
    columns.ts           (PageFlow.columns)
    packing.ts           (cutout strip)
    yogaLayout.ts        (opsiyonel, async)
  types.ts               (yeni Normalized* tipleri, AnswerKey tipleri)
```

`algorithms/` **hiçbir** Fabric tipi import etmez; yalnız sayı/matris/string üretir. `specs/` Fabric
JSON'u üretir ama Fabric sınıfı import etmez. Böylece her ikisi de jsdom'da test edilir.

### 3.2 Senkron sözleşme (kritik karar)

`buildHybridDocument()` **senkron** kalır. Gerekçe:

- `HybridStudioEmbed` içinde `React.useMemo` ile çağrılıyor; async'e çevirmek tüm taslak/geri
  yükleme akışını ve 86 mevcut testi kırar.
- Yoga WASM'ı async yükleniyor; bu yüzden yoga **çekirdek yola girmez**.
- Çok sütun ve packing ihtiyacı (`columns.ts`, `packing.ts`) senkron ve deterministik olarak
  kendi kodumuzla karşılanır; yoga yalnız deneysel `buildHybridDocumentAsync` yolunda kullanılır.

### 3.3 Yeni stratejiler ve öncelik

```
tracing → math-visual → maze → word-search → crossword → geometry → svg → grid → cards → text
```

`resolveStrategy` veri odaklı kalır; tür adı yalnız ipucu. Her yeni strateji için
`NormalizedSheet` alanı ve `describeStrategy` etiketi zorunlu.

---

## 4. Veri sözleşmeleri

### 4.1 `NormalizedSheet` ekleri

```ts
export interface NormalizedMaze {
  cols: number;
  rows: number;
  algorithm: 'eller' | 'divided' | 'uniform' | 'cellular';
  /** 0 = geçit, 1 = duvar (satır-major). */
  cells: number[][];
  start?: { x: number; y: number };
  goal?: { x: number; y: number };
  caption?: string;
}

export interface NormalizedWordSearch {
  words: string[];
  cols: number;
  rows: number;
  /** Yerleşimler yalnız answerKey'e gider, spec'e yazılmaz. */
  placements: Array<{
    word: string;
    start: { x: number; y: number };
    end: { x: number; y: number };
    direction: WordSearchDirection;
  }>;
  grid: string[][];
  caption?: string;
}

export interface NormalizedCrossword {
  entries: Array<{ answer: string; clue?: string }>;
  rows: number;
  cols: number;
  cells: Array<{ x: number; y: number; solution?: string; number?: number }>;
  placements: Array<{ answer: string; x: number; y: number; orientation: 'across' | 'down' }>;
  caption?: string;
}

export interface NormalizedSyllableText {
  text: string;
  mode: 'word' | 'sentence';
  colorize: boolean;
}

export interface NormalizedGeometryTask {
  operation: 'subtract' | 'unite' | 'intersect' | 'difference';
  subject: GeometryShape;
  clip?: GeometryShape;
  options?: GeometryShape[];
  caption?: string;
}
```

`NormalizedSheet`'e `mazes`, `wordSearches`, `crosswords`, `syllableTexts`, `geometryTasks`
alanları eklenir; `isEmptySheet` bunları da kapsar.

### 4.2 Yeni `hxKind` değerleri

| `hxKind` | Üretici | Not |
|----------|---------|-----|
| `maze-wall`, `maze-cell`, `maze-start`, `maze-goal` | `buildMazeSpecs` | Duvarlar bitişik koşular hâlinde tek `Path`'e birleştirilir |
| `word-search-grid`, `word-search-letter`, `word-search-bank` | `buildWordSearchSpecs` | Harfler ayrı `Textbox`; bankta kelimeler |
| `crossword-cell`, `crossword-number`, `crossword-clue` | `buildCrosswordSpecs` | Boş hücre `Rect` + ipucu metni |
| `syllable-token`, `syllable-word` | `buildSyllableSpecs` | Pastel renk döngüsü |
| `geometry-part`, `geometry-cutout`, `geometry-option` | `buildGeometrySpecs` | Tangram/eksik parça |
| `cutout-piece`, `cutout-frame` | `buildCutoutSpecs` | potpack yerleşimi |
| `qr-code` | `buildQrSpecs` | Tek `Path` (modül koşuları birleşik) |
| `math-formula` | `buildMathSpecs` | MathJax SVG → `Path` |
| `vector-icon` | `buildIconSpecs` | Tabler/Phosphor |
| `contrast-adjusted` | `contrastGuard` | Denetim etiketi |

### 4.3 Cevap katmanı (sızdırmazlık)

**Kural:** `answer`, `correctAnswer`, `solution`, labirent çözüm yolu, kelime yerleşimleri,
çengel çözüm harfleri **`HybridObjectSpec` içine yazılmaz**. Bunun yerine:

```ts
export interface HybridAnswerKeyEntry {
  pageIndex: number;
  blockType: 'maze' | 'word-search' | 'crossword' | 'geometry';
  /** Öğretmen nüshası / cevap anahtarı PDF'i için. */
  payload: Record<string, unknown>;
}

export interface HybridImportResult {
  // ... mevcut alanlar
  answerKey?: HybridAnswerKeyEntry[];
}
```

`HybridDocumentSchema` içine **yazılmaz** (Firestore/localStorage'a sızmaz); yalnız bellek içi
sonuçta döner ve istenirse ayrı "Öğretmen Cevap Anahtarı" PDF'inde kullanılır. `donusum.md` §4
kuralının devamıdır.

---

## 5. Üretici tasarımları

### 5.1 Labirent — `buildMazeSpecs.ts`

```ts
import { Map as ROTMap, RNG } from 'rot-js';

export interface MazeInput {
  cols: number;              // 6–24
  rows: number;              // 6–24
  algorithm?: 'eller' | 'divided' | 'uniform' | 'cellular';
  seed: number;
  cellSize?: number;         // px, A4 içine sığacak şekilde kırpılır
  wallWidth?: number;
  showSolution?: false;      // her zaman false → spec'e çözüm girmez
}

export const generateMazeGrid = (input: MazeInput): NormalizedMaze
export const buildMazeSpecs = (flow: PageFlow, maze: NormalizedMaze): number
```

- `RNG.setSeed(seed)` → deterministik.
- `create((x, y, value) => cells[y][x] = value)`; `value === 1` duvar.
- **Duvar birleştirme:** yatay komşu duvarlar tek `M x y h w` alt yolu olarak birleştirilir; 24×24
  labirent ~40 `Path` yerine 1 `Path` (çok alt yol) olur. Baskıda çizgi kalınlığı `strokeUniform`.
- Başlangıç/hedef daireleri `maze-start` / `maze-goal`.
- Çözüm yolu: `ROT.Path.AStar` ile hesaplanır, **answerKey.payload.solution**'a yazılır.
- A4: `cellSize = floor(min(CONTENT_WIDTH / cols, MAX_MAZE_HEIGHT / rows))`; `MAX_MAZE_HEIGHT = 520`.
  Sığmazsa `flow.ensure` yeni sayfa.
- Test: aynı seed → aynı JSON; komşuluk geçişliliği (tek çözüm) kontrolü; duvar sayısı üst sınırı;
  spec içinde `solution` anahtarının **bulunmaması**.

### 5.2 Kelime avı — `buildWordSearchSpecs.ts`

`wordfind` reddedildi; kendi algoritma:

```ts
export type WordSearchDirection = 'E' | 'W' | 'N' | 'S' | 'NE' | 'NW' | 'SE' | 'SW';

export interface WordSearchInput {
  words: string[];
  cols: number;   // 8–18
  rows: number;   // 8–18
  seed: number;
  allowDiagonal?: boolean;
  allowReverse?: boolean;
}

export const buildWordSearch = (input: WordSearchInput): NormalizedWordSearch
```

- **Türkçe normalizasyon:** `toLocaleUpperCase('tr-TR')`; `i → İ`, `ı → I`. Görüntüleme metni
  özgün kalır (küçük harfli kelime bankası).
- Uzun kelimeler önce; 8 yön × tüm hücreler; çakışma yalnız aynı harfte serbest.
- Yerleşemeyen kelime oranı > %20 ise **yeniden dene** (en fazla 50 seed varyantı), sonra kelime
  sayısını azalt; asla sessizce eksik kelime bırakma → `notes`'a uyarı.
- Izgara: `cols × rows` hücre; her hücre `Rect` + `Textbox`. 18×18 = 324 hücre → 648 nesne yerine
  **tek `Path` ızgara çizgileri** + 324 `Textbox` (metin ayrı düzenlenebilir kalır).
- Yerleşimler answerKey'de; ızgarada işaretleme yok (öğrenci bulacak).
- Kelime bankası tek `Textbox`, `\n` ile sütunlu.

### 5.3 Çengel bulmaca — `buildCrosswordSpecs.ts`

```ts
import generateLayout from 'crossword-layout-generator';

export const buildCrossword = (entries: Array<{ answer: string; clue?: string }>, seed: number): NormalizedCrossword
```

- Girdi: `[{ clue, answer }]`; Türkçe büyük harfe normalize (görüntüde Türkçe karakter korunur).
- `orientation === 'none'` gelen kelimeler **atılmaz**: `notes`'a "yerleşemedi" yazılır ve
  `buildManualCrossword` (greedy, en az 2 kesişim hedefi) fallback'i devreye girer.
- Izgara: yalnız dolu hücreler `Rect` + `Textbox`; numaralar `crossword-number`.
- İpuçları iki sütun (Across/Down) — `flow.columns(2)`.
- Çözüm harfleri spec'e yazılmaz; `answerKey.payload.solutions`.

### 5.4 Heceleme — `buildSyllableSpecs.ts`

```ts
import Hypher from 'hypher';
import turkish from 'hyphenation.tr';

const hyphenator = new Hypher(turkish);
export const hyphenateTr = (word: string): string[] =>
  hyphenator.hyphenate(word);           // ['ki','tap']

export const buildSyllableSpecs = (
  flow: PageFlow,
  input: { text: string; colorize: boolean; fontSize?: number }
): number
```

- Yalnız `settings.syllables === true` veya disleksi profili aktifken uygulanır (varsayılan kapalı;
  mevcut görünümü bozmamak için).
- Heceler tek `Textbox` içinde `·` ile ayrılmaz; **her hece ayrı `Textbox`** olur ki öğretmen
  tek heceyi taşıyabilsin. Renkler `SERIES_COLORS` pastel tonlarından sırayla.
- Satır sarma: hece genişlikleri `measureTextWidth` (Lexend glif ölçümü) ile hesaplanır; sığmayan
  hece sonraki satıra.
- `hyphenateText` cümle içinde noktalama korunur; kelime sınırları bozulmaz.
- Test: `kitap → ki|tap`, `öğretmen → öğ|ret|men`, `İstanbul` büyük harf korunumu, noktalama.

### 5.5 Boolean geometri — `buildGeometrySpecs.ts`

```ts
import polygonClipping from 'polygon-clipping';

export interface GeometryShape {
  kind: 'rect' | 'circle' | 'triangle' | 'polygon';
  x: number; y: number; width: number; height: number;
  points?: Array<[number, number]>;
}

export const shapeToRing = (shape: GeometryShape, steps = 64): Ring
export const booleanPath = (a: Ring, b: Ring, op: 'subtract' | 'unite' | 'intersect'): string
```

- `difference` = `polygonClipping.difference(subject, clip)`; sonuç `MultiPolygon` → `path d`.
- Daire 64-gen (baskıda 0.4 px sapma; 300 DPI'da görünmez).
- Tangram: 7 parça sabit koordinat seti; `subtract` ile "eksik parça" üretilir, parçalar
  `geometry-option` olarak seçenek havuzuna dizilir.
- Spec: her parça ayrı `Path`, `fill` palet, `strokeUniform`. Delikli sonuç `fillRule: 'evenodd'`.
- Test: alan korunumu (A − B + A∩B = A), boş sonuç → uyarı + fallback, determinizm.

### 5.6 Kes-yapıştır paketleme — `buildCutoutSpecs.ts`

```ts
import potpack from 'potpack';

export interface CutoutPiece { id: string; width: number; height: number; spec: HybridObjectSpec }

export const packCutouts = (
  pieces: CutoutPiece[],
  containerWidth: number
): { placements: Array<{ id: string; x: number; y: number }>; height: number; overflow: CutoutPiece[] }
```

- `potpack` kutuları yüksekliğe göre sıralar, `x/y` atar; `fill` oranı `notes`'a yazılır.
- Parçalar A4 altına "kesim çerçevesi" (`cutout-frame`, kesikli çizgi) içine yerleşir.
- Sığmayanlar `overflow` → sonraki sayfa; asla üst üste binmez.
- Test: çakışma yok (dikdörtgen kesişim testi), A4 sınırı, determinizm.

### 5.7 Vektörel QR — `buildQrSpecs.ts`

Mevcut `qrCodeGenerator.ts` kullanılır (yeni paket yok):

```ts
export const buildQrSpecs = (
  flow: PageFlow,
  options: { value: string; size?: number; label?: string; ecc?: 'L' | 'M' }
): number
```

- Üretici SVG `rect`'leri yerine **modül koşuları** taranır: her yatay bitişik modül grubu
  `M x y h w v h H x Z` alt yolu olur → tek `Path`, 300 DPI'da keskin, seçilebilir.
- Sessiz bölge (quiet zone) 4 modül; `label` altta `Textbox`.
- URL doğrulaması: yalnız `https:` / `http:` / `mailto:`; `javascript:` reddedilir (AppError).
- Test: aynı değer → aynı `path`; modül sayısı; `javascript:` reddi; boyut A4 içinde.

### 5.8 Matematik — `buildMathSpecs.ts`

```ts
export const buildMathSpecs = async (
  flow: PageFlow,
  latex: string,
  options?: { fontSize?: number; color?: string }
): Promise<number>
```

- `mathjax-full` **dinamik** import; `liteAdaptor` (DOM'suz), `TeX` + `SVG` çıktısı.
- `tex2svg(latex, { ex: fontSize * 0.5, em: fontSize })` → SVG string.
- `assets/svgPathParser.ts` ile `path` + `g` transform matrisleri düzleştirilir → `Path` specs.
- Böylece PDF'te formül **vektör** kalır (KaTeX HTML'in aksine).
- Hata → `AppError` + `notes`; asla boş kutu.
- Not: async olduğu için `buildHybridDocument` içinde **çağrılmaz**; `buildHybridDocumentAsync`
  veya editörde "Formül ekle" akışında kullanılır.

### 5.9 İkonlar — `buildIconSpecs.ts`

- `scripts/extract-phosphor-icons.mjs` → `scripts/extract-icons.mjs` olarak genelleştirilir:
  - `@tabler/icons/icons/outline/*.svg` (24×24, `stroke="currentColor"`, `fill="none"`).
  - Seçili 40 ikon (okul/nesne/duygu temaları) `assets/iconRegistry.ts`'e yazılır.
- Üretim: SVG `path`'leri `svgPathParser` ile `M/L/C/Q/Z` komutlarına çevrilir; `strokeWidth: 2`,
  `fill: 'transparent'` → toner dostu, öğrenci boyayabilir.
- `currentColor` → `PALETTE.ink` (veya istenen renk).
- Test: her ikon en az 1 `Path`; viewBox 24×24 ölçekleme; `fill` şeffaf.

### 5.10 Kontrast koruması — `guard/contrastGuard.ts`

```ts
import { colord, extend } from 'colord';
import a11y from 'colord/plugins/a11y';

extend([a11y]);

export const ensureContrast = (
  background: string,
  preferredText: string,
  fallback: { light?: string; dark?: string } = {}
): { text: string; ratio: number; adjusted: boolean }
```

- Oran `colord(bg).contrast(text)`; `< 4.5` ise `PALETTE.ink` / `PALETTE.paper` adaylarından
  geçeni seç; ikisi de yetmezse arka planı %8 koyulaştır/açıklaştır (en fazla 3 deneme).
- Kart/ızgara/renk değiştiren her spec üreticisi bu fonksiyondan geçer.
- Test: siyah/beyaz, pastel palet çiftleri, adjusted bayrağı, WCAG 4.5 eşiği.

---

## 6. Sayfa düzeni v2

### 6.1 Çok sütun — `layout/columns.ts`

`PageFlow`'a eklenir (geriye uyumlu):

```ts
export interface ColumnOptions {
  columns: 1 | 2 | 3;
  gap?: number;         // varsayılan 16
  balance?: boolean;    // son sütunu dengele
}

class PageFlow {
  columns<T>(options: ColumnOptions, render: (column: ColumnFlow) => T[]): number;
}

class ColumnFlow {
  readonly width: number;
  get y(): number;
  text(content: string, options?: TextFlowOptions): number;
  addObjects(specs: HybridObjectSpec[], height: number): void;
  ensure(height: number): boolean;   // sütun taşarsa sonraki sütun/sayfa
}
```

- Sütun yükseklikleri `CONTENT_HEIGHT`; taşma sıradaki sütuna, o da yoksa yeni sayfaya.
- `balance: true` → toplam yükseklik / sütun sayısı hedefi; metin blokları bölünebilir.
- Deterministik kimlik: `flow.nextId('col')` mevcut şemayı korur.

### 6.2 Paketleme — `layout/packing.ts`

`potpack` ince sarmalayıcı: `containerWidth`, `padding`, `maxHeight`; çıktı `placements` +
`overflow`. `buildCutoutSpecs` bunu kullanır.

### 6.3 Yoga (opsiyonel) — `layout/yogaLayout.ts`

```ts
export const ensureYoga = async (): Promise<YogaModule | null>;
export const computeYogaTree = async (tree: LayoutTree): Promise<LayoutResult>;
```

- `yoga-layout/load` ile bir kez yüklenir, modül önbelleğe alınır.
- Yalnız `settings.experimentalYoga === true` ve `INFOGRAPHIC_*` çok sütunlu düzenlerde.
- Modül yüklenemezse `columns.ts` fallback'i; **asla boş sayfa yok**.

---

## 7. Mıknatıslı hizalama — `utils/aligningGuidelines.ts`

### 7.1 Amaç ve değişmezler

- Kılavuzlar **tuvale nesne olarak eklenmez** → `getSnapshot()`, undo/redo, JSON, PDF/PNG/SVG
  çıktısı etkilenmez.
- Çizim `canvas.contextTop` üzerine `after:render`'da yapılır.
- Hedefler: diğer görünür nesnelerin sol/orta/sağ ve üst/orta/alt kenarları + A4 merkezi
  (397, 561.5) + baskı marjları (64/56).
- Hariç tutulanlar: `hxOrigin === 'generator-bg'`, `hxKind === 'tracing-guide'`,
  `visible === false`, `selectable === false`, `ActiveSelection`.
- Eşik: `6 / canvas.getZoom()` (ekran px'i sabit).
- Çoklu seçim: `ActiveSelection.getBoundingRect()` birleşik kutu olarak kullanılır.

### 7.2 API

```ts
export interface AlignGuideOptions {
  thresholdPx?: number;        // 6
  includePageCenter?: boolean; // true
  includeMargins?: boolean;    // true
  excludeKinds?: string[];     // ['tracing-guide']
}

export interface AlignGuideSession {
  dispose: () => void;
  /** Test/kamera için son hedefler. */
  getTargets: () => { vertical: number[]; horizontal: number[] };
}

export const attachAligningGuidelines = (
  canvas: FabricCanvas,
  options?: AlignGuideOptions
): AlignGuideSession;
```

### 7.3 Algoritma (origin/angle/scale bağımsız)

```ts
const bbox = moving.getBoundingRect();               // sahne koordinatı
const candidatesX = [bbox.left, bbox.left + bbox.width / 2, bbox.left + bbox.width];
const candidatesY = [bbox.top, bbox.top + bbox.height / 2, bbox.top + bbox.height];

let best: { axis: 'x' | 'y'; delta: number; line: number } | null = null;
for (const target of verticalTargets) {
  for (const c of candidatesX) {
    const delta = target - c;
    if (Math.abs(delta) <= threshold && (!best || Math.abs(delta) < Math.abs(best.delta))) {
      best = { axis: 'x', delta, line: target };
    }
  }
}
// aynı mantık yatay
if (best?.axis === 'x') moving.left = (moving.left ?? 0) + best.delta;
if (best?.axis === 'y') moving.top = (moving.top ?? 0) + best.delta;
```

> `bbox` ile `left` aynı yönde kaydığı için `originX/Y` ne olursa olsun delta doğrudur.
> Döndürülmüş nesnede `bbox` eksen hizalı kutudur; kenar yakalama görsel olarak beklenen sonucu verir.

### 7.4 Çizim

```ts
canvas.on('after:render', () => {
  const ctx = canvas.contextTop;
  if (!ctx) return;
  const retina = canvas.getRetinaScaling();
  ctx.save();
  ctx.setTransform(retina, 0, 0, retina, 0, 0);
  const vpt = canvas.viewportTransform ?? [1, 0, 0, 1, 0, 0];
  const toViewport = (x: number, y: number) => ({
    x: x * vpt[0] + y * vpt[2] + vpt[4],
    y: x * vpt[1] + y * vpt[3] + vpt[5],
  });
  // dikey kılavuz: 1px kesikli çizgi, #EC4899, globalAlpha 0.9
  // yatay kılavuz: aynı
  ctx.restore();
});
```

- `object:moving` sırasında hedefler `mouse:down`/`selection:*` anında **bir kez** hesaplanır
  (`targetsRef`), her karede O(n) tarama yapılmaz. Nesne eklendi/çıkarıldığında `dirtyTargets` ile
  yenilenir.
- `mouse:up` → kılavuzlar temizlenir.
- Hizalama çizgileri `#EC4899` (pembe) — paletle çakışmayan tek renk; baskıya girmez.

### 7.5 `VectorCanvas` entegrasyonu (mevcut kodun taşınması)

1. `handleMoving` içindeki eski snapping kaldırılır; yerine `attachAligningGuidelines` çağrılır.
2. React `guides` state'i ve JSX overlay'i (satır ~1819) **silinir**; çizim canvas üzerinde.
3. `snapToGrid` korunur: kılavuz yakalaması yoksa 16 px ızgaraya yuvarlama (mevcut davranış).
4. `zoom`/`pageScale` CSS dönüşümü: mevcut `getPointer` düzeltmesi (upper-canvas oranı) korunur;
   kılavuz çizimi `viewportTransform` ile sahne → görünüm eşlemesi yaptığı için ölçekten bağımsız.
5. Kılavuzlar PDF/PNG/SVG çıktısına **girmez** (contextTop yalnız ekran katmanı).

### 7.6 Testler (`tests/hybridAligningGuidelines.test.ts`)

- Saf `findSnap` fonksiyonu: origin sol/orta/sağ, 90° dönmüş nesne, ölçekli nesne → doğru delta.
- Hedef üretimi: `generator-bg` ve `tracing-guide` hariç tutulur; sayfa merkezi ve marjlar dahil.
- Eşik: 5.9 px yakalar, 6.1 px yakalamaz (zoom 1 ve zoom 0.5).
- Değişmez: oturum açıldıktan sonra `canvas.getObjects().length` değişmez.

---

## 8. Faz planı (uygulama sırası)

| Faz | İçerik | Dosyalar | Test | Kapı |
|-----|--------|----------|------|------|
| **F15** | Bağımlılıklar + iskelet | `package.json`, `algorithms/`, `specs/`, `scripts/extract-icons.mjs` | — | `tsc` |
| **F16** | Çok sütun + packing | `layout.ts` (`columns`), `layout/packing.ts`, `buildCutoutSpecs.ts` | `hybridColumnsPacking.test.ts` (6) | `tsc`, hybrid suite |
| **F17** | Labirent | `algorithms/maze.ts`, `specs/buildMazeSpecs.ts`, `normalizeWorksheet`, `strategyRegistry` | `hybridMaze.test.ts` (7) | hybrid suite |
| **F18** | Kelime avı + çengel | `algorithms/wordSearch.ts`, `crossword.ts`, `specs/build*Specs.ts`, `buildFabricGrid` | `hybridWordSearchCrossword.test.ts` (8) | hybrid suite |
| **F19** | Heceleme | `algorithms/hyphenation.ts`, `specs/buildSyllableSpecs.ts`, `settings.syllables` | `hybridHyphenation.test.ts` (6) | hybrid suite |
| **F20** | Boolean geometri + tangram | `algorithms/booleanGeometry.ts`, `specs/buildGeometrySpecs.ts`, `buildMathVisuals` | `hybridGeometry.test.ts` (6) | hybrid suite |
| **F21** | QR + ikon + matematik | `specs/buildQrSpecs.ts`, `buildIconSpecs.ts`, `buildMathSpecs.ts`, `assets/svgPathParser.ts` | `hybridVectorAssets.test.ts` (7) | hybrid suite |
| **F22** | Kontrast koruması | `guard/contrastGuard.ts` + kart/ızgara entegrasyonu | `hybridContrast.test.ts` (5) | hybrid suite |
| **F23** | Hizalama kılavuzları | `utils/aligningGuidelines.ts`, `VectorCanvas.tsx` refactor | `hybridAligningGuidelines.test.ts` (6) | `tsc`, `build` |
| **F24** | Bağlama + belge + kapılar | `hybridImportService`, `strategyRegistry`, `donusum.md` §16, `MODULE_KNOWLEDGE` §1.4.2 | tam suite | `test:run`, `build` |

**Toplam yeni test:** ~51 (12 dosya / 86 → 24 dosya / ~137).

### 8.1 Her faz için tanım-of-done

```
□ Saf fonksiyon canvas/DOM import etmiyor (src/services/hybridStudio'da grep: document|window|HTMLCanvas)
□ Aynı seed → aynı JSON (golden snapshot testi)
□ Tüm nesneler A4 (0..794, 0..1123) içinde; taşma yok
□ Cevap/çözüm spec içinde yok (answerKey'de)
□ hxOrigin/hxKind/hxGenerator eksiksiz
□ any yok; AppError kullanıldı
□ npx tsc --noEmit + hibrit suite yeşil
```

---

## 9. Kabul kriterleri

| # | Kriter | Ölçüm |
|---|--------|-------|
| 1 | Headless | `src/services/hybridStudio/**` içinde `document`, `window`, `HTMLCanvasElement`, `fabric` importu yok |
| 2 | Determinizm | Aynı girdi + seed → bit-bit aynı `JSON.stringify(specs)` |
| 3 | A4 taşma | Tüm nesnelerin bbox'ı marjlar içinde; 300 DPI PDF'te kırpma yok |
| 4 | Cevap sızdırmazlık | `JSON.stringify(doc)` içinde `solution`, `placements`, `answer` yok |
| 5 | WCAG AA | Üretilen tüm metin/arka plan çiftleri `contrast ≥ 4.5` |
| 6 | Türkçe | `çğıöşüİı` kelime avı/çengel/hecelemede doğru |
| 7 | Performans | Labirent ≤ 60 ms, kelime avı ≤ 120 ms, çengel ≤ 250 ms (24×24 / 18×18 / 20 kelime, masaüstü) |
| 8 | Baskı | QR ve ikonlar `Path` (raster değil); PDF vektör |
| 9 | Geri uyum | `schemaVersion: 2` belgeler açılır; mevcut 86 hibrit testi geçer |
| 10 | Hizalama | Kılavuz oturumu undo/redo ve export'u değiştirmez |

---

## 10. Riskler ve dürüst sınırlar

| Risk | Etki | Azaltma |
|------|------|---------|
| `crossword-layout-generator` 0.1.1 olgun değil | Yerleşemeyen kelime, bağlantısız ada | Doğrulama + greedy fallback + `notes` uyarısı |
| Türkçe büyük/küçük harf (`İ/ı`) | Yanlış eşleşme, bozuk ızgara | Tek `turkishUpper()` yardımcısı; testlerde `İstanbul/ığdır` |
| `mathjax-full` ~1 MB | Bundle şişmesi | Yalnız dinamik import; ana chunk'a girmez |
| Yoga WASM async | Senkron sözleşmenin bozulması | Çekirdekte kullanılmaz; opsiyonel async yol |
| `contextTop` retina/ölçek | Kılavuz kayması | `setTransform(retina)` + `viewportTransform` ile sahne→görünüm |
| `potpack` taşma | Parça üst üste | `overflow` dizisi + sonraki sayfa |
| Polygon yaklaşımı | Dairede 0.4 px sapma | 64-gen; 300 DPI'da görünmez, testte tolerans |
| Fazla nesne (kelime avı) | Fabric performansı | Izgara tek `Path`, harfler `Textbox`; 18×18 üst sınır |

### 10.1 Bu planda **yapılmayacaklar**

- `fidelity` modunun kaldırılması (varsayılan kalır; v2 `vector` modunu güçlendirir).
- Raster tabanlı matematik/formül (MathJax SVG zorunlu).
- `paper.js`/`yoga` çekirdek bağımlılığı yapmak.
- Cevap anahtarının belgeye/draft'a yazılması.
- Mevcut `pedagogicalNote`/KVKK kurallarının değiştirilmesi.

---

## 11. İlk uygulama partisi (önerilen PR seti)

1. **PR-1 (F15–F16):** bağımlılıklar, `columns`, `packing`, `buildCutoutSpecs` + testler.
2. **PR-2 (F17–F18):** labirent, kelime avı, çengel + normalize/strategy bağlama + testler.
3. **PR-3 (F19–F21):** heceleme, geometri, QR/ikon/matematik + testler.
4. **PR-4 (F23–F24):** hizalama kılavuzları, kontrast guard, dokümantasyon, tam kapılar.

Her PR sonunda: `npx tsc --noEmit`, `npx vitest run tests/hybrid*.test.ts`, `npm run build`.

---

## 12. Referanslar (doğrulanmış)

- rot.js — https://github.com/ondras/rot.js (Map: eller/divided/uniform/cellular)
- hypher — https://github.com/bramstein/hypher · `hyphenation.tr` desenleri
- polygon-clipping — https://github.com/mfogel/polygon-clipping
- potpack — https://github.com/mapbox/potpack
- yoga-layout — https://yogalayout.dev (WASM, `loadYoga`)
- colord a11y — https://github.com/omgovich/colord
- MathJax node — https://docs.mathjax.org/en/latest/server/components.html
- Tabler icons — https://github.com/tabler/tabler-icons
- Crossword layout generator — https://github.com/MichaelWehar/Crossword-Layout-Generator
- Fabric v6 contextTop / `after:render` — https://fabricjs.com/docs

---

## 13. Onay gerektiren kararlar (bloklamaz, varsayılan önerilir)

| Karar | Önerilen | Alternatif |
|-------|----------|------------|
| Çengel bulmaca | `crossword-layout-generator` + fallback | Tamamen kendi greedy üretici (daha çok kod, daha az bağımlılık) |
| Yoga | Opsiyonel/deneysel | Hiç eklememek (yalnız `columns.ts`) |
| İkon seti | Tabler outline (2 px) | Lucide static |
| Matematik | MathJax SVG (baskı) + KaTeX (editör) | Yalnız KaTeX (baskıda raster) |

Varsayılanlar uygulanır; itiraz yoksa F15 ile başlanır.
