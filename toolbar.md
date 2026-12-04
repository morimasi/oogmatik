# Hibrit Belge & Vektör Stüdyosu → Global Etkinlik Ana Düzenleyicisi Dönüşüm Planı (`toolbar.md`)

> **Konsey Onayı**: 10 Ordinaryüs Lider Uzman (Prof. Dr. Görkem Çetin, Prof. Dr. Zafer Aydın, Elif Yıldız, Dr. Ahmet Kaya, Bora Demir, Selin Arslan, Emre Tan, Dr. Canan Kaya, Doç. Dr. Leyla Korkmaz, Kaan Arslan)
> **Kural #0**: Her içerik gerçek bir çocuğa ulaşır. Mevcut 65+ global etkinliğin, sol özelleştirme panelinin (`GeneratorView`), müfredat/BEP kilidinin, sayfalama motorunun ve baskı sisteminin tek bir işlevi dahi bozulmayacaktır.

---

## 1. Mevcut Mimari Analizi (Gerçek Kod Tabanı Bulguları)

### 1.1 Global Çalışma Kâğıdı Akışı
- **Seçim & Sol Panel**: `App.tsx` → `Sidebar.tsx` (`296px` genişlik, `currentView === 'generator' && selectedActivity`) → `GeneratorView.tsx` + `useActivitySettings.ts` (`localStorage` anahtarı `activity_settings_v1_${activityId}`).
  - `activeCurriculumSession` aktifken `difficulty`, `topic` ve `activeStudent` kilitlenir.
  - `Sidebar.tsx:handleGenerate` → `activityService.generate(...)` → `App.tsx:handleSetWorksheetData` (otomatik geçmiş, istatistik, öğrenci kaydı ve müfredat tamamlama yan etkileri).
- **Önizleme & Render**: `ContentArea.tsx` → `paginationService.process(...)` → `UniversalPreviewFrame.tsx` → `UniversalWorksheetWrapper.tsx` → `SheetRenderer.tsx`.
  - *Not*: `src/components/Worksheet.tsx` ana üretim akışında kullanılmamaktadır (yalnızca `OCRResults.tsx` tarafından kullanılır).
  - **İki Render Yolu**:
    1. **Modern Blok Mimarisi**: `layoutArchitecture.blocks` (`legacyMirror !== true`) → `UnifiedContentRenderer.tsx` → `SortableBlockItem.tsx` + `BlockRenderer.tsx`.
    2. **Özel Şablon (Legacy) Mimarisi**: `LegacyRenderer.tsx` / özel `*Sheet` bileşenleri → `A4PageShell.tsx`.
    - `A4PageShell` + `a4LegacyBridge.ts` (`legacyMirror: true`) sayesinde özel şablonlu sayfalarda bile tıklanan öğeler ayna bloklara eşlenip düzenlenebilir.
- **Üst Araç Çubuğu (`Toolbar.tsx` → `ActionModule.tsx`)**:
  - `ContentArea.tsx` içinde yalnızca `currentView === 'generator'` ve veri varken render edilir.
  - İçerdiği kritik işlevler: `BUGÜNÜ TAMAMLA`, Undo/Redo (`useA4EditorStore`), Baskı Önizleme, `ZoomGroup` (`useAppStore.zoomScale`), `PDF`, `YAZDIR`, `YAZDIR V2`, `Snapshot`, `STÜDYO` menüsü (Komut Paleti `Ctrl+K`, Üretim Denetimi, Cevap Anahtarı `off|overlay|appendix`, 2 Sayfa/Yaprak, Kesme Çizgileri, Vektörel PDF, Word `.doc`, Panoya Kopyala), `Kaydet`, `Ata`, `Paylaş`, `Fasiküle Ekle`, `A4 Tasarımcı` (`isEditorOpen`), `Geri Bildirim`.
- **Atıl / Bağlı Olmayan Düzenleme Katmanları**:
  - `EditableText` (`useAppStore.isEditMode`) — UI'da tetikleyicisi yok.
  - `UniversalWorksheetWrapper` (`useCreativeStore.designMode` → `UniversalCanvas` / `ExcalidrawCanvas`) — UI'da tetikleyicisi yok.
  - `DrawLayer.tsx` — hiçbir yerde import edilmemiş.

