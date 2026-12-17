# bdmind — Yeni Nesil Premium Etkinlik Tasarım Katalogu

> **Amaç**: 4–8. sınıf disleksi, DEHB, diskalkuli ve özel öğrenme güçlüğü desteği alan öğrenciler için kanıta dayalı, sıfır bilişsel gürültülü, A4 baskı ve etkileşimli stüdyo uyumlu 12 yeni etkinlik mimarisi.
> **Standartlar**: `Lexend` font, ZPD (Yakınsal Gelişim Alanı) uyumlu kolaydan zora sarmal akış, her etkinlikte zorunlu `pedagogicalNote`, tanı koyucu dil yasağı.

---

## 1. Okuma & Dil (Disleksi Desteği)

### 1.1 Vurgulu Prozodi & Ritim Okuma (`PROSODY_RHYTHM_LAB`)
- **Nöro-Pedagojik Dayanak**: Disleksi desteğine ihtiyacı olan öğrencilerde mekanik/heceleyerek okumayı kırarak doğal vurgu, tonlama ve noktalama duraklarını (prozodi) otomatikleştirmeyi hedefler. İşitsel-ritmik ipuçları fonolojik döngüyü destekler.
- **ZPD Akışı**: İlk cümleler 4–5 kelimelik kısa ve ritmik yapıda başlar (özgüven inşası); sonraki cümlelerde soru, ünlem ve bağlaçlı yapılar eklenir.
- **A4 Yerleşim Mimarisi**:
  1. **Üst Başlık + Ritim Anahtarı**: `/` = kısa nefes (virgül), `//` = tam durak (nokta), **kalın** = vurgulu hece.
  2. **Prozodi Metni Bloğu**: Geniş satır aralıklı (`1.8` line-height), `14pt–16pt` Lexend metin.
  3. **Tonlama & Duygu Kontrolü Tablosu**: Öğrenci her cümlenin sonuna uygun tonlama ikonunu (`Düz`, `Soru`, `Heyecan`) işaretler.
- **Somut Örnek**:
  > *“Sabah erken `/` **kalk**-tım, // pencereden **dış**-a-rı `/` **bak**-tım. // Acaba bugün **kar** `/` **yağ**-a-cak mı?”*
- **Ultra-Pro Ayarlar (`customParams`)**:
  - `pauseDensity`: `'low' | 'medium' | 'high'` (Durak işareti yoğunluğu)
  - `stressMode`: `'syllable' | 'word'` (Hece vurgusu / Kelime vurgusu)
  - `includeIntonationQuiz`: `boolean` (Tonlama kontrol soruları)
  - `fontSize`: `'14pt' | '16pt' | '18pt'`
- **Öğretmen Notu (`pedagogicalNote`)**: *“Prozodi çalışması, öğrencinin kelimeleri tek tek çözmekten anlamlı bütünlere geçmesini sağlar. İlk okumada parmakla takip yerine ritim vuruşu önerilir.”*

---

### 1.2 Karıştırılan Harf & Ses Çiftleri Matrisi (`PHONEME_CONTRAST_STUDIO`)
- **Nöro-Pedagojik Dayanak**: Türkçede görsel/işitsel olarak sık karıştırılan harf çiftlerini (`b-d`, `p-q`, `m-n`, `f-v`, `s-z`, `c-ç`) izole harf yerine anlamlı minimal çiftler (minimal pairs) ve hızlı görsel tarama içinde ayırt ettirir.
- **A4 Yerleşim Mimarisi**:
  1. **Bölüm A — Minimal Çift Eşleştirme**: Görsel/ipucu kartı yanında iki benzer kelime (`bal` / `dal`). Öğrenci doğru olanı daire içine alır.
  2. **Bölüm B — Hızlı Tarama Izgarası**: `6×6` veya `8×8` matris içinde yalnızca hedef harfi/heceyi bulup boyama.
  3. **Bölüm C — Bağlam Tamamlama**: Karıştırılan kelimelerle 3 kısa cümle tamamlama.
