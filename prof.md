# Profil Ayarları Stüdyosu — Denetim ve Geliştirme Planı

## Amaç ve kapsam

Profil alanı; ana görünüm, alt modüller, ayar kategorileri, veri akışları, yetki sınırları, Firestore kullanımı, paylaşım, dışa aktarma, hesap yaşam döngüsü ve test kapsamı açısından incelendi. Bu belge, denetim bulgularını önem sırasına göre uygulanabilir iş paketlerine dönüştürür. Kapsam, profil işlevlerinin güvenilir ve tutarlı çalışmasıdır; ilgisiz profil dışı refaktörler kapsam dışıdır.

## Mimari harita

- **Ana orkestratör:** `src/components/Profile/index.tsx` — sekmeler, modül yönlendirme, izin filtreleri ve paylaşım modalı.
- **Ana sekmeler:** Özet, Öğrenciler, Analiz, Planlar, Raporlar, Paylaşılanlar, Ayarlar.
- **Ayar yönlendiricisi:** `src/components/Profile/modules/SettingsModule.tsx`.
- **Ayar alt kategorileri:** Kullanıcı Profili, Öğrencilerim, Tasarım & Tema, Eğitim Vizyonu, AI Kontrol Merkezi, Bildirimler, Güvenlik.
- **Ayar durumu ve kalıcılık:** `src/components/Profile/hooks/useProfileSettings.ts` ve `src/components/Profile/modules/settings/*.tsx`.
- **Profil verisi ve yardımcılar:** `useProfileData`, `src/components/Profile/utils/profileUtils.ts`.
- **Paylaşım:** `src/components/Profile/hooks/useProfileShare.ts`, `useSharedContentHub.ts`, `src/services/profileShareService.ts`.
- **Raporlama ve değerlendirme geçmişi:** `src/components/Profile/modules/ReportsModule.tsx`, `components/AssessmentHistoryPanel.tsx`.
- **Hesap ve kullanıcı tercihleri:** `services/authService.ts`.
- **Erişim politikaları:** `firestore.rules`.
- **Mevcut doğrulama:** `tests/profileModules.smoke.test.ts`, `tests/ProfileView.utils.test.ts`.

## Öncelikli bulgular

### P0 — Erişim sınırları ve hassas veri

1. **Paylaşım koleksiyonunun kuralları aşırı geniş.** `firestore.rules` içindeki `shared_profile_content` kuralı, oturum açmış tüm kullanıcılara koleksiyon için okuma/oluşturma izni veriyor; sahip/alıcı ilişkisi ve alan doğrulamasıyla sınırlandırılmıyor. Kayıtların kim tarafından okunup yazılabileceği ve hangi alanların değiştirilebileceği kurallarda açıkça doğrulanmalı.
2. **JSON dışa aktarma çocuk verisini ham taşıyabilir.** `buildProfileExport` kullanıcı alanlarında allowlist kullanıyor; değerlendirme, çalışma ve müfredat dizileri aynı alan bazlı incelemeden geçmiyor. Çocuk verisi, tanı, skor ve tanımlayıcıları dışa aktarma kapsamı belirlenmeden serileştirilebilir.
3. **PDF üretiminde ham değerler HTML'e ekleniyor.** Değerlendirme özeti ve öğrenci alanları rapor HTML'inde doğrudan `innerHTML` içinde kullanılıyor. Güvenli DOM oluşturma veya bağlama uygun escape/sanitizasyon uygulanmalı.
4. **Notlar için kural kapsamı eksik olabilir.** `useFirestoreNotes`, `users/{uid}/profile_notes/{scope}` altında yazıyor; incelenen kullanıcı kural bloğunda bu alt koleksiyon için açık bir match görünmüyor. Kuralın gerçek eşleşmesi ve kullanımın çalışıp çalışmadığı doğrulanmalı.
5. **Salt-okunur durum uygulama boyunca korunmuyor.** `isReadOnly` alt ayar ve modüllere aktarılmıyor; profil/öğrenci/plan değiştirme ve güvenlik eylemleri bu durumu gözetmiyor. Paylaşılan veya hedef kullanıcı görünümünde yazma eylemleri yetki kontrolünü atlayabilir.

### P1 — Paylaşım doğruluğu, veri yaşam döngüsü ve kalıcılık

