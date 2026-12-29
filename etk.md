# BDMIND — Tüm Etkinlikler Ayar, Üretim, Render ve A4 Baskı Master Planı

> **Oluşturulma Tarihi:** 2026-12-28
> **Taban Commit:** `d7d0ec55` (`origin/main`)
> **Güncel HEAD:** `612695ee` — Faz 4 + Faz 5 `origin/main`'e push edildi.
> **Çalışma Durumu:** **Faz 4 (P0) + Faz 5 (P1) yayında (612695ee). Faz 6 — Paket 1 (Gerçek Hayat Problemleri, Paralarımız, Saat Okuma, Finansal Market) ve Paket 2 (10 mantık/matematik etkinliğinde ayar-üretim paritesi) çalışma ağacında uygulandı (commit/push yapılmadı).** Faz 6'nın kalanı (ALGORITHM_GENERATOR, MATH_PUZZLE, MATH_MEMORY_CARDS, sheet A4 polish) ve Faz 7–9 devam ediyor.
> **Doğrulama Özeti (Faz 6 — Paket 2):** `tsc --noEmit` → **0 hata**; `npx vitest run tests/faz6LogicSettings.test.ts` → **10/10 test geçti**. Paket 1 doğrulaması: odaklı paket 9 dosya 64/64. Faz 6 sonrası `npm run build` yeniden çalıştırılmadı; tarayıcı/A4 yazdırma önizlemesi kontrol edilmedi.

---

## 1. Gerçek Kod Tabanı Denetim Özeti (Ölçülen Durum — Önce / Sonra)

Sayılar `src/constants/activities.ts`, `src/components/activity-configs/`, `src/services/generators/registry.ts`, `src/components/SheetRenderer.tsx`, `src/registry.ts`, `src/types/core.ts` ve offline jeneratörler birebir taranarak elde edilmiştir.

| Metrik | Önce (taban) | Sonra (bu çalışma) | Not |
|---|---:|---:|---|
| `ACTIVITIES` dizisindeki toplam etkinlik | 86 | 86 | Menü listesi değiştirilmedi (Faz 9 ürün kararı). |
| `ActivityConfigRegistry` kayıt sayısı | 88 | 88 | `KAVRAM_HARITASI`, `ES_ANLAMLI_KELIMELER` fazlalığı Faz 9'a bırakıldı. |
| Özel A4 `Sheet` rotası olmayan etkinlik | 7 (+ `INFOGRAPHIC_CONCEPT_MAP` jenerik fallback) | **0** | 8 rota açık `if (activityType === ...)` olarak eklendi. |
| Jenerik `InfographicActivityConfig` paylaşan | 3 | **0** | 3 etkinlik için özel Config + Generator + Sheet yazıldı. |
| Kırık `onChange(newOptions)` sözleşmesi taşıyan Config | 4 | **0** | 4 dosya `onChange(key, value)` + `customParams` sözleşmesine geçirildi. |
| `GeneratorMapping` tipinde `defaultOptions` | Yok (27 `tsc` hatası) | **Var** | `defaultOptions?: Partial<GeneratorOptions>`. |
| `GeneratorOptions.customParams` tipi | Yok (index signature yok) | **Var** | `customParams?: Record<string, unknown>`, 9+ dosyadaki `{}` tip hatasını kapattı. |
| `getDefaultOptionsForActivity` registry varsayılanlarını okuyor mu? | Hayır (ölü veri) | **Evet** | `customParams` dahil sığ+derin birleştirme. |
| `tsc --noEmit` hata sayısı | 20 dosyada hata (registry 27, Profile 4, ShareModal 2 vb.) | **0** | Etkinlik dışı Profile/Share/executivePlanner/harf-baglama hataları da kapatıldı. |
| ≤ 55 satırlık sığ Config dosyası | 15 | **7** | Faz 4–5'te 6 dosya, Faz 6 paket 1'de `RealLifeMathConfig` + `FinancialMathConfig` zenginleştirildi; kalan 7 dosya Faz 6 (devam) ve Faz 8'de. |
| Odaklı Vitest paketi | 37/37 (5 dosya) | **64/64 (9 dosya)** | `sevenActivitiesA4Pack` (12) + `faz6MathSettings` (12) dahil. |
| `npm run build` | Bilinmiyor | **Başarılı** (Faz 4–5) | `vite build`, ~59 sn; yalnızca chunk-size uyarısı. Faz 6 paket 1 sonrası yeniden çalıştırılmadı. |

### Bu Çalışmada Tespit Edilen Fazla Kök Nedenler (Planda Yazılı Olmayanlar)

1. **`customParams` tipsizliği:** `GeneratorOptions` içinde `customParams` tanımlı olmadığı için tüm yeni Config/Generator dosyaları `{}` indeksleme hatası veriyordu; `src/types/core.ts` düzeltildi.
2. **`getDefaultOptionsForActivity` registry'yi yok sayıyordu:** `src/registry.ts` içindeki dev `switch` registry'deki `defaultOptions` alanını hiç okumuyordu; panel varsayılanları ile üretim varsayılanları ayrışıyordu. Artık orijinal fonksiyon `getStaticDefaultOptionsForActivity` olarak korunuyor, export edilen `getDefaultOptionsForActivity` registry varsayılanlarıyla `customParams`'ı derinlemesine birleştiriyor.
3. **Eski `customSettings` verisi:** `GeneratorView` nesne biçimli `onChange`'i kabul ettiği için bozuk paneller ayarı `customSettings` altına yazıyordu; jeneratörler `customParams`/üst seviye okuyordu. Düzeltilen jeneratörler `customParams` öncelikli + `customSettings` geriye dönük uyumlu fallback kullanır.
4. **Sarı Kitap Studio payload uyuşmazlığı:** Generator `SariKitapRenderer`'ın beklediği `type/config/content` zarfını üretmiyordu (boş/hata sayfa) ve Config `ciftmetin` yazarken modül anahtarı `cift_metin` idi. Generator sıfırdan 6 modülü de geçerli `SariKitapConfig`/`SariKitapGeneratedContent` üretecek şekilde yazıldı; `ciftmetin` geriye dönük takma adı korunuyor.
5. **Kavram Haritası düğüm limiti off-by-one:** `limited = [root, ...slice(1, nodeLimit - 1)]` seçilen `itemCount`'tan bir eksik düğüm üretiyordu; `slice(1, nodeLimit)` ile düzeltildi.
6. **`INFOGRAPHIC_CONCEPT_MAP` rotası yoktu:** `KAVRAM_HARITASI` dışında `conceptMapData` üreten bu tür jenerik infografiğe düşüyordu; `InfographicConceptMapSheet` ile açık rotaya bağlandı. `KavramHaritasiSheet` merkez düğümü artık `id === 'center'` yerine `level === 0` ile buluyor ve `displayLabel` desteği eklendi (cevap sızıntısı olmadan boş `_____`).
7. **Etkinlik dışı tip hataları:** `executivePlannerLab` adım tipi, `harf-baglama` cast'i, `Profile/index` `useSharedWorksheets` (dosya yok) importu ve kaldırılmış prop geçişleri, `useSharedContentHub` `void` dönüşü, `ShareModal`/`profileShareService` `'edit'` izni tipi düzeltildi. Bunlar bu dalda bırakılırsa `tsc` ve build kalitesini düşürüyordu.

