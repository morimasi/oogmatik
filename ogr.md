# Öğrencilerim Modülü — Ultra Profesyonel Final Mimari & GitHub Entegrasyon Planı

> **Hazırlayan:** 10 Ordinaryüs Lider Uzman Konseyi (Görkem Çetin, Zafer Aydın, Elif Yıldız, Dr. Ahmet Kaya, Bora Demir, Selin Arslan, Emre Tan, Dr. Canan Kaya, Doç. Dr. Leyla Korkmaz, Kaan Arslan)
> **Kapsam:** `src/components/Student/`, `src/store/useStudentStore.ts`, `src/services/aiStudentService.ts`, `src/types/student-advanced.ts`, `api/`, Firebase/Firestore ve tüm bağlı stüdyolar.
> **Kural #0:** Her içerik gerçek bir çocuğa ulaşır. Hata toleransı = sıfır.

---

## 1. Ekosistem & Stüdyolar Arası İlişki Haritası

Öğrencilerim modülü (`StudentDashboard`) izole bir CRUD ekranı değildir; platformun **merkezi veri omurgasıdır**. `useStudentStore` (`activeStudent` ve `students`) üzerinden tüm stüdyolarla çift yönlü çalışır:

```mermaid
flowchart TD
    US["useStudentStore (Zustand + Firestore onSnapshot)"]
    SD["StudentDashboard (Öğrencilerim Modülü)"]
    MS["MathStudio (Matematik)"]
    RS["ReadingStudio (Okuma)"]
    KCS["KelimeCumleStudio"]
    SA["ScreeningAssessment (Bilişsel Tarama)"]
    AD["AdminDashboard (Öğretmen/Öğrenci Atama)"]

    US <--> SD
    US -->|"activeStudent (learningProfile)"| MS
    MS -->|"saved_worksheets (studentId)"| US
    US -->|"activeStudent (okuma seviyesi)"| RS
    RS -->|"saved_worksheets (studentId)"| US
    US -->|"activeStudent (ageGroup, grade)"| KCS
    KCS -->|"saved_worksheets (studentId)"| US
    US <-->|"studentId + OGR-XXXXXX anonim kod"| SA
    AD -->|"assignedTeachers[] güncelleme"| US
```

### Stüdyo Bazlı Entegrasyon Detayları
1. **`MathStudio` (`src/components/MathStudio/MathStudio.tsx`):** `activeStudent` seçildiğinde öğrencinin `learningProfile` bilgisi otomatik alınır; `useExportActions` ile üretilen çalışma kâğıdı `studentId` ile `saved_worksheets` koleksiyonuna kaydedilir.
2. **`ReadingStudio` (`src/components/ReadingStudio/ReadingStudio.tsx`):** `useStudentStore` üzerinden `globalActiveStudent` senkronize edilir; okuma hızı ve metinler öğrenciye bağlanır.
3. **`KelimeCumleStudio` (`src/components/KelimeCumleStudio/KelimeCumleStudio.tsx`):** Öğrencinin yaşı (`5-7`, `8-10`, `11-13`, `14+`) ve sınıfı otomatik `difficulty` parametresine dönüştürülür.
4. **`ScreeningAssessment` (`src/components/ScreeningAssessment/`):** `NewScreeningPanel` ve `ResultDetailPanel` üzerinden bilişsel tarama sonuçları `studentId` ile eşleşir. `professionalAssessmentService.ts` KVKK gereği AI'a `OGR-${studentId.slice(0,6)}` anonim kodu gönderir.
5. **`AdminDashboard` (`AdminStudentManagement.tsx`, `AssignTeacherModal.tsx`):** `assignedTeachers` dizisi üzerinden çoklu öğretmen yetkilendirmesi yapar.

---

## 2. Veritabanı (Firestore) & State İlişkileri

### 2.1. Firestore Koleksiyon Şeması
| Koleksiyon | İlişki Anahtarı | Sorumlu Hook / Store | Açıklama |
| :--- | :--- | :--- | :--- |
| `students` | `id` (Doc ID), `teacherId`, `assignedTeachers[]` | `useStudentStore.ts` | Ana öğrenci profili, BEP, finansal ve gizlilik ayarları |
| `saved_worksheets` | `studentId` | `useStudentRealtimeData.ts` | Stüdyolardan üretilen tüm çalışma kâğıtları |
| `saved_assessments` | `studentId` | `useStudentRealtimeData.ts` | Bilişsel tarama ve psikometrik test sonuçları |
| `saved_curriculums` | `studentId` | `useStudentRealtimeData.ts` | Kişiselleştirilmiş haftalık/aylık akademik planlar |
| `assignments` | `studentId`, `teacherId` | `useAssignmentStore.ts` | Ödevler, teslim durumları ve öğretmen geri bildirimleri |
| `activity_logs` | `studentId`, `actorId` | `activityLogService.ts` | Denetim izi (audit trail) ve etkileşim geçmişi |

