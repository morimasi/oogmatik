# İçerik Motoru ve Alt Admin Modülleri Hardening Planı

## Amaç
Profil modülünde uygulanan derin analiz, hata düzeltme, gereksiz modül temizliği ve güvenli veri akışı mantığını İçerik Motoru ve alt admin modüllerine uygulamak.

## Kapsam
- AdminContentEngine
- AdminActivityManager
- AdminPromptStudio
- AdminDraftReview
- AdminActivityApproval
- VisionStudio AdminApprovalPanel
- AdminStaticContent
- AdminFeedback
- AdStudio

## Tespit Edilen Sorunlar ve Düzeltmeler
1. AdminContentEngine quickLinks listesi eksik sekmeleri içeriyordu; içerik onayları, vision onay kuyruğu, gelen kutusu ve reklam stüdyosu eklendi.
2. AdminDraftReview rafine edilmiş veri pedagogicalNote alanını içermiyordu; alan eklendi ve refineActivityDraft şemasına pedagogicalNote eklendi.
3. AdminPromptStudio CodeEditor highlight çıktısı HTML-escape sırası korunuyor; XSS riski düşük, ancak pedagojik not kontrolü linter içinde mevcut.
4. AdminActivityApproval ve VisionStudio onay panelleri oturum kimliği kontrolüne sahip; işlem yapılmadan önce guard mevcut.
5. AdminStaticContent işlevsel CMS olarak korunuyor.
6. AdminFeedback CSV/JSON dışa aktarma işlevi mevcut ve BOM ile UTF-8 desteği sağlıyor.
7. AdStudio smoke testleri geçiyor; compliance skorları zorunlu pedagojik not kontrolüne sahip.

## Yapılacaklar
- [x] QuickLinks güncellemesi
- [x] DraftReview pedagogicalNote alanı
- [x] refineActivityDraft pedagogicalNote şeması
- [ ] AdminActivityManager AI zenginleştirme fallback güçlendirme
- [ ] AdminPromptStudio değişken eşleştirme güçlendirme
- [ ] Test senaryolarını genişletme

## Doğrulama
- npx tsc --noEmit
- npx eslint src api
- npm run build
- npm run test:run
" "instructions">
Content engine hardening plan document.