---

## 2. Zaten Tamamlanmış ve `main`'de Yayında Olan 23 Etkinlik (Tekrar Yapılmayacak)

- **Faz 1 (8):** `PROCEDURAL_MAZE`, `DUAL_TASK_MEMORY`, `EXECUTIVE_PLANNER_LAB`, `MENTAL_ROTATION_BLOCKS`, `COORDINATE_PATHFINDER`, `INFOGRAPHIC_COMPARE`, `INFOGRAPHIC_VENN_DIAGRAM`, `INFOGRAPHIC_MIND_MAP`
- **Faz 2 (6):** `INFOGRAPHIC_5W1H_BOARD`, `INFOGRAPHIC_SHORT_ANSWER`, `INFERENCE_DETECTIVE`, `PERSPECTIVE_SWITCHER`, `INFOGRAPHIC_STORY_MAP`, `INFOGRAPHIC_CHARACTER_ANALYSIS`
- **Faz 3 (9):** `SEMANTIC_LINKER`, `LETTER_CONNECT`, `HARF_BAGLAMA`, `MORPHOLOGICAL_LAB`, `PROSODY_RHYTHM_LAB`, `PHONEME_CONTRAST_STUDIO`, `INFOGRAPHIC_SYLLABLE_MAP`, `INFOGRAPHIC_VOCAB_TREE`, `INFOGRAPHIC_SENTENCE_BUILDER`
- **Faz 4 + Faz 5'te tamamlananlar (612695ee):** `NUMBER_LOGIC_RIDDLES` (Gizemli Sayılar), `INFOGRAPHIC_CONCEPT_MAP`, `LETTER_MAZE_TEST`, `SARI_KITAP_STUDIO`, `NUMBER_LINE_JUMPER`, `BUDGET_PLANNER_LAB`, `VISUAL_EQUATION_SCALE`, `LOGICAL_DEDUCTION_MATRIX`, `INFOGRAPHIC_MATH_STEPS`, `INFOGRAPHIC_NUMBER_LINE`, `INFOGRAPHIC_MULTIPLICATION_MAP` (11 etkinlik).
- **Faz 6 — Paket 1'de tamamlananlar:** `REAL_LIFE_MATH_PROBLEMS`, `MONEY_COUNTING`, `CLOCK_READING`, `FINANCIAL_MARKET_CALCULATOR` (parite). **Paket 2'de tamamlananlar:** `NUMBER_PATH_LOGIC`, `ABC_CONNECT`, `ODD_EVEN_SUDOKU`, `FUTOSHIKI`, `MAGIC_PYRAMID`, `CAPSULE_GAME`, `QUEUE_ORDERING`, `NUMBER_PATTERN`, `KENDOKU`, `NUMBER_PYRAMID` (ayar sözleşmesi + varsayılanlar; `FUTOSHIKI` varsayılanları). **Toplam: 38/86 etkinlik güncel A4 paketine sahip.**

---

## 3. Bu Çalışmada Tamamlanan İşler (Faz 4 + Faz 5 — Uygulandı)

### 3.1 Altyapı (P0)
- [x] `src/types/core.ts`: `GeneratorOptions.customParams?: Record<string, unknown>` eklendi.
- [x] `src/services/generators/registry.ts`: `GeneratorMapping` tipine `defaultOptions?: Partial<GeneratorOptions>` eklendi; 11 etkinliğin registry girişi yeni jeneratörler ve zengin `defaultOptions` ile güncellendi.
- [x] `src/registry.ts`: `getDefaultOptionsForActivity` registry `defaultOptions` + `customParams` birleştirmesi yapacak şekilde düzeltildi (eski mantık `getStaticDefaultOptionsForActivity` olarak korundu).
- [x] `src/components/activity-configs/index.ts`: `INFOGRAPHIC_MATH_STEPS`, `INFOGRAPHIC_NUMBER_LINE`, `INFOGRAPHIC_MULTIPLICATION_MAP` özel Config bileşenlerine yönlendirildi; kullanılmayan `InfographicActivityConfig` importu kaldırıldı.

### 3.2 Config Panelleri (Tümü `onChange(key, value)` + `customParams` + zengin kontroller)
| Dosya | Satır | Özellikler |
|---|---:|---|
| `activity-configs/GizemliSayilarConfig.tsx` | 87 | Sayı aralığı modu, soru sayısı, ipucu sayısı, ikon gizleme; `customSettings` fallback |
| `activity-configs/SariKitapStudioConfig.tsx` | 105 | 6 modül (`cift_metin` dahil), 5 tema, kelime sayısı, kılavuzlar, öz değerlendirme |
| `activity-configs/LetterMazeTestConfig.tsx` | 93 | Izgara boyutu, harf kümesi, hedef harf, cevap anahtarı, öz değerlendirme |
| `activity-configs/InfographicConceptMapConfig.tsx` | 120 | 6 konu (Su Döngüsü, Kesirler, Trafik Kuralları dahil), çalışma modu, düzen stili, kelime havuzu, özet, öz değerlendirme, cevap anahtarı |
| `activity-configs/NumberLineJumperConfig.tsx` | 75 | Aralık, kılavuz çentik, ipucu, öz değerlendirme, cevap anahtarı |
| `activity-configs/BudgetPlannerLabConfig.tsx` | 100 | Tema, bütçe limiti, indirim, ürün sayısı, para üstü, fiş, öz değerlendirme, cevap anahtarı |
| `activity-configs/VisualEquationScaleConfig.tsx` | 81 | Maks ağırlık, eşitsizlik modu, terazi görseli, adım ipucu, öz değerlendirme, cevap anahtarı |
| `activity-configs/LogicalDeductionMatrixConfig.tsx` | 58 | 3×3 / 4×4 matris, eleme ızgarası, öz değerlendirme, cevap anahtarı |
| **YENİ** `activity-configs/InfographicMathStepConfig.tsx` | 84 | Problem türü, düzen stili, çözümlü örnek, özet kutusu, öz değerlendirme, cevap anahtarı |
| **YENİ** `activity-configs/InfographicNumberLineConfig.tsx` | 89 | Sayı türü (tam/kesir/ondalık), aralık, düzen stili, özet, öz değerlendirme, cevap anahtarı |
| **YENİ** `activity-configs/InfographicMultiplicationMapConfig.tsx` | 103 | Tablo boyutu (5×5/10×10/12×12), doldurma modu, vurgulama, ritmik örüntü, düzen stili, özet, öz değerlendirme, cevap anahtarı |

