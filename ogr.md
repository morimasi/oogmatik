# Öğrencilerim Modülü — Derin İnceleme ve Premium Geliştirme Planı

> **Tarih:** 30 Aralık 2026
> **Kapsam:** `src/components/Student/**`, `src/store/useStudentStore.ts`, `src/components/Profile/modules/StudentsModule.tsx`, `firestore.rules` (ilgili bloklar)
> **Kural #0:** Her içerik gerçek bir çocuğa ulaşır. Sahte veri, boş ekran ve sessiz hata kabul edilmez.
> **Durum:** Bu belge **inceleme + plan**dır. Bu turda kod değiştirilmedi. Uygulama sprint'lerle yapılacak.
> **Not:** Dosyadaki `ogr.md` (eski "stabil durum" raporu) bu planla değiştirildi. Eski rapordaki "tam stabil" ifadeleri bu incelemede doğrulanamadı; aşağıda kanıtlı bulgular var.

---

## 0. Yönetici Özeti

Öğrencilerim modülü 8 alt modüle ayrılmış durumda ve veri soyutlaması (Zustand + Firestore realtime) doğru yönde. Ancak derin incelemede **çalışmayan veya yanlış veri gösteren** kritik noktalar bulundu:

1. **Klinik Notlar üretimde çalışamaz:** `clinical_notes` koleksiyonu için `firestore.rules` içinde hiç kural yok → Firestore varsayılan olarak reddeder. Modül canlı ortamda "permission-denied" verecek.
2. **BEP / IEP "Akademik Rapor" sekmesi boş:** `activeTab === 'reports'` için hiçbir JSX bloğu yok. Sekmeye basan öğretmen boş sayfa görür.
3. **BEP / IEP "AI Tahmini" sahte veri:** `predictions` dizisi koda sabit yazılmış (42 → 58 gibi). Öğretmene "AI tahmini" diye gerçek olmayan ölçüm gösteriliyor.
4. **Akademik Plan gün düzenleme bozuk:** Gün başlığındaki kalem, günü değil **hedefi** düzenliyor (`handleStartEditingGoal(i, day.focus)`). `editingDay` hiç set edilmiyor → gün düzenleme ölü, kaydetme yanlış alanı eziyor.
5. **Atamalar sonsuz yeniden yükleme döngüsü riski:** Worksheet zenginleştirme `useEffect` bağımlılığında `worksheetCache` var ve efekt içinde yeni nesne set ediliyor → her çalışmada efekt tekrar tetiklenir, N adet sıralı Firestore çağrısı döner.
6. **Atamalar "Yeni Ata"dan içi boş materyal üretiyor:** Katalogdan atama, `worksheetService.saveWorksheet(..., [], ...)` ile boş içerikli kayıt açıyor → öğrenci boş sayfa alır (Kural #0 ihlali).
7. **Materyaller "Eksikleri Düzelt" yanlış öğrenciye veri bağlayabilir:** Eksik `studentId` alanları, o an seçili öğrenciye veya ilk materyalin ismine göre yazılıyor. Bu, başka öğrencinin materyalini bu öğrenciye bağlar (veri bütünlüğü + KVKK riski).
8. **Analiz "Paylaş" KVKK sızıntısı:** Panoya öğrenci ID'si ve rapor sayısı yazılıyor; geri bildirim yok.
9. **"settings" hayalet sekmesi:** `StudentDashboardTab` birleşiminde `'settings'` var, `localStorage`'dan gelebiliyor, ama `STUDENT_TABS`'ta ve render'da yok → içerik tamamen boş kalır.
10. **Dashboard geri butonu çalışmıyor:** `StudentDashboard` `onBack` prop'unu `_onBack` olarak alıp hiç kullanmıyor. `App.tsx` ve `StudentsModule` bu prop'u geçiyor.
11. **Tipografi ve erişilebilirlik:** Modüllerin genelinde 7–9 px yazı boyutları var. Disleksik çocuk ve öğretmen için okunamaz. Bir modalde `Inter` fontu kullanılmış (Lexend kuralı ihlali).
12. **Gerçek paylaşılan düzenleme yok:** `useCollaborativeNotes` (Yjs) çağrılıyor ama dönüşü kullanılmıyor; notlar düz Firestore. Klinik Notlar'da **düzenleme** özelliği yok (sadece ekle/sil).

**Hedef:** 8 alt modülün her biri için aynı tasarım dili, tek veri akışı, gerçek veri, izole yazdırma/PDF, klavye erişimi ve testler. Aşağıdaki plan 4 sprint'e bölünmüştür.

---

## 1. Mimari Harita (Mevcut Durum)

```
App.tsx (currentView === 'students')
 └─ StudentDashboard.tsx                       ← SEA: sekmeler, seçili öğrenci, realtime veri
     ├─ StudentDashboardSidebar.tsx            ← öğrenci listesi, arama, gruplama
     ├─ StudentDetailHeader.tsx                ← başlık, aktifleştir/düzenle/sil
     ├─ StudentTabNavigation.tsx               ← 8 sekme (STUDENT_TABS)
     ├─ StudentAddEditModal.tsx                ← ekle/düzenle (1. form)
     ├─ StudentCommandPalette.tsx              ← Ctrl+K
     ├─ hooks/useStudentRealtimeData.ts        ← assignments + worksheets + assessments + curriculums
     └─ modules/
         ├─ DashboardModule.tsx                ← overview (KPI, son değerlendirme, plan, BEP)
         ├─ AssignmentsModule.tsx              ← atamalar + NewAssignmentModal
         ├─ MaterialsModule.tsx                ← materyaller + önizleme + "Eksikleri Düzelt"
         ├─ AnalyticsModule.tsx                ← değerlendirme geçmişi, trend, radar
         ├─ AcademicPlanModule.tsx             ← plan hedefleri, takvim, revizyonlar
         ├─ IEPModule.tsx                      ← BEP paneli, SMART hedefler, AI, rapor
         ├─ BEPModule.tsx                      ← SMART hedefler, bilişsel, akademik, uyum/dışa aktar
         └─ ClinicalNotesModule.tsx            ← klinik notlar (Firestore clinical_notes)

Profile/modules/StudentsModule.tsx            ← ikinci giriş: öğrenci grid + SimplifiedStudentForm (2. form)
Student/AdvancedStudentManager.tsx            ← üçüncü giriş: 9 modüllü eski yönetici (3. form: AdvancedStudentForm)
Student/StudentEffectCard.tsx                 ← 4. form: sidebar satırındaki satır içi düzenleme
```

**Sorun:** Aynı öğrenci verisini düzenleyen **4 farklı form** var (`StudentAddEditModal`, `SimplifiedStudentForm`, `AdvancedStudentForm`, `StudentEffectCard` içi form). Alan kümeleri farklı; biri diğerinin yazdığını ezebilir.

**Store:** `useStudentStore` (students, activeStudent, fetch/add/update/delete). `deleteStudent` arşivliyor (recycle_bin) — doğru yön. `updateStudent` `updates as any` ile yazıyor.

---

## 2. Alt Modül Alt Modül Bulgular

Her bulgu: **[P0]** veri kaybı/boş ekran/yanlış veri · **[P1]** işlevsel eksik · **[P2]** görsel/UX cilası.

### 2.1 Dashboard (`StudentDashboard.tsx`, `DashboardModule.tsx`)

| # | Öncelik | Bulgu | Kanıt |
|---|---------|-------|-------|
| D1 | P0 | `settings` sekmesi tipte ve `localStorage` doğrulamasında var, ama `STUDENT_TABS`'ta ve render bloğunda yok. `localStorage` değeri `'settings'` ise içerik alanı tamamen boş. | `StudentDashboard.tsx` `validTabs` + `activeTab === ...` zinciri; `StudentTabNavigation.tsx` `STUDENT_TABS` |
| D2 | P0 | `onBack` kullanılmıyor (`_onBack`). Dashboard içinde geri dönüş yolu yok. | `StudentDashboard.tsx` L51–55 |
| D3 | P1 | Sidebar'da arama yalnızca `name` üzerinde; placeholder "İsim veya sınıf ile ara" diyor. Tanı/sınıf araması çalışmıyor. | `groupedStudents` filtresi |
| D4 | P1 | `sortedGroupKeys` her render'da yeni dizi; `useEffect` tüm grupları tekrar açıyor → kullanıcı bir grubu kapattıktan sonra arama yazınca kapanan grup açılır. | `openGroups` effect |
| D5 | P1 | Sidebar dar ekranda gizlenmiyor; 256 px sabit. Mobilde ana içerik sıkışıyor. | `StudentDashboardSidebar.tsx` |
| D6 | P1 | Dashboard KPI'larında 5 kart 4 sütunlu grid'e sıkışıyor (son kart tek başına alt satırda). | `DashboardModule.tsx` stats grid |
| D7 | P1 | `student.avatar` boş olabilir → kırık görsel. | `StudentDetailHeader.tsx` `<img src={student.avatar}>` |
| D8 | P1 | "Aktifleştir" butonu zaten aktifken de tıklanabiliyor ve her tıklamada başarı mesajı veriyor. | `StudentDetailHeader.tsx` |
| D9 | P1 | DashboardModule "Paylaş" modalındaki 3 butonun hiçbir işlevi yok. | `DashboardModule.tsx` Share Modal |
| D10 | P2 | `handleSaveStudent` içinde `alert()`; başarısızlıkta `throw` yakalanmıyor (toast yok). | `StudentDashboard.tsx` |
| D11 | P2 | `aiProfile.pedagogicalRecommendations` `as any` ile okunuyor; `StudentAIProfile` tipinde yok. | `DashboardModule.tsx` AI widget |
| D12 | P2 | Material geri kalan 3 modülde olduğu gibi `window.print()` tüm uygulama kabuğunu yazdırıyor. | `DashboardModule.tsx` |

**Hedef tasarım (premium):**
- Üstte "komut bandı": geri butonu, öğrenci adı, sınıf, aktif/arşiv durumu, hızlı aksiyonlar (Yeni Ata, Materyal Üret, Not Ekle).
- KPI'lar 5'li tek satır (mobilde 2'li), sayı büyük ve **tek bir renk ailesi** ile (şu an her kart farklı neon renk).
- Dashboard'da "Bugün" bloğu: yaklaşan teslim, devam eden plan günü, son not.
- Sekme ve öğrenci seçimi URL'e yazılsın (`?student=<id>&tab=assignments`) → yenilemede aynı yer, paylaşılabilir derin bağlantı.

---

### 2.2 Atamalar (`AssignmentsModule.tsx`)

| # | Öncelik | Bulgu | Kanıt |
|---|---------|-------|-------|
| A1 | P0 | Sonsuz döngü riski: `useEffect(..., [allAssignments, user, worksheetCache])` içinde `setWorksheetCache(cache)`. Her cache değişiminde efekt tekrar çalışır. | L149 |
| A2 | P0 | Katalogdan "Yeni Ata", `saveWorksheet(..., [], ...)` ile **boş** worksheet oluşturuyor. Öğrenci boş etkinlik sayfası alır. | L608 |
| A3 | P1 | Worksheet zenginleştirme döngüsü sıralı `await`; 20 atamada 20 gidiş-dönüş. Tek `getDocs` / batch gerekli. | `fetchWorksheetDetails` |
| A4 | P1 | `handleSaveEdit` async store çağrısını beklemiyor, modal hemen kapanıyor; hata kullanıcıya gösterilmiyor. | `handleSaveEdit` |
| A5 | P1 | Durum sekmeleri `terkedi`yi göstermiyor (sayım ve etiket var). | Status Tabs |
| A6 | P1 | Arşiv yalnızca ilk 50 materyali çekiyor; sayfalama yok. | `getUserWorksheets(user.id, 0, 50)` |
| A7 | P1 | "İçeriği Aç" başarısız olunca atama otomatik siliniyor; kullanıcıya onay sorulmuyor. Veri silme sessiz. | `handleOpenAssignmentInStudio` |
| A8 | P1 | Gecikmiş/ yaklaşan ayrımı yok; sadece tarih sıralaması var. | `filtered` |
| A9 | P2 | Düzenleme modalı `font-['Inter']` → Lexend kuralı ihlali. | Edit Modal |
| A10 | P2 | 7–9 px etiketler; tüm liste satırları küçük. | genel |
| A11 | P2 | Skor yokken "Belirsiz" durumuna geri dönme yolu yok (slider 0'a sabitleniyor). | Skor slider |

**Hedef:** Atama oluşturma, içerik üretimiyle birleşsin: katalogdan seçilen etkinlik doğrudan **stüdyoda üretilip** kaydedilsin (veya üretilmiş arşiv seçilsin). Üçüncü bir "Hızlı Taslak" seçeneği boş kayıt açmasın.

---

### 2.3 Materyaller (`MaterialsModule.tsx`)

| # | Öncelik | Bulgu | Kanıt |
|---|---------|-------|-------|
| M1 | P0 | `fixMissingStudentFields`: eksik `studentId` alanını o an seçili öğrenciye yazar; ikinci adımda ilk materyalin `studentName`'i ile tüm kayıtları çeker ve `studentId`'yi bu öğrenciye bağlar. Başka öğrencinin materyali yanlış öğrenciye geçebilir. | L37–97 |
| M2 | P1 | Favoriler bileşen state'inde; yenilemede kaybolur. | `favorites` |
| M3 | P1 | Silme doğrudan `deleteDoc`; geri alma/recycle bin yok. Değerlendirme raporu silinirse analiz geçmişi de gider. | `handleDelete` |
| M4 | P1 | `console.error` ve `alert()` üretimde. | `fixMissingStudentFields` |
| M5 | P1 | Kategori seçiliyken `Analizler` mantığı `includes('analiz')` ile gevşek eşleşme yapıyor. | `filtered` |
| M6 | P1 | Sıralama/filtre yok (tarih sabit); sayfalama yok. | `filtered` |
| M7 | P2 | Önizleme modalı "Bilgi" diyor, gerçek materyal önizlemesi yok. | Preview Modal |
| M8 | P2 | İndirme yalnızca JSON; PDF/kopya yok. | `handleDownload` |

**Hedef:** "Eksikleri Düzelt" butonu ürün içinden kaldırılsın; tek seferlik, admin yetkili, önizleme + onay isteyen bir bakım aracına taşınsın. Materyal kartı gerçek ilk sayfa küçük resmi (thumbnail) göstersin.

---

### 2.4 Analiz (`AnalyticsModule.tsx`)

| # | Öncelik | Bulgu | Kanıt |
|---|---------|-------|-------|
| N1 | P0 | Sahte metrik: `accuracy: Math.min(100, psychometricSeries[idx] + 10)` — gerçek olmayan bir "doğruluk" serisi grafiğe enjekte ediliyor. | L59 |
| N2 | P1 | `report.scores`, `report.analysis.strengths`, `report.analysis.weaknesses`, `report.roadmap` doğrudan okunuyor; eski/eksik kayıtlarda çökme riski. | Detay modalı |
| N3 | P1 | 0 değerlendirmede boş durum yok (başlık ve "Geçmiş" boş kalıyor). | genel |
| N4 | P1 | "Paylaş" panoya öğrenci ID'si yazıyor, KVKK riski; kullanıcıya geri bildirim yok. | `handleShare` L82 |
| N5 | P1 | İndirilen JSON öğrenci adı/skorları içeriyor, anonimleştirme yok. | `handleDownload` |
| N6 | P1 | Z-skor ve trend ham ortalama puanlardan hesaplanıyor ama "psikometrik" etiketle sunuluyor; norm yok. | `analyzeStudentProgress` |
| N7 | P2 | Radarlı detay modalında yazdırma tüm sayfayı basıyor. | Detay modalı |
| N8 | P2 | Değerlendirme ↔ BEP hedefi / plan bağlantısı yok. | genel |

**Hedef:** Yalnızca gerçek ölçüm serileri. Her değerlendirmenin hangi hedefe kanıt olduğu etiketlensin. Dönem filtresi (son 30 gün / bu dönem / tümü) eklensin. Dışa aktarma, anonim `OGR-` hash ile (mevcut `aiTelemetryService` mantığı).

---

### 2.5 Akademik Plan (`AcademicPlanModule.tsx`)

| # | Öncelik | Bulgu | Kanıt |
|---|---------|-------|-------|
| P1 | P0 | Gün başlığındaki kalem `handleStartEditingGoal(i, day.focus)` çağırıyor → `editingGoal=i`, `tempGoal=gün metni`. `editingDay` hiç set edilmiyor. Sonuç: gün düzenleme açılmaz; blur olursa **hedef** gün metniyle ezilir. | L636 |
| P2 | P0 | Revizyon kaydı hiç yazılmıyor; `revisions` sekmesi her zaman "kayıt yok". | `revisions` |
| P3 | P1 | Kaydetme hatasında iyimser güncelleme geri alınmıyor; hata `console.error` ile yutuluyor (5 yerde). | `handleToggleDay`, `handleSaveDayFocus`, … |
| P4 | P1 | `handleReplaceActivity`: `day.activities[0]` guard'sız; `Math.random()` id; gündeki diğer aktiviteleri siliyor. | `handleReplaceActivity` |
| P5 | P1 | `activeProgress`: `schedule` boşsa `0/0 = NaN%`. | `activeProgress` |
| P6 | P1 | Gün tamamlanma: `activities?.every(a => a.status === 'completed')`; boş aktivite dizisinde `every` `true` döner → gün otomatik tamam sayılır. | `isDayDone` |
| P7 | P1 | "MEB 2024-2025 Müfredat Uyumu → Uyumlu" rozeti sabit kod; doğrulamadan gelmiyor. | Overview sekmesi |
| P8 | P1 | Boş durumda plan oluşturma yolu yok, sadece başka modüle yönlendiren metin. | boş durum |
| P9 | P1 | `onRefresh={() => {}}` boş; geri çağırma sözleşmesi işlevsiz. | `StudentDashboard.tsx` L316 |
| P10 | P2 | `window as any`, `difficultyLevel as any`. | L27, L143 |

**Hedef:** Plan düzenlemeleri sürümlesin (revizyon kaydı otomatik yazılsın). Takvimde "bugün" işareti, gecikmiş gün vurgusu, hafta görünümü. Boş durumda "Yeni Plan Oluştur" (müfredat modülüne köprülü).

---

### 2.6 BEP / IEP (`IEPModule.tsx`)

| # | Öncelik | Bulgu | Kanıt |
|---|---------|-------|-------|
| I1 | P0 | `activeTab === 'reports'` ("Akademik Rapor") sekmesi için içerik yok → boş ekran. | render blokları |
| I2 | P0 | `predictions` sabit kodlu sahte "AI Tahmini". | L64 |
| I3 | P1 | AI analizi sonucu hiçbir yere kaydedilmiyor; sekme değişince kaybolur, her açılışta yeniden API çağrısı. | `aiResult` state |
| I4 | P1 | AI hata durumu kullanıcıya gösterilmiyor; `logError` hatalı imzayla çağrılıyor. | `handleGenerateAIInsight` |
| I5 | P1 | `goals` prop değişince güncellenmiyor (senkron effect yok). Dışarıdan gelen BEP güncellemesi ekrana yansımaz. | `useState(student.iep?.goals)` |
| I6 | P1 | `handleUpdateProgress` hiçbir UI öğesine bağlı değil → hedef ilerlemesi bu modülden güncellenemiyor. | fonksiyon |
| I7 | P1 | `showReviewModal`, `newReview`, `handleExportPDF` dışında `reports` ile ilgili ölü state var. | genel |
| I8 | P2 | `alert()` ve `window.print` PDF akışı; `_exportPDF` AI sonucu yoksa uyarı veriyor, rapor BEPModule'de zaten var. | genel |
| I9 | P2 | Tasarım dili (zinc-900/white, 3rem radius) diğer modüllerden (CSS değişkenleri) kopuk. | genel |
| I10 | P2 | `category as any`, `(student as any)` benzeri cast'ler. | genel |

**Hedef:** IEPModule ile BEPModule **tek BEP deneyimi** altında birleşsin (bkz. Sprint 2). İki ayrı sekme aynı veriyi iki farklı tasarımla gösteriyor; biri çalışmıyor. "BEP / IEP" sekmesi plan + hedef yönetimi, "BEP Raporu" sekmesi ise sadece rapor/uyum/dışa aktarma olsun.

---

### 2.7 BEP Raporu (`BEPModule.tsx`)

| # | Öncelik | Bulgu | Kanıt |
|---|---------|-------|-------|
| B1 | P0 | Her `onUpdate` çağrısı Firestore'a gidiyor; ilerleme slider'ı `onChange` ile her adımda yazıyor → hızlı art arda yazma, kısmi durum. | `handleProgressChange` |
| B2 | P0 | `onUpdate` fire-and-forget; `StudentDashboard` başarı toast'ını yazma başarılı olmadan gösteriyor, hata yakalanmıyor. | `StudentDashboard.tsx` L330–340, L348–358 |
| B3 | P1 | `useEffect([student.id, student.iep])` her Firestore yansımasında `goals`'ı sıfırlıyor; yazma sırasında geçici geri sıçrama olabilir. | `useEffect` |
| B4 | P1 | Hedef düzenleme yok (başlık, kriter, tarih, hedef düzey). Sadece sil + ilerleme. | Hedef kartı |
| B5 | P1 | Hedef silme onayı yok. | `handleDeleteGoal` |
| B6 | P1 | SMART alanları otomatik dolduruluyor ama kullanıcı sonradan göremiyor/düzenleyemiyor. | genel |
| B7 | P1 | Değerlendirme kanıtı yok: ilerleme, materyal/değerlendirme kaydına bağlanmıyor. | genel |
| B8 | P2 | Tasarımda `slate-*` sabit renkler; CSS değişkenleriyle tema uyumu zayıf. | genel |
| B9 | P2 | Yazdırma yeni pencerede (`window.open`) açılıyor; popup engelleyicide sessiz başarısızlık olabilir (mesaj var, iyi). | `handlePrint` |

**Hedef:** BEP Raporu sekmesi rapor odaklı olsun: özet kapak (anonim `OGR-` referansı), SMART skoru, uyum bulguları, dışa aktarma (PDF/HTML/JSON), yazdırma önizlemesi. Hedef yönetimi "BEP / IEP" sekmesinde kalsın.

---

### 2.8 Klinik Notlar (`ClinicalNotesModule.tsx`)

| # | Öncelik | Bulgu | Kanıt |
|---|---------|-------|-------|
| C1 | P0 | `firestore.rules` içinde `clinical_notes` kuralı yok → üretimde tüm okuma/yazma reddedilir. | `firestore.rules` (tüm `match /` listesi) |
| C2 | P0 | Not düzenleme yok (sadece ekle/sil). | genel |
| C3 | P1 | `useCollaborativeNotes` çağrılıyor, dönüşü (`isCollabSynced`) kullanılmıyor; Yjs belgesi hiç okunmuyor/yazılmıyor → "collaborative" özellik yanıltıcı. | L21 |
| C4 | P1 | Bilinmeyen `category` değeri gelirse `categoryConfig[note.category]` undefined → render çöker. | liste + detay modalı |
| C5 | P1 | `(user as any)?.displayName` — `any`. | `handleSaveNewNote` |
| C6 | P1 | Arama, etiket/öncelik filtresi, sayfalama yok. | genel |
| C7 | P1 | `saved_curriculums` kuralı `allow read: if isAuthenticated()` → tüm oturum açanlar tüm planları okuyabilir (KVKK). | `firestore.rules` L193 |
| C8 | P2 | Silmede `confirm`, geri alma yok; yazdırma tüm sayfayı basıyor. | genel |
| C9 | P2 | `unsubscribeRef` set ediliyor ama cleanup `unsub()` ile yapılıyor (ölü ref kullanılmıyor). | L29–55 |

**Hedef:** Yeni kural bloğu (öğretmen kendi öğrencileri için; veli okuyamaz — mevcut RBAC testi bunu bekliyor). Not ekle/düzenle/sil, `updatedAt`/`updatedBy`. Not ↔ BEP hedefi etiketleme.

---

## 3. Ortak (Kesit) Bulgular

| Alan | Sorun | Çözüm |
|------|-------|-------|
| **Tipografi** | 7–9 px etiketler her modülde; bir modalde `Inter`. | Minimum gövde metni 13 px (`text-[13px]`), küçük etiket 11 px. Sadece `Lexend`. Admin dışında `Inter` yasak. |
| **Yazdırma/PDF** | 7 modülde `window.print()` tüm kabuğu basıyor; JSON indirme kopyala-yapıştır. | Tek `studentExportService`: anonim rapor HTML + izole iframe yazdırma + PDF (mevcut `PDFGenerator`/`html2canvas` altyapısı). |
| **Dışa aktarma** | Her modülde ayrı Blob kodu; bazıları `studentName`/skor içeriyor. | Tek servis, KVKK maskeleme (ad yerine `OGR-` hash), dosya adı standardı. |
| **Modal/erişilebilirlik** | `role="dialog"` yok, Esc kapatma yok, odak tuzağı yok; CommandPalette `z-50`, modallar `z-70/75` → palet açıkken modal arkasında kalır. | Tek `StudentModal` kabuğu: portal, `role=dialog`, `aria-modal`, Esc, odak tuzağı, z-index ölçeği. |
| **Boş/hata/yükleme** | Kimi yerde `alert`, kimi yerde sessiz, kimi yerde banner. | Tek `EmptyState`, `ErrorState`, `Skeleton` bileşeni. `AppError` + `toast` zorunlu. |
| **Formlar** | 4 farklı öğrenci formu. | Tek `StudentForm` (alan seti tek şema). Diğerleri kaldırılır veya sarmalayıcı olur. |
| **`any` / `console`** | `updateStudent` içinde `as any`, `AdvancedStudentManager`'da `window as any`; 5+ `console.error`. | ESLint `no-explicit-any` + `no-console` Student klasöründe hata seviyesinde. |
| **Test** | Modül bileşen testi yok; `studentModuleUpgrade.test.ts` yalnızca servis testi. | Aşağıdaki test kapıları. |
| **URL durumu** | Sekme ve öğrenci URL'de değil; `localStorage` tek kaynak, `'settings'` gibi geçersiz değer sızabiliyor. | `useStudentDashboardRoute` hook: `?student=&tab=` + doğrulama; `localStorage` sadece yedek. |

---

## 4. Premium Tasarım Sistemi (UI/UX)

Amaç: 8 modül "aynı ürün" gibi görünsün; disleksik çocuk ve öğretmen için okunabilir, sakin, yüksek kontrastlı.

**Token'lar (tek kaynak `studentTokens.ts`):**
- Yüzey: `--bg-primary`, `--bg-paper`, `--surface-elevated`, `--border-color`, `--accent-color`, `--accent-muted` (mevcut CSS değişkenleri korunur; `slate/zinc` sabit sınıflar kaldırılır).
- Tipografi: `Lexend`. Ölçek: başlık 20/16, bölüm 14, gövde 13, etiket 11, mikro 10 (en küçük). `tabular-nums` sayılarda.
- Radius: kart 20 px, modal 28 px, buton 12 px (mevcut `rounded-xl`/`rounded-2xl` karışıklığı tek ölçeğe iner).
- Boşluk: 4/8/12/16/24 ölçeği; modül içi dikey ritim 16 px.
- Renk anlamı: yeşil = tamamlandı, amber = devam, mavi = bekliyor, gül = gecikmiş/risk. Aynı durum her modülde aynı renk ve aynı ikon.
- Kontrast: WCAG AA (metin ≥ 4.5:1). `--text-muted` açık temada koyulaştırılır.

**Ortak kabuk bileşenleri (`src/components/Student/shared/`):**
1. `ModuleHeader` — başlık, alt başlık, sağ aksiyonlar (Yazdır / İndir / Paylaş tek düzen).
2. `SectionCard` — başlık + içerik + boş durum yuvası.
3. `StatusPill` — durum → renk/ikon eşlemesi tek yerden.
4. `EmptyState` / `ErrorState` / `SkeletonList`.
5. `StudentModal` — portal, odak tuzağı, Esc, başlık, gövde, alt eylem çubuğu.
6. `ConfirmDialog` — silme/arşivleme; geri alınabilir eylemlerde "Geri Al" toast'u.
7. `ProgressRing` / `TrendBadge` — sayı ve yön; sahte veri kabul etmez.

**Mikro etkileşim:** Kart hover'da 1 px yükselme + kenarlık vurgusu; sekme geçişinde 180 ms fade; buton `active:scale-95`. Animasyon `prefers-reduced-motion` ile kapanır.

**Mobil:** Sidebar 1024 px altında çekmece (drawer) olur; sekme çubuğu yatay kaydırılır; başlık aksiyonları taşma menüsüne girer.

---

## 5. Sprint Planı

> Her sprint sonunda: `npx tsc --noEmit` 0 hata, `npm run build` başarılı, ilgili testler yeşil. Sprint başına en fazla 2 modül — tek PR'da tüm modülleri karıştırma.

### Sprint 0 — Güvenlik ve Veri Bütünlüğü (P0, 1–2 gün)
1. `firestore.rules`: `clinical_notes` kuralı ekle (öğretmen kendi öğrencisi: read/create/update/delete; admin tam; veli yok). `saved_curriculums` okuma kuralını sahiplik/atanmış öğretmen ile sınırla. `tests/studentRulesContract.test.ts` yaz.
2. `useStudentStore.updateStudent`: `as any` kaldır; bilinen alan dışı yazımı reddet. `onUpdate` çağrılarını `await` + hata yakalama + toast yap (`StudentDashboard` L330, L348).
3. `MaterialsModule.fixMissingStudentFields` ürün UI'ından kaldır; varsa toplu düzeltme scripti `scripts/` altına al (kuru çalıştırma + rapor).
4. `StudentDashboard`: `'settings'` birleşimden ve `validTabs`'ten çıkar veya gerçek bir ayar sekmesi ekle (öneri: çıkar). `onBack`'i başlıkta geri butonuna bağla.
5. `AssignmentsModule`: efekt döngüsünü kır (cache'i ref'te tut veya efekt bağımlılığından çıkar); enrichment'ı tek toplu sorguya çevir.
6. `AcademicPlanModule`: gün düzenleme hatasını düzelt (`editingDay`/`tempFocus` set eden fonksiyon ekle).
7. `IEPModule`: `reports` sekmesi boş ekranını kapat (içerik ekle veya sekmeyi kaldır); sahte `predictions` dizisini sil.
8. `AnalyticsModule`: sahte `accuracy` serisini sil; `handleShare`'i KVKK uyumlu yap (panoya öğrenci ID'si yazma).

### Sprint 1 — Dashboard + Atamalar + Materyaller (3–4 gün)
- **Kabuk:** `ModuleHeader`, `StudentModal` (portal + Esc + odak), `ConfirmDialog`, `EmptyState`, `Skeleton`; tüm modalleri bu kabuğa taşı. CommandPalette z-index düzeltmesi; palete tüm 8 sekme + hızlı aksiyonlar.
- **Dashboard:** URL tab durumu; sidebar mobil çekmece; arama sınıf + tanıya genişlesin; grup açma durumu kalıcı; geri butonu; avatar fallback; KPI'lar 5'li düzen; "Bugün" bloğu; paylaş modalına gerçek işlev (veya kaldır).
- **Atamalar:** Katalogdan atamayı içerik üretimine bağla (boş kayıt yok); durum sekmelerine "Terkedildi"; gecikmiş vurgusu; düzenleme modalı kaydetmeyi beklesin + hata göstersin; `Inter` → `Lexend`; skor için "Belirsiz" seçeneği.
- **Materyaller:** Favoriler Firestore kullanıcı dokümanında kalıcı; silme recycle bin'e (öğrenci silme ile aynı desen); gerçek önizleme modalı (ilk sayfa); sıralama + sayfalama; `alert`/`console` temizliği.
- **Kabul:** Boş sayfa yolu yok; klavyeyle tüm modal aç/kapa; 11 px altı metin yok.

### Sprint 2 — Analiz + Akademik Plan + BEP (4–5 gün)
- **Analiz:** Eksik rapor alanlarına güvenli normalizasyon; 0 kayıtta boş durum; gerçek seriler; dönem filtresi; anonim dışa aktarma; değerlendirme ↔ hedef bağlantısı; izole yazdırma.
- **Akademik Plan:** Revizyon kaydı otomatik yazılsın; kaydetme hatasında geri alma + toast; `schedule` boş koruması; boş aktiviteli gün tamam sayılmasın; boş durumda "Yeni Plan" köprüsü; sabit "MEB Uyumlu" rozeti gerçek doğrulamadan gelsin veya kalksın; `any`/`console` temizliği.
- **BEP / IEP birleştirme:** IEPModule içindeki hedef yönetimi BEPModule bileşenleriyle tek standart; "Akademik Rapor" sekmesi ya gerçek içerik ya da kaldır; AI analizi `student.aiProfile`e kaydedilsin ve açılışta oradan okunsun; AI hata/boş/retry durumları; `goals` prop senkronu.
- **BEP Raporu:** Slider yazımını debounce et (600 ms) + önce yerel güncelle, sonra tek yazma; hata geri alması; hedef düzenleme; silme onayı; tema token'ları; rapor kapağı anonim referansla.
- **Kabul:** Slider sürüklerken tek Firestore yazması; hedef ekle/düzenle/sil/senkron testleri; tüm BEP bileşenleri Lexend + CSS token.

### Sprint 3 — Klinik Notlar + Kesit Cila + Test (3–4 gün)
- **Klinik Notlar:** Firestore kuralı (Sprint 0'dan bağımsız doğrula); not düzenleme + `updatedAt`/`updatedBy`; `useCollaborativeNotes` ya gerçek Yjs senkronuna bağlanır ya kaldırılır (yanıltıcı kod bırakma); bilinmeyen kategori fallback; arama + etiket/öncelik filtresi + sayfalama; izole yazdırma.
- **Kesit:** `studentExportService` (anonim HTML/PDF/JSON + iframe print); tüm modüller bunu kullanır; 7–10 px metinler 11–13 px'e çıkar; `slate/zinc` sabit renkleri token'a çevir; `prefers-reduced-motion`.
- **Form birleştirme:** Tek `StudentForm`; `SimplifiedStudentForm`, `AdvancedStudentForm`, `StudentEffectCard` içi form ve `StudentAddEditModal` aynı alan şemasını kullansın; `StudentEffectCard` düzenlemeyi modalda açsın (satır içi form kalkar).
- **Test kapıları:**
  - `tests/studentModules.smoke.test.tsx` — 8 modül boş veriyle render olur, boş ekran yok, throw yok.
  - `tests/studentRulesContract.test.ts` — `clinical_notes`, `saved_curriculums` kuralları.
  - `tests/academicPlanEdit.test.tsx` — gün başlığı düzenlemesi hedefi değiştirmez.
  - `tests/assignmentsEnrich.test.tsx` — efekt tek kez çalışır, boş worksheet ataması reddedilir.
  - `tests/analyticsNoSynthetic.test.ts` — sahte metrik üretilmez; boş raporda çökmez.
  - `tests/bepPersist.test.tsx` — slider debounce, tek yazma, hata geri alma.
  - `tests/clinicalNotes.test.tsx` — ekle/düzenle/sil, bilinmeyen kategori güvenli.
- **Kabul:** `npx tsc --noEmit` 0; `npm run build`; yeni ve mevcut öğrenci testleri yeşil; `Student/**` altında `any`/`console.*` yok; ESLint hatasız.

---

## 6. Dosya Bazlı Değişiklik Listesi

| Dosya | İşlem |
|-------|-------|
| `firestore.rules` | `clinical_notes` bloğu ekle; `saved_curriculums` okuma daralt |
| `src/components/Student/StudentDashboard.tsx` | `settings` temizliği, `onBack`, URL state, `await`'li `onUpdate`, form tekilleştirme |
| `src/components/Student/dashboard/StudentTabNavigation.tsx` | `settings` çıkar veya gerçek sekme; aktif sekme göstergesi klavye odaklı |
| `src/components/Student/dashboard/StudentDashboardSidebar.tsx` | mobil çekmece, arama genişletme, grup durumu kalıcı |
| `src/components/Student/dashboard/StudentDetailHeader.tsx` | geri butonu, avatar fallback, çift toast düzeltme |
| `src/components/Student/modules/DashboardModule.tsx` | paylaş modalı gerçek işlev, 5'li KPI, "Bugün" bloğu, `as any` kaldır |
| `src/components/Student/modules/AssignmentsModule.tsx` | döngü kırma, toplu enrichment, boş atama engeli, durum sekmeleri, debounce/await, Lexend |
| `src/components/Student/modules/MaterialsModule.tsx` | "Eksikleri Düzelt" kaldır, kalıcı favori, recycle bin, gerçek önizleme, sıralama/sayfa |
| `src/components/Student/modules/AnalyticsModule.tsx` | sahte seri sil, guard'lar, boş durum, KVKK'lı paylaş/dışa aktar, filtre |
| `src/components/Student/modules/AcademicPlanModule.tsx` | gün düzenleme düzeltmesi, revizyon kaydı, rollback, guard'lar, token'lar |
| `src/components/Student/modules/IEPModule.tsx` | boş `reports`, sahte `predictions`, AI kaydı, prop senkronu, ölü state temizliği |
| `src/components/Student/modules/BEPModule.tsx` | debounce'lu yazma, hata geri alma, hedef düzenleme, token'lar, onay |
| `src/components/Student/modules/ClinicalNotesModule.tsx` | kural, düzenleme, fallback, filtre/arama, Yjs kararı, `any` kaldır |
| `src/components/Student/shared/*` (yeni) | `ModuleHeader`, `SectionCard`, `StudentModal`, `ConfirmDialog`, `EmptyState`, `SkeletonList`, `studentTokens.ts`, `studentExportService.ts` |
| `src/store/useStudentStore.ts` | `any` kaldır, alan beyaz listesi, hata standardı |
| `src/App.tsx` | URL tab/öğrenci parametrelerini `StudentDashboard`'a taşı (opsiyonel, Sprint 1) |

---

## 7. Riskler ve Kararlar

1. **BEP / IEP iki sekme:** Birleştirme görsel kapsamı büyütür ama boş ekranı ve yanlış veriyi kalıcı çözer. Öneri: Sprint 2'de IEPModule içeriğini BEPModule'e taşı, IEP sekmesini "Plan & Hedefler", BEP sekmesini "Rapor" yap.
2. **Yjs ortak düzenleme:** `useCollaborativeNotes` şu an işlevsiz. Yjs'i gerçekten bağlamak (Firestore veya websocket sağlayıcısı olmadan yalnızca IndexedDB) cihazlar arası ortaklık sağlamaz. Öneri Sprint 3'te ya kaldır ya da aynı cihaz içi çakışmasız taslak olarak sınırla ve UI'da iddia etme.
3. **Klinik not kuralları:** `studentRbac` testi velinin not okuyamamasını bekliyor. Kural, öğretmenin yalnızca kendi öğrencilerine erişmesini garanti etmeli (mevcut `students` kural kalıbı kullanılabilir).
4. **Yazdırma:** Yeni pencerede `about:blank` yazdırma popup engeline takılabilir. Gizli iframe tercih edilir; `BEPModule.handlePrint` bu desene örnek.
5. **Boş materyal ataması:** "Katalogdan ata" akışı stüdyo üretimine bağlanana kadar geçici olarak devre dışı bırakılmalı (yanlış ürün > eksik özellik).

---

## 8. Definition of Done (Her Sprint)

- [ ] `npx tsc --noEmit` → 0 hata
- [ ] `npm run build` → başarılı
- [ ] Öğrenci modülü testleri yeşil (yeni testler + `studentModuleUpgrade.test.ts`)
- [ ] `src/components/Student/**` içinde `any` yok, `console.*` yok
- [ ] 11 px altı metin yok; yalnız `Lexend`
- [ ] Her modülde boş veri ve hata durumu ayrı ekran; boş beyaz sayfa yok
- [ ] Sahte/sabit metrik yok; her sayı gerçek kaynaktan
- [ ] Dışa aktarma anonim (`OGR-` hash) ve KVKK notu içeriyor
- [ ] Silme onaylı; öğrenci/materyal silme geri alınabilir
- [ ] Modal: `role="dialog"`, `aria-modal`, Esc, odak tuzağı
- [ ] URL: `?student=&tab=` yenilemede korunuyor

---

## 9. Ölçüm (Premium'a Geçiş Göstergeleri)

| Gösterge | Mevcut | Hedef |
|----------|--------|-------|
| P0 hata sayısı (bu belge) | 14 | 0 |
| Boş ekrana giden yol | 3 (settings, reports, boş atama) | 0 |
| Sahte/sabit veri noktası | 3 (predictions, accuracy, MEB rozeti) | 0 |
| En küçük metin boyutu | 7 px | 11 px |
| Öğrenci formu kopyası | 4 | 1 |
| Modül bileşen testi | 0 | ≥ 6 dosya |
| `Student/**` `any` / `console` | ~15 / 8 | 0 / 0 |

---

*Bu plan `ogr.md` olarak kaydedildi. Uygulama sırası: Sprint 0 → 1 → 2 → 3. Bu turda kod değiştirilmedi; yalnızca inceleme ve plan yapıldı.*