- **Somut Örnek (`b / d` çifti)**:
  - İpucu: *“Arıların yaptığı tatlı besin”* → `[ bal ]` / `[ dal ]`
  - Cümle: *“Kuş ağacın _____ kondu.”* (`dalına` / `balına`)
- **Ultra-Pro Ayarlar (`customParams`)**:
  - `targetPair`: `'b-d' | 'm-n' | 'f-v' | 's-z' | 'c-ç' | 'custom'`
  - `gridSize`: `5 | 6 | 8`
  - `mirrorPreventionGuide`: `boolean` (Üstte küçük görsel yön ipucu: `b` = göbek sağda)
  - `itemCount`: `6 | 8 | 10`

---

## 2. Okuduğunu Anlama & Bilişsel Strateji

### 2.1 Çıkarım & İpucu Dedektifi (`INFERENCE_DETECTIVE`)
- **Nöro-Pedagojik Dayanak**: Metinde açıkça yazmayan bilgiyi (ima, neden-sonuç, karakter duygusu) metinsel ipuçları + ön bilgi birleşimiyle çıkarmayı öğretir.
- **A4 Yerleşim Mimarisi**:
  1. **Vaka Kartı**: 2–4 cümlelik kısa, yüksek kontrastlı öykü kutusu.
  2. **3 Sütunlu Dedektif Tablosu**: `Metindeki İpucu` → `Benim Ön Bilgim` → `Çıkarımım`.
  3. **Doğrulama Sorusu**: Çoktan seçmeli veya tek cümlelik gerekçe yazma alanı.
- **Somut Örnek**:
  - Metin: *“Kerem şemsiyesini kapının arkasında bıraktı. Eve döndüğünde saçlarından sular damlıyordu.”*
  - Tablo: İpucu (`saçlarından sular damlıyordu`) + Ön Bilgi (`yağmur ıslatır`) → Çıkarım (`Dışarıda yağmur yağıyordu`).
- **Ultra-Pro Ayarlar (`customParams`)**:
  - `clueHighlight`: `boolean` (İpuçlarını metinde hafifçe vurgula)
  - `responseFormat`: `'table' | 'mcq' | 'hybrid'`
  - `textLength`: `'short' | 'medium'`
  - `caseCount`: `3 | 4 | 5`

---

### 2.2 Bakış Açısı Değiştirme (`PERSPECTIVE_SWITCHER`)
- **Nöro-Pedagojik Dayanak**: Üst-biliş (metacognition), empati ve metni farklı karakterlerin gözünden yeniden kurgulama becerisini geliştirir.
- **A4 Yerleşim Mimarisi**:
  1. **Ortak Olay Kutusu**: Tarafsız dille yazılmış 3 cümlelik olay.
  2. **Karakter Kartları (2 veya 3 sütun)**: Her karakterin adı, duygu ikonu ve cümle başlatıcıları (*“Benim açımdan bu olay…”*).
  3. **Kelime Bankası (Opsiyonel)**: Yazma yükünü azaltan destekleyici duygu/eylem kelimeleri.
- **Ultra-Pro Ayarlar (`customParams`)**:
  - `characterCount`: `2 | 3`
  - `showWordBank`: `boolean`
  - `includeEmotionTag`: `boolean`

---

## 3. Matematik & Mantık (Diskalkuli Desteği)

### 3.1 Sayı Doğrusu Zıplama & Tahmin (`NUMBER_LINE_JUMPER`)
- **Nöro-Pedagojik Dayanak**: Diskalkuli desteğine ihtiyacı olan öğrencilerde sayı hissini (number sense), büyüklük sırasını ve onluk/birlik zıplamalarını görsel-mekansal olarak somutlaştırır.
- **A4 Yerleşim Mimarisi**:
  1. **Tahmin Çubuğu**: Başlangıç ve bitiş noktası belli boş sayı doğrusu üzerinde hedef sayının yerini işaretleme.
  2. **Zıplama Yayları**: `+10`, `+10`, `+5` gibi görsel yaylarla adım adım hedefe ulaşma.