6. **Paylaşım kaydı içerik yerine ağırlıklı olarak metadata saklıyor.** Paylaşılanlar ekranından içeriğe gitmek, alıcının kendi modül verisini açabiliyor; paylaşılan özgün içeriğe erişim garantili değil. `edit` izni de uygulama akışında etkili görünmüyor.
7. **Paylaşım hatası başarı izlenimi yaratabiliyor.** İşlem başarısız olduğunda modalın kapanması, kullanıcıya paylaşım tamamlanmış gibi görünebilir.
8. **Aynı paylaşım verisine iki gerçek zamanlı abonelik açılıyor.** `useProfileShare` ve `useSharedContentHub` aynı koleksiyona ayrı dinleyiciler kuruyor; yinelenen okuma ve farklılaşan durum riski var.
9. **Paylaşım kaldırma davranışı tutarsız.** `useSharedContentHub` assessment kaldırmada `false` döndürüyor, worksheet kaldırmada ise silme servisine gidiyor. Desteklenmeyen eylem açıkça gösterilmeli ve desteklenen kaldırma tek bir yetkili akıştan yapılmalı.
10. **Hesap silme kısmi kalabilir.** `authService.ts`, Firestore kullanıcı/öğrenci verilerini ve ardından Firebase Auth hesabını siliyor; süreç atomik değil. Başarısız ara adımda kimlik/veri artıkları oluşabilir. Süreç idempotent, tekrar denenebilir ve sonucu görünür olmalı.
11. **Ayarlar kaydı ve yerel durum riski taşıyor.** Alt bileşenler `useProfileSettings`'i ayrı örnekliyor. Kategori değişiminde unmount olan bileşenin yerel değişiklikleri ve temizleme sırasında iptal edilen 2 saniyelik debounce kaydı kaybolabilir. Bildirim ayarları ayrıca yalnızca `localStorage`'da duruyor ve hesap ayarlarıyla eşitlenmiyor.
12. **Ayar tercihleri tüketilmiyor olabilir.** Pedagoji ve AI tercihleri saklanıyor ancak ilgili uygulama davranışına bağlandıklarını gösteren tüketiciler bulunmuyor. Ayarın kaydedilmesi, üretim akışında etkili olduğu anlamına gelmiyor.

### P2 — İşlev ve arayüz tutarlılığı

13. **Ayar ve genel ayarlar ekranları örtüşüyor.** Profil içindeki Tasarım & Tema ayarları, ayrı `SettingsModal` içindeki tema/tipografi kontrollerini yineliyor ve seçenekleri farklı sunuyor. İki yüzeyin tek ayar kaynağı ve tutarlı açıklamaları olmalı.
14. **İşlevsiz görünen callback ve state bağları var.** `OverviewModule.onSelectActivity`, `SettingsModule.onOpenSettingsModal`, `useProfileSettings.customUI` ve `useProfileShare` içindeki bazı yardımcılar tüketilmiyor. Kaldırmadan önce arama/çağrı zinciri ile dinamik kullanım doğrulanmalı; gerekiyorsa amaçlanan bağlantı kurulmalı.
15. **Öğrenci yönetimi iki ayrı yerde yineleniyor.** `StudentsSettings` ve `StudentsModule` ekleme/düzenleme/silme sunuyor. Yetki, validasyon ve kullanıcı deneyimi ayrışabilir; ortak iş akışına yönlendirme değerlendirilmeli.
16. **Plan hedefleri SMART alanlarını kapsamıyor.** Plan modeli/hedef editörü Specific, Measurable, Achievable, Relevant ve Time-bound alanlarını açıkça sağlamıyor. Hedefin ölçülebilir ilerlemesini destekleyecek alanlar netleştirilmeli.
17. **Silme etkileşimleri ve toplu seçim belirsiz.** Bazı plan ve değerlendirme silme eylemleri tek tıkla başlıyor. Filtre nedeniyle görünmeyen seçili kayıtların toplu silmeye dahil olabilmesi kullanıcı beklentisini aşabilir.
18. **Salt-okunur profil veri yolu belirsiz.** `useProfileData` `targetUser` alabiliyor; mevcut `App.tsx` çağrısında hedef kullanıcı aktarılmıyor. Bu görünümün gerçek çağrı yolu ve paylaşılmış görünümle ilişkisi doğrulanmalı.
19. **Testler ağırlıklı olarak yardımcı fonksiyonlara odaklı.** Erişim, ayar kaydetme/senkron, paylaşım, dışa aktarma, hesap silme ve riskli etkileşimler için hedefli regresyon testleri eksik.

## Uygulama ilkeleri ve kabul ölçütleri