### 1.2 Diğer Stüdyolarla İlişki
- **Bağımsız Tam Ekran Stüdyolar**: `hybrid-studio` (`HybridEditorPage`), `activity-studio`, `infographic-studio`, `sari-kitap-studio`, `kelime-cumle-studio`, `sinav-studyosu`, `mat-sinav-studyosu`, `mat-problem-studyosu`, `fascicle-studio`, `ai-okuma-studio`, `ocr`. Bunlar `App.tsx` içinde kendi tam ekran görünümlerinde çalışır ve `useA4EditorStore` / global `Toolbar` ile çakışmaz.
- **Fasikül Stüdyosu (`useFascicleStore`)**: `ActionModule` içindeki "Fasiküle Ekle" düğmesiyle global etkinliklerden veri alır.
- **Stil Ayarları (`StyleSettings`)**: `App.tsx` içinde `useState` ile tutulur ve `ContentArea` → `A4PageShell` / `UnifiedContentRenderer` → `.worksheet-page` CSS değişkenlerine (`--worksheet-font-size`, `--worksheet-line-height`, `--worksheet-letter-spacing`, vb.) aktarılır.

---

## 2. Hedef Mimari: Çift Katmanlı Birleşik Hibrit Motor

Neden `SheetRenderer`'ı silip yerine sıfırdan Tiptap+Fabric koymak **yanlış** olur?
- Sudoku, Kelime Avı, Labirent, Saat Okuma, İnfografik gibi 65 özel etkinliğin React şablonları; `StyleSettings` canlı tipografi/aralık tepkileri, `paginationService`, `answerKeyMode` ve `a4LegacyBridge` tamamen React DOM + `WorksheetData` üzerine kuruludur.

**Doğru Çözüm — Çift Katmanlı Hibrit Mimari**:
1. **Taban Katman (Mevcut `SheetRenderer` %100 Korunur)**:
   - Modern (`UnifiedContentRenderer`) ve Legacy (`A4PageShell` + `LegacyRenderer`) sayfalar `.worksheet-page` (`794×1123px`) olarak render edilmeye devam eder.
   - Sol `Sidebar` / `GeneratorView` ve tüm `StyleSettings` kontrolleri hiçbir kırılma olmadan çalışır.
2. **Sayfa Üstü Vektör Katmanı (`VectorCanvas` Overlay)**:
   - Her `.worksheet-page` içine `z-20` konumunda şeffaf bir `VectorCanvas` (Fabric v6) bindirilir.
   - Verisi her sayfa nesnesinde `page.vectorOverlay?: CanvasSnapshot` alanında saklanır.
   - **İçerik Modu (`vectorEditing = false`)**: `VectorCanvas` `pointer-events: none` olur; tıklamalar doğrudan `SortableBlockItem` / `A4PageShell` (`a4LegacyBridge`) üzerine düşer (metin düzenleme, blok seçme, sıralama).
   - **Vektör / Çizim Modu (`vectorEditing = true`)**: `VectorCanvas` `pointer-events: auto` olur; öğretmen üretilmiş herhangi bir etkinliğin üzerine doğrudan kalem, fosforlu vurgulayıcı, lazer, 12 geometrik şekil, ok, yapışkan not, metin kutusu, KaTeX formül, 33 tip HD grafik, AI SVG vektör, QR kod veya görsel ekleyebilir.
3. **Birleşik Üst Araç Çubuğu (`Toolbar.tsx` + `HybridToolbarStrip`)**:
   - Üst `Toolbar` 2 katmanlı (kompakt, katlanabilir) bir **Hibrit Komuta Merkezi**ne dönüşür:
     - **Üst Satır (Sabit Çekirdek)**: `BUGÜNÜ TAMAMLA` | `İçerik / Vektör` geçiş hapı | Birleşik Geri Al / Yinele | Baskı Önizleme | Yakınlaştırma (`ZoomGroup` + `Sığdır`) | Çıktı (`PDF`, `YAZDIR`, `YAZDIR V2`, `PNG`, `DOCX`, `STÜDYO`) | `Kaydet`, `Ata`, `Paylaş`, `Fasiküle Ekle` | `Tasarımcı / Katmanlar` aç-kapa.
     - **Alt Satır (Bağlamsal Araç Şeridi)**:
       - *Vektör Modunda*: `HybridEditor` araç çubuğunun tamamı (Kalem, Fosforlu, Lazer, 12 Şekil, Metin Kutusu, Yapışkan Not, Damgalar, Görsel/SVG İçe Aktar, 33 Tip HD Grafik, KaTeX Formül, AI Vektör, ISO QR Kod, Çizgi/Dolgu/Kalınlık/Opaklık/Punto, Cetvel, Izgara).
       - *İçerik Modunda*: Seçili blok için hızlı tipografi/hizalama/blok ekleme kısayolları (veya sade tek satır görünümü).
