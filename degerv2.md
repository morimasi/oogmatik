# Bilişsel Değerlendirme Stüdyosu v2.0 (degerv2) — Tam Kapsamlı Geliştirme ve Entegrasyon Planı

> **Amaç:** `ScreeningAssessment`, `assessment` ve `Screening` modüllerini; statik yüzdelik hesaplamalardan çıkarıp **milisaniye hassasiyetinde deneysel ölçüm**, **Madde Tepki Kuramı (IRT / CAT) tabanlı uyarlanabilir test**, **Web Audio / Whisper tabanlı okuma akıcılığı**, **kinematik el-göz motor analizi** ve **yaş/sınıf normatif z-skoru** sunan klinik düzeyde bir değerlendirme stüdyosuna dönüştürmek.
> **Kural #0:** Her içerik ve değerlendirme gerçek bir çocuğa ulaşır. Tanı koyucu dil yasaktır; KVKK Madde 6 (ad + tanı + skor ayrımı) ve Lexend font standardı zorunludur.

---

## 1. Mevcut Sistemin Mimarisi ve Tespit Edilen Eksikler

### 1.1. Mevcut Bileşenler
- **Ana Orkestratör:** `src/components/ScreeningAssessment/index.tsx` (7 görünüm: `dashboard`, `new-screening`, `history`, `analytics`, `assessment`, `cognitive-battery`, `result-detail`).
- **11 Bilişsel Alt Test (`src/components/assessment/tests/`):**
  1. `AuditoryProcessingTest.tsx` (İşitsel İşleme)
  2. `PhonologicalLoopTest.tsx` (Fonolojik Döngü)
  3. `RapidNamingTest.tsx` (İşlem Hızı / Hızlı İsimlendirme)
  4. `StroopInteractiveTest.tsx` (Seçici Dikkat)
  5. `WorkingMemoryTest.tsx` (Çalışma Belleği)
  6. `MatrixMemoryTest.tsx` (Görsel-Uzamsal Bellek)
  7. `VisualSearchTest.tsx` (Görsel Arama)
  8. `VisualMotorIntegrationTest.tsx` (Görsel-Motor Entegrasyon)
  9. `LogicTest.tsx` (Mantıksal Akıl Yürütme)
  10. `PlanningTest.tsx` (Planlama)
  11. `VerbalComprehensionTest.tsx` (Sözel Kavrama)
- **Gelişimsel Tarama (`src/components/Screening/`):** `QuestionnaireForm.tsx`, `AdvancedScreeningModule.tsx`, `ResultDashboard.tsx`.
- **Skorlama & AI Raporlama:** `cognitiveBatteryAdapter.ts` (6 `EvaluationCategory`: `reading`, `writing`, `language`, `motor_spatial`, `attention`, `math`) ve `professionalAssessmentService.ts`.

### 1.2. Kritik Eksikler
1. **Zamanlama Hassasiyeti:** React `useState`/render döngüsü tepki süresine (`avgReactionTime`) 16–80 ms gürültü ekler; standart Stroop/Flanker/Go-No-Go paradigmaları için izole deney motoru yoktur.
2. **Sabit Yüzdelik Eşikler:** `cognitiveBatteryAdapter.ts` içinde `>= 75` (Düşük Risk) ve `>= 50` (Orta Risk) sabit eşikleri kullanılıyor; **yaş/sınıf normlarına göre z-skoru ve persentil** hesaplanmıyor.
3. **Uyarlanabilirlik (CAT/IRT) Eksikliği:** Tüm sorular sabit sırada sunuluyor; çocuğun düzeyine göre soruyu seçen `IRT` / `CAT` motoru yok.
4. **Sesli Okuma & Fonoloji Analizi:** `PhonologicalLoopTest` ve `RapidNamingTest` gerçek mikrofon/ses analizi (WCPM, duraksama süresi, fonem hatası) yapmıyor.
5. **Kinematik Motor Analiz:** `VisualMotorIntegrationTest` çizim hızı, basınç (`PointerEvent.pressure`), titreme (jerk) ve kalem kaldırma sayısını ölçmüyor.
6. **KVKK & Prompt Güvenliği:** `professionalAssessmentService.ts` içinde `studentName` doğrudan AI promptuna gönderiliyor.

---

## 2. Entegre Edilecek Açık Kaynak GitHub Repoları ve Araçlar