- Öğrenci verisini varsayılan olarak özel tut; paylaşım ve dışa aktarmayı açık, en az yetki ilkesine göre tasarla.
- Firestore kurallarını istemci arayüzünden bağımsız bir güven sınırı olarak ele al; istemcide gizlenen buton tek başına yetkilendirme değildir.
- Paylaşım, dışa aktarma ve hesap silme akışlarında başarısızlık kullanıcıya açıkça bildirilmeli; başarı yalnızca kalıcılık doğrulandıktan sonra gösterilmeli.
- Ayarların her biri için **kaynak → kayıt → tüketici → görünür etki** zinciri belgelenmeli ve test edilmeli; tüketicisi olmayan tercih ya bağlanmalı ya kaldırılmalı.
- `isReadOnly` hem yazma arayüzlerini hem yazma handler'larını korumalı; kritik servis/Firestore kuralları da bunu desteklemeli.
- Güvenlik ve KVKK gereksinimleri belirsiz alanlarda varsayımla kapsam genişletme: hangi alanların dışa aktarılacağı/paylaşılacağı ürün kararı olarak açıkça tanımlanmalı.
- Bileşen veya helper kaldırılmadan önce statik arama ve çalışma zamanı/dinamik kullanım ihtimali kontrol edilmeli.
- Mevcut profil testlerine ek olarak hedefli regresyon testleri yazılmalı; her iş paketinde ilgili testler, ardından `npm run test:run`, `npx tsc --noEmit` ve `npm run lint` çalıştırılmalı.

## Geliştirme planı

### Faz 0 — Sözleşmeler ve mevcut davranışın sabitlenmesi

**Dosyalar:** `src/components/Profile/index.tsx`, `SettingsModule.tsx`, ayar hook ve bileşenleri, `useProfileData`, paylaşım hook'ları, `profileShareService.ts`, `profileUtils.ts`, `authService.ts`, `firestore.rules`, ilgili mevcut testler.

1. Profil ve paylaşım kayıtlarının gerçek Firestore şekillerini, kullanıcı/öğrenci sahipliğini, mevcut kural kapsamını ve her ana eylemin çağrı zincirini yazılı olarak haritala.
2. Ayar tercihleri için tüketici araması yap; her tercih için bugün çalışıyor / yalnızca saklanıyor / belirsiz sınıflandırması çıkar.
3. `isReadOnly`, hesap sahibi, paylaşımı oluşturan ve alıcı kavramlarının arayüz ve servis sözleşmelerini belirle.
4. Riskli akışlar için önce başarısız olan testler ekle: izinsiz erişim, kayıt hatası, modal durumu, görünmeyen toplu seçim ve dışa aktarma allowlist'i.

**Kabul:** Mevcut davranış testlerle görünür; paylaşım kayıt şeması ve yetki matrisi üzerinde kodlama sırasında yorum gerektirmeyen kararlar alınmış olur.

### Faz 1 — Firestore yetkilendirme ve notlar

**Dosyalar:** `firestore.rules`, varsa kural testleri/emülatör konfigürasyonu, `src/components/Profile/hooks/useFirestoreNotes.ts` (gerçek dosya konumu doğrulanmalı), profil kuralları testleri.

1. `shared_profile_content` için sahip, hedef alıcı ve diğer oturum açmış kullanıcı senaryolarını tanımla; tüm kullanıcıya açık koleksiyon erişimini kaldır.
2. Oluşturma/güncelleme/silmede `ownerId`, alıcı, içerik türü, izin seviyesi ve zorunlu alanları doğrula; kullanıcı sahipliğini istemciden gelen keyfi alanla kabul etme.
3. Paylaşım kaydının yalnızca gerekli metadata içermesini sağla; gizli çocuk verisinin koleksiyona kopyalanmasını engelle.
4. `profile_notes` yolu için gereken kuralları ekle veya kullanım/ürün amacı yoksa yazma özelliğini kaldır.
5. Firebase Emulator kuralları testleri ekle: sahibi izinli; yetkisiz üçüncü taraf reddedilir; alıcı yalnızca izin verilen işlemi yapar; sahte sahiplik ve bozuk alanlar reddedilir.

**Kabul:** Kural testleri izin matrisiyle tutarlı; oturum açmış olmak başka kullanıcının paylaşım kayıtlarını okumaya/yazmaya yetmiyor.

### Faz 2 — Salt-okunur görünüm ve paylaşım uçtan uca doğruluğu

**Dosyalar:** `src/components/Profile/index.tsx`, `modules/SettingsModule.tsx`, `modules/settings/*.tsx`, öğrenci/plan modülleri, `useProfileShare.ts`, `useSharedContentHub.ts`, `profileShareService.ts`, paylaşım modalı ve testleri.