- **Somut Örnek**:
  - *“0–100 sayı doğrusunda 48'i işaretle. Ardından 10'ar zıplayarak 78'e ulaş ve kaç zıplama yaptığını yaz.”*
- **Ultra-Pro Ayarlar (`customParams`)**:
  - `range`: `'0-20' | '0-100' | '0-1000'`
  - `showBenchmarks`: `boolean` (Orta nokta `50` gibi referansları göster)
  - `operationDirection`: `'forward' | 'backward' | 'mixed'`
  - `stepSize`: `1 | 5 | 10`

---

### 3.2 Gerçek Hayat Fatura & Bütçe Simülasyonu (`BUDGET_PLANNER_LAB`)
- **Nöro-Pedagojik Dayanak**: Soyut dört işlemi günlük yaşam becerisine (para üstü, bütçe sınırı, önceliklendirme) dönüştürür.
- **A4 Yerleşim Mimarisi**:
  1. **Ürün Kataloğu**: İkonlu, net fiyatlı 6–8 ürün (ör. kırtasiye veya market).
  2. **Alışveriş Fişi Tablosu**: Ürün Adı, Adet, Birim Fiyat, Toplam.
  3. **Bütçe & Para Üstü Kutusu**: `Bütçe - Toplam = Kalan`.
- **Ultra-Pro Ayarlar (`customParams`)**:
  - `budgetLimit`: `50 | 100 | 150 | 250`
  - `useDecimals`: `boolean` (Kuruşlu / Tam sayı)
  - `discountRate`: `0 | 10 | 25`
  - `theme`: `'stationery' | 'grocery' | 'bookfair'`

---

## 4. Görsel, Mekansal & Yönetici İşlevler (DEHB Desteği)

### 4.1 Çift Görevli Çalışma Belleği (`DUAL_TASK_MEMORY`)
- **Nöro-Pedagojik Dayanak**: DEHB desteğinde kritik olan **çalışma belleği (working memory)** ve **bölünmüş dikkat** kapasitesini 5–7 dakikalık mikro-döngülerle geliştirir.
- **A4 Yerleşim Mimarisi**:
  1. **Bölüm 1 — İşlem & Sembol Satırları**: Öğrenci her satırdaki basit işlemi çözerken (`4 + 3 = ___`), satır sonundaki hedef sembolü (`★`, `▲`, `●`) aklında tutar.
  2. **Bölüm 2 — Geri Çağırma Kutuları**: Sayfanın altındaki boş kutulara gördüğü sembolleri sırasıyla çizer/yazar.
- **Ultra-Pro Ayarlar (`customParams`)**:
  - `memorySpan`: `2 | 3 | 4 | 5` (Hatırlanacak öğe sayısı)
  - `distractorLevel`: `'none' | 'light'`
  - `taskType`: `'math-symbol' | 'word-color'`

---

### 4.2 Adım Adım Planlama & Hata Ayıklama (`EXECUTIVE_PLANNER_LAB`)
- **Nöro-Pedagojik Dayanak**: Dürtüsel yanıtlamayı azaltıp **Dur → Planla → Kontrol Et** (self-monitoring) yürütücü işlevini güçlendirir.
- **A4 Yerleşim Mimarisi**:
  1. **Karışık Adımlar Listesi**: Günlük bir rutin veya deneyin karışık 4–6 adımı.
  2. **Sıralama Numaraları + Hata Avcısı**: Öğrenci adımları `1..N` olarak numaralandırır ve bilerek eklenmiş mantık hatasını (ör. *“Önce ayakkabıyı giyip sonra çorap giymek”*) daire içine alır.
- **Ultra-Pro Ayarlar (`customParams`)**:
  - `stepCount`: `4 | 5 | 6`
  - `errorCount`: `1 | 2`
  - `showVisualIcons`: `boolean`
  - `scenario`: `'morning_routine' | 'school_bag' | 'science_experiment'`


---

## 5. A4 Kompakt & Sıfır Boşluklu Baskı Ergonomisi Standardı