| Kategori | Repo / Paket | Lisans / Teknoloji | Stüdyoya Katkısı |
| :--- | :--- | :--- | :--- |
| **Deney Motoru** | `jspsych/jsPsych` & `jspsych/jspsych-contrib` | MIT / TypeScript | Milisaniye hassasiyetinde uyaran sunumu, Stroop, Flanker, Go/No-Go |
| **N-Back & RT** | `vekteo/Nback_jsPsych`, `vekteo/ASRT_jsPsych` | Açık Kaynak / JS | Çalışma belleği (N-Back) ve örtük öğrenme/tepki süresi şablonları |
| **Uyarlanabilir Test (CAT)** | `yeatmanlab/jsCAT` (`@bdelab/jscat`) | MIT / JS-TS | IRT tabanlı CAT (`MLE`/`EAP` kestirimi, `MFI` madde seçimi, `seMeasurement`) |
| **Hafif IRT** | `geekie/irt-js` | MIT / JS | Hızlı `EAP` yetenek kestirimi ve madde bilgi fonksiyonu |
| **Sesli Okuma (ASR)** | `@huggingface/transformers` (Whisper-tiny WASM) + Web Audio API | Apache-2.0 / TS | Tarayıcıda (lokal, KVKK güvenli) WCPM, duraksama ve okuma hatası analizi |
| **Sesli Okuma UI** | `readium/speech` | BSD-3 / TypeScript | Referans seslendirme ve kelime bazlı takip senkronizasyonu |
| **Motor & Çizim** | `steveruizok/perfect-freehand` & `szimek/signature_pad` | MIT / TypeScript | Basınç duyarlı çizim, Bézier yumuşatma, yüksek DPI canvas |

---

## 3. Kategori Bazlı Geliştirme, Render ve İçerik Planı

### 3.1. Okuma & Fonolojik Süreçler (`reading`)
* **İlgili Testler:** `PhonologicalLoopTest.tsx`, `RapidNamingTest.tsx`
* **Render & UX Geliştirmesi:**
  * `Lexend` fontu, ayarlanabilir satır aralığı ve okuma cetveli (reading ruler) desteği.
  * `Web Audio API` (`AnalyserNode`) ile mikrofon ses dalgası ve sessizlik/duraksama (>400 ms) göstergesi.
* **İçerik & Motor Geliştirmesi:**
  * `@huggingface/transformers` (Whisper-tiny WASM) ile çocuğun sesli okumasını **sunucuya ses göndermeden** tarayıcıda metne dökme.
  * **WCPM (Words Correct Per Minute)** ve Levenshtein tabanlı hece/harf atlama, ekleme, ters çevirme (`b/d`, `p/q`) tespiti.

### 3.2. Dikkat & Çalışma Belleği (`attention`)
* **İlgili Testler:** `StroopInteractiveTest.tsx`, `WorkingMemoryTest.tsx`
* **Render & UX Geliştirmesi:**
  * `JsPsychRunner.tsx` sarmalayıcısı içinde izole DOM (`display_element`) ile 60fps/120fps uyumlu, React re-render gecikmesinden arındırılmış tam ekran odak modu.
* **İçerik & Motor Geliştirmesi:**
  * `jsPsych` ile **Stroop Interferans Skoru** (Uyumsuz RT − Uyumlu RT), **N-Back (1-back, 2-back)** ve **Go/No-Go** (dürtüsellik / komisyon hatası) metriklerinin eklenmesi.

### 3.3. Yazma & Görsel-Motor Koordinasyon (`writing`, `motor_spatial`)
* **İlgili Testler:** `VisualMotorIntegrationTest.tsx`, `MatrixMemoryTest.tsx`, `VisualSearchTest.tsx`
* **Render & UX Geliştirmesi:**
  * `perfect-freehand` ile stylus/dokunmatik/fare uyumlu, basınç duyarlı akıcı çizim tuvali.
  * Şablon şekil (Beery VMI tarzı geometrik formlar) üzerine çizim veya yanına kopyalama modu.
* **İçerik & Motor Geliştirmesi:**
  * `PointerEvent` (`x`, `y`, `pressure`, `performance.now()`) üzerinden **kinematik analiz**: ortalama hız (`px/ms`), maksimum basınç, kalem kaldırma sayısı, yörünge sapması (RMSE) ve titreme (jerk) indeksi.

### 3.4. Matematik, Mantık & Sözel Kavrama (`math`, `language`)
* **İlgili Testler:** `LogicTest.tsx`, `PlanningTest.tsx`, `VerbalComprehensionTest.tsx`, `AuditoryProcessingTest.tsx`
* **Render & UX Geliştirmesi:**
  * `PlanningTest` (Kule/labirent) için adım sayacı, geri alma takibi ve görsel ipucu azaltma.