1. `isReadOnly`'yi orkestratörden alt modüllere geçir; yazma kontrollerini UI'da kapat ve handler/servis katmanında da reddet.
2. `targetUser`'ın nerede ve nasıl verilmesi gerektiğini doğrula; alıcıya ait olmayan profil verisini açan yönlendirmeyi düzelt.
3. Paylaşılan içerik türlerinin (worksheet, assessment, diğer modül) desteklenen görüntüleme/düzenleme/kaldırma yetkilerini açık bir matrise dönüştür.
4. İzin uygulanmayan `edit` seçeneğini ya gerçek yetki denetimine bağla ya da kullanıcıya sunma. Desteklenmeyen içerik kaldırmayı başarı gibi göstermeden bildir.
5. Paylaşım kaydı hata verirse modalı başarı durumuna geçirme; yeniden deneme veya düzeltme imkânı bırak.
6. Paylaşım koleksiyonu için tek abonelik/veri kaynağı kur; yinelenen gerçek zamanlı listener'ı kaldır ve abonelik temizliğini test et.

**Kabul:** Salt-okunur rolde hiçbir veri değişikliği yapılamaz; alıcı doğru paylaşılan kaydı görür; hata durumunda başarılı paylaşım mesajı oluşmaz; her izin türü testi geçer.

### Faz 3 — Ayarların tek kaynağı, güvenilir kalıcılık ve etkin tercih

**Dosyalar:** `src/components/Profile/hooks/useProfileSettings.ts`, ayar alt bileşenleri, `SettingsModule.tsx`, `App.tsx`, `SettingsModal`, ilgili tercih tipleri ve testler.

1. Ayar state'inin sahipliğini tek seviyede merkezileştir; her alt bileşenin bağımsız hook örneği açmasını önle.
2. Sekme/kategori değişiminde kaydedilmemiş değişikliklerin korunması veya kullanıcıya açıkça kaydedilmemiş durum sunulması kararını uygula.
3. Debounce kaydını unmount/temizleme sırasında veri kaybettirmeyecek şekilde düzenle; gerekiyorsa flush, istek iptali veya açık kayıt göstergesi kullan.
4. Bildirim tercihlerinin `localStorage` mı hesap profili mi olacağına karar ver; seçilen kaynağı tüm UI ve oturumlar için tutarlı hale getir.
5. Her tercih için gerçek tüketici ekle ve uçtan uca etki testi yaz; tüketicisi olmayan `customUI` veya diğer state'i kaldır.
6. Tasarım & Tema ile genel `SettingsModal` kontrollerini tekil kaynak ve aynı seçeneklerle birleştir; `onOpenSettingsModal` bağlantısını ya kullan ya kaldır.

**Kabul:** Kaydedilen her ayar yeniden yüklemede korunur, ilgili işlevde etkisini gösterir ve ayar ekranları çelişkili değer sunmaz.

### Faz 4 — Dışa aktarma, PDF ve hesap silme güvenliği

**Dosyalar:** `src/components/Profile/utils/profileUtils.ts`, `modules/ReportsModule.tsx`, `components/AssessmentHistoryPanel.tsx`, `services/authService.ts`, veri tipleri, ilgili testler.

1. JSON dışa aktarma için açık alan allowlist'i tanımla; değerlendirme/çalışma/müfredat dizilerini alan bazında doğrula ve gereksiz tanımlayıcıları dahil etme.
2. Hassas çocuk verisinin dışa aktarımda yer alıp almayacağı ve hangi biçimde anonimleştirileceğini ürün/KVKK gereksinimine göre kararlaştır; bu kararı testlerde sabitle.
3. PDF'i ham `innerHTML` birleştirmek yerine güvenli DOM oluşturma veya uygun escape kullanan mevcut yardımcıyla üret; başlık, öğrenci alanı ve değerlendirme metninde HTML özel karakter testleri ekle.
4. PDF üretiminde KVKK gereği ad, tanı ve skorun aynı görünümde birlikte bulunmamasını doğrula.
5. Hesap silmeyi idempotent aşamalara ayır: silme isteğini doğrula, kullanıcıya sonucu bildir, ilişkili veriyi kapsamlı temizle, kısmi hatayı kaydet/yeniden dene, Auth hesabını güvenli sırada kapat. Firestore/Auth arasında atomiklik varmış gibi davranma.
6. Kısmi silme, tekrar deneme, yetkisiz silme ve başarı/hata bildirimi için test ekle.