4. **Birleşik Sağ Denetçi (`A4EditorPanel` + `LayersAndPropertiesPanel`)**:
   - `İçerik Modu`nda veya bir etkinlik bloğuna tıklandığında `A4EditorPanel` (`Ekle`, `Katman`, `İçerik`, `Stil`, `Sayfa`, `Denetim`) açılır.
   - `Vektör Modu`nda veya bir vektör nesnesi seçildiğinde `LayersAndPropertiesPanel` (vektör katman ağacı, kilitle/gizle, X/Y/W/H/açı/opaklık, görsel baskı filtreleri) görünür.

---

## 3. Aşamalı Uygulama Planı (Fazlar)

### Faz 1: Veri Şeması & Birleşik Geçmiş Köprüsü (Sıfır Kırılma Temeli)
- **Dosyalar**: `src/types/core.ts`, `src/store/useA4EditorStore.ts`, `src/services/paginationService.ts`
- **İşler**:
  1. `SingleWorksheetData` arayüzüne opsiyonel `vectorOverlay?: CanvasSnapshot` ve `backgroundPattern?: BackgroundPattern` alanları ekle.
  2. `useA4EditorStore` içine `vectorEditing: boolean`, `activeVectorTool: VectorTool`, `vectorStyle: VectorStyle`, `activePageIndex: number`, `selectedVectorIds: string[]` durumlarını ekle.
  3. `updatePageVectorOverlay(pageIndex, snapshot)` mutasyonunu `applyMutation` üzerinden geçir; böylece hem blok düzenlemeleri hem vektör çizimleri **tek Ctrl+Z / Ctrl+Y geçmiş yığınında** birleşsin.
  4. `paginationService.ts`: `vectorOverlay` alanını sayfalama sırasında yalnızca ilgili sayfada koru (kopyalara çoğaltma).

### Faz 2: Sayfa İçi Şeffaf Vektör Katmanı Entegrasyonu
- **Dosyalar**: `src/components/SheetRenderer/A4PageShell.tsx`, `src/components/SheetRenderer/UnifiedContentRenderer.tsx`, `src/components/hybrid-editor/components/VectorCanvas.tsx`
- **İşler**:
  1. `VectorCanvas` örneğini `.worksheet-page` DOM düğümüne bağlanan bir `ResizeObserver` ile gerçek render boyutlarına (`usePaperSizeStore` `Extreme_Dikey` vb. + `styleSettings.orientation` dikey/yatay) dinamik olarak eşitleyip `A4PageShell` ve `UnifiedContentRenderer` sayfa kabuklarına `z-20` şeffaf katman olarak yerleştir.
  2. `vectorHandlesRef` haritası (`pageIndex → VectorCanvasHandle`) oluştur; herhangi bir `.worksheet-page` tıklandığında `activePageIndex` güncellensin ve `activePageIndex` değiştiğinde `layers` listesi `handle.getLayers()` ile anında senkronlansın.
  3. `vectorEditing` kapalıyken `pointerEvents: 'none'`, açıkken yalnızca aktif sayfada (`pageIndex === activePageIndex`) `pointerEvents: 'auto'` yap.
  4. Baskı/PDF/Snapshot öncesinde `discardActiveObject()` tetikleyerek seçim tutamaçlarının çıktıya girmesini önle.
  5. Mevcut `DrawLayer.tsx` ve `UniversalWorksheetWrapper` içindeki atıl `designMode` bağımlılıklarını temizleyip tek doğruluk kaynağı olarak `VectorCanvas` kullan.