Tüm yeni etkinlikler A4 (`210mm × 297mm`) sayfasında **minimum ölü boşluk, maksimum pedagojik yoğunluk** ilkesiyle tasarlanır:
- **Kenar Boşlukları**: `8mm` üst/alt/sağ/sol (`@page { size: A4 portrait; margin: 8mm; }`), `Lexend` font, `10pt–12pt` gövde.
- **2 Sütunlu Kompakt Grid**: Tablo ve kartlar tek sütunda dikey uzamak yerine `2` veya `3` sütunlu kompakt ızgaralara yerleşir.
- **Sayfa Bölünme Koruması**: Her etkinlik bloğunda `break-inside: avoid` uygulanır; tek sayfalık etkinlikler %85–%95 dolulukla tek A4'e sığdırılır.
- **Mürekkep Tasarrufu**: Arka plan dolguları yerine `1px` net kenarlıklar (`#1E293B` / `#CBD5E1`) ve yüksek kontrastlı siyah-beyaz baskı uyumu.

---

## 6. Ek Matematik, Görsel-Mekansal & Mantık Etkinlikleri

### 6.1 Zihinsel Döndürme & Blok Perspektifi (`MENTAL_ROTATION_BLOCKS`)
- **Alan**: Görsel-Mekansal & Geometri
- **Amaç**: 2D/3D küp bloklarının `90°`, `180°`, `270°` döndürülmüş veya ayna yansıması alınmış hallerini zihinsel olarak eşleştirme.
- **A4 Kompakt Yerleşim**: 2 sütun × 3 satır = **6 soru/sayfa**. Sol tarafta referans blok, sağ tarafta 4 seçenek (`A, B, C, D`).
- **Ultra-Pro Ayarlar**: `rotationAngle` (`90 | 180 | 270 | mixed`), `blockComplexity` (`3-cube | 4-cube | 5-cube`), `includeMirrorTrap` (`boolean`).

### 6.2 Koordinat & Yönlü Yol Bulucu (`COORDINATE_PATHFINDER`)
- **Alan**: Görsel-Mekansal & Algoritmik Mantık
- **Amaç**: `A1–F6` koordinat düzleminde yön okları (`↑ ↓ ← →`) ve engel kurallarına göre hedefe en kısa rotayı çizme.
- **A4 Kompakt Yerleşim**: Üstte `6×6` veya `8×8` koordinat ızgarası, altta 2 sütunlu **Rota Kodu Çözümleme** ve **Kendi Rotanı Yaz** kutuları.
- **Ultra-Pro Ayarlar**: `gridSize` (`6 | 8`), `obstacleCount` (`3 | 5 | 7`), `mode` (`follow-code | write-code`).

### 6.3 Görsel Terazi & Denklem Dengesi (`VISUAL_EQUATION_SCALE`)
- **Alan**: Matematik & Cebirsel Düşünme (Diskalkuli Dostu)
- **Amaç**: Sayısal semboller yerine geometrik ağırlıklar (●, ▲, ■) kullanarak eşitlik, denklem ve bilinmeyen bulma mantığını somutlaştırmak.
- **A4 Kompakt Yerleşim**: 2 sütunlu terazi kartları (sayfa başına 6–8 terazi); her kartın altında `▲ = ___` çözüm kutusu.
- **Ultra-Pro Ayarlar**: `unknownCount` (`1 | 2`), `maxWeight` (`10 | 20 | 50`), `includeInequality` (`boolean` — `<`, `>`, `=`).

### 6.4 Çoklu İpucu Mantık Matrisi (`LOGICAL_DEDUCTION_MATRIX`)
- **Alan**: Mantık & Yürütücü İşlevler
- **Amaç**: 3–4 kişi/nesne arasındaki ipuçlarını (`✓` / `✗`) matris üzerinde eleyerek doğru eşleşmeyi bulma.
- **A4 Kompakt Yerleşim**: Solda kompakt eleme matrisi, sağda madde madde ipuçları ve altta **Sonuç Tablosu** (tek A4 sayfasında tam oturum).
- **Ultra-Pro Ayarlar**: `matrixSize` (`3x3 | 4x4`), `clueDifficulty` (`direct | negative | comparative`).