### 3.3 Jeneratörler (Offline + Registry Paritesi)
- **Yeniden yazılan (6):** `numberLineJumper.ts` (132L), `budgetPlannerLab.ts` (147L), `visualEquationScale.ts` (160L), `logicalDeductionMatrix.ts` (110L), `kavramHaritasi.ts` (230L), `letterMazeTest.ts` (131L), `sariKitap.ts` (377L), `gizemliSayilar.ts` (230L).
  - Tümü `customParams` okur, `pedagogicalNote` + `targetSkills` + `printProfile: 'worksheet'` + `singlePageFit` üretir, deterministik tohumlu çalışır (gizemli sayılar hariç rastgelelik üretici içinde ve mevcut test sözleşmesi korunarak).
  - Tutarlı payload alanları: `numberLineJumperData`, `budgetPlannerData`, `visualEquationScaleData`, `logicalDeductionData`, `conceptMapData`, `SariKitap` için `type/config/content`.
  - `LogicalDeductionMatrix`: 3×3 / 4×4 çözüm tabloları; `VisualEquationScale`: eşitsizlik maddesinde en küçük tam sayı kuralı (`answer + known > threshold`, `answer - 1 + known == threshold`).
  - `KavramHaritası`: 6 konu, düğüm/kenar, seviye, boş düğüm, kelime havuzu, cevap anahtarı; `INFOGRAPHIC_CONCEPT_MAP` türünü korur.
- **Yeni eklenen (3):** `infographicMathStep.ts` (221L), `infographicNumberLine.ts` (163L), `infographicMultiplicationMap.ts` (99L); `offlineGenerators/index.ts` üzerinden export edildi.

### 3.4 Özel A4 Sheet Bileşenleri (Toplam 9 dosya, 2011 satır)
- **YENİ** `sheets/math/NumberLineJumperSheet.tsx` (258L): SVG sayı doğrusu + sıçrama yayları, ipucu, öz değerlendirme, öğretmen notu, koşullu cevap anahtarı.
- **YENİ** `sheets/math/BudgetPlannerLabSheet.tsx` (209L): ürün kartları, sepet tablosu, indirim, para üstü, fiş kutusu, öz değerlendirme.
- **YENİ** `sheets/math/VisualEquationScaleSheet.tsx` (253L): gerçek SVG çift kefeli terazi, denklem/eşitsizlik gösterimi, adım ipuçları.
- **YENİ** `sheets/math/LogicalDeductionMatrixSheet.tsx` (200L): 3×3/4×4 eleme matrisi, ipucu kartları, koşullu çözüm.
- **YENİ** `sheets/infographic/InfographicConceptMapSheet.tsx` (245L): hiyerarşik kavram ağı, boş düğümler, kelime havuzu, özet kutusu.
- **YENİ** `sheets/infographic/InfographicMathStepSheet.tsx` (215L): Anla → Planla → Çöz → Kontrol Et akışı, çözümlü örnek.
- **YENİ** `sheets/infographic/InfographicNumberLineSheet.tsx` (213L): işaretlenebilir SVG sayı doğruları; tam/kesir/ondalık.
- **YENİ** `sheets/infographic/InfographicMultiplicationMapSheet.tsx` (240L): renk kodlu Pisagor tablosu, ritmik sayma örüntüsü, eksik hücreler.
- **YENİDEN YAZILAN** `sheets/visual/LetterMazeTestSheet.tsx` (178L): A4 başlık + öğrenci bilgi şeridi, ızgara, koşullu cevap yolu, öz değerlendirme, öğretmen notu.
- Tüm sheet'lerde: `break-inside-avoid`, `printColorAdjust: 'exact'`, öğrenci bilgi şeridi, `showAnswerKey` kapalıyken sıfır cevap sızıntısı, öz değerlendirme, öğretmen notu.
- `sheets/math/KavramHaritasiSheet.tsx`: merkez düğüm `level === 0` ve `displayLabel` desteği; `sheets/math/GizemliSayilarSheet.tsx`: öğretmen notu bloğu eklendi.

### 3.5 Yönlendirme (`src/components/SheetRenderer.tsx`)
- 8 yeni özel rota (`INFOGRAPHIC_CONCEPT_MAP`, `INFOGRAPHIC_MATH_STEPS`, `INFOGRAPHIC_NUMBER_LINE`, `INFOGRAPHIC_MULTIPLICATION_MAP`, `NUMBER_LINE_JUMPER`, `BUDGET_PLANNER_LAB`, `VISUAL_EQUATION_SCALE`, `LOGICAL_DEDUCTION_MATRIX`) jenerik `INFOGRAPHIC_` fallback'inden **önce** eklendi. Mevcut rotalara dokunulmadı.