* **İçerik & Motor Geliştirmesi:**
  * `yeatmanlab/jsCAT` (`@bdelab/jscat`) entegrasyonu ile her sorunun `a` (ayırt edicilik) ve `b` (zorluk) parametrelerine göre **dinamik soru seçimi**.
  * Çocuğun yetenek kestirimi ($\theta$) ve standart hatası (`seMeasurement < 0.35`) yakalandığında testi erken bitirerek DEHB yorgunluğunu önleme.

### 3.5. Gelişimsel Anket (`Screening/` — `QuestionnaireForm.tsx`)
* **Geliştirme:** Ebeveyn ve öğretmen formlarının ayrı ağırlıklandırılması, bilişsel batarya sonuçlarıyla **çapraz tutarlılık (triangülasyon)** kontrolü.

---

## 4. Teknik Entegrasyon Mimarisi (Adım Adım)

### Faz 1: Altyapı ve Normatif Puanlama (Hafta 1)
1. **Normatif Z-Skoru Motoru (`src/components/ScreeningAssessment/services/normativeScoring.ts`):**
   * Yaş gruplarına (`5-7`, `8-10`, `11-13`, `14+`) göre ortalama ($\mu$) ve standart sapma ($\sigma$) tabloları.
   * `cognitiveBatteryAdapter.ts` içinde sabit `75/50` eşiklerini $z$-skoru ve persentile dönüştürme.
2. **KVKK Anonimleştirme (`professionalAssessmentService.ts`):**
   * `buildStudentProfileContext` içinde `studentName` yerine `studentId` / takma kod kullanımı; rapor renderında isim eşleştirme.

### Faz 2: `jsPsych` ve `jsCAT` Çekirdek Entegrasyonu (Hafta 2)
1. **Paket Kurulumu:** `jspsych`, `@jspsych/plugin-html-keyboard-response`, `@bdelab/jscat`, `perfect-freehand`.
2. **`JsPsychRunner.tsx`:** `CognitiveTests/` altında izole deney çalıştırıcı ve `SubTestResult` dönüştürücü adaptör.
3. **`adaptiveCatService.ts`:** `Cat` sınıfı ile `LogicTest` ve `VerbalComprehensionTest` madde bankası yönetimi.

### Faz 3: Sesli Okuma (WASM) & Kinematik Motor (Hafta 3)
1. **`MotorAssessmentCanvas.tsx`:** `VisualMotorIntegrationTest.tsx` içine `perfect-freehand` + kinematik metrik çıkarıcı (`velocity`, `pressure`, `strokeCount`) entegrasyonu.
2. **`FluencyAudioAnalyzer.ts`:** `Web Audio API` duraksama dedektörü + `@huggingface/transformers` (Whisper-tiny) opsiyonel lokal okuma analizi.

### Faz 4: Doğrulama, Test ve Raporlama (Hafta 4)
1. **Vitest Birim & Entegrasyon Testleri:**
   * `normativeScoring.test.ts` (z-skoru ve persentil sınır testleri)
   * `adaptiveCatService.test.ts` ($\theta$ yakınsama ve durdurma kuralı testleri)
   * `kinematicAnalysis.test.ts` (örnek `StrokePoint[]` dizisiyle hız/basınç doğrulaması)
2. **Derleme & Kalite Kontrol:** `npx tsc --noEmit` (0 `any`, `AppError` uyumu) ve `npm run build` doğrulaması.

---

## 5. Başarı Kriterleri (Definition of Done)
- [ ] Tüm 11 alt test `SubTestResult` + genişletilmiş `clinicalMetrics` (`zScore`, `percentile`, `theta`, `seMeasurement`, `kinematics`, `wcpm`) üretiyor.
- [ ] `npx tsc --noEmit` sıfır hata ile geçiyor (`any` tipi yok, `AppError` standardı korunmuş).
- [ ] `npm run test:run` ile `normativeScoring.test.ts`, `adaptiveCatService.test.ts` ve `kinematicAnalysis.test.ts` geçiyor.
- [ ] `npm run build` hatasız tamamlanıyor.
- [ ] `ResultDetailPanel.tsx` üzerinde hem ham skor hem yaşa göre persentil + AI destekli BEP önerileri KVKK Madde 6 uyumlu şekilde render ediliyor.

---

## 6. Uygulama ve Doğrulama Protokolü
1. **Kod Standartları:** Tüm yeni servis ve bileşenlerde TypeScript strict mode (`unknown` + type guard), `Lexend` içerik fontu ve tanı koyucu olmayan pedagojik dil zorunludur.
2. **Adım Adım İlerleme:** Her faz tamamlandığında önce `npx tsc --noEmit`, ardından ilgili Vitest birim testleri çalıştırılır; tüm testler geçmeden bir sonraki faza geçilmez.
