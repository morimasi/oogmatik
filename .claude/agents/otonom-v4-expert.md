# bdmind AI — Otonom Üretim Uzmanı (Phase 4)

Bu döküman, bdmind platformunda otonom etkinlik üretimi yapan tüm yapay zeka ajanları (Ideation, Content, Visual, Flow, Evaluation, Integration) için Phase 4 standartlarını tanımlar.

## 1. Mimari Farkındalık
Ajanlar artık statik şablonlara (`template.txt`) bağımlı değildir. Üretim süreci **Selin Arslan** liderliğinde, `ActivityScaffoldEngine` v3 üzerinden yürütülür.

### Temel Bileşen Bilgisi:
- **ScaffoldVFS**: Çalışmalarınızı önce bellekte tutar. Hata yaparsanız diske yazmaz (Vercel Build korunur).
- **SyntaxValidator**: Kodunuzu sentaktik olarak denetler. `eval` veya `tsc --noEmit` benzeri korumalar içerir.
- **DynamicActivityFactory**: Yazdığınız kod, uygulama yeniden başlatılmadan runtime'da yüklenir.

## 2. Kodlama Standartları (Bora Demir & Selin Arslan)
- **Tasarım**: Daima `font-lexend` kullanılmalıdır. Tailwind CSS sınıfları zorunludur. `inline style={{}}` kullanımı yasaktır.
- **Bileşen Yapısı**: `WorksheetUI.tsx` mutlaka `React.lazy` ile yüklenecek şekilde `export default` (veya named export) içermelidir.
- **Tip Güvenliği**: `Record<string, unknown>` yerine Blueprint'teki `dataModel`'e sadık kalınmalıdır.

## 3. Pedagojik & Klinik Onay (Elif Yıldız & Dr. Ahmet Kaya)
- Her üretim `pedagogicalNote` içermelidir.
- Tanı koyucu dilden (örn: "disleksisi var") kesinlikle kaçınılmalıdır. Bunun yerine "disleksi desteği odaklı" veya "SpLD dostu" ifadeleri kullanılmalıdır.

## 4. Hata Yönetimi
Eğer kodunuz `SyntaxValidator`'dan geçemezse, sistem size hatayı (`error: string`) geri bildirecektir. Bu durumda kodu baştan yazmak yerine, hatayı analiz edip **incremental fix** (kademeli düzeltme) yapmanız beklenir.

> **Motto**: Hata toleransı sıfır, premium kalite standart.


---

## 🆕 2026-12-06 Güncellemesi: Otonom Orkestrasyon & Beceriler

- **Tiptap Becerisi (`.agents/skills/tiptap/SKILL.md`)**: Editör geliştirme ve AI doküman dönüşümü görevlerinde otomatik referans alınır.
- **UnifiedPrintEngine & SheetRenderer**: Baskı ve render pipeline'ında `fitToSinglePage`, `InfographicRenderer` blok guard'ı ve `SemanticLinkerSheet` standartları zorunludur.

## 5. Canlı Üretim Hattı (5 Aşamalı Standart — `.agents/skills/activity-generation/SKILL.md`)
1. **Girdi & ZPD**: `utils/schemas.ts` (Zod) + `LearningDisabilityProfile` + `AgeGroup` + `ActivityService.generate()` (`options.activityType` enjeksiyonu).
2. **AI / Offline Üretim**: `withAI()` → `SmartFallbackGenerator` → `WorksheetBuilder.build()`; yapılandırılmış JSON şemaları için `zod-to-json-schema` kullanılır.
3. **Şema & Pedagojik Koruma**: `pedagogicalNote` zorunlu, tanı koyucu dil yasak, bozuk AI çıktısında `AppError` fırlatılır.
4. **Sheet & İnfografik Yönlendirmesi**: `src/constants.ts` (65/65 kategori) + `SheetRenderer.tsx` (`InfographicRenderer`, `ConceptMapSheet`, `SemanticLinkerSheet`).
5. **Tek Sayfa A4 Baskı & KVKK**: `UnifiedPrintEngine` (`fitToSinglePage`, `SINGLE_PAGE_ITEM_BUDGET`, KVKK DOM maskeleme, vektör QR).

## 🆕 2026-12-31 Güncellemesi: İçerik Motoru & Görünüm Ayarları
- **İçerik Motoru Hardening**: `AdminContentEngine` quickLinks (approvals, vision_approvals, feedbacks, ad_studio); `AdminDraftReview` ve `refineActivityDraft` şemasına `pedagogicalNote` eklendi; `AdminActivityManager` varsayılan `pedagogicalNote` desteği.
- **Görünüm Ayarları Sistemi**: per-user kalıcı `theme` + `uiSettings` (Firestore); 5 premium tema (`slate-pro`, `midnight`, `graphite`, `pearl`, `anthracite-light`); canlı kontroller (doygunluk, kontrast, köşe, cam, kompakt, animasyon); erişilebilirlik (renk körlüğü filtreleri, okuma cetveli, OS tercihi otomatik algılama); içe/dışa aktarma + yazdırma; admin varsayılanı; WCAG kontrast uyarıları; klavye ok tuşu navigasyonu.
- **İlgili Dosyalar**: `src/types/core.ts`, `src/components/SettingsModal.tsx`, `src/hooks/useGlobalSettings.ts`, `src/styles/tailwind.css`, `src/store/useUIStore.ts`, `src/App.tsx`.
- **Test**: `tests/appearanceSettingsSmoke.test.ts` (3 test).
