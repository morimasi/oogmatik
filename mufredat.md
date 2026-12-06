# Akıllı Müfredat Stüdyosu — Ultra-Premium Yükseltme & GitHub Entegrasyon Rehberi

> **Hazırlayan:** BDMIND Ordinaryüs AI Konseyi (Mimari, Pedagoji, Klinik, KVKK & QA)  
> **Kapsam:** `src/components/CurriculumView.tsx`, `src/components/CurriculumView/*`, `src/services/curriculumService.ts`, `src/components/sheets/CurriculumSheet.tsx`  
> **Hedef:** Mevcut 7–30 günlük statik/yarı-dinamik müfredat planlayıcısını, **nöro-pedagojik adaptif öğrenme motoruna**, **interaktif kazanım grafiğine (DAG)**, **sürükle-bırak zaman çizelgesine** ve **takvim/BEP senkronizasyonuna** sahip gerçek bir EdTech stüdyosuna dönüştürmek.

---

## 1. Mevcut Durum Analizi (As-Is)

`CurriculumView` ve `curriculumService.ts` incelendiğinde mevcut modülün güçlü bir temele sahip olduğu görülmektedir:
- **Güçlü Yanlar:**
  - `CurriculumWizardStep0` & `CurriculumWizardStep1`: Öğrenci profili, plan süresi ve MEB/Klinik/Hibrit plan tipi seçimi.
  - `curriculumService.ts`: `generateWithSchema` (Gemini) + Firestore + `localStorage` offline fallback desteği.
  - `CurriculumPlanView` & `CurriculumSheet`: Günlük odak, aktivite tamamlama, hedef düzenleme ve A4 yazdırma.
- **Geliştirilmesi Gereken Kritik Alanlar (Next-Level Fırsatları):**
  1. **Statik Zamanlama:** Günler sabit üretiliyor; öğrenci bir aktivitede zorlandığında veya kolayca geçtiğinde sonraki günlerin tekrar aralığı dinamik olarak yeniden hesaplanmıyor.
  2. **Düz Liste Görünümü:** MEB kazanımları ve BEP hedefleri arasındaki **önkoşul (prerequisite)** ilişkileri görsel bir bilgi grafiği (Knowledge Graph) olarak sunulmuyor.
  3. **Sınırlı Takvim/Zaman Çizelgesi Deneyimi:** Günler arası aktivite taşıma/yeniden planlama sürükle-bırak takvim deneyimiyle desteklenmiyor; veli/öğretmen takvimine (Google/Apple Calendar) tek tıkla aktarım yok.

---

## 2. Önerilen GitHub Repoları & Araçlar (Kürasyon)

Aşağıdaki açık kaynak repolar **TypeScript strict** uyumu, aktif topluluk desteği ve **bdmind** güvenlik/KVKK standartlarına göre seçilmiştir:

| # | Araç / GitHub Reposu | Amaç | Lisans | Neden Bu Seçim? |
|---|---|---|---|---|
| 1 | **[open-spaced-repetition/ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs)** | **FSRS (Free Spaced Repetition Scheduler)** adaptif tekrar motoru | MIT | Anki'nin yeni nesil bilimsel algoritması. `any` içermez, immutable çalışır, disleksi/DEHB'li çocuğun unutma eğrisine göre tekrar günlerini otomatik optimize eder. |
| 2 | **[xyflow/xyflow (`@xyflow/react`)](https://github.com/xyflow/xyflow)** + **[@dagrejs/dagre](https://github.com/dagrejs/dagre)** | **İnteraktif Müfredat Bilgi Grafiği (DAG)** & Otomatik Yerleşim | MIT | MEB kazanımları ve BEP hedefleri arasındaki önkoşul ağını (Sarmal Öğrenme) görselleştirir. Düğüm kilitleme/açma ve döngü (cycle) engelleme sağlar. |
| 3 | **[@dnd-kit/core](https://github.com/clauderic/dnd-kit)** *(Projede mevcut)* | **Sürükle-Bırak Günlük/Haftalık Akış Düzenleyici** | MIT | Ekstra ağır takvim kütüphanesi veya ücretli eklenti (`@sx-premium`) gerektirmez. Mevcut `@dnd-kit` altyapısıyla sıfır ek bundle maliyetiyle çalışır. |
| 4 | **[ts-ics](https://github.com/Neuvernetzung/ts-ics)** | **RFC 5545 Uyumlu `.ics` Takvim Dışa Aktarımı** | MIT | Native TypeScript, Zod/Standard-Schema uyumlu. Öğretmen ve velilerin müfredat seanslarını Google/Apple/Outlook takvimine tek tıkla aktarmasını sağlar. |

---

## 3. Modüle Entegrasyon Mimarisi (To-Be)

### 3.1. Adaptif Tekrar & ZPD Motoru (`ts-fsrs`)
**Amaç:** Öğrenci bir aktiviteyi tamamladığında (`handleToggleActivity` / `onStartCurriculumActivity`), sadece "tamamlandı" işaretlemek yerine **ZPD geri bildirimi** (`Çok Zor / Tekrar Et`, `Zor`, `İyi`, `Çok Kolay`) alarak sonraki günlerin programını bilimsel olarak güncellemek.

**Entegrasyon Noktası:** `src/services/curriculumAdaptiveService.ts` (yeni servis) + `curriculumService.ts`
```typescript
import { DefaultScheduler, Rating, type Card } from 'ts-fsrs';

// Öğrenci performansına göre bir sonraki ideal tekrar gününü hesaplar
export async function scheduleNextReview(
  currentCard: Card | null,
  rating: Rating,
  now: Date = new Date()
) {
  const scheduler = await DefaultScheduler({
    version: 'FSRS-7',
    desiredRetention: 0.90, // Disleksi/DEHB için yüksek pekiştirme hedefi
    enableFuzz: true,
    maximumInterval: 30,
  });

  const card = currentCard ?? scheduler.newCard({ now });
  return scheduler.review({ card, grade: rating, now });
}
```
- **Pedagojik Kural:** Başarısızlığı görünür kılan skorlar yerine, sistem arka planda `Rating.Again` veya `Rating.Hard` durumlarında aktiviteyi 1–2 gün sonrasına **destekleyici pekiştirme** olarak ekler.

---

### 3.2. İnteraktif Kazanım & Sarmal Öğrenme Grafiği (`@xyflow/react` + `@dagrejs/dagre`)
**Amaç:** `CurriculumPlanView` içine **"Kazanım Haritası (Graph)"** sekmesi eklemek. Öğretmen, çocuğun hangi MEB kazanımını tamamladığını, hangilerinin önkoşul nedeniyle kilitli olduğunu ve sıradaki ZPD hedefini görsel olarak görür.

**Entegrasyon Noktası:** `src/components/CurriculumView/CurriculumKnowledgeGraph.tsx`
- **Otomatik Yerleşim:** `@dagrejs/dagre` ile soldan sağa (`LR`) veya yukarıdan aşağıya (`TB`) hiyerarşik yerleşim.
- **Tasarım Standardı:**
  - `Lexend` fontu, yüksek kontrastlı pastel durum rozetleri (`completed`, `available`, `locked`).
  - Bilişsel yükü sıfırlamak için her düğümde yalnızca: **Kazanım Kodu**, **Kısa Başlık**, **Durum Rozeti** ve **Tahmini Süre (5-7 dk DEHB mikro-döngü)**.

---

### 3.3. Sürükle-Bırak Müfredat Tahtası (`@dnd-kit/core`)
**Amaç:** `CurriculumPlanView` içindeki günlük kartları ve aktiviteleri günler arasında sürükleyip bırakarak yeniden sıralamak.
- **Neden `@dnd-kit`?** Projede halihazırda kurulu (`AdminActivityManager.tsx` içinde kullanılıyor).
- **Entegrasyon:** `useCurriculumState.ts` içine `handleMoveActivity(fromDay, toDay, activityId)` aksiyonu eklenir ve değişiklikler anında `curriculumService.savePlan()` ile Firestore + `localStorage`'a senkronize edilir.

---

### 3.4. Tek Tıkla Veli/Öğretmen Takvimi (`.ics` Export via `ts-ics`)
**Amaç:** `CurriculumHeader.tsx` içindeki dışa aktarma menüsüne **"Takvime Ekle (.ics)"** butonu eklemek.
- **KVKK Madde 6 Koruması:** `.ics` dosyası oluşturulurken öğrencinin **tam adı, tanısı ve klinik skoru ASLA dosya içine yazılmaz**. Yalnızca *"bdmind Çalışma Seansı — Gün 3: Fonolojik Farkındalık (15 dk)"* gibi anonimleştirilmiş başlıklar kullanılır.

---

## 4. Backend & Frontend Ultra-Üst Seviye Ek Repolar

İlk aşamadaki temel araçlara ek olarak, Akıllı Müfredat Stüdyosu'nu **tam teşekküllü bir EdTech motoruna** dönüştürmek için hem **Backend (Vercel Serverless / Node.js)** hem de **Frontend (React 18)** katmanlarında aşağıdaki repolar entegre edilmelidir:

### 4.1. Backend Katmanı (Serverless & Zekâ Motoru)

| # | Araç / GitHub Reposu | Katman | Amaç & bdmind Katkısı |
|---|---|---|---|
| 5 | **[oramasearch/orama](https://github.com/oramasearch/orama)** (`@orama/orama`) | Backend + Edge/Client | **Hibrit (Full-Text + Vector) Müfredat Arama Motoru:** 65+ aktivite ve yüzlerce MEB kazanımı arasında yazım hatasına dayanıklı, anlamsal (semantic) eşleştirme yapar. Vercel Serverless'ta harici vektör DB maliyeti olmadan (<2KB core) çalışır. |
| 6 | **[animafps/glicko2.ts](https://github.com/animafps/glicko2.ts)** (`glicko2.ts`) | Backend (`api/`) | **Adaptif ZPD & Ustalık (Mastery) Kalibrasyonu:** Öğrenciyi "Oyuncu", aktiviteyi "Rakip" olarak modeller. `Rating` (ustalık), `RD` (güven aralığı) ve `Volatility` (değişkenlik) ile çocuğun ZPD eşiğini dinamik kalibre eder. |
| 7 | **[Hopding/pdf-lib](https://github.com/Hopding/pdf-lib)** (`pdf-lib`) | Backend (`api/export-pdf.ts`) | **Resmi MEB / BEP PDF Form Doldurma:** Mevcut `PDFGenerator.ts` ekran görüntüsü alırken, `pdf-lib` resmi MEB BEP şablonlarındaki form alanlarını sunucuda programatik doldurup `form.flatten()` ile kilitler. |
| 8 | **[upstash/ratelimit](https://github.com/upstash/ratelimit)** (`@upstash/ratelimit` + `@upstash/redis`) | Backend (`api/generate.ts`) | **Serverless Dağıtık Hız Sınırlama:** Vercel Serverless fonksiyonlarında bellek içi rate-limit yerine HTTP/REST tabanlı Redis ile IP/kullanıcı bazlı güvenli kota yönetimi sağlar. |

### 4.2. Frontend Katmanı (Zengin Editör & Bilişsel Arayüz)

| # | Araç / GitHub Reposu | Katman | Amaç & bdmind Katkısı |
|---|---|---|---|
| 9 | **[ueberdosis/tiptap](https://github.com/ueberdosis/tiptap)** (`@tiptap/react`) | Frontend (`CurriculumGoalsEditor`) | **Klinik BEP & Gözlem Editörü:** Öğretmenlerin BEP hedeflerini, seans içi gözlemlerini ve veli notlarını `Lexend` fontuyla uyumlu, blok tabanlı zengin metin olarak düzenlemesini sağlar. |
| 10 | **[pacocoursey/cmdk](https://github.com/pacocoursey/cmdk)** (`cmdk`) | Frontend (`CurriculumView`) | **Hızlı Komut Paleti (`Ctrl+K`):** Öğretmenlerin müfredat içinde tek tuşla MEB kazanımı, 65+ aktivite veya öğrenci profili arayıp doğrudan güne eklemesini sağlar. |
| 11 | **[recharts/recharts](https://github.com/recharts/recharts)** (`recharts`) | Frontend (`CurriculumPlanView`) | **Kazanım & Gelişim Analitiği:** Öğrencinin okuma, matematik, görsel algı ve dikkat alanlarındaki ilerlemesini SMART radar grafikleriyle görselleştirir. |

---

## 5. Uygulama Yol Haritası (Fazlar)

1. **Faz 1 — Adaptif Çekirdek (`ts-fsrs`):**
   - `npm install ts-fsrs`
   - `curriculumAdaptiveService.ts` yazımı ve Vitest birim testleri (`tests/curriculumAdaptive.test.ts`).
2. **Faz 2 — Görsel Kazanım Haritası (`@xyflow/react` + `@dagrejs/dagre`):**
   - `npm install @xyflow/react @dagrejs/dagre`
   - `CurriculumKnowledgeGraph.tsx` bileşeninin `CurriculumPlanView` içine sekme olarak eklenmesi.
3. **Faz 3 — Sürükle-Bırak & Takvim Export (`@dnd-kit/core` + `ts-ics`):**
   - `npm install ts-ics`
   - Günler arası sürükle-bırak taşıma + KVKK uyumlu `.ics` indirme butonu.
4. **Faz 4 — Semantik Arama, Zengin Editör & Analitik (`@orama/orama`, `glicko2.ts`, `pdf-lib`, `@tiptap/react`, `cmdk`, `recharts`, `@upstash/ratelimit`):**
   - Backend'de `@orama/orama` ile MEB kazanım eşleştirme, `glicko2.ts` ile ZPD kalibrasyonu, `pdf-lib` ile resmi BEP PDF doldurma ve `@upstash/ratelimit` koruması.
   - Frontend'de `@tiptap/react` ile BEP editörü, `cmdk` ile `Ctrl+K` komut paleti ve `recharts` ile SMART gelişim radarı.

---

## 5. Zorunlu Kalite & Uyumluluk Kontrol Listesi
- [ ] **TypeScript Strict:** `any` tipi kesinlikle kullanılmayacak; `unknown` + Zod doğrulaması uygulanacak.
- [ ] **Hata Yönetimi:** Tüm yeni servis fonksiyonları `AppError` standardını (`utils/AppError.ts`) kullanacak.
- [ ] **Pedagoji:** Her dinamik olarak eklenen/taşınan aktivitede `pedagogicalNote` korunacak.
- [ ] **KVKK:** `.ics` ve grafik çıktılarında öğrenci adı + tanı + skor bir arada yer almayacak.
- [ ] **Tipografi:** İçerik alanlarında `Lexend` fontu korunacak.