---

## 7. Backend, Frontend & QA Final Mimari Denetim

### 7.1 Backend & API Katmanı
- **Zod Doğrulama (`utils/schemas.ts`)**: Tüm yeni etkinliklerin `customParams` alanları strict Zod şemalarıyla doğrulanır; `any` tipi kesinlikle kullanılmaz.
- **Çift Motorlu Kayıt (`services/generators/registry.ts`)**: Her etkinlik hem AI (`withAI` + Gemini 3.8 Flash + 3 katmanlı JSON onarımı) hem de AI'sız Offline (`services/offlineGenerators/`) üreticiye bağlanır; böylece bağlantı kesintisinde veya kota sınırında bile sıfır boş sayfa garanti edilir.
- **Hata & Hız Sınırı (`AppError` & `rateLimiter.ts`)**: Tüm API hataları `{ success, error: { message, code }, timestamp }` formatında döner; her AI aktivite çıktısında `pedagogicalNote` alanı zorunludur.
- **KVKK & Klinik Güvenlik**: Öğrenci adı, tanı ve skor asla aynı çıktı/PDF metadata bloğunda birleştirilmez; tanı koyucu dil kullanılmaz.

### 7.2 Frontend, SVG & A4 Render Katmanı
- **Blok Tabanlı Render (`UnifiedContentRenderer` / `SheetRenderer`)**: Tüm etkinlikler `layoutArchitecture.blocks` (`header`, `table`, `cloze_test`, `grid`, `svg_shape`, `dual_column`) yapısında üretilir; legacy/custom renderer uyuşmazlığı riski sıfırlanır.
- **Vektörel SVG Motoru**: `MENTAL_ROTATION_BLOCKS`, `COORDINATE_PATHFINDER`, `VISUAL_EQUATION_SCALE` ve `NUMBER_LINE_JUMPER` etkinlikleri için saf, yüksek kontrastlı SVG çizimler (`#1E293B` kontur, WCAG AA/AAA uyumlu pastel vurgular) kullanılır.
- **Dinamik Ayar Paneli (`Sidebar` / `ActivityConfig`)**: Her etkinliğin `customParams` seçenekleri (ör. `focusSuffixType`, `gridSize`, `range`, `budgetLimit`, `memorySpan`) hem Hızlı (Offline) hem AI modunda doğrudan çıktıyı belirler.
- **A4 Baskı (`theme-print.css`)**: `@page { size: A4 portrait; margin: 8mm; }`, `break-inside: avoid`, glassmorphism/gölge temizliği ve `Lexend` font ön yüklemesi (`preloadFontsForCapture`) zorunludur.

### 7.3 Final QA & Doğrulama Matrisi
- [ ] `src/types/activity.ts` (`ActivityType` enum) + `src/constants.ts` (`ACTIVITY_CATEGORIES`) eksiksiz eşleşmesi
- [ ] `npx tsc --noEmit` sıfır hata
- [ ] `npm run test:run` (her yeni etkinlik için offline şekil + `customParams` etki testi)
- [ ] `npm run build` başarılı üretim paketi


---

## 8. Yazdırma Motoru (`UnifiedPrintEngine`) & Tek Sayfa A4 Garantisi

Tüm etkinliklerin ekranda göründüğü gibi **tek bir A4 sayfasına (`210mm × 297mm`)** taşma veya boş ikinci sayfa oluşturmadan basılması için merkezi yazdırma motoruyla tam entegrasyon sağlanmıştır:

1. **Merkezi Profil (`WORKSHEET_PRINT_PROFILE`)**:
   - `src/utils/print/UnifiedPrintEngine.ts` içinde `paperSize: 'A4'`, `marginMm: 8`, `fitToSinglePage: true` varsayılan olarak aktiftir.
   - `applySinglePageFit()` fonksiyonu yalnızca kök konteynere değil, içindeki tüm `.worksheet-page` ve `.print-page` düğümlerine de `.bdmind-single-page-fit` sınıfını uygular.