### 2.2. Tespit Edilen Mimari İyileştirme Alanları
- **Legacy Normalizasyon:** `useStudentStore.ts` içinde `createAdvancedStudent` her `onSnapshot` tetiklenmesinde çalışıyor; büyük listelerde memoization/selector optimizasyonu gerekiyor.
- **Çoklu Koleksiyon Dinleme:** `useStudentRealtimeData.ts` 3 ayrı `onSnapshot` açıyor; öğrenci değiştiğinde temiz cleanup ve `@tanstack/react-query` veya Zustand cache katmanı ile gereksiz okuma (read) maliyeti düşürülmeli.

---

## 3. Ultra Profesyonel GitHub Repoları & Entegrasyon Mimarisi

### 3.1. Frontend, UI/UX & Bilişsel Ergonomi (Emre Tan & Prof. Dr. Görkem Çetin)
1. **`TanStack/table` (`@tanstack/react-table`) + `TanStack/virtual` (`@tanstack/react-virtual`)**
   - **Amaç:** `AssignmentsModule`, `AttendanceModule`, `MaterialsModule` ve `StudentDashboardSidebar` içindeki yüzlerce kaydı sıfır kasma ile sanallaştırmak, çoklu sütun (tanı, sınıf, BEP durumu) filtrelemek.
   - **Entegrasyon:** `src/components/Student/shared/StudentDataTable.tsx` bileşeni. KVKK gereği dışa aktarımda ad+tanı+skor birleşimi maskelenir.
2. **`tremorlabs/tremor` & `recharts/recharts`**
   - **Amaç:** `AnalyticsModule` ve `DashboardModule` için disleksi dostu, yüksek kontrastlı KPI kartları, sparkline'lar ve BEP hedef ilerleme barları.
   - **Entegrasyon:** `src/components/Student/charts/` altına copy-paste ownership modeliyle alınır; **Lexend** fontu ve pastel yüksek kontrast paleti (`#4F46E5`, `#0D9488`, `#F59E0B`) zorunludur.
3. **`pacocoursey/cmdk` (Command Palette)**
   - **Amaç:** Öğretmenin `Ctrl+K` ile 100+ öğrenci arasında anında geçiş yapması, "Yeni BEP Hedefi", "Klinik Not Ekle" veya "Veli Raporu Al" aksiyonlarını klavyeden tetiklemesi.
   - **Entegrasyon:** `StudentDashboard.tsx` köküne `<StudentCommandPalette />` olarak eklenir.
4. **`react-hook-form` + `@hookform/resolvers/zod`**
   - **Amaç:** `StudentAddEditModal`, `AdvancedStudentForm` ve `BEPModule` formlarında sıfır gereksiz re-render ve `utils/schemas.ts` ile %100 tip güvenli doğrulama.

### 3.2. Gerçek Zamanlı İş Birliği & Klinik Notlar (Elif Yıldız & Dr. Ahmet Kaya)
5. **`yjs/yjs` + `y-indexeddb` + `@tiptap/extension-collaboration`**
   - **Amaç:** Projede zaten yüklü olan `@tiptap/react` editörünü (`ClinicalNotesModule` ve `BEPModule`) çakışmasız (CRDT) çoklu uzman düzenlemesine ve offline-first çalışmaya açmak.
   - **Entegrasyon:** Sınıf öğretmeni, rehber öğretmen ve klinik uzman aynı BEP belgesini aynı anda düzenleyebilir; internet kesilse bile `y-indexeddb` veriyi korur.

### 3.3. Psikometri, İstatistik & PDF/Word Çıktı (Dr. Canan Kaya & Prof. Dr. Zafer Aydın)
6. **`simple-statistics/simple-statistics`**
   - **Amaç:** `AnalyticsModule` içinde öğrencinin zaman içindeki okuma hızı, dikkat süresi ve hata oranı verilerinden **doğrusal regresyon (trend)**, **z-skoru** ve **yüzdelik dilim (percentile)** hesaplamak.
7. **`docx` (zaten yüklü) + `@react-pdf/renderer` (zaten yüklü)**
   - **Amaç:** `BEPModule` ve `PortfolioModule` için MEB 573 KHK formatında tek tıkla düzenlenebilir `.docx` ve A4 milimetrik `.pdf` çıktısı üretmek.