### Faz 3: Birleşik Hibrit `Toolbar` & Modallar
- **Dosyalar**: `src/components/Toolbar.tsx`, `src/components/Toolbar/ActionModule.tsx`, `src/components/ContentArea.tsx`
- **İşler**:
  1. `ActionModule` içine `İçerik / Vektör` geçiş düğmesini ve `Vektör` modundayken açılan `HybridVectorToolbar` alt şeridini ekle.
  2. `MathFormulaModal`, `ChartDiagramModal`, `AIVectorModal`, `QRCodeModal` ve `VECTOR_STAMPS` menüsünü `Toolbar` üzerinden `vectorHandlesRef.get(activePageIndex)` hedefine bağla.
  3. Üst çizim stili (`Çizgi / Dolgu / Kalınlık / Opaklık / Punto`) değiştiğinde hem `vectorStyle` güncellensin hem seçili vektör nesnesine anında uygulansın (`updateSelection`).
  4. `ActionModule`'ün mevcut tüm çıktıları (`PDF`, `YAZDIR`, `YAZDIR V2`, `Snapshot`, `Vektörel PDF`, `Word`, `Kaydet`, `Fasiküle Ekle`) `.worksheet-page` DOM'unu yakaladığı için vektör çizimlerini otomatik olarak baskıya ve PDF'e dahil eder; Word çıktısında da `vectorOverlay` PNG'si gömülerek veri kaybı önlenir.

### Faz 4: Birleşik Sağ Denetçi & Klavye Kısayolları
- **Dosyalar**: `src/components/A4Editor/A4EditorPanel.tsx`, `src/components/hybrid-editor/components/LayersAndPropertiesPanel.tsx`
- **İşler**:
  1. Çift sağ panel çakışmasını önlemek için `LayersAndPropertiesPanel`'i `A4EditorPanel` içine `"Vektör"` sekmesi olarak entegre et (`vectorEditing === true` olduğunda otomatik öne gelsin).
  2. Kısayol çakışmalarını önle: `isTypingTarget(e.target)` (`INPUT`, `TEXTAREA`, `SELECT`, `isContentEditable`, `.ProseMirror` ve Fabric metin düzenleme `textarea`'sı) dışındayken `V, P, H, R, O, T, Y, L, A, Shift+A, M, N` vektör araçları, `Ctrl+Z/Y` birleşik geçmişi, `Ctrl+D` çoğaltma, `Delete` silme, `Esc` seçim temizleme ve ok tuşlarıyla 1px / Shift+10px kaydırma çalışsın.

### Faz 5: Kalıcılık, Fasikül, Baskı & Test Doğrulaması
- **Dosyalar**: `src/services/worksheetService.ts`, `src/hooks/useWorksheetManager.ts`, `src/styles/theme-print.css`, `tests/globalHybridToolbar.test.ts`
- **İşler**:
  1. Kaydedilen çalışma kâğıtlarında (`SavedWorksheetsView`) `vectorOverlay` JSON'unun Firestore/LocalStorage'a kayıpsız yazıldığını ve geri yüklendiğinde `VectorCanvas`'a yüklendiğini doğrula.
  2. `Fasiküle Ekle` akışında `vectorOverlay` bulunan sayfaların fasikül önizleme ve PDF çıktısında da göründüğünü doğrula.
  3. `@media print` altında `.worksheet-page` içindeki `<canvas>` katmanının 1:1 ölçekle taşmadan basıldığını doğrula.
  4. Vitest birim testleri (`vectorOverlay` + `applyMutation` undo/redo + `paginationService` koruma + `isTypingTarget` kısayol izolasyonu), `npx tsc --noEmit`, ESLint ve `npm run build` ile %100 sıfır hata doğrula.

---

## 4. Korunması Zorunlu Kurallar & Risk Matrisi

| Risk Alanı | Koruma Kuralı |
|---|---|
| **Sol Özelleştirme Paneli (`GeneratorView`)** | `SidebarProps`, `useActivitySettings` (`activity_settings_v1_*`), `getActivityConfigComponent` ve `activeCurriculumSession` kilitleri hiç değiştirilmeyecek. |
| **Legacy Etkinlik Şablonları** | `legacyMirror: true` işareti ve `a4LegacyBridge` senkronu korunacak; `VectorCanvas` yalnızca üst katman (`vectorOverlay`) olarak eklenecek. |
| **Çocuk & Klinik Güvenliği** | `pedagogicalNote` koruması, `Lexend` font kilidi, tanı koyucu dil yasağı ve `answerKeyMode` öğrenci çıktısı izolasyonu aynen korunacak. |
| **Baskı & `.worksheet-page` Kontratı** | Tüm sayfalar `.worksheet-page` sınıfını ve `data-a4-styled="true"` / `#print-container` yapısını koruyacak. |
| **Bağımsız Stüdyolar** | `HybridEditorPage` (`hybrid-studio`), `MathStudio`, `SinavStudyosu`, `MatSinavStudyosu`, `SariKitapStudio`, `FascicleStudio` vb. tam ekran stüdyoların kendi çalışma alanları etkilenmeyecek. |
