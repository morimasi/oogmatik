# BDMIND — Uygulama Modül ve İşlev Referansı

> **Tüm Ajanlar İçin Zorunlu Referans Belgesi**
> Bu belge, bdmind platformundaki tüm modüllerin, işlevlerin ve bileşenlerin kapsamlı açıklamasını içerir.
> Her ajan geliştirme yapmadan önce ilgili modülü buradan öğrenmeli ve bağlamı anlamalıdır.

**Son Güncelleme**: 2026-12-31
**Kapsam**: Tüm uygulama modülleri, API'ler, servisler ve UI bileşenleri

---

## 📑 İçindekiler

1. [Stüdyo Modülleri](#stüdyo-modülleri)
2. [Admin Modülleri](#admin-modülleri)
3. [Öğrenci Yönetim Modülleri](#öğrenci-yönetim-modülleri)
4. [Değerlendirme Modülleri](#değerlendirme-modülleri)
5. [Çalışma Kâğıdı Modülleri](#çalışma-kâğıdı-modülleri)
6. [Türkçe Dil Modülleri](#türkçe-dil-modülleri)
7. [AI Generatör Servisleri](#ai-generatör-servisleri)
8. [Backend API Modülleri](#backend-api-modülleri)
9. [State Management](#state-management)
10. [Utility Servisleri](#utility-servisleri)
11. [İnfografik Stüdyosu v3](#infografik-stüdyosu-v3)
12. [Phase 4: Generative Engine (Otonom)](#phase-4-generative-engine)
13. [Profesyonel Mesajlaşma Modülü](#mesajlaşma-modülü)
14. [Grafik ve Vektörel Görsel Motoru (GraphicRenderer & Görsel Mimari)](#grafik-ve-vektörel-görsel-motoru)
15. [PDF, Baskı ve Çıktı Motoru (PDFGenerator, jsPDF, @react-pdf & A4 Mimarisi)](#pdf-baskı-ve-çıktı-motoru)

---

## 1. Stüdyo Modülleri {#stüdyo-modülleri}

### 1.1 MathStudio — Matematik Stüdyosu

**Dosya Konumu**: `components/MathStudio/`

**Amaç**: Disleksi ve diskalkuli olan öğrenciler için görsel destekli, adım adım matematik aktiviteleri oluşturma.

**Ana Bileşen**: `MathStudio.tsx`

**Alt Modüller**:
- `constants.ts` — Matematik sabitleri, operasyon tipleri, zorluk seviyeleri
- `utils.ts` — Matematik yardımcı fonksiyonlar (örn: rastgele sayı üretimi)
- `hooks/` — Custom React hook'ları
- `panels/` — Kontrol paneli bileşenleri
- `components/` — Alt bileşenler

**İşlevler**:
1. **Problem Türü Seçimi**: Toplama, çıkarma, çarpma, bölme, kesirler, ondalıklar
2. **Görsel Destek**: CRA (Concrete-Representational-Abstract) basamakları
3. **Diskalkuli Scaffold**: Sayı çizgisi, renkli bloklarla temsil
4. **Zorluk Kalibrasyonu**: AgeGroup ve difficulty parametrelerine göre dinamik
5. **Adım Adım Çözüm**: Her problem için aşamalı ipucu sistemi

**Pedagojik Özellikler**:
- ZPD uyumlu zorluk artışı
- Multisensory öğrenme: görsel + sayısal + manipulatif
- Başarı odaklı: ilk problemler kolay, kademeli zorluk artışı

**AI Entegrasyonu**: `services/generators/mathStudio.ts` ile entegre

**Özel Eğitim Uzmanı Notu**: Her problem türü için diskalkuli-spesifik scaffold tanımlı. Görsel destek seviyesi ayarlanabilir.

---

### 1.2 ReadingStudio — Okuma Anlama Stüdyosu

**Dosya Konumu**: `components/ReadingStudio/`

**Amaç**: Disleksili öğrenciler için okuduğunu anlama, çıkarım yapma ve kelime dağarcığı geliştirme aktiviteleri.

**Ana Bileşen**: `ReadingStudio.tsx`

**Alt Modüller**:
- `ReadingStudioContentRenderer.tsx` — Aktivite render motoru
- `Editor/` — Metin editörü bileşenleri

**İşlevler**:
1. **Metin Seçimi/Üretimi**: Yaş grubuna uygun metinler (Flesch-Kincaid uyumlu)
2. **5W1H Soruları**: Kim, ne, nerede, ne zaman, neden, nasıl
3. **Çıkarım Soruları**: Metinde açık yazılmayan bilgileri bulma
4. **Kelime Dağarcığı**: Bağlamdan kelime anlamı çıkarma
5. **Disleksi Desteği**: Lexend font, geniş satır aralığı (1.8+), renkli hece vurgulama

**Aktivite Türleri**:
- **Okuma Anlama**: Metin + soru seti
- **Kelime Öğrenimi**: Hedef kelime + cümle içinde kullanım
- **Çıkarım Geliştirme**: İma-çıkarım eşleştirme
- **Özet Çıkarma**: Ana fikir bulma

**AI Entegrasyonu**: `services/generators/readingStudio.ts` ve `services/generators/readingComprehension.ts`

**Özel Öğrenme Uzmanı Notu**: Tüm metinler disleksi tasarım standartlarına uygun. Fonolojik farkındalık aktiviteleri entegre.

---

### 1.3 CreativeStudio — Yaratıcı Yazarlık Stüdyosu

**Dosya Konumu**: `components/CreativeStudio/`

**Amaç**: Sözel ifade, yaratıcı yazma ve hikaye oluşturma becerileri geliştirme.

**Ana Bileşen**: `index.tsx`

**Alt Modüller**:
- `ControlPane.tsx` — Kontrol paneli (aktivite türü, zorluk, sayı seçimi)
- `EditorPane.tsx` — Editör paneli (aktivite düzenleme)
- `LibraryPane.tsx` — Aktivite kütüphanesi (önceki çalışmalar)
- `components/` — Alt bileşenler

**İşlevler**:
1. **Hikaye Başlatıcıları**: Öğrenciyi yaratıcı yazmaya başlatacak promptlar
2. **Kelime Bankası**: Hedef kelime listeleri ile yaratıcı cümle kurma
3. **Diyalog Yazma**: Karakter konuşmaları ile anlatım geliştirme
4. **Betimleme Egzersizleri**: Duyusal detaylarla betimlemeler
5. **Yapılandırılmış Yazma**: Başlangıç-Gelişme-Sonuç scaffold'u

**LearningDisabilityProfile Uyumu**:
- `dyslexia`: Kısa cümleler, basit sözcük dağarcığı, görsel ipuçları
- `adhd`: Kısa aralıklarla tamamlanabilir görevler, net yönergeler
- `mixed`: Her iki profil için uyarlanmış görevler

**AI Entegrasyonu**: `services/generators/creativeStudio.ts`

**Özel Öğrenme Uzmanı Notu**: Her aktivite öğrencinin yaratıcılığını tetiklemek için tasarlanmış. Düşük bilişsel yük, yüksek motivasyon prensibi.

---

### 1.4 A4Editor — Sürükle-Bırak A4 Düzenleyici

**Dosya Konumu**: `components/A4Editor/`

**Amaç**: Öğretmenlerin kendi özel çalışma kâğıtlarını sıfırdan tasarlayabilmesi için sürükle-bırak editör.

**Ana Bileşen**: `A4EditorPanel.tsx`

**Alt Modüller**:
- `ComponentLibrary.tsx` — Bileşen kütüphanesi + 5 hazır sayfa şablonu + kişisel blok kütüphanesi (blok desteklemeyen legacy şablonlarda kapalı)
- `LayersPanel.tsx` — Katman listesi: seçim, sıralama, gizle/kilitle/çoğalt/sil
- `ContentPanel.tsx` — Türe özel içerik formları + JSON yedek editör + öğretmen katmanı (cevap anahtarı, inceleme yorumu)
- `StylePanel.tsx` — Tipografi, aralık, kutu, renk, hızlı stil ön ayarları
- `PagePanel.tsx` — A4 yönü, kenar boşluğu, kolon, tipografi, baskı, nüsha/kağıt ekonomisi, görüntüleme yardımcıları
- `InsightsPanel.tsx` — Üretim denetimi (WCAG/disleksi), taşma-bölünme, cevap anahtarı, sürümler, yorumlar, dışa aktarma, performans
- `CommandPalette.tsx` — Ctrl+K komut paleti (bileşen, şablon, sekme, çıktı komutları)
- `controls.tsx` — Tema token'lı ortak panel kontrolleri
- `services/a4StudioService.ts` — Denetim, cevap anahtarı türetme, şablonlar, metin bölme, Word/HTML çıktısı (saf)
- `services/a4DraftService.ts` — Adlandırılmış sürümler + kişisel blok kütüphanesi (localStorage, JSON içe/dışa aktarma)

**İşlevler**:
1. **Blok Düzenleme**: Akış (flow) düzeninde blok ekleme, sıralama (dnd-kit, kalıcı), çoğaltma, silme
2. **Bileşen Bazlı Stil**: Punto, ağırlık, italik, süsleme (altı/üstü çizili), harf biçimi (BÜYÜK/küçük/başlık), hizalama, satır/harf/paragraf aralığı, iç-dış boşluk, kenarlık, köşe, arka plan, yazı rengi, saydamlık
3. **Katman Yönetimi**: Gizleme (baskıda da gizli), kilitleme, çoklu seçim (Ctrl/Shift), stil kopyala-yapıştır
4. **Sayfa Ayarları**: A4 dikey/yatay, kenar boşluğu (mm), kolon sayısı, içerik ölçeği, Lexend punto ölçeği, kağıt dokusu, alt bilgi
5. **Düzenleme Konforu**: Geri al/yinele (40 adım), otomatik taslak (localStorage), Ctrl+Z/S/D/A/Esc/Del, cetvel, ızgara, güvenli baskı alanı, baskı önizleme modu
6. **Export**: PDF, PNG, panoya kopyalama, V2 yazdırma (mevcut printService), vektörel PDF (tarayıcı baskı motoru), Word (.doc), seçili blokları panoya kopyalama
7. **Satır İçi Düzenleme**: Sayfadaki metne çift tıkla → yerinde textarea; Ctrl+Enter uygula, Esc vazgeç (store: `editingBlockId`). Metin taşımayan bileşenlerde çift tıklama denetçiyi açar.
7.1. **Sayfadan Tıkla-Düzenle**: Tasarımcı kapalıyken bile sayfadaki herhangi bir bileşene tıklamak `openBlockInspector(id)` ile paneli açar, bileşeni seçer ve İçerik araçlarını öne getirir. Kimliksiz üretilmiş bloklara kimlik, veri değişiminde bir kez ve geçmişi kirletmeden (`adoptBlockIds`) verilir; böylece ilk tıklama da çalışır.
8. **Üretim Denetimi**: Punto < 14, satır yüksekliği < 1.4, WCAG kontrast < 4.5, alt metinsiz görsel, uzun paragraf, eksik cevap; her bulgu tek tık düzeltme önerir (`auditWorksheet`)
9. **Cevap Anahtarı**: `off | overlay | appendix`; overlay yalnız düzenlemede rozet, appendix öğretmen nüshasında ayrı A4 sayfası (öğrenci çıktısına girmez)
10. **Taşma/Bölünme Tanısı**: Renderer `ResizeObserver`/`offsetHeight` ile gerçek yükseklik ölçer, `diagnostics` store'una yazar; bölünen bloklar tüm parçalarıyla vurgulanır
11. **Kağıt Ekonomisi**: N-up (yaprak başına 2 sayfa, print CSS `zoom`), kesme çizgileri, güvenli kenar boşluğu (mm) uyarısı
12. **Sürümler**: Etkinlik başına 20 adlandırılmış anlık görüntü, geri yükleme, JSON dışa/içe aktarma (cihazlar arası taşıma); bulut kopyası arşive kaydetme ile
13. **İnceleme Yorumları**: Blok bazlı `reviewComment` / `reviewResolved`; denetim panelinde açık yorum listesi ve "çözüldü" akışı
14. **Performans Bütçesi**: Geçmiş 40 adımla sınırlı, ayrıca 4 MB bayt bütçesi aşılırsa en eski anlık görüntü düşer (`HISTORY_BYTE_BUDGET`)
15. **Tablet/Dokunmatik**: `max-lg` alt sayfa (bottom sheet) paneli, 28 px dokunma hedefleri, araç çubuğu her zaman görünür
16. **Evrensel Blok Dönüşümü**: Blok üretmeyen (legacy/domain) etkinliklerde `materializeWorksheetBlocks` sayfa başlığı, yönergesi ve içerik öğelerini (`items`, `questions`, `puzzles`, `rows`, `pairs`, `cells`...) düzenlenebilir bloklara çevirir. Ham alanlar korunur; böylece katman/stil/denetim/cevap anahtarı araçları **her etkinlikte** çalışır. Panelde Ekle/Katman/Stil/Sayfa/Denetim sekmelerinden ve komut paletinden tetiklenebilir.
17. **Bileşen Bazlı Derin Araçlar**: Tablo hücreleri tek tek düzenlenir (satır/sütun ekle-sil, başlık, zebra, başlık dolgusu, hücre hizalaması/puntosu, kenarlık rengi, tablo altı notu). Görselde kaynak (URL/base64/SVG), üretim ipucu, alternatif metin, alt yazı, sığdırma, hizalama, yükseklik, köşe, kenarlık ve genişlik ayarları vardır. Sembolde hazır şekil ön ayarları, SVG yolu, dolgu/çizgi, çizgi kalınlığı, boyut ve renk; gridde hücre hücre metin, hücre biçimi, aralık ve renkler düzenlenir. `dual_column` bloğunda her kolon ayrı düzenlenir (başlık, liste/ızgara tipi, satır satır öğe veya hücreler, sütun sayısı, ara boşluk, numaralandırma 1-2-3/A-B-C/yok, kesikli-düz-yok ayırıcı, hizalama; liste↔ızgara geçişi içeriği dönüştürerek korur). `neuro_marker` bloğunda nöro teknik (takip/sıçrama/odak), konum (sol/orta/sağ), nokta sayısı (3-9) ve öğrenci etiketi düzenlenir. Tüm alanlar `BlockRenderer` tarafından baskıya ve ekrana aynı anda uygulanır; `dual_column` daha önce render edilmediği için "Bilinmeyen Blok" kutusuna düşüyordu, artık iki kolon + ızgara olarak basılır ve `UnifiedContentRenderer` yükseklik ağırlığı hesaplanır. Böylece 15 blok tipinin tamamı hem render hem derin editör kapsamındadır.
18. **Blok Katmanı Tek Doğruluk Kaynağı**: Üreticiler blokları `layoutArchitecture.blocks` altında tutar; `UnifiedContentRenderer` önce bu katmanı okur (kök `blocks` yalnızca eski şemalar için yedektir). Tasarımcı düzenlemeleri bu katmana yazıldığı için sayfaya anında yansır. Blok kimlikleri panel açılışında `adoptBlockIds()` ile verilir (geçmişi kirletmeden); tek sayfa **nesnesi** döndüren jeneratörler de tek sayfa olarak normalize edilir.
19. **Tıkla → Düzenle Köprüsü ve Araç Kapsamı**: Sayfadaki blok tıklaması `openBlockInspector` ile paneli yan tarafta açar (İçerik sekmesi, en üstten başlar). Özel şablonlu (legacy) sayfalarda `A4PageShell` tıklaması da tasarımcıyı içerik araçlarıyla açar; böylece kullanıcı paneli aramaz. `ComponentLibrary` 15 bileşen türünün tamamını 5 grupta sunar (`svg_shape`, `image`, `match_columns`, `categorical_sorting`, `dual_column`, `footer_validation`, `neuro_marker` önceden kütüphanede yoktu). Tablo araçları gerçekten etki eder: hücre puntosu/dolgu, başlık dolgu rengi, zebra rengi ve blok stili (punto/ağırlık/eğik/satır yüksekliği) hücrelere satır içi uygulanır; hücrelerdeki `text-xs`/`font-black` sınıfları artık aracı ezmez. Mantık kartı `detail` metnini, doğrulama şeridi özel `title` + `options` alanlarını basar; nöro işaret `dotCount` odak modunda da geçerlidir. Gruplamada öğe düzenlemesi `category` atfını korur (önceki form cevap verisini siliyordu). Kütüphane/stil/tablo/şekil araçlarının tamamı `tests/a4BlockTools.test.tsx` ile render karşılığı üzerinden doğrulanır.
20. **Tipografi & Hizalama Motoru (ölü araç yok)**: Paneldeki punto/ağırlık/eğik/süsleme/harf biçimi/renk araçları yalnızca üst düzey metin bloklarına değil, **liste ve ızgara öğelerine** de uygulanır. `match_columns`, `categorical_sorting`, `dual_column` ve `visual_clue_card` öğeleri kendi Tailwind sınıflarında punto/rengi sabitlediği için `BlockRenderer.itemTypography()` bu değerleri **satır içi** yazar; böylece `text-xs`/`text-zinc-800` gibi sınıflar aracı ezmez. `footer_validation` başlığı ve açıklaması da blok tipografisini (punto, ağırlık, harf biçimi, renk) izler; koyu zemin üzerinde seçilen renk geçerlidir. Hizalama artık ayrı bir bölümdedir: yalnızca metin bloklarında görünmez, `image` ve `svg_shape` gibi metinsiz bloklarda da çalışır (görsel `content.align` yoksa `style.textAlign`'i, sembol kutusu `justify-start/center/end` sınıfını kullanır) — önceki sürümde bu araç görsel/sembolde hiç görünmüyordu. Doğrulama: `tests/a4BlockTools.test.tsx` (eşleştirme/iki kolon/gruplama tipografisi, görsel-sembol hizalaması) → 23 test.
21. **Özel Şablon (Legacy) Tıkla → Bileşen Eşleme Köprüsü**: Etkinliklerin çoğu kendi React şablonuyla (kelime avı, labirent, kod okuma...) çizilir ve bu sayfalarda `layoutArchitecture` yoktur; önce "dönüştür" adımı gerekiyordu ve dönüşüm şablonu görsel olarak değiştiriyordu. Artık `services/a4LegacyBridge.ts` sayfanın ham alanlarından (`title`, `instruction`, `items`, `questions`, `puzzles`, `rows`, `cells`...) **kaynağını bilen** ayna bloklar üretir (`legacySource: {field, index}`) ve `layoutArchitecture.legacyMirror = true` ile işaretler. `SheetRenderer` bu işareti görünce şablonu çizmeye devam eder (modern blok katmanına geçmez), yani şablon bozulmaz. `A4PageShell` tıklaması `openLegacyInspector(pageData, text)` çağırır: tıklanan öğenin metni en yakın bileşene eşlenir (tam eşleşme > başlangıç > içerme, daha uzun aday tercih edilir), panel İçerik sekmesiyle açılır ve bileşen seçilir. Panel düzenlemeleri `applyMutation` içinde `syncLegacyMirror(next, previous)` ile **ham alanlara** yazılır: metin/şablon alanları güncellenir (diğer öğe alanları korunur), panelde silinen bileşen ham listeden çıkar ve indeksler kaydırılır, sıralama ham listeye kayıpsız permütasyon olarak yansır, çoğaltma ham içerikte gerçek kopya oluşturur. Tümü tek mutasyondur; Ctrl+Z katman kurulumunu ve düzenlemeyi birlikte geri alır. `paginationService` ayna katmanı kopyalara taşımaz (yalnızca tasarımcı verisidir), böylece bölünmüş legacy sayfalarda tıklama doğru ham sayfaya çözülür. Sayfa düzeyi alanlar (başlık/yönerge) ve liste öğeleri şablon çizdiği için gizle/kilitle ve blok stili bu bileşenlerde **gösterilmez**; panel onları şablon bileşeni olarak etiketleyip İçerik/Sayfa sekmelerine yönlendirir (ölü araç yok). Doğrulama: `tests/a4LegacyBridge.test.ts` (12 test: eşleme, geri yazma, silme+indeks kaydırma, sıralama, çoğaltma, sayfalama, geri alma).

22. **Her Kategoride Katman + Tek Tıkla Araçlar**: A4 Tasarımcısı açıldığında sayfada blok katmanı yoksa `attachLegacyMirrorLayers` şablonu koruyan ayna katmanı **otomatik** kurar; Katman/İçerik/Stil/Denetim sekmeleri ilk açılışta dolu gelir (`attachLegacyLayers` mağaza eylemi, tek geri alınabilir mutasyon). `A4PageShell` artık tasarımcı AÇIKKEN de sayfadaki öğeye tıklamayı yutar: tıklanan metin en yakın bileşene eşlenir; metni olmayan öğelerde (sayı/ikon) liste sırası (`ordinal`) yedeği seçim yapar, böylece her öğe tıklanabilir. `setSelectedBlockId` her zaman İçerik sekmesini öne getirir (Sayfa/Denetim sekmesindeyken de). `ContentArea.isModernArchitecture` ayna katmanı modern saymaz, normal sayfalama korunur. Denetim, ayna katman bileşenlerinde (şablon çizdiği için) etkisiz punto/kontrast düzeltmesi önermez. `LETTER_CONNECT` ve `HARF_BAGLAMA` sayfaları da A4 kabuğuna alındı (kendi 210mm çerçeveleri kaldırıldı) — bu iki kategoride de tıklama/katman çalışır. Doğrulama: `tests/a4EveryCategoryLayers.test.ts` (6 test) + 1405 testlik tam paket ve `npm run build`.

**Use Cases**:
- BEP hedeflerine özel çalışma kâğıdı tasarlama
- Öğrenci profiline göre özelleştirilmiş aktiviteler
- Görsel ağırlıklı materyaller (low-text aktiviteler)

**State Management**: `store/useA4EditorStore.ts`

**Yazılım Mühendisi Notu**: `@dnd-kit` ile A4 akışı içinde sıralama yapılır; serbest x/y konumlandırma, döndürme ve z-index baskı bütünlüğü nedeniyle bilinçli olarak desteklenmez. Panel ve araç çubuğu aynı Zustand store'u (`useA4EditorStore`) ve `services/a4EditorService.ts` içindeki immutable mutasyonları kullanır; `ContentArea` bir veri köprüsü (`registerBridge`) kaydeder.

---

### 1.4.1 Hibrit Belge & Vektör Stüdyosu

**Dosya Konumu**: `components/hybrid-editor/` · **Sayfa**: `pages/HybridEditorPage.tsx` · **Görünüm**: `hybrid-studio`

**Amaç**: Word benzeri akan A4 belge, Fabric.js vektör/FreeHand katmanı ve sınırsız tahtayı tek belge şemasında birleştiren üretim editörü. Serbest yerleşimli çalışma kâğıtları, zihin haritaları ve el çizimi destekli materyaller için kullanılır.

**Alt Modüller**:
- `HybridEditor.tsx` — Kapsayıcı: mod geçişi, sayfa yönetimi, taslak/otomatik kayıt köprüsü, PDF/PNG/DOCX/JSON çıktıları, klavye kısayolları, `HybridEditorExample`
- `components/TopToolbar.tsx` — Mod, sayfa, zoom, Word biçimlendirme, tablo işlemleri, vektör araçları, görsel ekleme, dışa aktarma menüsü
- `components/RichTextBlock.tsx` — Tiptap akış metni (başlık, tablo, görsel, hizalama, renk, listeler)
- `components/VectorCanvas.tsx` — Fabric v6 tuvali: kalem (opaklık destekli), fosforlu vurgu, lazer işaretçi, tüm geometrik/akış şekilleri (dikdörtgen, elips, üçgen, eşkenar dörtgen, paralelkenar, altıgen, silindir, bulut, yıldız, çizgi, tek/çift ok), çift tıklanabilir yapışkan not, metin kutuları, görsel/SVG, akıllı hizalama, pan/zoom, `hxId`/`hxKind` kalıcı serileştirme, imperatif katman API'si
- `components/LayersAndPropertiesPanel.tsx` — Katman ağacı (kilit/görünürlük satır bazlı ID kontrollü) + X/Y/W/H/açı/opaklık/dolgu/çizgi/punto/görsel kontrast & baskı filtresi denetimi
- `components/WhiteboardMinimap.tsx` — Sınırsız tahta canlı mini haritası (görünüm çerçevesi + tıklama/sürükleme ile konuma atlama)
- `components/modals/` — `MathFormulaModal` (KaTeX + `katex.min.css` + 3× PNG/SVG ekleme), `ChartDiagramModal` (33 tip HD matematik/veri grafiği + canlı veri düzenleyici), `AIVectorModal` (Gemini SVG + `data.text` ayrıştırma), `QRCodeModal` (ISO/IEC 18004 Reed-Solomon taranabilir saf SVG QR)
- `hooks/useEditorHistory.ts` — 50 adımlık birleşik undo/redo ve kısayol kancaları
- `hooks/useHybridCollaboration.ts` — gerçek zamanlı oda kancası: 450 ms belge debounce, 120 ms imleç bütçesi, uzak değişikliği erteleme/uygulama kararı
- `collaboration/collabModel.ts` — oda kodu, katılımcı/imleç ayrıştırma, ortak belge birleştirme (`mergeRemoteDocument`) ve `shouldApplyRemote` kararı (saf, test edilebilir)
- `components/CollaborationBar.tsx` — oda kodu, bağlantı durumu, katılımcı avatarları, davet/ayrıl düğmeleri
- `components/LiveCursorsOverlay.tsx` — canlı imleçler ve uzak seçim çerçeveleri (React overlay, tuvale nesne eklemez)
- `types/editor.types.ts` — `HybridDocumentSchema`, A4/tahta sabitleri, fabrikalar, `VectorCanvasHandle`
- `utils/exportEngine.ts` — 300 DPI PDF (`PRINT_CAPTURE_MULTIPLIER`), PNG, `.docx`, JSON içe/dışa aktarma
- `services/hybridEditorCollabService.ts` — Firestore oda taşıması (`hybrid_rooms/{roomId}` + `presence/{clientId}`), 15 sn kalp atışı, ayrılırken durum temizliği

**İşlevler**:
1. **Üç Yüzey**: A4 belge (794×1123, çok sayfa, kenar boşluğu) + sayfa üstü vektör katmanı; sınırsız tahta (Space+sürükle pan, Ctrl+tekerlek %25–400); her ikisinde FreeHand ve katman paneli
2. **Word Araçları**: H1–H3, Lexend varsayılan yazı tipi/punto, kalın-italik-altı/üstü çizili, metin ve vurgu rengi, 4 hizalama, listeler, dinamik tablo satır/sütun, görsel
3. **Vektör Araçları**: Kalem (renk/kalınlık/opaklık), dikdörtgen/elips/üçgen/yıldız/çizgi/tek-çift ok, sürüklenebilir metin kutuları, yapışkan not, görsel; merkez ve nesne kenarlarına mıknatıslı kılavuzlar
4. **Katman Yönetimi**: Gizle/kilitle, öne/ileri/geri/arkaya, grup/çöz, çoğalt, sil, koordinat-boyut-döndürme-stil düzenleme
5. **Geçmiş**: Tek `HybridDocumentSchema` anlık görüntü yığını; `Ctrl+Z/Y`, `Ctrl+D`, `Delete`, `Esc`, ok tuşlarıyla 1 px / Shift+10 px kaydırma
6. **Çıktı**: 300 DPI çok sayfalı PDF, yüksek çözünürlüklü PNG, metin+tablo+görsel içeren gerçek `.docx`, birleşik JSON içe/dışa aktarma
7. **Taslak**: `services/hybridEditorDraftService.ts` — kullanıcı bazlı localStorage yuvası, 900 ms debounce, 4 MB boyut ve kota koruması, açılışta geri yükleme, "Taslağı sil"
8. **Gerçek Zamanlı Ortak Çalışma**: Sayfa başlığından oda açılır/katılınır (`#ortak=KOD` bağlantısı). Oda belgesi Firestore `hybrid_rooms/{roomId}` üzerinden canlı senkronlanır; katılımcı imleci, seçimi ve etkin sayfası `presence/{clientId}` altında tutulur. Editörde canlı imleçler ve uzak seçim çerçeveleri görünür. Yerel düzenleme sırasında uzak değişiklik 600 ms ertelenir (sürükleme/yazma kesilmez), uzak belge uygulanırken mod ve etkin sayfa yerelde korunur. Bağlantı kurulamazsa düzenleme yerel olarak sürer ve şeritte "Bağlantı yok" görünür.

**Erişim**: RBAC `hybrid-studio` modülü (Yaratıcı Atölye Stüdyoları); öğretmen/admin varsayılan olarak yetkili, `ProtectedRoute` ile korunur. Ortak çalışma odaları Firestore kurallarında yalnızca kimliği doğrulanmış kullanıcılara açıktır; katılımcı durumu yalnızca kendi `userId` adına yazılabilir (`firestore.rules` → `hybrid_rooms`).

**Kabuk Entegrasyonu**: Stüdyo tam ekran görünümlerden biridir. `App.tsx`'te stüdyo paneli `absolute inset-0` ile içerik sütununa yerleşir; bu nedenle içerik sütunu `relative` olmak zorundadır (yoksa panel sol menünün üzerine biner). `hybrid-studio` ayrıca sidebar genişliğini 0'a indiren tam ekran görünüm listesinde yer alır. Keşif noktaları: Sidebar → `STUDIO_GROUPS` (`constants/studios.ts`, Yaratıcı Atölye), AppHeader hızlı erişim şeridi (sky `fa-object-group`, `canAccess('hybrid-studio')` ile korunur), RBAC `hybrid-studio` (Yaratıcı Atölye Stüdyoları), `VIEWS.HYBRID_STUDIO` ve `View` birleşimi. Yeni bir tam ekran stüdyo eklenirken bu üç liste (sidebar genişliği, overlay listesi, RBAC kategorisi) birlikte güncellenmelidir.

**Test**: `tests/hybridStudioWiring.test.ts` — stüdyo kaydı, görünüm kaydı, RBAC etiketi/kategorisi ve öğretmen-yönetici varsayılan erişimi. `tests/hybridEditor.test.ts` — belge fabrikaları, taslak yazma/okuma/temizleme, kullanıcı izolasyonu, boyut sınırı, bozuk kayıt ve depolama yokluğu. `tests/hybridCollaboration.test.ts` — oda kodu normalleştirme/üretme, bağlantı ayrıştırma, katılımcı durumu doğrulama, bayat katılımcı eleme, uzak değişiklik kararı ve belge birleştirme.

**Yazılım Mühendisi Notu**: Metin akışı ile vektör katmanı aynı sayfada üst üste durur; "Metin / Çizim" düğmesi tıklama hedefini belirler. Vektör katmanı yalnızca çizim modunda işaretçi alır, böylece akan metin düzenlenebilir kalır. Dışa aktarma etkin sayfanın DOM düğümünden yapılır; ekrandaki zoom baskı kalitesini etkilemez.

Ortak çalışma bilinçli olarak "son yazan kazanır" (whole-document LWW) modeliyle çalışır: aynı anda iki kişi aynı sayfayı düzenlerse son yayın geçerlidir, ancak kendi yazımızın yankısı `clientId` ile ayıklandığı için yayın döngüsü oluşmaz. Uzak belge geri alma yığınına yazılmaz (`history.replace`), böylece Ctrl+Z yalnızca yerel çalışmayı geri alır. Belge JSON'u 700 KB'ı aşarsa (gömülü görseller) oda yayını durur ve şeritte uyarı görünür; imleç/katılımcı bilgisi ayrı küçük belgelerde olduğu için çalışmaya devam eder. Canlı imleç katmanı React overlay'dir; Fabric tuvaline nesne eklemediği için PDF/PNG çıktısı ve katman listesi etkilenmez.

---

### 1.4.2 Gömülü Hibrit Düzenleme Modu — Global Etkinlik ↔ Stüdyo Köprüsü

**Dosya Konumu**: `services/hybridStudio/` · **Bileşen**: `components/hybrid-editor/HybridStudioEmbed.tsx` · **Store**: `store/useHybridStudioStore.ts`

**Amaç**: AI/offline jeneratörle üretilen her çalışma kâğıdını, statik çıktı yerine Hibrit Belge & Vektör Stüdyosu içinde **canlı düzenlenebilir** hale getirmek. Sol taraftaki etkinlik ayarları paneli (`GeneratorView`) açık kalır; ayar/veri değiştiğinde yalnız jeneratör katmanı tazelenir.

**Alt Modüller**:
- `layout.ts` — A4 (794×1123, marj 64/56) akış motoru `PageFlow`: otomatik sayfa bölme, metin sarma, `createTextSpec/RectSpec/LineSpec/CircleSpec/ImageSpec`, disleksi paleti
- `normalizeWorksheet.ts` — 61+ etkinlik şekli + 15 modern blok tipi → ortak `NormalizedSheet` (başlık, yönerge, paragraf, madde, ızgara, tablo, grafik, kes-yapıştır parçaları, SVG/görsel, pedagogicalNote). `answer/correctAnswer/solution` **okunmaz**
- `strategyRegistry.ts` — veri odaklı strateji seçimi: `tracing` → `math-visual` → `svg` → `grid` → `cards` → `text` → `cards` (asla boş sayfa)
- `vectorAssetRegistry.ts` — Lexend TTF (opentype.js) + Phosphor ikon senkron önbelleği; `preloadVectorAssets()` açılışta yükler, font yoksa tracing güvenli fallback'e düşer
- `strategies/buildSketchPrimitives.ts` — roughjs el çizimi çerçeve/ayırıcı; lokal (0,0) orijin, `strokeUniform: true`, deterministik `seed`
- `strategies/buildTracingLayer.ts` — opentype.js + Lexend ile 4 çizgili kılavuz üzerinde gerçek glif yolu; font yoksa soluk `Textbox` + kesikli taban
- `strategies/buildMathVisuals.ts` — kesir, simetri, örüntü, açı, çubuk model ve normalize edilmiş görsel matris için düzenlenebilir Fabric nesneleri
- `strategies/buildMathCharts.ts` — aktif SVG stratejisinde sütun grafiklerini ayrı Fabric nesnelerine çizer; yinelenen etiketleri, sıfır/negatif değerleri ve geçersiz verileri ele alır
- `specs/buildCutoutSpecs.ts` — normalize edilen açık `cutouts` girdisini kesikli çerçeveli düzenlenebilir parçalar olarak paketler; sığmayan parçalar aktarım notlarında görünür
- `strategies/buildSvgLayer.ts` — ayrıca DiceBear avatar (`createAvatarSvg`), Phosphor ikon (`buildIconSpecs`) ve çok `<path>`'li SVG'yi ayrı nesnelere bölen `buildInlineSvgSplitSpecs`
- `vectorExportPlan.ts` / `vectorPdfExport.ts` — sayfa başına vektör/raster kararı ve `svg2pdf.js` ile vektörel PDF (Lexend gömülü, hata halinde raster fallback)
- `hybridImportService.ts` — `WorksheetData` → `HybridDocumentSchema` (schemaVersion 2), `toPageList`, `attachBackgroundSpecs`; `MAT_SINAV` kayıtlarını gerçek sorulara göre sayfalara ayırır, cevap/çözüm alanlarını dahil etmez
- `matSinavToHybridBridge.ts` — `MatSoru` verisini öğrenciye gösterilecek soru metni, seçenekler ve desteklenen sayısal grafiklere dönüştürür; geçersiz sorular atlanır ve desteklenmeyen grafikler aktarım notuyla bildirilir
- `hybridSyncService.ts` — `mergeGeneratorLayer` (z sırası: arka plan → jeneratör → kullanıcı); üretim imzası değişince eski raster arka planı atar, aynı imzada korur; `clampUserObjects`, `shouldRefreshGenerator`, `countObjectsByOrigin`
- `settingsSignature.ts` — `stableStringify` + FNV-1a `buildWorksheetSignature`
- `strategies/buildFabricGrid.ts` — hücre hücre `Rect` + `Textbox` ızgara, `buildTableSpecs` (hücre hücre düzenlenir)
- `strategies/buildHybridCards.ts` — numaralı kart, şıklar, cevap satırları; cevap basılmaz
- `strategies/buildSvgLayer.ts` — SVG → taşınabilir görsel katman; `grafik` verisinden saf Fabric sütun/çizgi/pasta grafik
- `strategies/buildRasterPage.ts` — `html2canvas` 2.4× yakalama → `hxOrigin: 'generator-bg'` arka plan (legacy şablon sadakati)

**Kaynak etiketleri** (`types/editor.types.ts`): `hxOrigin: 'generator' | 'user' | 'generator-bg'`, `hxGenerator { activityType, signature, strategy, itemIndex, blockType, sourceField }`, belge düzeyi `generatorSource`. Serileştirme: `CUSTOM_SERIALIZE_PROPS` (`hxId, hxKind, hxOrigin, hxGenerator, hxLayer`). Etiketsiz nesne **kullanıcı** sayılır (v1 belgeler güvenle açılır).

**Imperatif API** (`VectorCanvasHandle`): `addObjectsFromJson`, `replaceLayerByOrigin`, `removeByOrigin`, `getObjectsByOrigin`, `selectByOrigin`, `groupByOrigin`, `getGeneratorSignature`, `getSnapshotObjects`.

**Görünüm modu**: Varsayılan `renderMode: 'fidelity'` — etkinliğin gerçek React bileşenleriyle çizilmiş sayfaları `generator-bg` raster arka plan olarak basılır (saat/harita/grafik gibi alan adına özgü bileşenler eksik görünmez); üzerine vurgu, not ve şekil eklenebilir. `vector` modunda arka plan kaldırılır, jeneratör katmanı yeniden üretilir (her öğe tek tek düzenlenebilir). Gömülü modda sayfa panele otomatik sığdırılır; CSS `transform: scale()` altında Fabric işaretçi koordinatları ölçek oranına bölünür.

**Ayar ve raster tutarlılığı**: `renderMode` birebir görünüm (`fidelity`) ile düzenlenebilir vektör görünümü (`vector`) için tek state kaynağıdır; ayrı `rasterBackground` bayrağı yoktur. Etkinlik üretim bütçesi yalnız varsayılan soru sayısını belirler; kullanıcının açıkça seçtiği adet korunur. A4 sınırını aşan liste içerikleri devam sayfalarına bölünür. Gömülü zoom, ölçeklenen scroll alanı yerine sabit dış görünüm alanını izler; yeni üretim imzasında eski birebir raster temizlenip güncel A4 sayfasından yeniden yakalanır.

**Raster geometrisi**: Fabric'te görselin `width`/`height` değeri hedef boyut değil **kaynak kırpma penceresidir**. Bu yüzden `buildRasterPage` rasterı doğal piksel boyutuyla (`canvas.width/height`) yazar ve A4'e sığdırmayı `scaleX/scaleY` ile yapar; `VectorCanvas.normalizeLoadedImages` eski taslaklardaki hatalı spec'leri de aynı biçime çeker (`utils/imageGeometry.ts`). Aksi halde 2.4× yakalanan sayfa yalnız sol üst dilimiyle, büyük ve kesik görünür.

**Kabuk Entegrasyonu**: `ContentArea` üst çubuğundaki "Hibrit Düzenleme Modu" düğmesi stüdyoyu önizlemenin üzerine `absolute inset-0 z-40` açar. Tek panel kuralı: A4 tasarımcısı açılınca hibrit stüdyo kapanır ve tersi. `HybridEditor` `embedded` prop'u kompakt başlangıç sağlar (katman paneli + mini harita kapalı, yükseklik %100).

**Kalıcılık**: `hybridEditorDraftService` `scopeKey` ile etkinlik başına ayrı taslak yuvası (`…:activity:<ActivityType>`).

**Test**: PowerShell'de `$tests = Get-ChildItem .\tests -Filter 'hybrid*.test.ts' | ForEach-Object { $_.FullName }; npx vitest run $tests`. `hybridHelperIntegration.test.ts`, sütun grafik, kes-yapıştır ve MAT_SINAV veri akışlarını cevap sızıntısı denetimiyle kapsar; görsel matris normalizasyonu ve matematik görseli üretimi `hybridMathVisuals.test.ts` üzerinden uçtan uca doğrulanır.

**Yazılım Mühendisi Notu**: Dönüştürücüler canvas'a dokunmaz; saf `HybridObjectSpec[]` üretir (jsdom'da test edilebilir). Yeniden üretimde sayfa sayısı korunuyorsa belge mount edilmez: `generatorSync` her sayfada `replaceLayerByOrigin('generator', …)` çağırır ve commit'ler `generator-sync` anahtarında birleşir → **tek Ctrl+Z**; sayfa sayısı değişirse belge yeniden mount edilir. Raster arka plan metni düzenlenemez; varsayılan değildir. `svg2pdf.js` UMD'si jsPDF global'i istediği için tembel yüklenir; gerçek PDF/undo/roughjs görsel doğrulaması tarayıcıda yapılmalıdır. Ayrıntılı sözleşme: kök dizindeki `donusum.md` §15.

---

### 1.5 UniversalStudio — Evrensel Çalışma Kâğıdı Adaptörü

**Dosya Konumu**: `components/UniversalStudio/`

**Amaç**: Farklı formatlardaki çalışma kâğıtlarını bdmind formatına dönüştürme ve entegre etme.

**Ana Bileşenler**:
- `UniversalCanvas.tsx` — Evrensel tuval
- `UniversalAdapter.ts` — Format dönüşüm adaptörü
- `UniversalPropertiesPanel.tsx` — Özellik paneli
- `UniversalWorksheetWrapper.tsx` — Çalışma kâğıdı sarmalayıcı

**İşlevler**:
1. **Format Adaptörleri**: PDF, DOCX, images → bdmind JSON
2. **Otomatik Bileşen Tanıma**: OCR ile metin alanlarını tespit
3. **Layout Reconstruction**: Orijinal düzeni koruyarak import
4. **Stil Mapping**: Harici stil kurallarını bdmind stiline çevirme

**AI Entegrasyonu**: `services/ocrService.ts` (Gemini Vision OCR)

**Yazılım Mühendisi Notu**: Karmaşık dönüşüm mantığı. Her format için ayrı adaptör sınıfı.

---

### 1.6 Infographic Studio v3 — İnfografik Stüdyosu

**Dosya Konumu**: `components/InfographicStudio/`

**Amaç**: Karmaşık bilgileri (MEB müfredatı, klinik BEP hedefleri vb.) görsel olarak yapılandırılmış infografiklere dönüştürme.

**Ana Bileşen**: `InfographicStudio/index.tsx` (Modüler 3 Panelli Mimari)

**Alt Modüller**:
- `panels/LeftPanel/` — Dinamik konfigürasyon ve kategori seçimi
- `panels/CenterPanel/` — `NativeInfographicRenderer` ile gerçek zamanlı önizleme
- `panels/RightPanel/` — Pedagojik notlar ve çoklu dışa aktarma (PDF, Print, Worksheet)
- `hooks/useInfographicStudio.ts` — Merkezi state yönetimi
- `NativeInfographicRenderer.tsx` — 6 premium şablon (SVG-like React components) içeren render motoru

**İşlevler**:
1. **Dinamik Aktivite Kaydı**: `ActivityService` üzerinden 96 adet `INFOGRAPHIC_` prefix'li aktivite türü.
2. **Native Render Motoru**: 
   - `5W1H Grid`: Olay/metin analizi için 2x3 tablo.
   - `Math Steps`: Problemleri adım adım görselleştirme.
   - `Venn Diagram`: İki kavramın karşılaştırılması.
   - `Fishbone (Ishikawa)`: Neden-sonuç analizi.
   - `Cycle Process`: Döngüsel süreçlerin (hayat döngüsü vb.) gösterimi.
   - `Matrix Grid`: 3x3 veya 4x4 karşılaştırma matrisleri.
3. **Premium Print Engine**: `printService.captureAndPrint` ile 300 DPI PDF ve doğrudan yazdırma desteği.
4. **Pedagojik Entegrasyon**: Her üretim için otomatik `pedagogicalNote` üretimi.

**AI Entegrasyonu**: `services/generators/ActivityService.ts` (Dynamic Registration) + Gemini 2.5 Flash

**Özel Eğitim Uzmanı Notu**: Görsel-uzamsal zekası güçlü öğrenciler için teorik bilgileri somutlaştıran en güçlü modüllerden biridir.

**Teknik Mimari (Ajanlar İçin)**:
- **Renderer**: `NativeInfographicRenderer.tsx` 6 temel şablonu (5W1H, Venn vb.) SVG-benzeri HTML yapılarıyla çizer.
- **State**: `useInfographicStudio` hook'u ile konfigürasyon, veri ve aktif şablon yönetilir.
- **Print**: `printService.captureAndPrint` ile yüksek çözünürlüklü çıktı alınır.


---

## 2. Admin Modülleri {#admin-modülleri}

### 2.1 AdminDashboardV2 — Admin Ana Paneli

**Dosya Konumu**: `src/components/AdminDashboard/`

**Amaç**: Platform yöneticileri için merkezi kontrol paneli. Tüm yönetimsel modüller burada sekmeli (tabbed) yapıda bulunur.

**İşlevler**:
1. **Sekme Navigasyonu**: Aktivite Yönetimi, Yetki IDE (RBAC), Taslak İnceleme, İçerik, Analitik, Geri Bildirim, Kullanıcılar, Prompt Studio.
2. **Tab State**: `activeTab` ile yönetilir. URL tabanlı state desteği planlanıyor.
3. **UI Standardı**: Dark Glassmorphism, `framer-motion` animasyonları, Lucide ikonları.

---

### 2.1.5 AdminContentEngine — İçerik Motoru Dashboard (YENİ)

**Dosya Konumu**: `src/components/AdminDashboard/AdminContentEngine.tsx`

**Amaç**: AI destekli içerik üretim altyapısının merkezi kontrol paneli. Tüm içerik alt modüllerine (Aktivite Yöneticisi, Prompt Stüdyosu, İçerik Onayları, Veri Kaynakları) hızlı erişim sağlar.

**İşlevler**:
1. **Metrik Kartları**: Toplam şablon, başarı oranı, ortalama gecikme süresi, toplam üretim sayısı
2. **Hızlı Erişim**: Aktivite Yöneticisi, Prompt Stüdyosu, OCR Taslakları, İçerik Onayları, Vision Onay Kuyruğu, Gelen Kutusu, Veri Kaynakları ve Reklam Stüdyosu'na tek tıkla navigasyon
3. **Üretim Kaydı**: Son AI içerik üretimlerinin durum, süre, token kullanımı ile listelenmesi
4. **Pipeline Sağlığı**: AI servisi, Firebase, Rate Limiter gibi altyapı bileşenlerinin canlı durumu

**Entegrasyon**: `AdminTab` tipine `content_engine` değeri eklenmiştir. AdminDashboard sidebar'da "İçerik Motoru" olarak listelenir.

### 2.2 AdminActivityManager — Premium Aktivite Denetim Merkezi

**Dosya Konumu**: `src/components/AdminDashboard/AdminActivityManager.tsx`

**Amaç**: Dinamik aktivitelerin (AI-motorlu) kategorize edilmesi, aktif/pasif durumu ve AI blueprint konfigürasyonu.

**İşlevler**:
1. **Dashboard Stats**: Toplam aktivite, aktif olanlar, premium içerikler ve AI motoru kullananların özeti.
2. **Side Activity Inspector**: Yan panel üzerinden aktivitenin AI Motoru (Blueprint), parametreleri ve kategorisi anında düzenlenebilir.
3. **Bulk Actions (Toplu İşlemler)**: Çoklu seçim modu ile aktiviteler topluca silinebilir, dondurulabilir veya aktifleştirilebilir.
4. **AI Engine DNA**: Her aktivite için Gemini 2.5 Flash `baseBlueprint` ayarı buradan yapılır.

**Service Entegrasyonu**: `services/adminService.ts` (`saveActivitiesBulk`, `updateActivity`, `deleteActivitiesBulk`)

**Premium Özellikler**:
1. **Aktivite Klonlama**: Her kartta klonla butonu, toplu klonlama desteği
2. **Sıralama Yönetimi**: order alanı üzerinden yukarı/aşağı taşıma
3. **Toplu Silme**: Çoklu seçim modu ile toplu silme işlemi
4. **Tip Güvenliği**: `any` tipi yerine generic `updateField<K>` ile type-safe state yönetimi

---

### 2.3 AdminPermissionsIDE — Hiyerarşik RBAC Yönetimi

**Dosya Konumu**: `src/components/AdminDashboard/PermissionsIDE.tsx`

**Amaç**: Sistem çapında modül, kategori ve aktivite seviyesinde granüler yetkilendirme.

**İşlevler**:
1. **Accordion Drill-down**: Modül -> Kategori -> Aktivite hiyerarşisi ile derinlemesine yönetim.
2. **Recursive Toggles**: Bir kategorinin kapatılması, altındaki tüm aktivitelerin de otomatik olarak yetkisinin alınmasını sağlar.
3. **Action Matrix**: 'view', 'create', 'edit', 'delete', 'manage', 'approve', 'export' aksiyonları her modül için ayrı seçilebilir.
4. **Role Matrix**: Superadmin, Admin, Öğretmen, Veli, Kullanıcı ve Öğrenci rolleri için ayrı profiller.

**Hiyerarşi Yapısı**:
- **Module Level**: Tüm modülü (örn: Reading Studio) aç/kapat.
- **Category Level**: Belirli bir beceri grubunu (örn: Fonolojik Farkındalık) aç/kapat.
- **Activity Level**: Tek bir aktiviteyi (örn: Hece Parkuru) aç/kapat.

**Service Entegrasyonu**: `services/rbacService.ts` (`saveSettings`, `initialize`)

---

### 2.4 AdminUserManagement — Premium Kullanıcı Yönetimi

**Dosya Konumu**: `src/components/AdminDashboard/AdminUserManagement.tsx`

**Amaç**: Kullanıcı hesaplarının, rollerinin ve sistem erişim durumlarının yönetimi.

**İşlevler**:
1. **Status Control**: Hesap dondurma, aktifleştirme süreçleri.
2. **Role Migration**: Kullanıcıların rollerini dinamik olarak değiştirme (RBAC entegrasyonu).
3. **Activity Indexing**: Kullanıcının ürettiği toplam çalışma kâğıdı ve etkinlik yoğunluğu takibi.
4. **Super Admin Koruması**: Kritik root hesapların (örn: morimasi@gmail.com) silinmesi veya rütbesinin indirilmesi engellenmiştir.

---

### 2.5 Admin Panel Güvenlik ve Veri Bütünlüğü (31 Aralık 2026)

- **Sekme listesi**: `ADMIN_TABS` (`src/types/admin.ts`) tek kaynaktır; `vision_approvals` dahil tüm sekmeler kayıtlı sekme doğrulamasında kullanılır.
- **Platform Özeti (`AdminAnalytics`)**: sahte/temsilî veri kaldırıldı. `useAdminStats` gerçek `saved_worksheets` verisini, `activity_stats` üretim sayılarını kullanır; "Raporu İndir" JSON raporu indirir.
- **`adminService.getAdminMetrics`**: yalnızca gerçek Firestore kayıtlarından hesaplanan kullanıcı/çalışma/üretim sayıları döner. Uydurma depolama, uptime ve hata oranı alanları kaldırıldı.
- **`AdminActivityApproval`**: onay/red işlemleri oturumdaki yönetici kimliğiyle kaydedilir; oturum yoksa işlem yapılmaz.
- **`AdminUserManagement`**: yönetici kendi rolünü, durumunu ve arşivini değiştiremez.
- **Firestore kuralları**: `users` belgesinde sahip `role/status/email/createdAt` alanlarını değiştiremez, yeni kullanıcı yalnızca yetkisiz rol ile kayıt oluşturabilir; `saved_worksheets` okuması yöneticiye açıktır; `activity_stats` tüm oturumlara okunur, öğretmen/yönetici yazar.
- **Silinen ölü dosyalar**: `src/components/Admin/AdminCommunication.tsx`, `AdvancedRBACPanel.tsx`, `ActivityManagerPanel.tsx` (import edilmiyordu; ilki sahte rapor listesi içeriyordu).
- **Plan belgesi**: `docs/superpowers/plans/2026-12-31-admin-panel-hardening.md`
- **İçerik Motoru hardening (2027-01-01)**: quickLinks tüm sekmeleri içerir; AdminDraftReview ve DynamicActivity `pedagogicalNote` alanını destekler; AdminActivityManager AI zenginleştirme `pedagogicalNote` uygular. Plan: `docs/superpowers/plans/2027-01-01-content-engine-hardening.md`

---

## 3. Öğrenci Yönetim Modülleri {#öğrenci-yönetim-modülleri}

### 3.1 AdvancedStudentManager — Gelişmiş Öğrenci Yönetimi

**Dosya Konumu**: `components/Student/AdvancedStudentManager.tsx`

**Amaç**: Öğrenci profillerini oluşturma, BEP (Bireyselleştirilmiş Eğitim Programı) yazma ve ilerleme takibi.

**İşlevler**:
1. **Öğrenci Profil Oluşturma**: Temel bilgiler + tanı bilgileri
2. **BEP Hedef Yazımı**: SMART formatında hedefler
3. **İlerleme Takibi**: Haftalık/aylık değerlendirmeler
4. **AI Profil Modeli**: `StudentAIProfile` — AI'a öğrenci profili gönderme
5. **Veri Gizliliği**: KVKK uyumlu veri şifreleme

**Tip Tanımı**: `types/student-advanced.ts`

**Alt Modüller**:
- `StudentDashboard.tsx` — Öğrenci panosu
- `StudentSelector.tsx` — Öğrenci seçici
- `modules/` — Öğrenci alt modülleri (BEP, rapor, ilerleme)

**Özel Eğitim Uzmanı Notu**: BEP hedefleri MEB yönetmeliğine uygun yazılmalı. `BEPGoal` tipi zorunlu alanları içerir.

---

### 3.2 StudentInfoModal — Öğrenci Bilgi Modalı

**Dosya Konumu**: `components/StudentInfoModal.tsx`

**Amaç**: Öğrenci detay bilgilerini hızlı görüntüleme.

**İşlevler**:
1. **Özet Görünüm**: Ad, sınıf, tanı özeti
2. **Güçlü Yönler**: Öğrencinin öne çıkan becerileri
3. **Destek Alanları**: Çalışılması gereken beceriler
4. **Son Aktiviteler**: Yapılan son çalışmalar

**State Management**: `store/useStudentStore.ts`

---

### 3.3 BEPModule — BEP Hedef, Gösterge ve Rapor Paneli

**Dosya Konumu**: `components/Student/modules/BEPModule.tsx`

**Amaç**: Öğrencinin gerçek okul verilerinden SMART hedef yönetimi, bilişsel gözlem
göstergeleri, akademik rapor ve KVKK uyumlu dışa aktarma sunar.

**Sekmeler**:
1. **SMART Hedefler** — hedef ekleme, ilerleme güncelleme, eksik SMART alanlarını tamamlama
2. **Bilişsel Göstergeler** — not/devamsızlık/ödev/davranış verisinden türetilen gözlemsel göstergeler
3. **Akademik Rapor** — ders ortalamaları, eğilim, BEP ilerlemesi, öneriler
4. **Uyum & Dışa Aktar** — mevzuat/dil denetimi, JSON/HTML indirme, yazdırma

**Bağlı Servisler**:
- `services/smartGoalGenerator.ts` — `evaluateSmartGoal`, `createSmartGoal`,
  `completeSmartGoal`, `withGoalProgress`, `validateBEPCompliance`, `scorePlanSmartness`
- `services/cognitiveProfileService.ts` — `buildCognitiveProfile`, `summarizeCognitiveProfile`
- `services/academicReportService.ts` — `generateAcademicReport`, `exportReportToHtml`,
  `exportReportToJson`, `downloadReport`, `createStudentRef`

**Erişim**: `StudentDashboard` → `BEP Raporu` sekmesi (`StudentTabNavigation`, `bep`).

**Klinik/KVKK Notu**: `cognitiveProfileService` çıktısı klinik değerlendirme değildir;
tanı amacı taşımaz. `academicReportService` öğrenci adı yerine deterministik anonim
referans (`Öğrenci #XXXXXX`) üretir; ad, iletişim, aile, sağlık ve tanı alanları dışa aktarılmaz.
BEP metinleri tanı koyucu dil açısından taranır (MEB 573 KHK, KVKK Madde 6).

**Test**: `tests/bepServices.smoke.test.ts`

---

### 3.4 Profile — Profil, Ayarlar ve Paylaşım Stüdyosu

**Dosya Konumu**: `components/Profile/`

**Amaç**: Öğretmenin kendi profilini, öğrencilerini, analiz/plan/rapor özetlerini ve
ayarlarını tek yerde yönetmesini sağlar. Profil dışa aktarma, hesap silme ve paylaşım
KVKK Madde 6 sınırları içinde çalışır.

**Yapı**:
- `index.tsx` — orkestratör: 7 sekme (Özet, Öğrenciler, Analiz, Planlar, Raporlar,
  Benimle Paylaşılanlar, Ayarlar), RBAC sekme filtresi, paylaşım modalı. `data.isReadOnly`
  doğruysa yalnızca salt-okunur bilgi ekranı render edilir; hiçbir modül yazma yüzeyi açılmaz.
  Salt-okunur modda paylaşım düğmesi, notlar widget'ı ve ayarlar sekmesi kapalıdır.
- `hooks/useProfileData.ts` — öğrenci/çalışma/değerlendirme/müfredat verisini toplar.
- `hooks/useProfileSettings.ts` + `modules/settings/ProfileSettingsProvider.tsx` — ayar
  state'inin TEK sahibi. Sağlayıcı `SettingsModule` düzeyinde kurulur; kategori değişimi
  state'i sıfırlamaz. 2 saniyelik debounce, unmount sırasında `flushPendingSave` ile kaydedilir.
  Debounce zamanlayıcısı güncel alanları ref üzerinden kaydeder (stale closure yok).
- `modules/settings/` — `UserProfileSettings` (kimlik), `AppearanceSettings` (tema için tek
  kaynak: genel `SettingsModal`; kalıcı per-user `theme` + `uiSettings` Firestore'da saklanır;
  5 premium tema: `slate-pro`, `midnight`, `graphite`, `pearl`, `anthracite-light`; canlı kontroller (doygunluk,
  kontrast, köşe, cam, kompakt, animasyon); erişilebilirlik (renk körlüğü filtreleri,
  okuma cetveli, OS tercihi otomatik algılama); içe/dışa aktarma + yazdırma; admin varsayılanı),
  `SecuritySettings` (şifre, KVKK JSON dışa aktarma, hesap silme).
- `components/sharedStudio/` — Paylaşım Stüdyosu yardımcıları: `sharedStudioUtils.ts` (birleşik
  liste, filtre, sıralama, istatistik) ve `sharedReadState.ts` (kullanıcı bazlı okundu durumu).
  Profil paneli ile stüdyo aynı `bdmind_shared_read_{uid}` anahtarını paylaşır.
- `hooks/useSharedContentHub.ts` — gelen paylaşımların TEK gerçek zamanlı aboneliği
  (`shared_profile_content`) + materyal/değerlendirme paylaşımları; okundu ve kaldırma işlemleri.
  Okundu durumu: modül paylaşımında Firestore `readAt`; materyal/değerlendirmede kullanıcı
  bazlı localStorage anahtarı (`bdmind_shared_read_{uid}`) ve `sharedReadState` yardımcıları.
  `markAsRead`/`markAllAsRead` materyal ve değerlendirmeler için de çalışır. Kaldırma başarısızsa `false` döner.
- `utils/profileUtils.ts` — filtreler, dışa aktarma izin listesi (`buildProfileExport`),
  HTML kaçışlı PDF üreticisi (`buildAssessmentPdfHtml`), JSON indirme,
  rapor notu için tek yazımlı `upsertPrefixedNote`.
- `utils/profileAccess.ts` — salt-okunur sekmeleri sınırlar (`resolveAllowedTabs`),
  kayıtlı yetkisiz sekmeyi Özet'e düşürür (`resolveInitialTab`), paylaşım snapshot'ını
  toplu metriklerden üretir (`buildProfileShareSnapshot`).
- `ProfileHeader` — rol rozeti rol bazlı etiket kullanır; hesap durumu `user.status`
  değerinden üretilir (aktif / onay bekliyor / askıya alındı).
- `UserProfileSettings` — plan rozeti gerçek `subscriptionPlan` değerinden üretilir
  (Pro / Ücretsiz); avatar URL yalnızca http(s) bağlantısıysa kullanılır; form alanları
  statik Tailwind sınıfları kullanır.
- `SettingsModal` — canlı önizlemede kanıtsız sayısal iddia kullanmaz; tema önerisi
  kullanıcıya özgü yerel veriden üretilir; `THEME_GROUPS` export edilir; renk körlüğü,
  okuma cetveli ve OS tercihi kontrolleri; ayarları JSON içe/dışa aktarma ve yazdırma;
  admin varsayılanı yükleme; WCAG kontrast uyarıları; klavye ok tuşu navigasyonu.
- Silme işlemleri onay ister: değerlendirme kaydı, plan hedefi ve paylaşım kaldırma.
  Rapor notu `savePrefixedNote` ile tek Firestore yazımında güncellenir.

**Paylaşım Stüdyosu** (`components/SharedWorksheetsView.tsx`): `shared` görünümünde açılır.
Materyal ve anonim değerlendirme raporlarını tek listede toplar (`worksheetService.subscribeToSharedWithMe`
+ `assessmentService.getSharedAssessments`), sekmeli filtre, arama, gönderen filtresi, sıralama,
KPI kartları ve liste/detay paneli sunar. Materyalde stüdyoda açma, yazdırma, PDF, arşive kopyalama
ve fasiküle ekleme; her iki türde listeden kaldırma (alıcı yalnız kendini `sharedWith` listesinden
çıkarır). `?share=<id>` bağlantıları `hooks/useSharedLinkLoader.ts` ile yalnız erişimi olan kullanıcıda açılır.

**Paylaşım sözleşmesi** (`services/profileShareService.ts`):
- Kayıt yalnızca `ownerId, ownerName, recipientId, moduleType, contentId, permission,
  message, createdAt, readAt, snapshot` alanlarını taşır.
- `snapshot` yalnızca toplu metrik özetidir (`title`, `summary`, `metrics`); öğrenci adı,
  tanı veya skor kopyalanmaz. `permission` yalnızca `view` olabilir.
- `firestore.rules`: okuma yalnız sahip ve alıcı; oluşturmada `ownerId == request.auth.uid` ve
  alan doğrulaması; güncellemede yalnız `readAt`; silme sahip, alıcı veya yönetici.
- Paylaşım başarısızsa modal kapanmaz; başarısız alıcılar seçili kalır (yeniden deneme).

**Hesap silme**: `authService.deleteUser` öğrenci bağı varsa 409 ile durur; sahip olunan
koleksiyonları, paylaşım kayıtlarını ve notları temizler, ardından Auth hesabını siler.
Hata aşaması (`stage: 'data' | 'auth'`) hata bağlamında raporlanır.

**Test**: `tests/profileModules.smoke.test.ts`, `tests/profileShareUtils.test.ts`,
`tests/profileSmartGoals.test.ts`, `tests/ProfileAppearanceSettings.test.tsx`,
`tests/profileAccess.test.ts`, `tests/useProfileData.test.tsx`,
`tests/useProfileSettings.test.tsx`, `tests/useProfileShare.test.tsx`,
`tests/useSharedContentHub.test.tsx`, `tests/profileFirestoreRules.test.ts` (emülatör varsa çalışır,
yoksa atlanır).

---

## 4. Değerlendirme ve Analiz Modülleri {#değerlendirme-modülleri}


---

### 4.1 ScreeningAssessment — Bilişsel Değerlendirme ve Analiz Merkezi (YENİ)


**Dosya Konumu**: `components/ScreeningAssessment/`

**Amaç**: Disleksi, DEHB ve özel öğrenme güçlüğü risk taraması, bilişsel test bataryası ve AI destekli analiz merkezi. Eski `ScreeningModule` ve `AdvancedScreeningModule`'ü tek bir enterprise-level modülde birleştirir.

**Ana Bileşen**: `index.tsx` — `ScreeningAssessment`

**State Management**: `store/useScreeningStore.ts` (Zustand)

**Mimari Yapı**:
```
ScreeningAssessment/
├── index.tsx                         ← Orchestrator (giriş noktası, App.tsx tarafından lazy import)
├── types.ts                          ← Modül tipleri (ScreeningView, ScreeningState)
├── constants.ts                      ← Tab tanımları, risk/status label'ları
├── store/
│   └── useScreeningStore.ts          ← Merkezi Zustand store (aktif görünüm, veri, filtreler)
├── hooks/
│   ├── useScreeningAssessment.ts     ← Ana hook: filtreleme, aksiyonlar, renk metodları
│   ├── useScreeningHistory.ts        ← Geçmiş hook: istatistikler, memoized filtreleme
│   └── useScreeningAnalytics.ts      ← Analitik hook: dağılım, trend, kategoriler
├── panels/                           ← Her tab bağımsız panel
│   ├── DashboardPanel.tsx            ← Panel: istatistik kartları + son taramalar
│   ├── NewScreeningPanel.tsx         ← Yeni tarama: öğrenci seçimi, tarama türü
│   ├── HistoryPanel.tsx              ← Geçmiş: çoklu seçim, filtre, tablo
│   ├── AnalyticsPanel.tsx            ← Analiz: risk dağılımı, alan ortalamaları, trend
│   └── ResultDetailPanel.tsx         ← Detay: radar chart, kategoriler, AI analizi
├── components/
│   ├── shared/                       ← Paylaşılan UI bileşenleri
│   │   ├── RiskBadge.tsx             ← Risk seviyesi rozeti (low/medium/high)
│   │   ├── CategoryScoreCard.tsx     ← Kategori skor kartı
│   │   ├── ScreeningStatsCard.tsx    ← İstatistik kartı
│   │   ├── ScreeningFilters.tsx      ← Arama + filtre çubuğu
│   │   └── ReportActions.tsx         ← Kaydet/İndir/Yazdır/Paylaş aksiyonları
│   ├── ScreeningForm/                ← Anket akışı (mevcut Screening/ altından import)
│   └── CognitiveTests/
│       └── CognitiveTestPanel.tsx    ← Bilişsel test bataryası paneli
└── services/
    ├── screeningDataService.ts       ← API CRUD + mock data + analitik hesaplama
    └── assessmentEngineService.ts    ← AI prompt yönetimi + JSON normalizasyon
```

**Paneller / Görünümler**:
1. **Panel (Dashboard)**: Toplam tarama, yüksek risk, ortalama skor, bekleyen — son 5 tarama listesi
2. **Yeni Tarama**: Öğrenci adı + tarama türü (bilişsel/gelişimsel) seçimi
3. **Geçmiş**: Çoklu seçim, toplu arşivleme, arama/filtre, detaylı tablo
4. **Analiz**: Risk dağılımı grafikleri, bilişsel alan ortalamaları, aylık trend
5. **Sonuç Detay**: Radar chart + kategori skorları + AI analiz (Gemini 1.5 Flash)

**AI Entegrasyonu**:
- `assessmentEngineService.ts` → Gemini 1.5 Flash ile AI analiz
- AI Uzman Görüşü: 3 paragraflı değerlendirme mektubu + aksiyon adımları
- JSON repair: `assessmentEngineService.normalizeActionSteps()` ile halüsinasyon koruması

**Cognitive Test Bataryası** (6 test):
- Görsel-Uzamsal Bellek → `MatrixMemoryTest`
- Seçici Dikkat (Stroop) → `StroopInteractiveTest`
- İşlem Hızı → `RapidNamingTest`
- Mantıksal Akıl Yürütme → `LogicTest`
- Fonolojik Döngü → `PhonologicalLoopTest`
- Görsel Arama → `VisualSearchTest`

**Backward Compatibility**:
- Eski `AdvancedScreeningModule` artık `ScreeningAssessment`'e re-export eder
- `ScreeningModule` (3 adımlı wizard) hala `components/Screening/` altında mevcut
- `currentView === 'screening'` path'i korunur

**Özel Eğitim Uzmanı Notu**: Bu modül TANI KOYMAZ, sadece risk belirtisi gösterir. "disleksi var" değil, "disleksi belirtileri gösteriyor". Tüm AI çıktıları KVKK uyumlu.

---

### 4.2 Assessment Module — Değerlendirme Test Motoru

**Dosya Konumu**: `components/AssessmentModule.tsx` + `components/assessment/AssessmentEngine.tsx`

**Amaç**: Öğrenci performansını değerlendirme, interaktif bilişsel testler ve puanlama.

**Alt Bileşenler**:
- `assessment/AssessmentEngine.tsx` — Domain router (CognitiveDomain → test component)
- `assessment/tests/` — 6 interaktif test (MatrixMemory, Stroop, RapidNaming, Logic, PhonologicalLoop, VisualSearch)

**Service Entegrasyonu**:
- `services/assessmentService.ts` — Firebase CRUD
- `services/assessmentGenerator.ts` — Gemini AI rapor üretimi
- `services/generators/assessment.ts` — Adaptif soru üretimi

---

### 4.3 AssessmentReportViewer — Değerlendirme Raporu Görüntüleyici

**Dosya Konumu**: `components/AssessmentReportViewer.tsx`

**Amaç**: Tamamlanmış değerlendirmelerin detaylı raporunu gösterme.

**İşlevler**:
1. **Soru Bazında Analiz**: Her soruya verilen cevap + doğru cevap
2. **Beceri Grafiği**: Radar chart ile beceri profilini görselleştirme
3. **İlerleme Grafiği**: Zaman içinde performans değişimi
4. **PDF Export**: Raporu PDF olarak kaydetme

**Grafik Bileşenleri**: `components/RadarChart.tsx`, `components/LineChart.tsx`

---

## 5. Çalışma Kâğıdı Modülleri {#çalışma-kâğıdı-modülleri}

### 5.1 GeneratorView — Aktivite Generatörü Arayüzü

**Dosya Konumu**: `components/GeneratorView.tsx`

**Amaç**: Kullanıcıların aktivite türü seçip AI ile içerik oluşturması.

**İşlevler**:
1. **Aktivite Türü Seçimi**: 40+ aktivite türünden seçim
2. **Parametre Ayarlama**: Zorluk, sayı, yaş grubu, öğrenci profili
3. **AI Üretimi**: `api/generate.ts` çağrısı
4. **Önizleme**: Üretilen içeriği görüntüleme
5. **Kaydetme**: Çalışma kâğıdı olarak kaydetme

**State Management**: `store/useWorksheetStore.ts`

---

### 5.2 Worksheet — Tek Çalışma Kâğıdı Bileşeni

**Dosya Konumu**: `components/Worksheet.tsx`

**Amaç**: Tek bir çalışma kâğıdını render etmek.

**İşlevler**:
1. **Activity Item Render**: Her aktivite türü için özel render mantığı
2. **Stil Uygulama**: Font, boyut, hizalama
3. **Print Layout**: A4/Letter/B5 kâğıt boyutuna uyarlama
4. **Düzenleme Modu**: Inline düzenleme

---

### 5.3 WorkbookView — Çalışma Kitabı Görünümü

**Dosya Konumu**: `components/WorkbookView.tsx`

**Amaç**: Çoklu çalışma kâğıdını tek kitapta birleştirme.

**İşlevler**:
1. **Sayfa Ekleme/Çıkarma**: Dinamik sayfa yönetimi
2. **Sıralama**: Drag-and-drop ile sayfa sıralama
3. **Toplu Export**: Tüm kitabı PDF olarak kaydetme
4. **Kapak Sayfası**: Öğrenci bilgileri ile kapak oluşturma

**Alt Bileşen**: `Workbook.tsx`, `SheetRenderer.tsx`

---

### 5.4 PrintPreviewModal — Yazdırma Önizleme

**Dosya Konumu**: `components/PrintPreviewModal.tsx`

**Amaç**: Çalışma kâğıdını yazdırmadan önce görüntüleme.

**İşlevler**:
1. **Sayfa Sonu Gösterimi**: A4 kâğıda kaç sayfaya sığacak
2. **Kenar Boşlukları**: Margin ayarları
3. **Yönlendirme**: Portrait/Landscape
4. **Çözünürlük**: Print quality (300 DPI)

**Utility**: `utils/printService.ts`, `utils/layoutConstants.ts`

---

### 5.5 ExportProgressModal — PDF Dışa Aktarma İlerleme

**Dosya Konumu**: `components/ExportProgressModal.tsx`

**Amaç**: PDF oluşturma sürecini kullanıcıya gösterme.

**İşlevler**:
1. **İlerleme Çubuğu**: %0-100 gösterge
2. **Aşama Gösterimi**: "Sayfa 3/10 işleniyor"
3. **İptal**: Export işlemini durdurma
4. **Hata Yönetimi**: Başarısız export için retry

**API Entegrasyonu**: `api/export-pdf.ts`

---

### 5.6 SavedWorksheetsView — Kaydedilmiş Çalışmalar

**Dosya Konumu**: `components/SavedWorksheetsView.tsx`

**Amaç**: Kullanıcının daha önce kaydettiği çalışma kâğıtlarını listeleme.

**İşlevler**:
1. **Liste Görünümü**: Tarih, başlık, aktivite türü
2. **Filtreleme**: Aktivite türü, tarih aralığı
3. **Arama**: Başlık içinde arama
4. **Düzenleme**: Kaydedilmiş çalışmayı yeniden açma
5. **Silme**: Soft delete (geri dönülebilir)

**Service Entegrasyonu**: `services/worksheetService.ts`, `api/worksheets.ts`

---

### 5.7 CurriculumView — Akıllı Müfredat Stüdyosu (Ultra-Premium v2.0)

**Dosya Konumu**: `components/CurriculumView.tsx`

**Amaç**: MEB 2024-2025 müfredatı ve özel eğitim BEP hedeflerini sarmal öğrenme (Spiral Learning) ve Yakınsal Gelişim Alanı (ZPD) prensipleriyle birleştiren AI destekli kişiselleştirilmiş eğitim planlama stüdyosu.

**İşlevler**:
1. **Sınıf & Model Seçimi**: 1-8. sınıflar, Okul Öncesi; Hibrit (MEB + BEP), MEB Kazanım Odaklı veya Klinik Destek modelleri.
2. **MEB 2024-2025 Kazanım Matrisi**: Ünite ve kazanım bazında doğrudan müfredat kodları (`M.1.1.1.1` vb.) ile aktivite eşleme.
3. **4 Çoklu Görünüm Modu**:
   - **Kartlar Görünümü**: Bilişsel alan rozetleri, zorluk seviyesi ('Kolay', 'Orta', 'Zor'), bağımsız öğretmen gözlem notu (`day.notes`) ve anında aktivite başlatıcı.
   - **Yol Haritası (Timeline Görünümü)**: Kronolojik gün adımları ve dönüm noktaları.
   - **MEB Matrisi**: Resmi BEP ve MEB dokümantasyonu için tablo formatında kazanım dökümü.
   - **Bilişsel Analitik**: Bilişsel alan dağılımı (Matematik, Okuma, Görsel, Dikkat), tahmini süre ve zorluk dengesi.
4. **Çoklu Arama ve Filtreleme**: Duruma göre (Tamamlanan / Bekleyen), bilişsel alana göre ve serbest metin araması.
5. **Cross-Studio Entegrasyonu**:
   - `onStartCurriculumActivity` ile tek tıkla ilgili jeneratöre geçiş, üretilen materyali otomatik tamamlama ve plana işleme.
   - `Fasikül Stüdyosu` entegrasyonu: Tek tıkla tüm planı çok sayfalı fasiküle dönüştürme (`useFascicleStore`).
   - `Profile / PlansModule` ve `Student / AcademicPlanModule` ile çift yönlü Firestore + LocalStorage senkronizasyonu.
6. **A4 Baskı & PDF Standardı**: MEB BEP birimi onay alanı, öğretmen imza bloğu ve sayfa düzeni korumalı export.

**Service Entegrasyonu**: `services/curriculumService.ts` (TypeScript strict, sıfır `any`, offline önbellekleme, Türkçe zorluk eşleme).

---

## 6. Türkçe Dil Modülleri {#türkçe-dil-modülleri}

### 6.1 Super Türkçe Modülü v1

**Dosya Konumu**: `src/modules/super-turkce/`

**Amaç**: Türkçe dil becerileri için kapsamlı aktivite paketi.

**Faz 1-4 Tamamlandı**:
- Faz 1: Kelime Dağarcığı (eş anlamlı, zıt anlamlı, kelime türleri)
- Faz 2: Dilbilgisi (fiil, isim, sıfat, zarf)
- Faz 3: Cümle Yapısı (özne, yüklem, nesne)
- Faz 4: Metin Türleri (şiir, hikaye, bilgilendirici metin)

**Alt Klasörler**:
- `core/` — Temel servisler
- `features/` — Faz bazında özellikler
- `shared/` — Paylaşılan bileşenler

---

### 6.2 Super Türkçe Modülü v2

**Dosya Konumu**: `src/modules/super-turkce-v2/`

**Amaç**: Yeni nesil Türkçe stüdyoları ve özellikler.

**Yeni Özellikler**:
- Interaktif hece parkuru
- Sesbilgisi aktiviteleri (fonolojik farkındalık)
- Morfolojik analiz (kök-ek ayrıştırma)
- Anlam ilişkileri (mecaz, deyim)

**Alt Klasörler**:
- `studios/` — Türkçe-spesifik stüdyolar
- `ui/` — UI bileşenleri
- `core/` — Core servisler
- `shared/` — Paylaşılan utilities

---

## 7. AI Generatör Servisleri {#ai-generatör-servisleri}

### 7.1 Generatör Mimarisi

**Dosya Konumu**: `services/generators/`

**Toplam Generatör Sayısı**: 40+ AI generatör + 25 offline generatör

**Ana Dosyalar**:
- `index.ts` — Barrel export
- `registry.ts` — Tüm generatörlerin merkezi kaydı
- `core/` — Temel generatör sınıfları
- `promptLibrary.ts` — Paylaşılan prompt şablonları

**Generatör Türleri**:

#### 7.1.1 Disleksi Desteği
- `dyslexiaSupport.ts` — Fonolojik farkındalık, hece çalışmaları

#### 7.1.2 Okuma Anlama
- `readingComprehension.ts` — 5W1H, çıkarım, kelime dağarcığı
- `readingStudio.ts` — ReadingStudio entegrasyon

#### 7.1.3 Matematik
- `mathStudio.ts` — MathStudio entegrasyon
- `dyscalculia.ts` — Diskalkuli-spesifik aktiviteler

#### 7.1.4 Yaratıcı ve Sözel
- `creativeStudio.ts` — Yaratıcı yazarlık
- `wordGames.ts` — Kelime oyunları

#### 7.1.5 Görsel ve Bilişsel
- `visualPerception.ts` — Görsel algı
- `memoryAttention.ts` — Bellek ve dikkat
- `patternCompletion.ts` — Örüntü tamamlama

#### 7.1.6 Mantık ve Problem Çözme
- `algorithm.ts` — Algoritma/mantık
- `brainTeasers.ts` — Bulmacalar
- `logicProblems.ts` — Mantık problemleri

#### 7.1.7 Klinik Şablonlar
- `clinicalTemplates.ts` — BEP + klinik şablonlar (Dr. Ahmet Kaya onaylı)

#### 7.1.8 Değerlendirme
- `assessment.ts` — Değerlendirme soruları

#### 7.1.9 Diğer Özel Aktiviteler
- `familyTreeMatrix.ts` — Aile ağacı + matris
- `financialMarket.ts` — Finansal matematik
- `fiveWOneH.ts` — 5N1K soruları
- `colorfulSyllable.ts` — Renkli hece ayrıştırma
- `directionalCodeReading.ts` — Yön kodu okuma
- `logicErrorHunter.ts` — Mantık hatası avcısı
- `mapInstruction.ts` — Harita talimat

---

### 7.2 Offline Generatörler

**Dosya Konumu**: `services/offlineGenerators/`

**Amaç**: AI gerektirmeyen, deterministik aktivite üretimi (hızlı + maliyet sıfır).

**Toplam**: 25 offline generatör

**Örnekler**:
- `clockReading.ts` — Saat okuma
- `capsuleGame.ts` — Kapsül oyunu
- `futoshiki.ts` — Futoshiki bulmacası
- `oddEvenSudoku.ts` — Tek-Çift Sudoku
- `magicPyramid.ts` — Sihirli piramit
- `mapDetective.ts` — Harita dedektifi
- `abcConnect.ts` — ABC bağlantı

**Yazılım Mühendisi Notu**: Offline generatörler `offlineGenerators.ts` orchestrator ile yönetiliyor.

---

## 8. Backend API Modülleri {#backend-api-modülleri}

### 8.1 api/generate.ts — Ana AI Endpoint

**Method**: POST

**Amaç**: AI ile aktivite üretimi.

**Input**:
```typescript
{
  prompt: string;
  schema: object;
  userId: string;
  activityType: ActivityType;
  options: GeneratorOptions;
}
```

**Output**:
```typescript
{
  success: boolean;
  data: ActivityItem[];
  timestamp: string;
}
```

**Özellikler**:
- Rate limiting (IP + user bazlı)
- CORS koruması
- Zod validation (`utils/schemas.ts`)
- Retry with backoff (`utils/errorHandler.ts`)
- JSON repair (`services/geminiClient.ts`)

**AI Mühendisi Notu**: Bu endpoint tüm AI üretimlerinin merkezi noktası. SYSTEM_INSTRUCTION değişikliği regression test gerektirir.

---

### 8.2 api/worksheets.ts — Çalışma Kâğıdı CRUD

**Methods**: GET, POST, PUT, DELETE

**Amaç**: Çalışma kâğıdı CRUD işlemleri.

**Endpoints**:
- `GET /api/worksheets` — Kullanıcının tüm çalışmaları
- `POST /api/worksheets` — Yeni çalışma kaydetme
- `PUT /api/worksheets/:id` — Var olan çalışmayı güncelleme
- `DELETE /api/worksheets/:id` — Çalışma silme (soft delete)

**Service**: `services/worksheetService.ts` + Firestore

---

### 8.3 api/feedback.ts — Geri Bildirim Endpoint

**Method**: POST

**Amaç**: Kullanıcı geri bildirimlerini kaydetme.

**Input**:
```typescript
{
  userId: string;
  category: 'bug' | 'feature' | 'content' | 'other';
  message: string;
  rating?: number;
}
```

---

### 8.4 api/export-pdf.ts — PDF Dışa Aktarma

**Method**: POST

**Amaç**: Çalışma kâğıdını PDF olarak dışa aktarma.

**Input**:
```typescript
{
  worksheetId: string;
  paperSize: 'A4' | 'Letter' | 'B5';
  orientation: 'portrait' | 'landscape';
}
```

**Output**: PDF file (binary)

**Utilities**: `utils/printService.ts`, jsPDF, @react-pdf/renderer

---

### 8.5 api/ai/generate-image.ts — Görsel Üretimi

**Method**: POST

**Amaç**: Gemini Vision ile görsel üretimi.

**Input**:
```typescript
{
  prompt: string;
  imageType: 'illustration' | 'diagram' | 'icon';
}
```

**AI Entegrasyonu**: Gemini Vision API

---

### 8.6 api/user/paperSize.ts — Kâğıt Boyutu Tercihi

**Method**: GET, POST

**Amaç**: Kullanıcının tercih ettiği kâğıt boyutunu kaydetme/okuma.

**Options**: A4 (default), Letter, B5

---

## 9. State Management {#state-management}

### 9.1 Zustand Store Mimarisi

**Toplam Store Sayısı**: 10 Zustand store

**Store Listesi**:

#### 9.1.1 useAppStore
**Dosya**: `store/useAppStore.ts`
**Amaç**: Global app state (currentView, sidebar, modal'lar)

**State**:
- `currentView`: View — Hangi görünüm aktif
- `sidebarOpen`: boolean — Sidebar açık/kapalı
- `activeModal`: string | null — Açık modal

#### 9.1.2 useAuthStore
**Dosya**: `store/useAuthStore.ts`
**Amaç**: Kimlik doğrulama state

**State**:
- `user`: User | null — Giriş yapmış kullanıcı
- `role`: UserRole — admin, teacher, parent, student
- `isAuthenticated`: boolean

#### 9.1.3 useWorksheetStore
**Dosya**: `store/useWorksheetStore.ts`
**Amaç**: Çalışma kâğıdı state

**State**:
- `worksheets`: SavedWorksheet[] — Kullanıcının çalışmaları
- `activeWorksheet`: WorksheetData | null — Aktif düzenlenen
- `loading`: boolean

---

### 9.2 App.tsx Modüler Hook Mimarisi (Faz-4)

**Klasör Konumu**: `hooks/`

bdmind v2 mimarisinde `App.tsx` içerisindeki (God Component) yoğun state yönetimi ayrıştırılarak aşağıdaki "Özel Hook" sistemine taşınmıştır. Ajanlar, component'ler arası navigasyon, worksheet kaydetme ve tarihçe gibi işlemler için bu hook'ları kullanmalıdır:

1. **useNavigationLogic.ts:** Yönlendirme ve menü değiştirme mantığı (`navigateTo`, `handleGoBack`, `handleOpenStudio`, `handleGeneratePlanFromScreening`). `currentView` ve sidebar geçişleri doğrudan buradan yönetilir.
2. **useHistoryManager.ts:** Kullanıcının geçmiş üretilen kayıtlarını okuma, ekleme ve kalıcı belleğe (localStorage) senkronizasyon etme (`addToHistory`, `handleRestoreFromHistory`).
3. **useWorksheetManager.ts:** Öğrenci bilgileriyle worksheet kaydetme ve yükleme süreçleri (`addSavedWorksheet`, `loadSavedWorksheet`).

**Yazılım Mühendisi Notu:** Bu 3 hook, God Component olan App.tsx'i ~175 satır hafifletmiş ve test edilebilir otonom yapıya çevirmiştir. Herhangi bir routing veya history isteğinde `App.tsx`'i ellemek yerine doğrudan bu hook'lar çağrılmalıdır. Ayrıca projeden 146 adet (`pixi.js`, `@antv/infographic` vb.) kullanılmayan gereksiz npm paketi arındırılmıştır.
- `error`: string | null

#### 9.1.4 useA4EditorStore
**Dosya**: `store/useA4EditorStore.ts`
**Amaç**: A4 Studio panel + araç çubuğu ortak state'i (tek doğruluk kaynağı `ContentArea` prop'larıdır)

**State**:
- `isEditorOpen`, `editorTab` (`library | layers | content | styling | page | insights`)
- `selectedBlockId`, `selectedBlockIds`, `editingBlockId`
- `history`, `future`, `historyBytes`, `mergeKey`, `mergeAt`, `dirty`, `lastSavedAt`
- `bridge` — `ContentArea` tarafından kaydedilen `{ get, set }` veri köprüsü
- `pendingBase` / `pendingData` — aynı tikteki ardışık mutasyonların birbirini ezmesini önleyen zincir tabanı
- `answerKeyMode`, `printLayout`, `cutLines`, `diagnostics` (`splitBlockIds`, `overflowBlockIds`, `measuredPages`)
- `commandPaletteOpen`, `src` / `showGrid` / `showRulers` / `showSafeArea` / `isPrintPreview`
- `copiedStyle`, `excalidrawElements`

**Eylemler**: `applyMutation` (geçmiş + bayt bütçesi + zincirleme taban), `undo/redo`, `updateBlockStyle/Content/Flags/Meta`, `addBlock`, `applyBlockAction`, `applyLayout`, `openBlockInspector` (sayfadan tıkla-düzenle: paneli aç + seç + İçerik), `openLegacyInspector` (özel şablonda tıklanan öğeyi bileşene eşle + ayna katman), `adoptBlockIds` (yapısal kimlik atama), `materializeBlocks` (legacy → blok katmanı), `registerBridge`, `markSaved`, `setDiagnostics`

#### 9.1.5 useCreativeStore
**Dosya**: `store/useCreativeStore.ts`
**Amaç**: Yaratıcı stüdyo state

#### 9.1.6 useReadingStore
**Dosya**: `store/useReadingStore.ts`
**Amaç**: Okuma stüdyosu state

#### 9.1.7 useStudentStore
**Dosya**: `store/useStudentStore.ts`
**Amaç**: Öğrenci yönetimi + BEP state

**State**:
- `students`: Student[] — Kullanıcının öğrencileri
- `activeStudent`: Student | null
- `bepGoals`: BEPGoal[]

#### 9.1.8 usePaperSizeStore
**Dosya**: `store/usePaperSizeStore.ts`
**Amaç**: Kâğıt boyutu tercihi

**State**:
- `paperSize`: PaperSize — 'A4' | 'Letter' | 'B5'

#### 9.1.9 useToastStore
**Dosya**: `store/useToastStore.ts`
**Amaç**: Bildirim toast state

**State**:
- `toasts`: Toast[]
- `addToast`: (message, type) => void
- `removeToast`: (id) => void

#### 9.1.10 useUIStore
**Dosya**: `store/useUIStore.ts`
**Amaç**: UI state (loading, modals, drawer)

**State**:
- `loading`: boolean
- `activeDrawer`: string | null
- `modalStack`: string[]

---

### 9.11 Workbook AI Assistant — Calisma Kitapcigi AI Asistani

**Dosya Konumu**: `services/workbookAIAssistant/`

**Amac**: Calisma Kitapcigi modulu icin entegre AI asistan sistemi. Akilli icerik onerileri, gercek zamanli geri bildirim ve otomatik tamamlama saglar.

**Ana Bilesenler**:
- `WorkbookAIAssistant.ts` — Ana orchestrator sinif
- `prompts/workbookPrompts.ts` — Prompt sablonlari
- `schemas/workbookAISchemas.ts` — JSON schema tanimlari
- `cache/assistantCache.ts` — 10 dakika TTL ile prompt cache
- `validators/contentValidator.ts` — Hallucination onleme (5 katmanli dogrulama)

**Temel Islevler**:

1. **Smart Content Suggestions**:
   - `suggestActivities(context)` — ZPD analizi ile aktivite onerileri
   - `detectSkillGaps(items)` — Eksik beceri alani tespiti
   - `optimizeSequence(items)` — Optimal siralama onerisi

2. **Real-time Feedback**:
   - `analyzePageBalance(items)` — Sayfa dengesizligi uyarisi
   - `analyzeDifficultyDistribution(items)` — Zorluk dagilimi analizi
   - `checkThemeConsistency(items, settings)` — Tema tutarliligi kontrolu

3. **Auto-Complete**:
   - `fillMissingMetadata(item)` — Eksik metadata doldurma
   - `generatePedagogicalNote(item)` — Tek aktivite icin pedagojik not
   - `batchGeneratePedagogicalNotes(items)` — Batch pedagojik not (5'li gruplar)
   - `generatePreface(settings, items)` — Onsoz uretimi (optimize edilmis)

**Teknik Ozellikler**:
- Model: `gemini-1.5-flash` (sabit)
- Max Token: 600/istek
- Rate Limit: 100 istek/saat/kullanici
- Cache TTL: 10 dakika
- Batch Size: 5

**Hallucination Onleme** (5 Katman):
1. JSON Schema Uyumu
2. ActivityType Dogrulama (enum kontrolu)
3. MEB Kazanim Referans Dogrulama
4. Pedagojik Guvenlik (olumsuz dil, uygunsuz icerik)
5. Tutarlilik Kontrolu (context ile uyum)

**Kullanim**:
```typescript
import { workbookAIAssistant, buildWorkbookContext } from '../services/workbookAIAssistant';

// Context olustur
const context = buildWorkbookContext(items, settings, studentProfile);

// Aktivite onerileri al
const suggestions = await workbookAIAssistant.suggestActivities(context);

// Sayfa dengesi analizi
const balance = await workbookAIAssistant.analyzePageBalance(items);

// Pedagojik not uret
const note = await workbookAIAssistant.generatePedagogicalNote(item);
```

**AI Muhendisi Notu**: Bu servis tum AI cagrilarini merkezi cache ve validasyon katmanindan gecirir. Hallucination riski minimize edilmistir. Prompt degisiklikleri icin `prompts/workbookPrompts.ts` dosyasini duzenleyin.

---

## 10. Utility Servisleri {#utility-servisleri}

### 10.1 AppError — Merkezi Hata Standardı

**Dosya**: `utils/AppError.ts`

**Amaç**: Tüm hata türlerinin merkezi standardı.

**Sınıflar**:
- `AppError` — Genel uygulama hatası
- `ValidationError` — Doğrulama hatası
- `RateLimitError` — Rate limit aşımı
- `AuthError` — Kimlik doğrulama hatası
- `NotFoundError` — Kaynak bulunamadı

**Format**:
```typescript
{
  userMessage: string;    // Kullanıcıya gösterilecek Türkçe mesaj
  code: string;           // Hata kodu (örn: 'RATE_LIMIT_EXCEEDED')
  httpStatus: number;
  details?: unknown;
  isRetryable: boolean;
}
```

**Yazılım Mühendisi Notu**: Bu format kesinlikle korunmalı. Tüm hatalar `toAppError()` ile bu formata çevrilmeli.

---

### 10.2 errorHandler — Hata Yönetim Utilities

**Dosya**: `utils/errorHandler.ts`

**Fonksiyonlar**:
- `retryWithBackoff()` — Exponential backoff ile retry
- `logError()` — Hata loglama (production'da console.log yasak)
- `wrapAsync()` — Async fonksiyon hatalarını yakalama
- `toAppError()` — Herhangi bir hatayı AppError'a çevirme

---

### 10.3 schemas — Zod Validation Şemaları

**Dosya**: `utils/schemas.ts`

**Amaç**: Tüm API giriş doğrulama şemaları.

**Şemalar**:
- `generateActivityRequestSchema` — `api/generate.ts` için
- `worksheetSchema` — Çalışma kâğıdı validasyonu
- `studentProfileSchema` — Öğrenci profili validasyonu
- `assessmentSchema` — Değerlendirme validasyonu

**Yazılım Mühendisi Notu**: Yeni API endpoint eklendiğinde mutlaka Zod şeması ekle.

---

### 10.4 geminiClient — Gemini AI Wrapper

**Dosya**: `services/geminiClient.ts`

**Amaç**: Gemini 2.5 Flash wrapper + JSON onarım motoru.

**Ana Fonksiyonlar**:
- `generateWithSchema()` — Structured output ile üretim
- `generateText()` — Serbest metin üretimi
- `repairJSON()` — 3 katmanlı JSON onarım

**JSON Onarım Motoru** (3 katman):
1. `balanceBraces()` — Parantez dengeleme
2. `truncateToLastValidEntry()` — Son geçerli girişte kes
3. `JSON.parse()` — Parse et, başarısız → fallback

**AI Mühendisi Notu**: Bu motor %94 başarı oranıyla çalışıyor. DOKUNMA!

**AdminPromptStudio Premium Özellikler**:
1. **Arama**: Aktivite kategorilerinde canlı arama filtresi
2. **Modal Tabanlı UI**: `prompt()`/`confirm()` yerine modern modal diyaloglar
3. **Tip Güvenliği**: `any` kullanımı tamamen kaldırıldı, `LintWarning` tipi eklendi
4. **Dışa/İçe Aktarma**: Prompt şablonları JSON olarak export/import edilebilir
5. **Snippet Düzenleme**: Modal bazlı snippet içerik düzenleme

---

### 10.5 rateLimiter — Rate Limiting

**Dosya**: `services/rateLimiter.ts`

**Amaç**: IP + kullanıcı bazlı rate limiting.

**Limitler**:
- `GENERATE`: 50 istek/saat
- `EXPORT`: 20 istek/saat
- `ADMIN`: 200 istek/saat

**Yazılım Mühendisi Notu**: Redis-free, in-memory implementation. Production'da Redis kullanılabilir.

---

### 10.6 rbac — Rol Tabanlı Erişim Kontrolü

**Dosya**: `services/rbac.ts`

**Roller**:
- `admin` — Tam erişim
- `teacher` — Aktivite oluşturma, öğrenci yönetimi
- `parent` — Sadece kendi çocuğunun verileri
- `student` — Sadece okuma

**Middleware**: `middleware/permissionValidator.ts` — API endpoint'lerde kullanılır

---

### 10.7 firebaseClient — Firebase/Firestore

**Dosya**: `services/firebaseClient.ts`

**Amaç**: Firebase/Firestore bağlantı ve CRUD işlemleri.

**Koleksiyonlar**:
- `users` — Kullanıcı profilleri
- `worksheets` — Çalışma kâğıtları
- `students` — Öğrenci profilleri
- `assessments` — Değerlendirmeler
- `feedback` — Geri bildirimler

---

### 10.8 cacheService — IndexedDB Önbellek

**Dosya**: `services/cacheService.ts`

**Amaç**: Tarayıcı tabanlı önbellekleme (üretim + taslak).

**Stores**:
- `generated_activities` — Üretilmiş aktiviteler (24 saat cache)
- `drafts` — Taslak çalışmalar (infinite cache)

---

### 10.9 printService — Yazdırma Servisi

**Dosya**: `utils/printService.ts`

**Amaç**: Çalışma kâğıdını PDF'e çevirme.

**Kâğıt Boyutları**: A4 (210x297mm), Letter (8.5x11"), B5 (176x250mm)

**Utilities**: jsPDF, @react-pdf/renderer, html2canvas

---

### 10.10 ocrService — Gemini Vision OCR

**Dosya**: `services/ocrService.ts`

**Amaç**: Fotoğraftan metin çıkarma (OCR).

**Use Cases**:
- `AdminDraftReview` — Elle yazılmış aktiviteleri dijitale çevirme
- Öğrenci el yazısı tanıma (gelecek özellik)

**AI Entegrasyonu**: Gemini Vision API

---

## 🔍 Ajan Kullanım Kılavuzu

### Elif Yıldız (Özel Öğrenme Uzmanı) İçin

**İlgilendiği Modüller**:
- MathStudio, ReadingStudio, CreativeStudio (pedagojik onay)
- ScreeningAssessment, AssessmentModule (ZPD uyumu)
- Tüm AI generatörler (`services/generators/`)

**Kontrol Etmesi Gerekenler**:
- `pedagogicalNote` her aktivitede var mı?
- ZPD uyumu: AgeGroup × difficulty kombinasyonu doğru mu?
- İlk aktivite maddesi kolay mı?
- Yönerge 2 cümleden uzun mu?

---

### Dr. Ahmet Kaya (Özel Eğitim Uzmanı) İçin

**İlgilendiği Modüller**:
- AdvancedStudentManager (BEP yazımı)
- ScreeningAssessment (risk taraması — tanı koyucu dil yok)
- AdminDraftReview (klinik içerik onayı)
- clinicalTemplates.ts (klinik şablonlar)

**Kontrol Etmesi Gerekenler**:
- BEP hedefleri SMART formatında mı?
- Tanı koyucu dil var mı? ("disleksisi var" → "disleksi desteğine ihtiyacı var")
- KVKK: öğrenci adı + tanı + skor birlikte görünüyor mu?
- MEB yönetmeliğine uygunluk

---

### Bora Demir (Yazılım Mühendisi) İçin

**İlgilendiği Modüller**:
- Tüm `api/` endpoint'leri (güvenlik, rate limiting)
- `utils/AppError.ts` (hata standardı)
- `services/geminiClient.ts` (AI wrapper)
- `store/` (Zustand state management)
- A4Editor, UniversalStudio (karmaşık UI mantığı)

**Kontrol Etmesi Gerekenler**:
- TypeScript strict mode uyumu
- `any` tipi yok
- Rate limiting her endpoint'te var mı?
- AppError formatı korunuyor mu?
- Test coverage (vitest)

---

### Selin Arslan (AI Mühendisi) İçin

**İlgilendiği Modüller**:
- `services/geminiClient.ts` (AI motor)
- `api/generate.ts` (SYSTEM_INSTRUCTION)
- Tüm `services/generators/` (prompt kalitesi)
- JSON schema tanımları
- Token maliyet optimizasyonu

**Kontrol Etmesi Gerekenler**:
- Model: `gemini-1.5-flash` (değişmemeli)
- Prompt anatomisi: ROL + HEDEFİ + KISITLAR + ÇIKTI
- JSON schema: required alanlar tanımlı mı?
- Token kullanımı: 600 token/aktivite altında mı?
- Hallucination riski: MEB kazanımı yanlış atfı var mı?

---

## 📚 Ek Kaynaklar

### Dokümantasyon Dosyaları
- `CLAUDE.md` — AI ekip koordinasyon protokolü
- `GEMINI.md` — Gemini CLI kuralları
- `antigravity_report.md` — Sprint 5 Admin Modülü raporu
- `swagger.yaml` — API dokümantasyonu
- `SECURITY.md` — Güvenlik kuralları

### Kritik Tip Dosyaları
- `types/creativeStudio.ts` — LearningDisabilityProfile, AgeGroup
- `types/student-advanced.ts` — StudentAIProfile, BEPGoal
- `types/core.ts` — WorksheetData, ActivityBase
- `types/activity.ts` — ActivityType enum (40+ tür)

---

## 🔄 Güncelleme Protokolü

**Bu belge aşağıdaki durumlarda güncellenmeli**:

1. Yeni modül eklendiğinde (ör: yeni stüdyo)
2. Var olan modülde büyük değişiklik yapıldığında
3. API endpoint eklendiğinde/değiştirildiğinde
4. Yeni aktivite türü eklendiğinde
5. State management değişikliği yapıldığında

**Güncelleme Sorumlusu**: Özelliği ekleyen ajan + Bora Demir (kod reviewer)

## 12. Otonom Etkinlik Üretim Sistemi & Ajan Orkestrasyonu (Faz 7-8) {#otonom-sistem}

**Dosya Konumu**: `src/tools/scaffold/`

**Amaç**: Platforma yeni etkinlik türlerini tam otonom şekilde, 4 Lider Ajan denetiminden geçirerek eklemek.

**Ana Bileşenler**:
- `ActivityScaffoldEngine.ts`: Template motoru ve 7 global enjeksiyon noktası (enum, registry vb.)
- `AgentOrchestrator.ts`: 4 lider ajanı (Elif, Ahmet, Bora, Selin) simüle eden karar mekanizması.
- `ActivityValidator.ts`: 3 katmanlı doğrulama (Yapısal, Pedagojik, Klinik).
- `scaffoldCLI.ts`: `--dry-run`, `--verbose`, `--skip-agents` parametreleri alan CLI arayüzü.

**Workflow Entegrasyonu**:
Çalışma akışı `.agents/workflows/create-activity.md` üzerinden yürütülür.

**Ajan Denetim Hattı (AgentOrchestrator)**:
1. `Elif Yıldız`: Yaş grupları, zorluk seviyeleri ve "başarı/motivasyon" odaklı yönergeler.
2. `Dr. Ahmet Kaya`: Tanı koyucu ("dislektik", "özürlü" vb.) ve klinik dil kullanımı engelleme.
3. `Bora Demir`: PascalCase, UPPER_SNAKE_CASE kontrolleri, export tanımları, AppError ve any tipi reddi.
4. `Selin Arslan`: Yüksek token maliyeti uyarısı, prompt netliği, halüsinasyon koruması (json şeması kontrolü).

Tüm ajanlardan geçer not ("approved: true") almayan hiçbir otonom blueprint sisteme enjekte edilemez.

---

## 12. Phase 4: Generative Engine (Otonom Mimari) {#phase-4-generative-engine}

**Dosya Konumu**: `src/tools/scaffold/`

**Amaç**: Statik şablon bağımlılığını kaldırarak, Blueprint üzerinden gerçek zamanlı, hatasız ve premium React kodları üretmek.

**Ana Bileşenler**:
1. **ScaffoldVFS.ts**: RAM tabanlı atomik dosya sistemi. Üretim sırasında hata olursa rollback yapar, başarıda diske commit eder.
2. **SyntaxValidator.ts**: Üretilen kodun Vite build'i kırmasını önleyen güvenlik duvarı.
3. **AIGeneratorPlugin.ts**: Selin Arslan (AI) prompt setlerini kullanarak WorksheetUI, types ve jeneratör kodlarını yazar.
4. **DynamicActivityFactory.ts**: Yeni üretilen modülleri registry'e manuel ekleme gerektirmeden runtime'da yükler.

**Ajanlar İçin Geliştirme Protokolü**:
- Yeni bir etkinlik türü eklenecekse `AIGeneratorPlugin` kullanılmalıdır.
- Kod üretimi sonrası mutlaka `npm run build` ile sentaktik bütünlük doğrulanmalıdır.
- `pedagogicalNote` alanı her zaman doldurulmalı ve Dr. Ahmet Kaya klinik onayından geçirilmelidir.
- Görsel tasarımda daima `font-lexend` ve Tailwind CSS kullanılmalıdır.

**Hata Onarımı (Auto-Healing)**:
`geminiClient.ts` içindeki `tryGenerateWithCorrection` fonksiyonu, üretim hatalarını AI'a geri besleyerek otomatik düzeltme sağlar.

---

## 13. Profesyonel Mesajlaşma Modülü {#mesajlaşma-modülü}

**Dosya Konumu**: `src/components/Messages/`

**Amaç**: Öğretmen, veli ve yönetim arasındaki iletişimi Firebase Firestore üzerinden gerçek zamanlı (real-time) yönetmek.

**Ana Bileşenler**:
- `index.tsx`: Orchestrator (Sidebar'ı otonom kapatır, layout'u kurur).
- `Core/ConversationList.tsx`: Anlık sohbet listesi (`subscribeToConversations`).
- `Core/ChatWindow.tsx`: Ana mesaj akışı ve mesaj geçmişi (`subscribeToMessages`).
- `Core/EnhancedComposer.tsx`: Dosya paylaşımlı, alıntılı mesaj yazma alanı.
- `Features/ThreadPanel.tsx`: Mesaj yanıt dizileri (thread) yönetimi.

**Teknik Özellikler**:
1. **Real-time Sync**: `onSnapshot` ile Firestore üzerinden sıfır gecikmeli veri akışı.
2. **Dosya Paylaşımı**: `fileSharingService` üzerinden virüs taramalı ve güvenli upload süreci.
3. **Threading & Quoting**: Slack-benzeri yanıt dizileri ve alıntılama desteği.
4. **ZPD & Pedagoji**: Mesajlar üzerinden pedagojik rapor ve materyal paylaşımı entegrasyonu.

**State Management**: `store/useMessageStore.ts`

**Yazılım Mühendisi Notu**: `participantIds` dizisi üzerinden `array-contains` sorgusu ile optimize edilmiştir. Modül aktifken `document.body` üzerine `.messaging-active` sınıfı eklenerek sidebar CSS ile kesin olarak gizlenir.

---

## 14. Reklam Stüdyosu (AdStudio) {#reklam-studyo}

### Dosya Konumu
`components/AdStudio/`

### Amaç
Tüm bdmind modülleri/stüdyoları için AI destekli, özelleştirilebilir reklam içeriği üretir. Storyboard, video script, sosyal medya, e-posta, basın bülteni, broşür ve web metni formatlarında çıktı verir.

### Ana Bileşen
- `AdStudio.tsx` — Ana hub: sihirbaz, önizleme, geçmiş, kampanyalar, hazır paketler
- `components/StepWizard.tsx` — 5 adımlı premium sihirbaz
- `components/TargetSelector.tsx` — Modül/stüdyo seçimi (18+ hedef)
- `components/AudienceSelector.tsx` — Çoklu hedef kitle + öncelik
- `components/ToneSelector.tsx` — Ton seçimi + yüzdelik karışım slider'ları
- `components/FormatPicker.tsx` — 9 format (storyboard, video script, social, email, press, brochure, web, google ads, pitch deck) + süre seçici
- `components/BrandSettings.tsx` — Marka kiti düzenleyici (çoklu, renk, font, slogan)
- `components/AdvancedOptions.tsx` — Dil, aciliyet, CTA, sezon, etiket
- `components/PreviewPanel.tsx` — Canlı çoklu görünüm önizleme (Mockup, Storyboard, Metinler, Video)
- `components/AdVisualMockupRenderer.tsx` — 7 platform için gerçekçi cihaz mockup'ları (Instagram, Reels, LinkedIn, Google Ads, Broşür, Web Landing, E-posta)
- `components/AdScoreBadge.tsx` — AI Reklam Kalite & Etik Skoru (Kanca, Okunabilirlik, Duygu, MEB & Tanı Dili Uyumu)
- `components/AdVoicePlayer.tsx` — Web Speech API ile canlı Türkçe seslendirme önizleme (TTS)
- `components/AdLiveEditor.tsx` — Canlı inline reklam metin ve sahne düzenleyicisi
- `components/PresetCampaigns.tsx` — 6 adet hazır yüksek dönüşümlü profesyonel kampanya paketi
- `components/VersionHistory.tsx` — Versiyon geçmişi, diff, favori, arşiv
- `components/ABTestPanel.tsx` — A/B varyasyon üret + karşılaştır
- `components/BatchGenerator.tsx` — Tüm modüller için toplu üretim
- `components/CampaignManager.tsx` — Kampanya oluşturma/yönetme
- `components/TemplateLibrary.tsx` — Şablon kaydetme/yükleme/export/import
- `components/MediaLibrary.tsx` — Görsel asset yönetimi
- `components/ExportPanel.tsx` — MD/JSON/HTML export + A4 Yazdır/PDF + kopyala

### Servis ve Motorlar
- `services/adGeneratorService.ts` — AI prompt motoru (`/api/generate` üzerinden) + Akıllı Çevrimdışı Fallback
  - `generateAd()` — Tek reklam üretimi (AI + Offline Fallback)
  - `generateOfflineAd()` — Sıfır bekleme süreli zengin çevrimdışı üretim
  - `generateBatch()` — Toplu reklam üretimi
  - `generateABVariation()` — A/B varyasyon
  - `exportAd()` — MD/JSON/HTML formatlama
- `services/adOfflineEngine.ts` — Tüm modüller ve hedef kitleler için 100% gerçekçi profesyonel reklam DNA'sı
- `services/adSvgIllustrations.ts` — Prof. Dr. Görkem Çetin onaylı yüksek netlikte saf SVG sahneleri
- `services/adComplianceAuditor.ts` — Dr. Ahmet Kaya & Doç. Dr. Leyla Korkmaz MEB 573 KHK, KVKK Madde 6 ve tanı koyucu dil denetçisi
- `services/adVideoGenerator.ts` — HTML5 Canvas + MediaRecorder ile 9:16 ve 16:9 WebM video render motoru

### Hook'lar
- `hooks/useAdGenerator.ts` — step yönetimi, settings state, generate/loading/error
- `hooks/useAdHistory.ts` — localStorage persistence, versiyon geçmişi, diff
- `hooks/useBrandKit.ts` — Marka kiti CRUD (lokal storage)

### Tip Dosyası
- `types/adStudio.ts` — AdStudioTarget, AdAudience, AdTone, AdFormat, AdOutput, AdCampaign, AdTemplate, BrandKit, AdStudioSettings

### Premium Özellikler (17 adet)
1. 5 adımlı sihirbaz
2. 18+ modül/stüdyo hedefi
3. 5 hedef kitle + çoklu seçim + öncelik
4. 5 ton + yüzdelik karışım
5. 7 format (storyboard, video script, social, email, press, brochure, web)
6. Tam marka kiti yönetimi
7. Gelişmiş ayarlar (dil, aciliyet, CTA, sezon, etiket)
8. Canlı önizleme (format bazlı)
9. Versiyon geçmişi + diff karşılaştırma
10. A/B test
11. Toplu üretim
12. Kampanya yönetimi
13. Şablon kütüphanesi (import/export)
14. Medya kütüphanesi (görsel asset)
15. MD/JSON/HTML export
16. Kopyala/İndir
17. Dark glassmorphism design

### Entegrasyon
- Admin dashboard'da `ad_studio` sekmesi
- Tüm modüller hedef olarak seçilebilir
- AI servisi: `/api/generate` endpoint'i (Gemini 2.5 Flash)


---

## 14. Grafik ve Vektörel Görsel Motoru {#grafik-ve-vektörel-görsel-motoru}

**Lider & Direktör**: **Prof. Dr. Görkem Çetin** (Ordinaryüs Baş Grafiker, Vektör/SVG Mimarı & Bilişsel Görsel Sanatlar Direktörü)

### 14.1 HD Kalite Matematik ve Veri Görsel Motoru (`GraphicRenderer.tsx`)
**Dosya Konumu**: `src/components/MatSinavStudyosu/components/GraphicRenderer.tsx` (1533 satır)

**Desteklenen 33 Çeşit Görsel Türü**:
1. **Veri Grafikleri**:
   - `siklik_tablosu` — Sıklık Tablosu (çerçeveli, yüksek kontrastlı sayısal dağılım)
   - `cetele_tablosu` — Çetele Tablosu (5'li gruplanmış çetele çizgileri)
   - `sutun_grafigi` — Sütun Grafiği (dikey/yatay çubuklar, değer etiketleri)
   - `nesne_grafigi` — Nesne Grafiği (sembolik görsel ikonlarla frekans gösterimi)
   - `pasta_grafigi` — Pasta Grafiği (SVG dilimleri, yüzde hesaplamaları, renk lejantı)
   - `cizgi_grafigi` — Çizgi Grafiği (veri noktaları, kesikli/sürekli trend çizgileri)
2. **2D Geometri**:
   - `ucgen`, `dik_ucgen` — Açı, köşe ve kenar uzunluk etiketli üçgenler
   - `kare`, `dikdortgen`, `paralel_kenar`, `cokgen`, `daire` — Kenarlık kalınlığı, iç açı ve yarıçap gösterimleri
   - `dogru_parcasi`, `isin`, `dogru`, `aci`, `simetri` — Temel geometrik kavramlar
   - `kesisen_dogrular`, `dik_kesisen_dogrular`, `paralel_dogrular` — Doğru ilişkileri
3. **3D Geometri**:
   - `kup`, `silindir`, `koni`, `piramit`, `dikdortgenler_prizmasi` — Saydam katmanlar, kesikli arka çizgiler, derinlik hissi
4. **Analitik Matematik**:
   - `koordinat_sistemi`, `koordinat_grafigi`, `koordinat_donusum` — I-IV bölgeler, orijin, (x, y) nokta yerleşimi
   - `sayi_dogrusu` — Eşit aralıklı adımlar, negatif/pozitif sayılar, kesir gösterimleri
5. **Kavramsal ve Olasılık Modelleri**:
   - `kesir_modeli` — Daire ve dikdörtgen üzerinde taranmış kesir parçaları
   - `venn_diyagrami` — Kesişim, birleşim ve fark kümeleri (yarı saydam renk bindirmeleri)
   - `olaslik_cark` — Eşit ve farklı açılı dönen olasılık çarkları

### 14.2 Vektörel SVG Üretim Motoru (`geminiClient.ts` & `generateSvgCode`)
- **Rol**: Her türlü aktivite için saf, temiz ve ölçeklenebilir SVG vektörleri üretir.
- **Standartlar**:
  - `viewBox="0 0 100 100"` standart oran.
  - Sadece geçerli `<svg>` kodu, harici markdown çiti içermez.
  - Disleksiye özel renk paleti: `#4F46E5` (çivit mavisi), `#0D9488` (turkuaz), `#E11D48` (gül kurusu), `#F59E0B` (kehribar), `#1E293B` (koyu arduvaz).
  - Anti-flicker & zero cognitive load: Karmaşık 3D gölgeler ve parlamalar yerine temiz sınır çizgileri (2-4px stroke).

### 14.3 İnfografik ve Şematik Render Motoru (`InfographicRenderer.tsx`)
- **Rol**: Başlık, soru, açıklama, etkinlik ve kaynak bloklarını modüler, A4'e sığacak şekilde düzenler.
- **Tip Güvenliği**: Sıfır `any`, tam `ContentBlock`, `ThemeConfig` ve `CompactA4Config` uyumu.

### 14.4 Etkileşimli Harita ve Çizim Vektörleri
- `TreasureMapSVG.tsx`: Korsan hazine haritası koordinat ve yön bulma simülatörü.
- `TurkeyMapSVG.tsx`: 81 il vektörel Türkiye haritası, coğrafi yön ve konum aktiviteleri.
- `WorldMapSVG.tsx`: Kıtalar ve okyanuslar dünya haritası.
- `GridDrawingSheet.tsx` & `SymmetryDrawingSheet.tsx`: Milimetrik ızgara ve ayna simetri çizim sayfaları.

### 14.5 A4 Kâğıt Baskı ve Bilişsel Ergonomi Kuralları
- **Font**: Zorunlu disleksi dostu `Lexend`.
- **Marjinler**: 10-15 mm kompakt A4 güvenli sınırları.
- **html2canvas Entegrasyonu**: Vektörlerin rasterize edilmeden önce net SVG olarak gömülmesi.


---

## 15. PDF, Baskı ve Çıktı Motoru (PDFGenerator, jsPDF, @react-pdf & A4 Mimarisi) {#pdf-baskı-ve-çıktı-motoru}

**Lider & Direktör**: **Prof. Dr. Zafer Aydın** (Ordinaryüs PDF & Baskı Sistemleri Başmühendisi)

### 15.1 Gerçek PDF Üretim Motoru v4.0 (`PDFGenerator.ts`)
**Dosya Konumu**: `src/utils/print/PDFGenerator.ts`
- **Çalışma Prensibi**: Akıllı mizanpaj (`SmartLayout.buildExportPages`) ile içerik kağıda tam oturan sayfalara bölünür -> `html2canvas` her sayfayı yüksek çözünürlüklü yakalar -> `jsPDF` ile tek PDF dosyasına birleştirir.
- **Kırpma Yok**: Kör piksel dilimleme kaldırıldı; bir soru/kart/ızgara-tablo satırı asla iki sayfaya bölünmez. En-boy oranı korunur, sığmayan içerik küçültülür (asla kırpılmaz).
- **Gerçek Kenar Boşluğu**: İçerik (0,0) yerine `marginMm` (varsayılan 8mm) hizasına basılır; yazıcının basılamaz kenarına taşma olmaz.
- **Marka Alt Bilgisi (v4.0)**: `pdfChrome.stampPdfChrome` tüm sayfalara ince ayırıcı + materyal adı + tarih + `Sayfa n / toplam` basar. Numara iki geçiş gerektirmez; alt bilgi için mizanpajda 6mm bant ayrılır (`footerReservePx`), içerik footer'ın altına taşmaz.
- **PDF Yer İmleri**: Her kaynak sayfa için `outline` bölümü eklenir (`bookmarks: false` ile kapatılabilir).
- **Dosya Boyutu**: Yalnızca `print` kalitesi PNG; `high`/`standard` JPEG (`resolveImageEncoding`). Önceden `high` de PNG idi ve tabletlerde 40–70 MB dosya üretiyordu.
- **Bellek Koruması**: `clampCaptureScale` aşırı büyük sayfalarda yakalama ölçeğini düşürür (sekme çökmesi önlenir).
- **KVKK**: PDF metadata'sı `buildSafePdfMetadata` ile üretilir; öğrenci adı, tanı ve destek profili YAZILMAZ (v3.0'daki tanı-türevli `subject` alanı veri sızıntısıydı, kaldırıldı).
- **Tüm Platformlar**: Masaüstü, tablet ve mobil cihazlarda aynı piksel-mükemmel çıktıyı üretir.
- **Desteklenen Kâğıt Boyutları**:
  - `A4` (210 x 297 mm) — Standart çalışma kâğıtları ve fasiküller
  - `Letter` (216 x 279 mm) & `Legal` (216 x 356 mm)
  - `Extreme_Yatay` (297 x 210 mm) & `Extreme_Dikey` (210 x 297 mm)
- **Kalite Seviyeleri (QUALITY_SCALE_MAP)**:
  - `standard` (scale: 1.5) — Hızlı önizleme ve hafif dosya
  - `high` (scale: 2.0) — Standart dijital paylaşım
  - `print` (scale: 3.0) — 300 DPI matbaa/fiziksel baskı kalitesi
- **Kritik Alt Servisler**:
  - `preloadFontsForCapture()`: Lexend ve Inter web fontlarının tam yüklenmesini bekler, font kaymasını önler.
  - `forceRenderAllPages()`: Sayfalandırma yapılmış çok sayfalı fasiküllerde DOM'daki tüm sayfaları görünür kılar.
  - `hideUIElements()`: `.edit-handle`, `.page-navigator`, `.no-print`, `.overlay-ui` gibi arayüz kontrollerini PDF'te gizler.

### 15.2 ActivityStudio & ExportEngine (`ExportEngine.ts`)
**Dosya Konumu**: `src/components/ActivityStudio/preview/ExportEngine.ts`
- **Formatlar**: `pdf`, `png`, `json`
- **SafePDFMetadata & KVKK Madde 6 Güvenliği**:
  - PDF meta verilerine (Author, Subject, Keywords) öğrenci adı (`studentName`) veya klinik tanı (`learningProfile`) KESİNLİKLE yazılmaz.
  - `sanitizeForKVKK` ve `sanitizeDiagnosticLanguage` fonksiyonları ile tanı koyucu dil temizlenir.
- **Pedagojik Not Standardı**:
  - Sayfa altındaki pedagojik not alanı **11pt** boyutunda kalıcıdır (asla 8pt'ye düşürülemez — Elif Yıldız & Zafer Aydın kuralı).

### 15.3 Sınav Stüdyosu PDF Motoru (`sinavPdfGenerator.ts`)
**Dosya Konumu**: `src/utils/sinavPdfGenerator.ts`
- **Özellikler**: 1 veya 2 sütunlu kompakt A4 LGS/MEB sınav kitapçığı formatı.
- **Karakter Kodlama Normalizasyonu**: Paylaşılan `pdfChrome.pdfSafeText` kullanılır; yalnızca WinAnsi dışı harfler (Ğ, Ş, İ, ı) dönüştürülür, **Ç/Ö/Ü korunur** (eski yerel `tr()` tüm Türkçe harfleri ASCII'ye düşürüyordu: "ÇÖZÜM" → "COZUM").
- **Alt Bilgi**: `stampPdfChrome` ile tüm sayfalar (cevap anahtarı dahil) tek biçimli marka alt bilgisi ve doğru `Sayfa n / toplam` alır. Eski sürümde cevap anahtarı sayfaları numara almıyordu.
- **Dinamik Sütun ve Sayfa Kırma**: Soru yüksekliğini (`y + need > PAGE_H - 14`) hesaplayarak soruları sayfa veya sütun ortasında bölmeden bir sonraki sütuna/sayfaya aktarır.
- **`problemPdfGenerator.ts`** aynı paylaşılan motoru kullanır (metin güvenliği + alt bilgi).

### 15.4 Fasikül PDF Motoru (`buildFasciclePdf.tsx`)
**Dosya Konumu**: `src/utils/buildFasciclePdf.tsx`
- **Teknoloji**: `@react-pdf/renderer` (Native SVG ve metin render motoru).
- **Öğeler**:
  - Kurumsal kapak sayfası (4 tema x 6 pastel palet seçimi).
  - Yarı saydam arka plan filigranı (`watermarkText`: "EduMind / Özel Eğitim", opacity: 0.06, rotate: -45deg).
  - Otomatik içindekiler tablosu (`FascicleTableOfContentsPage`).
  - Sayfa numaralandırma ve dipnot yönetimi.

### 15.5 Toplu Dışa Aktarma Motoru (`useBatchExport.ts` & `BatchExportManager.tsx`)
**Dosya Konumu**: `src/components/UniversalWorksheetViewer/hooks/useBatchExport.ts`
- Çoklu çalışma kâğıdını arka planda asenkron işleyerek toplu PDF veya JSON zip paketi oluşturur.
- İlerleme yüzdesi, iptal desteği ve başarısız sayfaları otomatik yeniden deneme (`retryFailed`) mimarisi.

### 15.6 Akıllı Mizanpaj Motoru (`SmartLayout.ts`)
**Dosya Konumu**: `src/utils/print/SmartLayout.ts`
- **Amaç**: A4'e sığmayan içeriğin rastgele bir satırdan kesilip anlamsız biçimde sonraki sayfaya akmasını engeller.
- **Çalışma Prensibi**: Sayfa klonu ekran dışı ölçüm sahnesine (`#bdmind-export-stage`) alınır, gerçek `getBoundingClientRect` ölçümleriyle paketlenir.
- **Bölme Kuralları**:
  - Kart / soru / etkinlik birimi → ASLA bölünmez, tamamı sonraki sayfaya taşınır.
  - CSS Grid → satır bütünlüğünde bölünür (`grid-template-columns` korunur).
  - Tablo → satır bütünlüğünde bölünür, `thead` her parçada tekrarlanır.
  - Tek parça görsel/SVG → en fazla %50 küçültülerek tek sayfaya sığdırılır (scale-to-fit).
- **Boşluk Doldurma (v3.1)**: Bir blok kalan alana sığmadığında artık körlemesine sonraki sayfaya atılmaz. `planRowSplit` ile ızgara/tablo **kalan alanı dolduracak kadar satır** alır; kalan satırlar sonraki sayfaya geçer. Böylece sayfa sonunda devasa beyaz boşluk oluşmaz ve ızgara kareleri anlamsız biçimde bölünmez. Tek satırlık/okunamaz artık parçalar (`MIN_SPLIT_HEAD_HEIGHT`) üretilmez.
- **Ölçüm Sırası**: `releaseOversizedMinimumHeights` artık mizanpajdan **önce** çalışır; `minHeight: 297mm` kilidi ölçümü şişirip her çıktının sonuna boş sayfa eklemez.
- **Dengeleme**: `rebalanceChunks` ve yeni grup dengelemesi son sayfada tek öğe kalmasını engeller.
- **Devam Rozeti**: Sonraki sayfaların başına `Devam · n/toplam` rozeti eklenir; rozet yüksekliği yalnızca gerçekten çok sayfa varsa düşülür.
- **Sayfa Koruması**: `releaseOversizedMinimumHeights` studyolardaki `minHeight: 297mm` kilidini kaldırarak hayalet boş sayfaları önler.
- **Saf Çekirdek**: `chunkByHeights`, `rebalanceChunks`, `planBreakOffsets`, `resolvePageBox` DOM'suz test edilebilir (`tests/smartLayout.test.ts`).
- **Footer Bandı**: `PaginateOptions.footerReservePx` ile sayfa altında alt bilgi bandı ayrılır. PDF, yazdırma ve canlı önizleme aynı değeri geçirir → üç çıktıda sayfa sayısı ve sayfa sonları birebir aynıdır.
- **Kullananlar**: `PDFGenerator`, `OverlayPrinter.print`, `PaginatedPreview`, `snapshotService` (PNG/ZIP).

### 15.6b Paylaşılan PDF Chrome Katmanı (`pdfChrome.ts`)
**Dosya Konumu**: `src/utils/print/pdfChrome.ts`
- **`pdfSafeText`**: WinAnsi güvenli metin (Ğ/Ş/İ/ı dönüşür; Ç/Ö/Ü korunur; tipografik tırnak-tire-üç nokta ve emoji temizlenir).
- **`buildSafePdfMetadata` / `applySafePdfMetadata`**: KVKK Madde 6 uyumlu metadata (beyaz liste: title, author, subject, keywords, creator).
- **`stampPdfChrome`**: Tüm sayfalara marka alt bilgisi + `Sayfa n / toplam`; `addPdfOutlines` yer imleri.
- **`fitImageInBox`**: Bitmap'i en-boy oranını koruyarak kutuya sığdırır ve ortalar (asla kırpmaz).
- **`resolveImageEncoding`**: `print` → PNG, `high` → JPEG 0.94, `standard` → JPEG 0.86.
- **`clampCaptureScale`**: 24 MP üstü yakalamalarda ölçeği güvenli aralığa çeker.
- **Testler**: `tests/printPdfChrome.test.ts` (23 test).

### 15.7 Yazdırma Teması & Mürekkep Tasarrufu (`theme-print.css`)
**Dosya Konumu**: `src/styles/theme-print.css`
- `@media print` altında tüm glassmorphism arka planları, bulanıklıkları ve renkli kutuları temizler.
- Yazıcı mürekkebini korumak için saf beyaz arka plan ve net siyah metin (`--text-primary: #000000`) zorlar.
- Disleksi fontu `Lexend`'i fiziksel kâğıt üzerinde en yüksek optik netlikte tutar.
- **Baskı Güvenlik CSS'i** (`PrintSafetyCSS.ts`): `orphans/widows: 3`, başlık-içerik ayrılmaması ve kart/tablo satırı `break-inside: avoid` kuralları. Ayrıca **boşluk kompaktlaştırma** katmanı (`row-gap: 3mm`, `.gap-12/16/20 → 4mm`, `space-y-* → 3mm`) ekran için tasarlanmış devasa boşlukların A4'e basılmasını engeller; `.bdmind-print-wrapper:empty` gizlenir.
- **Boş Sayfa Kalkanı**: `print-exact` artık `height: 297mm` + çift padding almaz; `@page` 8mm marjıyla birlikte her görselin arkasına ikinci boş sayfa ekleyen kilit kaldırılmıştır. `buildCapturedPrintOverlay` görselleri `min-height: 0` ile en-boy oranında basar.
- **Satır Bütünlüğü (SmartGridPaginator)**: Grid bölme, `grid-template-columns` sayısından satır grupları çıkarır; yarım satır tek başına sonraki sayfaya taşınmaz.

---




**NOT**: Bu belge, tüm ajanların bdmind uygulamasını tam olarak anlaması için oluşturulmuştur. Her geliştirme öncesi ilgili modül bölümü okunmalıdır.



---

## 15. Baskı, PDF ve Render Bütünlüğü Güncellemeleri (2026-12-06)

### 15.1 UnifiedPrintEngine v2 & Tek Sayfa A4 Sığdırma
- **`printService.generatePdf`**: Tüm PDF üretimi `UnifiedPrintEngine` üzerinden yönlendirilir.
- **`api/export-pdf.ts`**: Sunucu taraflı PDF dışa aktarma endpoint'i ve Türkçe karakter (`Latin-1`) font normalizasyonu.
- **`fitToSinglePage` & `SINGLE_PAGE_ITEM_BUDGET`**: A4 varsayılan yoğunluk önerileri; açık kullanıcı soru sayısını kırpmaz ve fazla içerik devam sayfalarına ayrılır.
- **KVKK & Kalite**: KVKK DOM maskeleme, vektör QR kod üretimi, canvas → `<img>` anlık görüntü dönüştürme ve A4 MediaBox normalizasyonu.

### 15.2 Sıfır Boş Sayfa & İnfografik Yönlendirmesi (65/65 Aktivite)
- **`src/constants.ts`**: 65/65 arayüz aktivitesi eksiksiz kategorize edilmiştir.
- **`SheetRenderer.tsx`**: Tüm `INFOGRAPHIC_*` türleri `InfographicRenderer` ile korunur; `INFOGRAPHIC_CONCEPT_MAP` → `ConceptMapSheet` yönlendirmesi ve blok içerik guard'ı aktiftir.
- **`SemanticLinkerSheet.tsx`**: Disleksi dostu temiz A4 anlamsal eşleştirme bileşeni (`LegacyRenderer` üzerinden).
- **`FascicleContentNormalizer`**: Fasikül önizlemesi için içerik şekli normalizasyonu.

### 15.3 Yeni Beceriler (Skills)
- **Tiptap (`.agents/skills/tiptap/SKILL.md`)**: Tiptap editör kurulumu, extension geliştirme, iş birliği (collaboration), yorumlar, AI özellikleri ve doküman dönüşümü.

---

## 16. İçerik Motoru Hardening & Görünüm Ayarları Sistemi (2026-12-31)

### 16.1 İçerik Motoru (Content Engine) Hardening

- `AdminContentEngine` quickLinks listesine `approvals`, `vision_approvals`, `feedbacks`, `ad_studio` eklendi; tüm alt modüllere tek tıkla erişim.
- `AdminDraftReview` rafine edilmiş veriye `pedagogicalNote` alanı eklendi; `refineActivityDraft` şemasına `pedagogicalNote` dahil edildi.
- `AdminActivityManager` AI zenginleştirme ve varsayılan `pedagogicalNote` desteği eklendi.
- Plan belgesi: `docs/superpowers/plans/2027-01-01-content-engine-hardening.md`.

### 16.2 Görünüm Ayarları (Appearance Settings) — Kalıcı, Premium ve Erişilebilir Sistem

- **Kalıcılık**: `theme` ve `uiSettings` Firestore kullanıcı belgesine kaydedilir; oturum açıldığında geri yüklenir (`src/types/user.ts`, `src/services/authService.ts`, `src/App.tsx`).
- **Premium Temalar**: 4 yeni tema eklendi: `slate-pro`, `midnight`, `graphite` (karanlık), `pearl` (açık). Yeni ana tema `anthracite-light` (açık premium antrasit, logo altın vurgu) eklendi ve varsayılan tema olarak ayarlandı. Premium tema grubunda tekrar eden "Premium" etiketi kaldırıldı.
- **Canlı Kontroller**: doygunluk, kontrast, köşe yuvarlaklığı, cam yoğunluğu, kompakt mod, animasyon seviyesi; `useGlobalSettings` üzerinden canlı CSS değişkenlerine uygulanır.
- **Erişilebilirlik**: renk körlüğü filtreleri (protanopia/deuteranopia/tritanopia), okuma cetveli (fare izleme), OS tercihleri (prefers-color-scheme/reduced-motion/high-contrast) otomatik algılama; WCAG kontrast uyarıları; klavye ok tuşu navigasyonu.
- **İçe/Dışa Aktarma & Yazdırma**: ayarlar JSON olarak içe/dışa aktarılabilir; yazdırma desteği eklendi.
- **Admin Varsayılanı**: admin kullanıcılar için varsayılan görünüm ayarları yükleme (`App.tsx`).
- **Smoke Testler**: `tests/appearanceSettingsSmoke.test.ts` (3 test geçti): tema sayısı ve yeni temalar.
- **Kontroller**: `tsc --noEmit` 0 hata, `eslint src api` 0, `npm run build` başarılı.

### 16.3 İlgili Dosyalar

- `src/types/core.ts`: `AppTheme`, `UiSettings` (yeni alanlar: `colorBlindnessMode`, `readingRuler`, `autoOsSettings`).
- `src/components/SettingsModal.tsx`: `THEME_GROUPS` (export edildi), tema seçimi, erişilebilirlik kontrolleri, içe/dışa aktarma, admin varsayılanı, WCAG kontrast yardımcıları.
- `src/hooks/useGlobalSettings.ts`: tema/karanlık sınıfı, canlı CSS değişkenleri, OS tercihleri, renk körlüğü, okuma cetveli.
- `src/styles/tailwind.css`: renk körlüğü filtreleri, yüksek kontrast, okuma cetveli CSS.
- `src/store/useUIStore.ts`: varsayılan `uiSettings`.
- `src/App.tsx`: kullanıcı görünüm ayarlarını yükleme ve admin varsayılanı uygulama.

### 16.4 Commitler

- `51161696` (kalıcılık), `c2ea216e` (premium temalar+canlı), `63bd2243` (takip iyileştirmeleri) — push edildi.

---

## 17. Tema Yüzeyleri, Blok Özelleştirme ve Otomatik Kontrast (2027-01-01)

### 17.1 15 Premium Full Tema + Tema Renkli Yüzeyler
- `src/styles/theme-tokens.css`: 5 renk ailesi × 3 ton (sapphire, emerald, amethyst, coral, sandstone; `-light`, `-mid`, `-soft`) toplam 38 tema. Premium temalarda `--bg-paper` beyaz yerine tema ailesi tonuna bağlandı; panel kağıdı, kartlar ve paneller tema rengini alır.
- Yeni yüzey token'ları (tüm temalarda geçerli): `--surface-chrome`, `--surface-panel`, `--surface-panel-alt`, `--surface-sidebar`, `--surface-header`, `--panel-border`. Varsayılan olarak `--surface-chrome` → `--bg-secondary`, `--surface-panel` → `--bg-paper`.
- Kenar çubuğu (`Sidebar.tsx` → `.surface-sidebar`) ve logo bloğunu içeren üst çubuk (`AppHeader.tsx` → `.surface-header`) ayrı yüzey token'ları kullanır. Ayarlar paneli `.surface-panel` kullanır; arka perdesi bulanıksız (`bg-black/30`) açılır ve açıkken tema değişimi arkadaki uygulamada anında görülür.
- Panel yüzeyleri varsayılan olarak nettir (`backdrop-filter: none`); cam efekti yalnızca "Cam" tasarımı seçilince açılır (`theme-premium.css` `.panel-design-glass`).

### 17.2 Blok ve Panel Tasarımı (Görünüm Ayarları)
- `UiSettings` yeni alanlar: `blockDesign` (`theme | solid | gradient | elevated | glass`), `blockBgColor` (paneller), `sidebarColor`, `headerColor` (boş = tema rengi).
- Ayarlar panelinde "Blok ve Panel Tasarımı" bölümü: 5 tasarım ön izlemesi, hazır renk paletleri, özel renk seçici ve "Temaya Dön". Her renk seçici için zemine göre otomatik metin kontrastı (`Okunur X:1` / `Düşük kontrast X:1`) gösterilir.
- `useGlobalSettings.ts` → `buildSurfaceOverrides` (`src/utils/appearanceSurfaces.ts`): seçilen panel rengi `--surface-panel`, `--bg-paper`, `--surface-glass`, `--surface-elevated`, `--surface-sidebar`, `--surface-header` değişkenlerini; kenar çubuğu/üst çubuk renkleri kendi yüzey token'larını ve `data-sidebar-custom` / `data-header-custom` niteliklerini ayarlar.

### 17.3 Otomatik Kontrast ve İzolasyon
- `src/utils/colorContrast.ts`: `normalizeHexColor`, `parseHexColor`, `relativeLuminance`, `contrastRatio`, `deriveSurfacePalette`. Koyu zeminde açık (`#f8fafc`), açık zeminde koyu (`#0f172a`) metin paleti seçer; ikincil/ soluk metin ve kenarlık renklerini de üretir. Seçilen renklerle WCAG AA (4.5:1) kontrolü yapılır, düşükse uyarı etiketi gösterilir.
- `src/styles/theme-tokens.css`: `.preview-surface` ve alt öğeleri `!important` ile açık tema token'larına sabitlenir; `.preview-surface` içindeki yüzeylerde degrade/blur kapalıdır. `.worksheet-page` izolasyonu ve `@media print` kuralları değişmedi; yazdırma ve ön izleme özel blok renginden etkilenmez.
- `src/styles/tailwind.css`: koyu sabit panel sınıfları (`bg-zinc-700..950`, `border-zinc-700/800`, `text-zinc-100..600`) için tema köprüsü eklendi; `text-white` taşıyan bilinçli koyu kartlar, `.worksheet-page` ve `.preview-surface` kapsam dışıdır.

### 17.4 Özel Temalarım (Kullanıcı Şablonları)
- `src/utils/themeCustomization.ts`: `CustomThemePreset` (`id`, `name`, `baseTheme`, `blockDesign`, `blockBgColor`, `sidebarColor`, `headerColor`, `createdAt`), `createCustomTheme`, `sanitizeCustomTheme`, `parseCustomThemes`, `serializeCustomThemes`. Karanlık temalar 2027-01-01'de yumuşatıldı: tüm karanlık paletlerde zemin antrasit aralığına çekildi (bg-primary ~#202128–#303A50), paneller belirgin açık tonda (`--bg-paper` +14-18 ton) ve kenarlıklar/vurgu renkleri güçlendirildi. 4 yeni premium antrasit tonu eklendi: `anthracite-mist`, `anthracite-steel`, `anthracite-ember`, `anthracite-sage` (toplam 42 tema). `localStorage` anahtarı: `bdmind-custom-themes` (cihaz önbelleği). Özel temalar ayrıca kullanıcı profilinde `customThemes` alanı olarak Firestore `users/{uid}` dokümanına kaydedilir ve girişte profil üzerinden yüklenir; böylece aynı hesapla başka cihazda otomatik gelir.
- `SettingsModal.tsx`: mevcut tema + blok ayarları adla kaydedilir, "Uygula" ile geri yüklenir, silinebilir. Ayarları dışa/içe aktarma JSON'u `customThemes` alanını da taşır ve içe aktarmada kimliğe göre birleştirilir.

### 17.5 Testler ve Doğrulama
- `tests/appearanceSurface.test.ts`: kontrast/otomatik palet, panel-kenar çubuğu-üst çubuk ayrı renkleri, özel tema doğrulama ve tekilleştirme, CSS izolasyon (ön izleme, çalışma kağıdı, yazdırma blur sıfırlama) ve ayarlar paneli kuralları.
- `tests/appearanceSettingsSmoke.test.ts`: 38 tema ve 15 premium full tema kontrolü.
- Math Studio panelleri (`MathStudio/panels/*`) ve Assessment (`AssessmentModule.tsx`, `AssessmentReportViewer.tsx`) sabit koyu renkleri tema token'larına/otomatik köprüye taşındı; rapor içeriği (beyaz kağıt) ve bilinçli koyu vurgu kartı korunur.

### 17.6 İlgili Dosyalar
- `src/styles/theme-tokens.css`, `src/styles/tailwind.css`, `src/styles/theme-premium.css`
- `src/components/SettingsModal.tsx`, `src/components/Sidebar.tsx`, `src/components/AppHeader.tsx`
- `src/hooks/useGlobalSettings.ts`, `src/store/useUIStore.ts`, `src/types/core.ts`
- `src/utils/colorContrast.ts`, `src/utils/appearanceSurfaces.ts`, `src/utils/themeCustomization.ts`
- `tests/appearanceSettingsSmoke.test.ts`, `tests/appearanceSurface.test.ts`
