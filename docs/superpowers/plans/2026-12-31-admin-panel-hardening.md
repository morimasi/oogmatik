# Admin Paneli Derin Denetim ve Geliştirme Planı — 31 Aralık 2026

## Amaç
Yönetim paneli ve alt modüllerindeki hataları kapatmak, veri bütünlüğünü ve
yetki sınırlarını güçlendirmek, sahte/ölü içeriği kaldırmak.

## Bulgular ve Uygulama Maddeleri

1. **Kayıtlı sekme doğrulaması** — `AdminDashboard` içindeki `validTabs`
   listesinde `vision_approvals` yoktu; sayfa yenilenince bu sekme kayboluyordu.
   Sekme listesi `ADMIN_TABS` sabitine taşındı ve tek kaynaktan kullanılıyor.
2. **Kullanıcı profili inceleme ekranı** — "geliştirme aşamasında" yer tutucusu
   kaldırıldı; gerçek kullanıcı alanları gösteriliyor.
3. **AdminAnalytics sahte verisi** — temsilî trendler, sahte kullanıcı
   aktiviteleri, sabit %98 başarı oranı ve çalışmayan "Raporu İndir" butonu
   kaldırıldı. Ekran artık `useAdminStats` gerçek verisini kullanıyor ve JSON
   rapor indiriyor.
4. **adminService.getAdminMetrics** — sabit depolama/uptime/hata oranı gibi
   uydurma metrikler silindi. Günlük/haftalık üretim `saved_worksheets`
   kayıtlarından gerçek tarihe göre hesaplanıyor.
5. **AdminContentEngine** — "Bugün ~X dışa aktarım" ifadesi gerçek "Bugün X
   yeni çalışma" olarak düzeltildi.
6. **AdminActivityApproval** — sabit `admin-user` yerine oturumdaki yönetici
   kimliği kullanılıyor; oturum yoksa işlem reddediliyor.
7. **AdminUserManagement** — yöneticinin kendi rolünü/durumunu değiştirmesi ve
   kendini arşivlemesi engellendi.
8. **Firestore kuralları**
   - `users`: sahip yalnızca profil alanlarını güncelleyebilir; `role`, `status`,
     `email`, `createdAt` alanlarını kendisi değiştiremez (yetki yükseltme kapandı).
     Kayıt olan kullanıcı yalnızca yetkisiz rol ve bekleyen/aktif durum ile belge
     oluşturabilir.
   - `saved_worksheets`: yönetici tüm kayıtları okuyabilir (analitik ve öğretmen
     detayı için gerekli).
   - `activity_stats`: tüm oturum açmış kullanıcılar okuyabilir, öğretmen/yönetici
     yazabilir (üretim sayaçları artık gerçekten kaydediliyor).
9. **Ölü modül temizliği** — hiçbir yerden import edilmeyen
   `src/components/Admin/AdminCommunication.tsx`,
   `src/components/Admin/AdvancedRBACPanel.tsx`,
   `src/components/Admin/ActivityManagerPanel.tsx` silindi. İlk dosya sahte
   rapor listesi içeriyordu, diğer ikisi aktif panelin eski kopyalarıydı.
10. **Testler** — kural davranış testleri (yetki yükseltme, admin okuma,
    activity_stats) ve AdminAnalytics gerçek veri testi eklendi.

## Doğrulama
- `npx tsc --noEmit`, `npx eslint src api`, `npm run typecheck:tests`
- `npm run test:run`
- `npm run test:rules` (Firestore emülatörü)
- `npm run build`