**Kabul:** Dışa aktarılan JSON ve PDF yalnız onaylı alanları içerir; özel karakterler HTML olarak yorumlanmaz; hesap silme kısmi başarısızlıkta izlenebilir ve tekrar denenebilir.

### Faz 5 — Planlar, silme UX'i ve yinelenen işlevler

**Dosyalar:** plan modülü ve tipleri, `ReportsModule.tsx`, değerlendirme geçmişi bileşeni, `StudentsSettings`, `StudentsModule`, `OverviewModule`, `useProfileShare.ts`, profil testleri.

1. Plan hedefleri için SMART alan gereksinimlerini mevcut veri modeliyle karşılaştır; yalnız eksik ve kullanıcıya değer katan alanları ekle, eski planları geriye dönük güvenli biçimde oku.
2. Tekil ve toplu silmede onay, etkilenecek kayıt sayısı ve filtre dışında kalan kayıtların davranışını açık hale getir.
3. Öğrenci CRUD akışlarını ortaklaştır veya ortak servis/validasyon kullan; aynı yetki ve hata davranışını uygula.
4. `onSelectActivity`, `onOpenSettingsModal` ve `useProfileShare` içindeki kullanılmayan yardımcıları çağrı zinciri doğrulandıktan sonra bağla ya da kaldır.
5. Statik/dinamik kullanım ihtimali ve testler gözden geçirilmeden kod temizliği yapma; işlevsiz görünen dışa açık callback'leri kırmadan kaldır.

**Kabul:** Silme işlemleri yanlışlıkla tetiklenmez; toplu seçimin kapsamı kullanıcı için nettir; plan alanları eski kayıtları bozmaz; kullanılmayan bağlar ya çalışır ya da güvenle kaldırılmıştır.

### Faz 6 — Uçtan uca regresyon ve dokümantasyon

**Dosyalar:** `tests/profileModules.smoke.test.ts`, `tests/ProfileView.utils.test.ts`, yeni profil hook/servis/kural testleri, `.claude/MODULE_KNOWLEDGE.md` (profil alanını belgelemek için uygun bölüm doğrulanmalı).

1. Ana sekme ve yedi ayar kategorisi için render/yönlendirme testlerini tamamla.
2. Firestore emülatöründe izin, paylaşım ve not kurallarını; bileşen/hook testlerinde kayıt, salt-okunur, dışa aktarma ve başarısızlık davranışlarını kapsa.
3. Hesap silme ve PDF/JSON üretimi için kenar durum regresyonlarını çalıştır.
4. Profil mimarisini, ayarların tüketicilerini ve paylaşım sözleşmesini gerçek yapıya göre modül dokümantasyonuna ekle.
5. Son kontrolde `npm run test:run`, `npx tsc --noEmit`, `npm run lint` çalıştır; değişiklikten kaynaklı hataları düzeltmeden tamamlandı sayma.

**Kabul:** Profil için risk temelli testler geçer; dokümantasyon ve çalışan davranış aynı sözleşmeyi tarif eder; tüm üç doğrulama komutu sıfır çıkış koduyla tamamlanır.

## Bağımlılık sırası

Faz 0 kararları Faz 1–5'i başlatır. Faz 1'deki paylaşım erişim kuralları tamamlanmadan paylaşım akışı genişletilmemeli. Faz 2, Faz 1'de kararlaştırılan sahip/alıcı ve izin sözleşmesine dayanır. Faz 3 bağımsız yürütülebilir; Faz 4 dışa aktarma/KVKK kararına bağlıdır. Faz 5 veri modeli kararı gerektiren SMART değişikliğinde geriye uyumluluk tanımına bağlıdır. Faz 6, her fazla birlikte artımlı yürütülür ve son kabul kapısıdır.

## Doğrulama notu

Bağımlılıklar `npm ci --ignore-scripts` ile geri yüklendi. Profil testleri: **2 dosya, 18 test geçti** (`tests/profileModules.smoke.test.ts`, `tests/ProfileView.utils.test.ts`). `npx tsc --noEmit` başarılı; `npm run lint` başarılı, yalnız React sürümü ESLint ayarlarında belirtilmedi uyarısı verdi. Bu kontroller mevcut tabanı doğrular; bu belgede önerilen henüz uygulanmamış düzeltmelerin doğrulaması değildir. Kurulum sırasında `npm audit` 75 bağımlılık bulgusu bildirdi (7 düşük, 30 orta, 32 yüksek, 6 kritik); bunlar profil denetiminden ayrı bir bağımlılık güvenliği çalışmasında incelenmelidir.