2. **A4 Tek Sayfa CSS Kilidi (`theme-print.css` & `CSSInjector.ts`)**:
   - `.bdmind-single-page-fit` sınıfı `max-height: 279mm`, `break-inside: avoid`, `page-break-after: avoid` ve kompakt tablo hücre boşlukları (`padding: 2mm 2.5mm`, `font-size: 9.5pt`) uygular.
   - `pedagogicalNote` bloğu `2.5mm` kompakt kenarlıkla tek sayfa içine sığdırılır.
3. **Etkinlik Çıktı Bağlantısı (`morphologicalLab.ts`)**:
   - Üretilen her sayfa nesnesi `printProfile: 'worksheet'`, `singlePageFit: true` ve `layoutArchitecture.compact: true` alanlarını taşır; `ActionModule`, `PrintPreviewModal` ve `UniversalPreviewFrame` doğrudan `printService.generatePdf(...)` üzerinden `executeUnifiedPrint` motorunu tetikler.


---

## 9. Kategori Eşleşmesi, Zorluk Matrisi & Öğrenci Profili (Otomatik ZPD)

### 9.1 Menü Kategorisi (`ACTIVITY_CATEGORIES`) Eşleşmeleri
Her etkinlik `src/constants.ts` içindeki `ACTIVITY_CATEGORIES` dizisinde kendi pedagojik kategorisine atanır:

| Kategori ID | Kategori Başlığı | Etkinlikler |
|---|---|---|
| `reading-verbal` | Okuma & Dil | `PROSODY_RHYTHM_LAB`, `PHONEME_CONTRAST_STUDIO`, `MORPHOLOGICAL_LAB` |
| `reading-comprehension` | Okuduğunu Anlama | `INFERENCE_DETECTIVE`, `PERSPECTIVE_SWITCHER` |
| `math-logic` | Matematik & Mantık | `NUMBER_LINE_JUMPER`, `BUDGET_PLANNER_LAB`, `VISUAL_EQUATION_SCALE`, `LOGICAL_DEDUCTION_MATRIX` |
| `visual-spatial` | Görsel & Mekansal | `DUAL_TASK_MEMORY`, `EXECUTIVE_PLANNER_LAB`, `MENTAL_ROTATION_BLOCKS`, `COORDINATE_PATHFINDER` |

### 9.2 Gerçekçi Zorluk Seviyeleri (ZPD Matrisi)
Tüm generator'ler (`offlineGenerators` ve AI `withAI`) `options.difficulty` (`'Kolay' | 'Orta' | 'Zor'`) değerini yalnızca başlıkta göstermekle kalmaz, doğrudan içerik karmaşıklığını ölçekler:
- **Kolay**: 4–6 madde, yüksek frekanslı somut kökler/sayılar, görsel yön/ipucu desteği açık, tek bilinmeyenli/tek adımlı yapı.
- **Orta**: 6–8 madde, karma ek/işlem türleri, kısmi ipucu, 2 adımlı bağlam soruları.
- **Zor**: 8–10 madde, çoklu ek/bilinmeyen, ayna yansıması/çeldirici tuzakları aktif, ipucu desteği kapalı.

### 9.3 Öğrenci Ataması & Otomatik Zorluk / Profil Aktarımı
- `useStudentStore` üzerinden seçili olan `activeStudent` (`StudentProfile`: `ageGroup`, `learningDisabilityProfile`, `grade`, `targetSkills`) bilgisi `ActivityService.generate(activityType, options)` çağrısında `options.studentProfile` ve `options.difficulty` alanlarına otomatik enjekte edilir.
- Öğrencinin ZPD seviyesi veya yaş grubu (`5-7`, `8-10`, `11-13`, `14+`) doğrultusunda başlangıç zorluğu otomatik seçilir; öğretmen isterse ayar panelinden manuel olarak geçersiz kılabilir.
- `MORPHOLOGICAL_LAB` dahil tüm yeni etkinliklerde `customParams` (`focusSuffixType`, `showSyllableColoring`, `includeSentenceContext`) hem Hızlı (Offline) hem AI modunda doğrudan çıktı bloklarını belirler.
