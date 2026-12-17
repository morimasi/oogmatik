# Super Türkçe Stüdyosu (MEB 2024-2025 · Premium Anlama Merkezi) — Fullstack Final Mimari ve Entegrasyon Planı

> **Durum:** 10 Ordinaryüs Uzman Konseyi Onaylı · Fullstack Final Sürüm  
> **Kapsam:** [`src/components/SuperStudio/index.tsx`](file:///c:/Users/Administrator/Desktop/oogmatik/src/components/SuperStudio/index.tsx), [`src/services/generators/superStudioGenerator.ts`](file:///c:/Users/Administrator/Desktop/oogmatik/src/services/generators/superStudioGenerator.ts), Backend API (`api/`), NLP/TTS Servisleri, A4/PDF Render Motoru

---

## 1. 10 Ordinaryüs Uzman Konseyi Değerlendirmesi

Plan, projenin çekirdek uzman konseyi tarafından değerlendirilmiş ve aşağıdaki kritik kararlarla fullstack seviyeye yükseltilmiştir:

1. **Elif Yıldız (Pedagoji Direktörü):** Her şablonda `pedagogicalNote` zorunludur; ilk etkinlik maddesi mutlaka özgüven inşa edici (kolay) başlar; `Lexend` fontu ve ZPD (Yakınsal Gelişim Alanı) uyumu Ateşman/Bezirci-Yılmaz okunabilirlik skoruyla otomatik denetlenir.
2. **Dr. Ahmet Kaya (Klinik & MEB Direktörü):** Tanı koyucu dil ("disleksisi var" vb.) mutlak yasaktır; tüm içerikler MEB 2024-2025 Türkçe Dersi Öğretim Programı kazanım kodlarıyla eşleştirilir ve öğrenci başarısızlığını görünür kılan UI öğeleri engellenir.
3. **Bora Demir (Baş Sistem Mimarı & Güvenlik):** `any` tipi yasaktır; tüm yeni API uçları (`/api/nlp/analyze`, `/api/tts`, `/api/super-studio/export`) `RateLimiter` + `Zod` + merkezi `AppError` (`{ success, error: { message, code }, timestamp }`) standardını kullanır.
4. **Selin Arslan (AI Mimarisi & Orkestrasyon):** Hibrit model mimarisi (`gemini-3.8-flash` varsayılan, `gemini-2.5-flash-lite` hızlı önizleme, `gemini-2.5-pro` derin mantık-muhakeme) + 3 katmanlı JSON onarım motoru (`balanceBraces` → `truncateToValid` → `JSON.parse`) korunur.
5. **Prof. Dr. Görkem Çetin (Baş Grafiker & Vektör Mimarı):** `roughjs` ve `xyflow/react-flow` çıktıları WCAG AA/AAA kontrastında, sıfır bilişsel yüklü pastel paletle (`#4F46E5`, `#0D9488`, `#E11D48`, `#F59E0B`, `#1E293B`) üretilir.
6. **Prof. Dr. Zafer Aydın (PDF & Baskı Başmühendisi):** `pagedjs` + `@react-pdf/renderer` ile A4 milimetrik yerleşim, `break-inside: avoid` sayfa bölme koruması ve `@media print` mürekkep tasarrufu sağlanır.
7. **Emre Tan (UI/UX & Bilişsel Ergonomi):** Biyonik okuma (`primusread`) ve okuma cetveli (`Readapt`) çalışma alanını kalabalıklaştırmadan tek tıkla açılır/kapanır.
8. **Dr. Canan Kaya (Psikometri & Ölçme):** `ts-fsrs` (FSRS-7) ile `SozVarligi` ve `KelimeBilgisi` kazanımlarında bilimsel aralıklı tekrar ve gelişim takibi yapılır.
9. **Doç. Dr. Leyla Korkmaz (KVKK & Yasal Mevzuat):** Öğrenci adı, tanı ve performans skoru asla aynı PDF metadata'sında veya API yanıtında birleştirilmez; `sanitizeSuperStudioTopic` prompt injection kalkanı tüm yeni ayarlara uygulanır.
10. **Kaan Arslan (Sıfır Hata & QA Lead):** Her faz sonunda `npx tsc --noEmit` (0 hata), `npm run build` ve Vitest duman testleri zorunludur.

---

## 2. Fullstack Sistem Mimarisi

```text
[Frontend: React 18 + TS Strict + Zustand]
 ├── SuperStudio Sihirbazı (Amaç → Şablonlar → Önizleme)
 ├── Disleksi & Aktif Okuma Katmanı (Biyonik Okuma, Okuma Cetveli, Tiptap Kanıt Seçimi)
 ├── İnteraktif Çözüm Katmanı (@dnd-kit/core, xyflow/react-flow, excalidraw)
 └── A4 & Baskı Katmanı (pagedjs + roughjs + @react-pdf/renderer)
          │
          ▼ (HTTPS + Zod Validation + RateLimiter + AppError)
[Backend: Vercel Serverless / Node.js + Python NLP/TTS Mikroservisi]
 ├── /api/generate               → Gemini Hibrit + superOfflineEngine
 ├── /api/nlp/analyze            → zeyrek / zemberek-python (Kök-Ek, POS, Yazım)
 ├── /api/tts                    → edge-tts / piper (tr-TR Nöral Ses + Kelime Zamanlaması)
 └── /api/super-studio/export    → @react-pdf/renderer / Typst / WeasyPrint (A4 PDF)
```

### 2.1. Çekirdek TypeScript Veri Sözleşmesi (`src/types/superStudio.ts`)

```typescript
export interface SuperStudioReadabilityMetrics {
  atesmanScore: number;       // 0-100 arası Türkçe okunabilirlik puanı
  avgSyllablesPerWord: number;
  avgWordsPerSentence: number;
  targetGradeMatch: boolean;  // Seçilen sınıf seviyesi (grade) ile ZPD uyumu
}

export interface SuperStudioInteractivePayload {
  bionicEnabled?: boolean;
  syllableColorsEnabled?: boolean;
  evidenceHighlights?: Array<{ id: string; from: number; to: number; tag: string }>;
  mindMapMermaid?: string;    // react-flow'a dönüştürülecek Mermaid/JSON şeması
  matchingPairs?: Array<{ id: string; prompt: string; target: string }>;
  fsrsCardIds?: string[];     // ts-fsrs tekrar kartı referansları
}
```

---

## 3. Seçilmiş GitHub Repoları ve Entegrasyon Matrisi

| Katman | Repo / Paket | Amaç | Hedef Dosya / Servis |
| :--- | :--- | :--- | :--- |
| **A4 Sayfalama** | `pagedjs/pagedjs` | Tarayıcıda gerçek A4 sayfalama, üst/alt bilgi, `break-inside: avoid` | [`A4PreviewPanel.tsx`](file:///c:/Users/Administrator/Desktop/oogmatik/src/components/SuperStudio/components/A4PreviewPanel.tsx) |
| **Vektörel PDF** | `diegomura/react-pdf` | `Lexend` fontu gömülü, seçilebilir metinli vektörel PDF | `services/pdf/superStudioPdf.tsx` |
| **Backend Toplu PDF** | `typst/typst` / `Kozea/WeasyPrint` | Sunucu tarafında yüksek hızlı fasikül/sınav PDF derlemesi | `/api/super-studio/export` |
| **Vektörel Çizim** | `pshihn/roughjs` | 5N1K kutuları, Venn şemaları ve odak çerçeveleri (el çizimi SVG) | `src/components/SuperStudio/components/SketchBox.tsx` |
| **Serbest Çizim** | `excalidraw/excalidraw` | Öğretmen/öğrenci serbest çizim ve görsel not alma | `A4PreviewPanel.tsx` (Çizim Katmanı) |
| **Kavram & Mantık Ağı** | `xyflow/react-flow-mindmap-app`, `NipunSGeeTH/mermaid-to-reactflow` | Olay örgüsü ve mantık çıkarım zincirlerini interaktif ağa çevirme | `MantikMuhakeme` & `OkumaAnlama` |
| **Türkçe Morfoloji** | `ahmetaa/zemberek-nlp`, `Loodos/zemberek-python`, `obulat/zeyrek` | Kök-ek ayrımı, POS etiketleme, yazım/noktalama doğrulama | `/api/nlp/analyze` |
| **Türkçe Hece & Uyum** | `opethef10/Syllabify-Turkish`, `h4kbas/trjs`, `erkanarslan/turkish-inflection` | Sıfır bağımlılıklı heceleme (`C*VC*?`) ve Ateşman okunabilirlik | `src/utils/turkishReadability.ts` |
| **Disleksi Okuma UI** | `crisanlucid/primusread`, `ContentsquareFoundation/Readapt`, `earthonicus/weblight` | Biyonik Okuma modu, Okuma Cetveli ve satır odaklama maskesi | `src/components/SuperStudio/components/DyslexiaToolbar.tsx` |
| **Kanıt İşaretleme** | `@tiptap/react` + ProseMirror Decorations | Metin içinden kanıt cümlesi seçme ve not alma (A4 HTML'ini bozmadan) | `OkumaAnlama` & `MantikMuhakeme` |
| **Sürükle-Bırak** | `@dnd-kit/core` | İnteraktif eşleştirme, cümle/olay sıralama | `KelimeBilgisi`, `DilBilgisi`, `MantikMuhakeme` |
| **Sesli Okuma (TTS)** | `rhasspy/piper` (`tr_TR`), `edge-tts`, `MikeyParton/react-speech-kit` | Nöral Türkçe seslendirme ve karaoke tarzı kelime vurgulu takip | `ActionToolbar.tsx` + `/api/tts` |
| **Aralıklı Tekrar** | `open-spaced-repetition/ts-fsrs` | FSRS-7 algoritması ile kelime ve kazanım kalıcılığı | `SozVarligi` & `KelimeBilgisi` |

---

## 4. 8 Şablon İçin Fullstack Bağlam, Ayar ve Çıktı Matrisi

| Şablon | Yeni Ayarlar (`Settings.tsx`) | Backend / Prompt Zenginleştirmesi (`promptBuilder.ts`) | Premium A4 & İnteraktif Çıktı |
| :--- | :--- | :--- | :--- |
| **`OkumaAnlama`** | Okunabilirlik hedefi (Ateşman), metin türü, 5N1K/çıkarım oranı, Biyonik/Hece anahtarı | ZPD'ye göre kelime/cümle uzunluğu kısıtı + `mindMapMermaid` üretimi | `Lexend` metin + `roughjs` 5N1K kutuları + `react-flow` olay örgüsü + Tiptap kanıt seçimi |
| **`MantikMuhakeme`** | Mantık türü (sıralama, eşleştirme, çıkarım, şifre, neden-sonuç), ipucu sayısı, matris | Adım adım gerekçe zinciri + metin referanslı doğrulama | SVG mantık ızgaraları + `@dnd-kit` yerleştirme + gerekçe anahtarı |
| **`DilBilgisi`** | Odak konu (sözcük türleri, ekler, ögeler), Zemberek/Zeyrek doğrulama seviyesi | `/api/nlp/analyze` ile kök-ek halüsinasyon kontrolü | Renk kodlu morfoloji blokları + boşluk doldurma kutuları |
| **`KelimeBilgisi`** | Eş/zıt anlam, eş sesli, mecaz-gerçek, türemiş sözcük, `ts-fsrs` kart üretimi | Bağlam içi cümle + çeldirici kalitesi kontrolü | Çift sütunlu `@dnd-kit` eşleştirme + bağlam içi kelime bulmacası |
| **`HeceSes`** | Ünlü/ünsüz uyumu, açık-kapalı hece, karıştırılan harfler (`b-d`, `p-b`, `m-n`) | `Syllabify-Turkish` ile %100 deterministik heceleme | Renkli hece yayları (SVG) + ses farkındalığı kutuları |
| **`SozVarligi`** | Deyim/atasözü/özdeyiş oranı, senaryo üretimi, FSRS kartı dışa aktarma | Günlük yaşam senaryosu + mecaz anlam açıklaması | Durum-deyim eşleştirme kartları + `roughjs` illüstrasyon çerçeveleri |
| **`YaraticiYazarlik`** | Hikâye haritası (serim-düğüm-çözüm), kelime bankası, satır aralığı | Duygu/betimleme ipucu havuzu + öz-değerlendirme rubriği | Kılavuz çizgili yazma alanları + fikir balonu şemaları |
| **`YazimNoktalama`** | Hata yoğunluğu, odak kurallar (`de/da`, `ki`, büyük harf, kesme), mod seçimi | Zeyrek yazım denetimi ile kesin hata/doğru eşleşmesi | Hatalı kelimeleri işaretleme/düzeltme kutuları + cevap anahtarı |

---

## 5. 6 Fazlı Uygulama Yol Haritası ve Doğrulama Kriterleri

1. **Faz 1 — A4 Baskı & Vektör Altyapısı (`pagedjs` + `roughjs` + `@react-pdf/renderer`):**
   - *Doğrulama:* 3+ sayfalık çalışma kâğıdında sıfır taşma, `Lexend` fontunun PDF'te gömülü olması, `tsc --noEmit` 0 hata.
2. **Faz 2 — Türkçe Hece & Okunabilirlik (`Syllabify-Turkish` + `trjs`):**
   - *Doğrulama:* `src/utils/turkishReadability.ts` için Vitest birim testleri (heceleme doğruluğu ve Ateşman skoru).
3. **Faz 3 — Disleksi & Aktif Okuma UI (`primusread` + `Readapt` + `@tiptap/react`):**
   - *Doğrulama:* Biyonik okuma ve okuma cetvelinin A4 baskı çıktısını bozmaması (`@media print` izolasyonu).
4. **Faz 4 — İnteraktif Mantık & Eşleştirme (`@dnd-kit/core` + `xyflow/react-flow`):**
   - *Doğrulama:* Klavye erişilebilirliği, sürükle-bırak durum sıfırlama ve SVG diyagram render testi.
5. **Faz 5 — Sesli Okuma & Dinleme (`/api/tts` + Web Speech API `tr-TR`):**
   - *Doğrulama:* `RateLimiter` + `AppError` uyumu, çevrimdışı tarayıcı fallback'i.
6. **Faz 6 — Morfolojik Doğrulama & FSRS (`zeyrek` + `ts-fsrs`):**
   - *Doğrulama:* KVKK uyumlu anonim kart saklama, `npm run build` ve tam E2E regresyon testi.