### 3.4. Backend, Serverless Kuyruk & Güvenlik (Bora Demir, Doç. Dr. Leyla Korkmaz & Kaan Arslan)
8. **`inngest/inngest` veya `triggerdotdev/trigger.dev`**
   - **Amaç:** Vercel serverless timeout'una (10-60sn) takılmadan arka planda haftalık/dönemlik kapsamlı öğrenci PDF portfolyosu ve toplu AI analizleri üretmek.
   - **Entegrasyon:** `api/inngest.ts` endpoint'i üzerinden asenkron çalışır, bitince kullanıcıya bildirim düşer.
9. **`upstash/ratelimit` & `@upstash/redis`**
   - **Amaç:** `api/generate.ts` ve `aiStudentService.ts` çağrılarını sliding-window rate limit ile korumak; aynı öğrenci profili için tekrarlayan AI analizlerini Redis'te önbellekleyerek token maliyetini %40-60 düşürmek.
10. **`stalniy/casl` (`@casl/ability`)**
    - **Amaç:** `PrivacyModule` ve `useAuthStore` ile entegre ince taneli (fine-grained) RBAC. Örneğin: Veli sadece kendi çocuğunun olumlu gelişim özetini görürken, klinik notları (`ClinicalNotesModule`) yalnızca yetkili uzman görür.
11. **`mswjs/msw` (Mock Service Worker)**
    - **Amaç:** `StudentDashboard` ve `useStudentStore` için Firestore/API katmanını izole ederek Vitest ile %100 güvenilir regresyon testleri yazmak.

### 3.5. AI Gözlemlenebilirlik, Hafıza & Veli İletişimi (Selin Arslan)
12. **`langfuse/langfuse`**
    - **Amaç:** `aiStudentService.ts` ve `AIInsightsModule` içindeki Gemini 2.5/3.8 Flash çağrılarının token maliyetini, gecikmesini ve prompt versiyonlarını izlemek (KVKK gereği yalnızca anonim `studentHash` ile).
13. **`resend/react-email` + `novuhq/novu`**
    - **Amaç:** `ConnectPanel` üzerinden velilere ödev hatırlatması, seans özeti ve başarı rozetlerini (tanı koyucu dil olmadan, olumlu pekiştireçle) otomatik iletmek.
14. **`qdrant/qdrant` veya `supabase/supabase` (`pgvector`)**
    - **Amaç:** Öğrencinin 6 aylık klinik notlarını, çalışma kâğıtlarını ve BEP hedeflerini vektörleştirerek `AIInsightsModule` içinde uzun süreli klinik hafıza (RAG) sağlamak.

---

## 4. 4 Fazlı Uygulama Yol Haritası

| Faz | Odak Alanı | Paketler / Araçlar | Başarı Kriteri |
| :--- | :--- | :--- | :--- |
| **Faz 1: UI/UX & Hız** | Tablo, Grafik, Komut Paleti, Formlar | `@tanstack/react-table`, `@tanstack/react-virtual`, `Tremor`, `cmdk`, `react-hook-form` | `tsc --noEmit` 0 hata, 1000+ satırda 60fps scroll, `Ctrl+K` aktif |
| **Faz 2: Backend & Güvenlik** | Rate Limit, Kuyruk, RBAC, Test | `@upstash/ratelimit`, `Inngest`, `@casl/ability`, `msw` | Timeout 0, %50 token tasarrufu, Vitest %100 geçer |
| **Faz 3: İş Birliği & Veli** | Ortak BEP Düzenleme & Bildirim | `yjs`, `y-indexeddb`, `react-email`, `Novu` | Offline veri kaybı 0, otomatik veli haftalık özeti |
| **Faz 4: Klinik AI & Psikometri** | İstatistik, Observability, RAG | `simple-statistics`, `Langfuse`, `Qdrant`/`pgvector` | Z-skoru/trend grafikleri, uzun süreli AI öğrenci hafızası |

---

## 5. Değişmez Etik & Teknik Kurallar (Konsey Onayı)
1. **KVKK Madde 6:** Dış servislere (Langfuse, Redis, Inngest, Vektör DB) asla öğrenci adı, TCKN veya tanı bilgisi gönderilmez; yalnızca anonim `studentHash` kullanılır.
2. **Tanı Koyucu Dil Yasağı:** Veli bildirimleri ve AI çıktıları tanı koymaz; gelişim ve destek odaklıdır.
3. **Lexend & Zero Cognitive Load:** Tüm yeni bileşenler `Lexend` fontu ve yüksek kontrastlı pastel palet ile üretilir.
4. **AppError & Zod:** Tüm yeni API uçları `utils/AppError.ts` ve `utils/schemas.ts` standartlarına uyar.