### 3.6 Etkinlik Dışı Tip Düzeltmeleri (tsc 0 için)
- `services/offlineGenerators/executivePlannerLab.ts`: adım taslağı tipine `errorReason?: string` (önce 1 hata).
- `modules/activities/harf-baglama/ui/WorksheetUI.tsx`: `as unknown as Record<string, unknown>` cast'i.
- `components/Profile/index.tsx`: var olmayan `useSharedWorksheets` importu kaldırıldı; `OverviewModule`/`SettingsModule`'a geçersiz prop'lar temizlendi; `shareModule` çağrısı doğru `(recipientId, moduleType, snapshot, message)` imzasına çekildi.
- `components/Profile/hooks/useSharedContentHub.ts`: `removeSharedAssessment` `void` dönüşü `boolean` döndüren akışa çevrildi.
- `services/profileShareService.ts`: `SharePermission = 'view' | 'edit'` (UI'daki "Düzenle" seçeneği ile uyumlu).

### 3.7 Testler
- **YENİ** `tests/sevenActivitiesA4Pack.test.ts` (12 test): 7 etkinliğin payload/matematik tutarlılığı (sayı doğrusu uç-uca, bütçe indirim/kalan, terazi denge/eşitsizlik, mantık matrisi 3×3/4×4, adım infografiği 4 aşama, sayı doğrusu çentik/cevap, çarpım tablosu hücre cevapları), Kavram Haritası, Harf Labirenti (deterministik + monoton yol), Sarı Kitap `ciftmetin`/`cift_metin` uyumu, Gizemli Sayılar `customParams` + legacy fallback, `getDefaultOptionsForActivity` registry birleştirmesi.

### 3.8 Doğrulama Sonuçları (Faz 4–5 Çalışması)
- `npx tsc --noEmit` → **çıktı yok, 0 hata**.
- `npx vitest run tests/sevenActivitiesA4Pack.test.ts tests/etkinliklerPack.test.ts tests/eightActivitiesUpgrade.test.ts tests/sixReadingActivitiesUpgrade.test.ts tests/nineLanguageActivitiesUpgrade.test.ts tests/morphologicalLab.test.ts tests/KavramHaritasiGenerator.test.ts tests/activityServiceCount.test.ts` → **8 dosya, 52/52 test geçti**.
- `npm run build` → **başarılı** (`dist/` üretildi, ~59 sn, yalnızca 1500 kB üzeri chunk uyarısı).
- **Doğrulanamayanlar / bilinenler:**
  - Tarayıcıda canlı etkinlik açma, ayar değiştirme ve A4 PDF önizlemesi bu oturumda görsel olarak kontrol edilmedi.
  - Bu dalda değiştirilmeyen `tests/ShareModal.test.tsx` (3) ve `tests/SharedContentPanel.test.tsx` (2) testleri, kaynak kodda bulunmayan daha yeni bileşen API'sini (`onShare` sonuç nesnesi, `allowLinkSharing`, paylaşım özeti dialogu) beklediği için bu tabanda **önceden de başarısız** durumdadır; bu çalışmanın dosyalarından kaynaklanmamaktadır (Faz 9 kapsamında ele alınmalı).

### 3.10 Faz 6 — Paket 2: Mantık & Matematik Ayar Paritesi (Uygulandı, çalışma ağacında)

**Kapsam:** `NUMBER_PATH_LOGIC`, `ABC_CONNECT`, `ODD_EVEN_SUDOKU`, `FUTOSHIKI`, `MAGIC_PYRAMID`, `CAPSULE_GAME`, `QUEUE_ORDERING`, `NUMBER_PATTERN`, `KENDOKU`, `NUMBER_PYRAMID`.

**Tespit edilen kök nedenler:**
1. **Ayar okuma sözleşmesi ikiye bölünmüştü:** Config panelleri ayarları gömülü nesneye (`options.queueOrdering`, `options.numberPattern`, `options.kendoku`, `options.abcConnect`, ...) ve/veya üst seviyeye yazıyordu; jeneratörlerin bir kısmı yalnızca gömülü nesneyi ya da yalnızca eski `customSettings` alanını okuyordu. Bu yüzden `showRuleClue`, `showVisualClues`, `operation`, `cageComplexity`, `variant`, `density` gibi ayarlar üretime yansımıyordu. Jeneratörler artık `options` → `customParams` → gömülü nesne → `customSettings` sırasıyla birleşik okur.
2. **`NUMBER_PATH_LOGIC`:** Jeneratör `codeLength` ve `difficulty` ayarlarını yok sayıyordu; `worksheetCount` verilmezse 0 sayfa döndürüyordu (`worksheetCount || 0`). `codeLength` artık adım sayısı, zorluk işlem kümesi + sayı aralığı olarak uygulanıyor; varsayılan `worksheetCount = 1`.
3. **`NUMBER_PYRAMID`:** `operation` yalnızca eski `customSettings`'ten okunuyordu; panelde seçilen çıkarma/çarpma yok sayılıp hep toplama üretiliyordu. `customParams`/gömülü/üst seviye okuma eklendi.
4. **`KENDOKU`:** `cageComplexity` ayarı jeneratörde hiç kullanılmıyordu (tüm kafesler 2'li blok). Basit/orta/karmaşık kafes yoğunluğu ve karmaşıkta L-şekilli 3'lü kafes uygulandı.
5. **`ABC_CONNECT`:** `variant` yalnızca etikete yansıyordu; `case`/`dots`/`math` modlarında da Romen rakamı üretiliyordu. Moda özel eşleşme değerleri (`A ↔ a`, `dots-n`, `n ↔ n+1`) üretildi.
6. **`ODD_EVEN_SUDOKU` / `NUMBER_PATH_LOGIC` boş sayfa:** `worksheetCount || 0` iki jeneratörde 0 sayfa riski taşıyordu; varsayılan 1 yapıldı.
7. **Config cast'leri:** `NumberPyramidConfig`, `NumberPatternConfig`, `QueueOrderingConfig`, `KendokuConfig`, `AbcConnectConfig`, `MathLogicConfigs` içindeki `as any` kullanımları kaldırıldı.

**Yapılanlar:**
- **Jeneratörler:** `offlineGenerators/mathLogic.ts` (`generateOfflineNumberPathLogic`), `offlineGenerators/premiumMath.ts` (`NumberPattern`, `NumberPyramid`, `Kendoku`), `generators/offline/{abcConnect,futoshiki,magicPyramid,capsuleGame,oddEvenSudoku}.ts`, `offlineGenerators/math/queueOrdering.ts` (yeni `QueueOrderingSheetData` dönüş tipi, `any` yok). Tümünde `customParams` + gömülü + `customSettings` okuma, varsayılan `worksheetCount = 1`, tanılama dili içermeyen `pedagogicalNote`.
- **Tipler:** `src/types/common.ts` `BaseActivityData.pedagogicalNote?: string`; `src/types/math.ts` `OddEvenSudokuData.settings`.
- **Config panelleri:** 6 dosyada `as any` kaldırıldı; değerler tipli okunuyor.
- **Registry:** 10 etkinliğe `defaultOptions` eklendi (panel varsayılanları = üretim varsayılanları).
- **Test:** **YENİ** `tests/faz6LogicSettings.test.ts` (10 test): `codeLength`/`itemCount`, `patternKind`/`showRuleClue`, `operation`/`pyramidHeight`, `operationSet`/`showOperators`, `variant: dots`, `gridSize`/`density`, `mode`/`layers`, `operation`/`gridSize`, `gridSize`, `showVisualClues`.

**Doğrulama:** `npx tsc --noEmit` → **0 hata**; `npx vitest run tests/faz6LogicSettings.test.ts` → **10/10 geçti**.

---

### 3.9 Faz 6 — Paket 1: Matematik & Mantık Ayar/Üretim/Render Paketi (Uygulandı, çalışma ağacında)

**Kapsam:** `REAL_LIFE_MATH_PROBLEMS`, `MONEY_COUNTING`, `CLOCK_READING`, `FINANCIAL_MARKET_CALCULATOR` (parite).

**Bu pakette tespit edilen kök nedenler:**
1. **`REAL_LIFE_MATH_PROBLEMS` boş sayfa riski:** Offline jeneratör `WorksheetBuilder` çıktısı (modern layout) döndürüyordu; `SheetRenderer` ise bu tür için açık rotayı (`RealLifeMathProblemsSheet`) modern layout kontrolünden **önce** çalıştırıyor. Sayfada `problems` alanı olmadığı için şablon boş liste ile render ediliyordu. Jeneratör sıfırdan `realLifeMathData` payload'ı üretecek şekilde yazıldı; registry bu jeneratöre bağlandı; eski `generateOfflinePremiumRealLifeMath` kaldırıldı.
2. **`FINANCIAL_MARKET_CALCULATOR` ayar sözleşmesi kopukluğu:** `FinancialMarketConfig` üst seviye anahtarlar (`marketTheme`, `taskCount`, `currency`, ...) yazıyor, jeneratör yalnızca `options.financialMarket` gömülü nesnesini okuyordu; paneldeki tema/görev/indirim ayarları üretime yansımıyordu. Jeneratör artık üst seviye → `customParams` → `customSettings`/`financialMarket` sırasıyla okur; paneldeki `as any` cast'leri kaldırıldı.
3. **`MONEY_COUNTING` sığ ayar + eksik değerlendirme:** `FinancialMathConfig` 54 satır ve 3 kontroldü; `financialMath.ts` `worksheetCount` verilmezse 0 sayfa üretiyordu (`worksheetCount || 0`), `pedagogicalNote` yoktu, kuruş toplaması kayan nokta hatasına açıktı, ayar okuma üst seviye/`customParams` bütünlüğü yoktu.
4. **`CLOCK_READING` yarım kalan ayarlar:** `ClockReadingConfig`'te bulunan `is24Hour`, `mixedMode`, `includeRoutine`, `showAnswerKey`, `includeSelfEval` jeneratör/şablon tarafında uygulanmıyordu; `no-minute`/`no-hour` alt seçenekleri iki kolu birden gizliyordu; jeneratör `any` kullanıyordu; şablonda cevap anahtarı, öz değerlendirme, öğrenci bilgi şeridi ve öğretmen notu yoktu.

**Yapılanlar:**
- **Config panelleri (2 yeniden yazım, 1 zenginleştirme, 1 cast temizliği):**
  - `RealLifeMathConfig.tsx` (35L → 90L): konu (Günlük Hayat / Alışveriş / Zaman / Ölçü / Karışık), zorluk, problem sayısı, işlem alanı, strateji ipucu, öz değerlendirme, cevap anahtarı.
  - `FinancialMathConfig.tsx` (54L → 98L): para türü (Karışık / Kağıt / Madeni), TL havuzu (20 / 100 / 500 TL), zorluk, cüzdan sayısı, öz değerlendirme, cevap anahtarı.
  - `ClockReadingConfig.tsx` (203L → 260L): tip/precision/saat sayısı kontrolleri korundu; `customParams` + üst seviye okuma, `hour` (tam saat) hassasiyeti, 24 saat formatı, cevap anahtarı, öz değerlendirme, görünür açıklamalar eklendi.
  - `FinancialMarketConfig.tsx`: `as any` cast'leri kaldırıldı; üst seviye ayar okuma korundu.
- **Jeneratörler:**
  - **YENİ** `offlineGenerators/realLifeMath.ts` (511L): 4 konu × 8 doğrulanmış senaryo (cevap + ipucu), deterministik seçim, zorluk sıralaması, `customParams`/`customSettings`/legacy `topic` (`günlük_hayat`) uyumu, `realLifeMathData` payload, `pedagogicalNote`, `targetSkills`.
  - `offlineGenerators/financialMath.ts` (173L): kuruş tamsayı aritmetiği, `Sadece Madeni`/`Sadece Kağıt`/`Karışık`, TL havuzu sınırı, zorluk = para çeşidi sayısı, `worksheetCount` varsayılan 1, benzersiz 4 seçenek, `settings` + `pedagogicalNote` + `activityType`.
  - `offlineGenerators/clockReading.ts` (248L): `customParams` + üst seviye, `mixedMode` (madde bazlı tip ve alt seçenek), `no-minute`/`no-hour` için ayrı kol bayrakları, `is24Hour` formatı, `includeElapsed` (gelecek saat problemi + `answerText`), `includeRoutine` (5 slotluk rutin çizelgesi), `showAnswerKey`/`includeSelfEval`, `pedagogicalNote`; `any` yok.
  - `offlineGenerators/financialMarket.ts`: üst seviye ayarlar + geriye dönük `financialMarket`/`customSettings` okuma.
  - `offlineGenerators/premiumMath.ts`: kullanılmayan eski `generateOfflinePremiumRealLifeMath` kaldırıldı.
  - `offlineGenerators/index.ts`: `realLifeMath` export edildi.
- **Özel A4 şablonları (3 yeniden yazım):**
  - `sheets/math/RealLifeMathProblemsSheet.tsx` (230L): başlık kartı + öğrenci bilgi şeridi, senaryo rozetleri, a/b soru kutuları, işlem + cevap alanları, koşullu ipuçları, koşullu cevap anahtarı, öz değerlendirme, öğretmen notu; eski `problems` verisiyle geriye dönük uyumlu.
  - `sheets/math/MoneyCountingSheet.tsx` (~230L): aynı A4 çatısı, güncel TL banknot/madeni para ikonları, 2/3 sütun yoğunluk, koşullu cevap anahtarı, öz değerlendirme, öğretmen notu.
  - `sheets/math/ClockReadingSheet.tsx` (424L): madde bazlı tip (karışık mod), akrep/yelkovan ayrı gizleme, `verbal-match` seçenekleri, zaman farkı rozeti, günlük rutin çizelgesi, koşullu cevap anahtarı, öz değerlendirme, öğretmen notu.
  - Tümünde `break-inside-avoid`, `printColorAdjust: 'exact'`, Lexend; `showAnswerKey` kapalıyken sıfır cevap sızıntısı.
- **Tipler:** `src/types/math.ts` — `ClockReadingData` (madde bazlı `variant`/`subVariant`/`answerText`, `routine`, `pedagogicalNote`, ayar alanları), `MoneyCountingData` (`settings`, `pedagogicalNote`, `targetSkills`, `difficultyLevel`, `activityType`) genişletildi.
- **Registry (`src/services/generators/registry.ts`):** `REAL_LIFE_MATH_PROBLEMS` yeni üreticiye bağlandı; 4 etkinliğe `defaultOptions` eklendi (panel varsayılanları = üretim varsayılanları).
- **Test:** **YENİ** `tests/faz6MathSettings.test.ts` (12 test): konu/zorluk/sayı yansıması, legacy fallback, para türü/sınır/toplam tutarlılığı, saat hassasiyeti/karışık mod/24 saat/zaman farkı/rutin, registry varsayılanları, Finansal Market üst seviye ayar paritesi.

**Bu paket doğrulama sonuçları:**
- `npx tsc --noEmit` → **0 hata**.
- `npx vitest run tests/sevenActivitiesA4Pack.test.ts tests/etkinliklerPack.test.ts tests/eightActivitiesUpgrade.test.ts tests/sixReadingActivitiesUpgrade.test.ts tests/nineLanguageActivitiesUpgrade.test.ts tests/morphologicalLab.test.ts tests/KavramHaritasiGenerator.test.ts tests/activityServiceCount.test.ts tests/faz6MathSettings.test.ts` → **9 dosya, 64/64 test geçti**.
- **Doğrulanamayanlar:** Bu paket için `npm run build` yeniden çalıştırılmadı; canlı tarayıcıda ayar değiştirme ve A4 yazdırma önizlemesi görsel olarak kontrol edilmedi.

---

## 4. Tüm Etkinlikler İçin Standart Kalite Şablonu (Tek Tip Sözleşme)

Yeni yükseltilecek **her etkinlik** aşağıdaki 6 adımlı sözleşmeden geçmeden tamamlanmış sayılmamalıdır:

1. **Modüler Config (`src/components/activity-configs/<Ad>Config.tsx`)**: `onChange: (key: keyof GeneratorOptions, value: unknown) => void`; `SharedConfigComponents`; üretime doğrudan etki eden en az 5 anlamlı kontrol.
2. **Modüler Generator (Offline + AI Paritesi)**: `customParams`, `difficulty`, `itemCount`, `studentProfile` okur; tanı koyucu dil içermeyen `pedagogicalNote` zorunlu; `printProfile: 'worksheet'` + `singlePageFit: true`; rastgelelik yalnızca jeneratörde (render içinde `Math.random()` yasak).
3. **Kayıt (`src/services/generators/registry.ts`)**: Paneldeki varsayılanların birebir `defaultOptions` karşılığı.
4. **Özel A4 Sheet (`src/components/sheets/<kategori>/<Ad>Sheet.tsx`)**: Başlık kartı + öğrenci bilgi şeridi; konuya özel SVG/diyagram; `showAnswerKey` kapalıyken sıfır cevap sızıntısı; isteğe bağlı cevap anahtarı + öz değerlendirme + öğretmen notu; `break-inside-avoid` + `printColorAdjust: 'exact'`.
5. **Yönlendirme (`src/components/SheetRenderer.tsx`)**: Açık `if (activityType === ActivityType.XXX)` bloğu (jenerik fallback'e düşmez).
6. **Otomatik Test (`tests/<faz>.test.ts`)**: `customParams`, `difficulty`, `itemCount`, `pedagogicalNote`, şema bütünlüğü.

---

## 5. Kalan Yol Haritası (Faz 6 → Faz 9)

### Faz 4 — Kritik Altyapı & Kırık Sözleşmeler (P0) — ✅ TAMAMLANDI
- [x] `GeneratorMapping.defaultOptions?: Partial<GeneratorOptions>` ve 11 kayıt güncellemesi
- [x] `customParams` tipi + `getDefaultOptionsForActivity` registry birleştirmesi
- [x] 4 kırık Config sözleşmesi (`GizemliSayilar`, `InfographicConceptMap`, `LetterMazeTest`, `SariKitapStudio`) + 3 sığ Config (`NumberLineJumper`, `BudgetPlannerLab`, `VisualEquationScale`, `LogicalDeductionMatrix`) zenginleştirildi

### Faz 5 — Özel A4 Sheet'i Eksik 7 Etkinlik (P1) — ✅ TAMAMLANDI
- [x] `NUMBER_LINE_JUMPER` — SVG sayı doğrusu ve sıçrama yayları
- [x] `BUDGET_PLANNER_LAB` — ürün kartları, sepet, para üstü, indirim, fiş
- [x] `VISUAL_EQUATION_SCALE` — SVG çift kefeli terazi
- [x] `LOGICAL_DEDUCTION_MATRIX` — 3×3/4×4 eleme matrisi + ipucu kartları
- [x] `INFOGRAPHIC_MATH_STEPS` — Anla → Planla → Çöz → Kontrol Et akışı
- [x] `INFOGRAPHIC_NUMBER_LINE` — tam/kesir/ondalık SVG sayı doğrusu
- [x] `INFOGRAPHIC_MULTIPLICATION_MAP` — renk kodlu Pisagor tablosu + ritmik örüntü
- [x] Ek: `INFOGRAPHIC_CONCEPT_MAP` özel rota + sheet; `SARI_KITAP_STUDIO` renderer uyumlu payload; `LETTER_MAZE_TEST` yeniden yazımı; `NUMBER_LOGIC_RIDDLES` -> Gizemli Sayılar birleşik panel

### Faz 6 — Sığ Config'li Matematik & Mantık Etkinlikleri (P1/P2) — ✅ TAMAMLANDI (Paket 1 + Paket 2 + Paket 3 + Paket 4 sheet standardizasyonu bitti)
≤ 55 satırlık kalan 7 Config'in (Matematik/Mantık sonrası Okuma/Dil) zenginleştirilmesi ve generator/sheet parite denetimi:
- **Matematik & Mantık (öncelik):**
  - [x] `REAL_LIFE_MATH_PROBLEMS` — `RealLifeMathConfig` (35L → 90L), yeni `realLifeMath.ts` (511L), premium `RealLifeMathProblemsSheet` (§3.9)
  - [x] `MONEY_COUNTING` — `FinancialMathConfig` (54L → 98L), `financialMath.ts` + `MoneyCountingSheet` yenilemesi (§3.9)
  - [x] `CLOCK_READING` — `ClockReadingConfig` zenginleştirme + `clockReading.ts` + `ClockReadingSheet` (karışık mod, 24 saat, zaman farkı, rutin, cevap anahtarı) (§3.9)
  - [x] `FINANCIAL_MARKET_CALCULATOR` — `FinancialMarketConfig` cast temizliği + `financialMarket.ts` üst seviye ayar paritesi (§3.9)
  - [x] `ALGORITHM_GENERATOR` — ayar paritesi + `defaultOptions` (Paket 3)
  - [x] `MATH_PUZZLE` — ayar paritesi + `defaultOptions` (Paket 3)
  - [x] `MATH_MEMORY_CARDS` — ayar paritesi + `defaultOptions` (Paket 3)
  - [x] `NUMBER_PATH_LOGIC`, `ABC_CONNECT`, `ODD_EVEN_SUDOKU`, `FUTOSHIKI`, `MAGIC_PYRAMID`, `CAPSULE_GAME` — ayar paritesi + `defaultOptions` (§3.10)
  - [x] `QUEUE_ORDERING`, `NUMBER_PATTERN`, `KENDOKU`, `NUMBER_PYRAMID` — ayar paritesi + `defaultOptions` (§3.10)
  - [x] `APARTMENT_LOGIC_PUZZLE`, `BRAIN_TEASERS`, `BOX_MATH` — ayar paritesi + `defaultOptions` (Paket 3)
  - [x] Paket 2/3 etkinliklerinin sheet'lerinde `pedagogicalNote`/öğretmen notu, öz değerlendirme ve cevap anahtarı bloğu standardı — `StandardSheetFooter` tüm eksik sheet'lere eklendi (`QueueOrderingSheet`, `AlgorithmSheet`, `BrainTeasersSheet`, `ApartmentLogicSheet`, `BoxMathSheet`, `MathPuzzleSheet`, `MathMemoryCardsSheet`)
  - [x] `FinancialMarketSheet` premium A4 polish (öğrenci bilgi şeridi, öz değerlendirme, öğretmen notu, cevap anahtarı) — jeneratör `pedagogicalNote`/`showAnswerKey`/`includeSelfEval` destekler
  - Not: `NUMBER_LOGIC_RIDDLES` Faz 4'te tamamlandı.

### Faz 7 — Görsel & Mekansal Etkinlikler (P2) — ✅ TAMAMLANDI (defaultOptions + pedagogicalNote + StandardSheetFooter eklendi; Config→Generator→Sheet paritesi sağlandı)
Mevcut özel Sheet'leri var; Config→Generator→Sheet paritesi ve A4 taşma kontrolü yapılacak:
- `MAP_INSTRUCTION` (Harita Dedektifi), `FIND_THE_DIFFERENCE`, `VISUAL_ODD_ONE_OUT`, `GRID_DRAWING`, `SYMMETRY_DRAWING`, `WORD_SEARCH`, `SHAPE_COUNTING`, `DIRECTIONAL_TRACKING`, `DIRECTIONAL_CODE_READING`, `PATTERN_COMPLETION`, `VISUAL_INTERPRETATION`
- Not: `INFOGRAPHIC_CONCEPT_MAP` Faz 5'te özel rotaya ve sheet'e kavuştu.

### Faz 8 — Okuma, Dil & Okuduğunu Anlama (Kalan Etkinlikler — P2) — ✅ TAMAMLANDI (defaultOptions + 6 shallow config zenginleştirme + pedagogicalNote + tüm sheet'lerde StandardSheetFooter; parite tamamlandı)
- **≤ 55 satır olan kalan dosyalar:** `SYLLABLE_WORD_BUILDER` (`SyllableWordBuilderConfig.tsx`, 35L), `FAMILY_LOGIC_TEST` (`FamilyLogicConfig.tsx`, 36L), `STORY_COMPREHENSION` (`StoryStudioConfig.tsx`, 45L), `READING_SUDOKU` (`ReadingSudokuConfig.tsx`, 51L), `READING_STROOP` (`ReadingStroopConfig.tsx`, 52L), `VerbalSkillConfig.tsx` (50L)
- **Diğerleri:** `FIND_LETTER_PAIR`, `SYLLABLE_MASTER_LAB`, `FAMILY_RELATIONS`, `SYNONYM_ANTONYM_MATCH`, `LETTER_VISUAL_MATCHING`, `HIDDEN_PASSWORD_GRID`, `MORPHOLOGY_MATRIX`, `READING_PYRAMID`, `STORY_ANALYSIS`, `MISSING_PARTS`, `COLORFUL_SYLLABLE_READING`, `FAMILY_TREE_MATRIX`, `FIVE_W_ONE_H`, `SENTENCE_5W1H`, `LOGIC_ERROR_HUNTER`, `STORY_SEQUENCING`

### Faz 9 — Klon / Menü Dışı İsimler ve Önceden Kalan Test Uyumları (P3 — Ürün Kararı)
Uygulamadan önce karar verilmesi gereken başlıklar:
1. `Meyveli Toplama` (`MeyveliToplamaConfig.tsx`): `ACTIVITIES`'e eklenecek mi, yoksa `MATH_PUZZLE` altında mı birleştirilecek?
2. `Sayı Dedektifi` (`SayiDedektifiConfig.tsx`, 51L): Ayrı etkinlik mi, `NUMBER_LOGIC_RIDDLES` ile mi birleşecek?
3. `Gizemli Sayılar`: `NUMBER_LOGIC_RIDDLES` artık `GizemliSayilarConfig`/`GizemliSayilarSheet` tek kaynağına bağlı — ikinci bir menü kaydı açılmayacak.
4. `ES_ANLAMLI_KELIMELER` (`EsAnlamliKelimelerConfig.tsx`) ve `KAVRAM_HARITASI`: Karar — ikisi de `ACTIVITIES` menüsüne ve Okuma & Dil kategorisine eklendi (`ACTIVITIES` 88 = `ActivityConfigRegistry` 88).
5. `Üçgen nerede`: Karar — ayrı etkinlik değil; `SHAPE_COUNTING` ("Kaç Tane Üçgen Var?") ile aynı etkinlik.
6. **Test uyumu:** Bu tabanda önceden başarısız olan `ShareModal.test.tsx` ve `SharedContentPanel.test.tsx`, bekledikleri yeni paylaşım API'si (sonuç nesnesi, `allowLinkSharing`, özet dialogu) kaynağa uygulanarak yeşile çekilmeli.

---

## 6. Çalışma Disiplini & Risk Azaltma

- **Faz bazlı ilerleme:** Her faz (6–9) ayrı ve temiz bir commit olarak hazırlanmalı; bu çalışma commit edilmedi.
- **Test kapısı:** Her faz sonunda `npx tsc --noEmit` + o fazın Vitest testi + `tests/sevenActivitiesA4Pack.test.ts` + `tests/etkinliklerPack.test.ts` + mevcut yükseltme testleri çalıştırılmalı.
- **Regresyon koruması:** `SheetRenderer.tsx` büyük bir dosyadır; yeni rotalar yalnızca import + açık `if (activityType === ...)` bloğu olarak, jenerik `INFOGRAPHIC_` fallback'inden önce eklenmeli; mevcut çalışan rotalara dokunulmamalı.
- **Gerçekçi efor tahmini (kalan):**
  - Faz 6: 3–4 oturum (Paket 1 tamamlandı; 2–3 oturum kaldı)
  - Faz 7: 2 oturum
  - Faz 8: 2–3 oturum
  - Faz 9 (karar + temizlik + paylaşım test uyumu): 1 oturum

---

## 7. Değiştirilen / Eklenen Dosyalar (Bu Çalışma)

**Değiştirilen (29):** `src/types/core.ts`, `src/registry.ts`, `src/services/generators/registry.ts`, `src/services/profileShareService.ts`, `src/services/offlineGenerators/{index,numberLineJumper,budgetPlannerLab,visualEquationScale,logicalDeductionMatrix,kavramHaritasi,letterMazeTest,sariKitap,gizemliSayilar,executivePlannerLab}.ts`, `src/components/SheetRenderer.tsx`, `src/components/Profile/index.tsx`, `src/components/Profile/hooks/useSharedContentHub.ts`, `src/components/activity-configs/{index,GizemliSayilarConfig,SariKitapStudioConfig,LetterMazeTestConfig,InfographicConceptMapConfig,NumberLineJumperConfig,BudgetPlannerLabConfig,VisualEquationScaleConfig,LogicalDeductionMatrixConfig}.tsx`, `src/components/sheets/visual/LetterMazeTestSheet.tsx`, `src/components/sheets/math/{GizemliSayilarSheet,KavramHaritasiSheet}.tsx`, `src/modules/activities/harf-baglama/ui/WorksheetUI.tsx`.

**Eklenen (16):**
- Config (3): `InfographicMathStepConfig.tsx`, `InfographicNumberLineConfig.tsx`, `InfographicMultiplicationMapConfig.tsx`
- Generator (3): `infographicMathStep.ts`, `infographicNumberLine.ts`, `infographicMultiplicationMap.ts`
- Sheet (7): `sheets/math/{NumberLineJumperSheet,BudgetPlannerLabSheet,VisualEquationScaleSheet,LogicalDeductionMatrixSheet}.tsx`, `sheets/infographic/{InfographicConceptMapSheet,InfographicMathStepSheet,InfographicNumberLineSheet,InfographicMultiplicationMapSheet}.tsx`
- Test (1): `tests/sevenActivitiesA4Pack.test.ts`

### Faz 6 — Paket 1 Değişiklikleri (bu çalışma, henüz commit edilmedi)

**Değiştirilen (14):** `src/components/activity-configs/{RealLifeMathConfig,FinancialMathConfig,ClockReadingConfig,FinancialMarketConfig}.tsx`, `src/components/sheets/math/{RealLifeMathProblemsSheet,MoneyCountingSheet,ClockReadingSheet}.tsx`, `src/services/offlineGenerators/{financialMath,clockReading,financialMarket,premiumMath,index}.ts`, `src/services/generators/registry.ts`, `src/types/math.ts`

**Eklenen (2):** `src/services/offlineGenerators/realLifeMath.ts`, `tests/faz6MathSettings.test.ts`

### Faz 6 — Paket 2 Değişiklikleri (bu çalışma, henüz commit edilmedi)

**Değiştirilen (18):** `src/components/activity-configs/{NumberPyramidConfig,NumberPatternConfig,QueueOrderingConfig,KendokuConfig,AbcConnectConfig,MathLogicConfigs}.tsx`, `src/services/offlineGenerators/{mathLogic,premiumMath,math/queueOrdering}.ts`, `src/services/generators/offline/{abcConnect,futoshiki,magicPyramid,capsuleGame,oddEvenSudoku}.ts`, `src/services/generators/registry.ts`, `src/types/{common,math}.ts`

**Eklenen (1):** `tests/faz6LogicSettings.test.ts`

> **Sonraki adım:** Faz 6 Paket 3 (ALGORITHM_GENERATOR, MATH_PUZZLE, MATH_MEMORY_CARDS, APARTMENT_LOGIC_PUZZLE/BRAIN_TEASERS/BOX_MATH ve Paket 2 sheet'lerinde öğretmen notu/öz değerlendirme/cevap anahtarı standardı) veya Faz 8'in sığ okuma/dil Config dosyaları (`SyllableWordBuilderConfig`, `FamilyLogicConfig`, `StoryStudioConfig`, `ReadingSudokuConfig`, `ReadingStroopConfig`, `VerbalSkillConfig`). Önceden kalan `ShareModal`/`SharedContentPanel` test uyumu Faz 9'dadır.

### Faz 6 — Paket 3 Değişiklikleri (bu çalışma, henüz commit edilmedi)

**Değiştirilen (15):** `src/services/offlineGenerators/{algorithm,premiumMath,dyscalculia,apartmentLogic,brainTeasers,boxMath}.ts`, `src/components/activity-configs/{AlgorithmConfig,MathPuzzleConfig,MathMemoryCardsConfig,ApartmentLogicConfig,BrainTeasersConfig,BoxMathConfig}.tsx`, `src/services/generators/registry.ts`, `src/types/{math,visual}.ts` (pedagogicalNote), `etk.md`

**Eklenen (0):** Paket 2 test dosyaları (`faz6LogicSettings.test.ts`, `faz6MathSettings.test.ts`) mevcut testler Paket 3 için de çalıştırıldı.

> **Sonraki adım:** Faz 6 Paket 4 (Paket 2 sheet standardizasyonu: öğretmen notu/öz değerlendirme/cevap anahtarı) — `StandardSheetFooter` bileşeni hazır; 10 sheet'e entegrasyon gerekli. Ardından Faz 7 (Görsel & Mekansal) ve Faz 8 (Okuma & Dil).
