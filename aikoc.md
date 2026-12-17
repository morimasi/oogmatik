# 🎙️ Canlı AI Okuma Koçu (`LiveReadingStudio`) — Ultra-Profesyonel Yükseltme, GitHub Ekosistemi & Entegrasyon Mimarisi

> **Hedef Modül:** `src/components/LiveReadingStudio/` & `src/services/liveReadingCoachService.ts`  
> **Vizyon:** Mevcut tarayıcı bağımlı (`Web Speech API` + `SpeechSynthesis`) okuma koçunu; **gürültüden arındırılmış, milisaniye bazlı fonetik/prosodik analiz yapan, KVKK %100 uyumlu (cihaz içi işleme), doğal sesli ve kesilebilir (barge-in) gerçek bir AI Okuma Koçu** seviyesine çıkarmak.

---

## 1. Mevcut Modülün Derinlemesine Teknik Analizi

Mevcut `LiveReadingStudio` modülü şu bileşenlerden oluşmaktadır:
- `src/components/LiveReadingStudio/LiveReadingStudio.tsx` — Ana stüdyo arayüzü
- `src/services/liveReadingCoachService.ts` — Orkestratör (`LiveReadingCoachService`, `normalizeTr`, `getLevenshteinDistance`)
- `src/services/audio/AudioCaptureEngine.ts` — RMS ses seviyesi ve sessizlik takibi
- `src/services/phonological/phonologicalScoringEngine.ts` — Fonolojik puanlama motoru
- `src/components/LiveReadingStudio/ReadingRulerStage.tsx` — Disleksi dostu okuma cetveli
- `src/components/LiveReadingStudio/EduMascot.tsx` — Dinamik maskot geri bildirimleri
- `src/services/pdf/ReadingAssessmentPdfGenerator.ts` — Seans sonu PDF değerlendirme raporu

### Tespit Edilen 5 Kritik Darboğaz
1. **Web Speech API (`IWebSpeechRecognition`) Bağımlılığı & Autocorrect Körlüğü:**
   - Sadece Chromium tabanlı tarayıcılarda stabil çalışır; Safari/iOS ve Firefox'ta sık kopar.
   - **Otomatik Düzeltme Sorunu:** Disleksili bir çocuk `"kitap"` yerine `"kipat"` okuduğunda Web Speech API bunu otomatik `"kitap"` olarak düzeltir. Fonolojik hata tespiti körleşir.
2. **Arka Plan Gürültüsü & Eko (RMS Yetersizliği):**
   - `AudioCaptureEngine` sadece ham RMS ses seviyesine bakar. Sınıf/ev ortamındaki fan, klavye veya konuşma sesleri yanlış tetiklemeye yol açar.
3. **Prosodi (Tonlama & Ritim) Eksikliği:**
   - Çocuğun robotik/monoton mu yoksa vurgulu ve akıcı mı okuduğu ($F_0$ temel frekans değişimi) ölçülmemektedir.
4. **Milisaniye Bazlı Duraksama & Fonetik Hizalama Yokluğu:**
   - Kelimeler arası duraksama ($>0.8\text{ sn}$ tereddüt) ve Türkçe IPA/fonem düzeyinde (`b/d`, `p/q`, `m/n`) karıştırma analizi yapılmamaktadır.
5. **Robotik TTS (`window.speechSynthesis`):**
   - Cihazdan cihaza değişen mekanik ses, özel eğitimde kritik olan **güven inşasını ve duygusal sıcaklığı** zedeler.

---

## 2. Kapsamlı GitHub Ekosistemi & Araç Matrisi (18+ Doğrulanmış Repo)

### A. Ses Ön İşleme, Gürültü Engelleme & Eko İptali (AudioWorklet + WASM)
| Repo / Paket | Teknoloji | Görevi & Stüdyoya Katkısı |
|---|---|---|
| **[sapphi-red/web-noise-suppressor](https://github.com/sapphi-red/web-noise-suppressor)** (`@sapphi-red/web-noise-suppressor`) | RNNoise + Speex WASM (`AudioWorklet`) | Sınıf ve ev ortamındaki arka plan gürültüsünü (fan, trafik, uğultu) gerçek zamanlı olarak sıfırlar. |
| **[jitsi/rnnoise-wasm](https://github.com/jitsi/rnnoise-wasm)** (`@timephy/rnnoise-wasm`) | Jitsi RNNoise v0.2 WASM | TypeScript `AudioWorklet` hazır sarmalayıcısı ile 16kHz mono temiz ses akışı sağlar. |
| **[shiguredo/rnnoise-wasm](https://github.com/shiguredo/rnnoise-wasm)** | Otomatik RNNoise WASM Build | Üretim ortamı için optimize edilmiş hafif `.wasm` ikili dosyaları. |

### B. Derin Öğrenme Tabanlı Ses Aktivite Tespiti (VAD)
| Repo / Paket | Teknoloji | Görevi & Stüdyoya Katkısı |
|---|---|---|
| **[ricky0123/vad](https://github.com/ricky0123/vad)** (`@ricky0123/vad-react`, `@ricky0123/vad-web`) | Silero VAD + ONNX Runtime Web | Geleneksel RMS yerine insan sesini nöral ağ ile tanır. `onSpeechStart` / `onSpeechEnd` ile doğrudan 16kHz `Float32Array` ses parçaları üretir. |
| **[guptesachin/silvero-vad-js](https://github.com/guptesachin/silvero-vad-js)** | Pure JS + `AudioWorklet` | WASM/ONNX gerektirmez; iOS Safari dahil tüm tarayıcılarda sıfır bağımlılıkla çalışır. |

### C. Tarayıcı İçi & Türkçe Verbatim Konuşma Tanıma (ASR / STT)
| Repo / Paket | Teknoloji | Görevi & Stüdyoya Katkısı |
|---|---|---|
| **[huggingface/transformers.js](https://github.com/huggingface/transformers.js)** | ONNX + WebGPU | Whisper modellerini kullanıcının kendi GPU'sunda çalıştırır. **KVKK %100 uyumludur** (ses sunucuya gitmez), sunucu maliyeti sıfırdır. |
| **[uakbr/realtime-whisper-webgpu](https://github.com/uakbr/realtime-whisper-webgpu)** | React + Vite + WebGPU Worker | `LiveReadingStudio` için doğrudan referans alınabilecek React + Web Worker gerçek zamanlı mikrofon transkripsiyon mimarisi. |
| **[alexturkey/crisperwhisper-turkce-kelime-zamani](https://github.com/alexturkey/crisperwhisper-turkce-kelime-zamani)** | CrisperWhisper + `wav2vec2` | **Verbatim (kelimesi kelimesine) Türkçe transkripsiyon** ve kelime zaman damgası üretir. Çocuğun yuttuğu heceyi düzeltmeden yakalar. |
| **[BuzzASR/turkish](https://huggingface.co/BuzzASR/turkish)** | Fine-tuned Whisper-large-v3 | Türkçe için en düşük Karakter Hata Oranı (CER); çocuk konuşmalarında yüksek doğruluk. |
| **[alphacephei/vosk-api](https://github.com/alphacephei/vosk-api)** (`vosk-model-small-tr-0.3`) | Hafif Offline ASR | Düşük donanımlı cihazlarda anlık kelime zaman damgası üreten alternatif motor. |

### D. Zorunlu Hizalama (Forced Alignment) & Türkçe Fonetik Analiz
| Repo / Paket | Teknoloji | Görevi & Stüdyoya Katkısı |
|---|---|---|
| **[akif-k/ipa4turkish](https://github.com/akif-k/ipa4turkish)** | Türkçe IPA Fonetik Hizalama | Beklenen metin ile okunan sesi IPA/fonem düzeyinde eşleştirir; `b/d`, `p/q`, `m/n` karıştırmalarını bilimsel olarak tespit eder. |
| **Hugging Face CTC Forced Alignment (`wav2vec2`)** | CTC Alignment | Bilinen okuma metnini sese hizalayarak **WCPM (Dakikada Doğru Kelime)**, **atlama**, **ekleme** ve **duraksama ($>0.8\text{ sn}$)** metriklerini kesin ölçer. |

### E. Prosodi (Tonlama, Vurgu & Ritim) Analizi
| Repo / Paket | Teknoloji | Görevi & Stüdyoya Katkısı |
|---|---|---|
| **[ianprime0509/pitchy](https://github.com/ianprime0509/pitchy)** | Pure JS (McLeod Pitch Method) | Sıfır WASM bağımlılığı ile `AnalyserNode` üzerinden gerçek zamanlı temel frekans ($F_0$) ve netlik (clarity) ölçer; monoton vs. vurgulu okumayı ayırt eder. |
| **[qiuxiang/aubiojs](https://github.com/qiuxiang/aubiojs)** | Aubio C/WASM (`YIN`, `YINFFT`) | Mikro-fonetik başlangıç (onset) ve tempo/ritim analizi için endüstri standardı WASM kütüphanesi. |

### F. Nöral Türkçe Sesli Koç (TTS) & Çift Yönlü Canlı Koçluk
| Repo / Paket | Teknoloji | Görevi & Stüdyoya Katkısı |
|---|---|---|
| **[mintplex-labs/piper-tts-web](https://github.com/mintplex-labs/piper-tts-web)** | Piper TTS + ONNX + OPFS | `piper_tts_turkish_high` modelini tarayıcıda Web Worker içinde çalıştırır, OPFS'te önbellekler. |
| **[eduardolat/kokoro-web](https://github.com/eduardolat/kokoro-web)** & **[clowerweb/tts-studio](https://github.com/clowerweb/tts-studio)** | Kokoro-82M + WebGPU/WASM | 82M parametreli ultra-hafif model ile ElevenLabs kalitesinde lokal seslendirme. |
| **[google-gemini/live-api-web-console](https://github.com/google-gemini/live-api-web-console)** | Gemini Multimodal Live API | WebSocket (`BidiGenerateContent`) üzerinden 16kHz giriş / 24kHz çıkış ile **kesilebilir (barge-in)** gerçek zamanlı sesli koçluk. |
| **[livekit-examples/gemini-live-quickstart](https://github.com/livekit-examples/gemini-live-quickstart)** | WebRTC + Gemini Live | Üretim seviyesinde eko iptali (AEC) ve düşük gecikmeli ses akışı şablonu. |

### G. Açık Kaynak Disleksi & Okuma Koçu Referans Projeleri
- **[dyslexai-labs/DyslexAI](https://github.com/dyslexai-labs/DyslexAI)**: Lokal multimodal AI, satır/kelime takibi ve kaygı azaltıcı pozitif geri bildirim.
- **[petraknovak/Beri](https://github.com/petraknovak/Beri)**: Kısa, sık tekrarlı akıcı okuma egzersiz kurgusu.
- **[antiquark007/DISLEXIA_AI](https://github.com/antiquark007/DISLEXIA_AI)**: Ses örüntü analizi ve fonolojik farkındalık oyunlaştırması.

---

## 3. Hedeflenen Yeni Mimari: BDMIND Dual-Engine v3.0

```mermaid
flowchart TB
    Mic["🎤 Mikrofon (16kHz Mono)"] --> NS["🔇 RNNoise AudioWorklet (@sapphi-red/web-noise-suppressor)"]
    NS --> VAD["🗣️ Silero VAD (@ricky0123/vad-react)"]
    NS --> Prosody["🎵 Pitchy / Aubio.js (F0 Tonlama & Ritim)"]
    VAD -->|"Sadece Konuşma Parçaları (Float32Array)"| Worker["⚙️ Web Worker (src/workers/asrWorker.ts)"]
    Worker -->|"Mod 1: KVKK Lokal"| Whisper["Transformers.js Whisper (WebGPU)"]
    Worker -->|"Mod 2: Derin Fonetik"| Alignment["CrisperWhisper / wav2vec2 + ipa4turkish"]
    Whisper --> Scoring["📊 PhonologicalScoringEngine v3"]
    Alignment --> Scoring
    Prosody --> Scoring
    Scoring --> UI["📖 ReadingRulerStage + EduMascot"]
    Scoring -->|"Takılma / Hata (>0.8s)"| Coach["🔊 Piper Nöral TTS / Gemini Live API (Barge-In)"]
```

---

## 4. Dosya Bazlı Entegrasyon Planı & Kod Şablonları

### Faz 1: Gürültü Engelleme & Silero VAD (`AudioCaptureEngine.ts`)
- **Kurulum:** `npm install @sapphi-red/web-noise-suppressor @ricky0123/vad-web onnxruntime-web`
- **Entegrasyon:** `AudioCaptureEngine.ts` içine `RnnoiseWorkletNode` ve `MicVAD` eklenir. `onSpeechEnd(audio: Float32Array)` doğrudan ASR Web Worker'ına beslenir.

### Faz 2: Web Worker Tabanlı Lokal Whisper ASR (`src/workers/asrWorker.ts`)
```typescript
import { pipeline } from '@huggingface/transformers';

let transcriber: Awaited<ReturnType<typeof pipeline>> | null = null;

self.onmessage = async (event: MessageEvent<{ type: string; audio?: Float32Array }>) => {
  if (event.data.type === 'init') {
    transcriber = await pipeline('automatic-speech-recognition', 'onnx-community/whisper-base', {
      device: 'webgpu', // Desteklenmezse 'wasm' fallback
    });
    self.postMessage({ type: 'ready' });
  } else if (event.data.type === 'transcribe' && event.data.audio && transcriber) {
    const result = await transcriber(event.data.audio, { language: 'turkish', return_timestamps: 'word' });
    self.postMessage({ type: 'result', result });
  }
};
```

### Faz 3: Prosodi & Duraksama Analizi (`phonologicalScoringEngine.ts`)
- **`pitchy` Entegrasyonu:** `PitchDetector.forFloat32Array(analyser.fftSize)` ile her okuma seansında ortalama $F_0$ varyansı hesaplanır. Düşük varyans = monoton okuma; dengeli varyans = vurgulu/akıcı okuma.
- **Duraksama Eşiği:** Kelime zaman damgaları arasındaki fark $t_{\text{start}[i+1]} - t_{\text{end}[i]} > 0.8\text{ sn}$ ise `hesitation` olarak işaretlenir ve `ReadingAssessmentPdfGenerator.ts` raporuna **Duraksama Isı Haritası** olarak basılır.

### Faz 4: Nöral Türkçe Koç Sesi (`Piper TTS` & `Gemini Live API`)
- **Offline/Lokal Mod:** `@realtimex/piper-tts-web` ile `piper_tts_turkish_high` modeli OPFS'te saklanır; çocuk takıldığında heceleyerek sesli ipucu verir.
- **Canlı Etkileşim Modu:** `google-gemini/live-api-web-console` WebSocket mimarisiyle çocuk konuşmaya başladığı anda koçun sesini kesen (`interrupted` / barge-in) doğal diyalog akışı kurulur.

---

## 5. Beklenen Performans & Klinik Kazanımlar

| Kriter | Mevcut (v2.2) | Hedef (v3.0) |
|---|---|---|
| **Tarayıcı Uyumluluğu** | Sadece Chrome | Chrome, Edge, Firefox, Safari (WebGPU/WASM) |
| **Gürültü & Eko Direnci** | Düşük (RMS eşiği) | Çok Yüksek (RNNoise + Silero VAD) |
| **Disleksi Hata Yakalama** | Düşük (Autocorrect körlüğü) | Yüksek (Verbatim Whisper + `ipa4turkish`) |
| **Prosodi & Duraksama** | Yok | $F_0$ tonlama analizi + $>0.8\text{ sn}$ tereddüt ölçümü |
| **KVKK / Mahremiyet** | Ses buluta gider | %100 Lokal (Cihaz içi işleme) |
| **Koç Sesi** | Robotik `SpeechSynthesis` | Doğal Nöral Türkçe (`Piper` / `Gemini Live`) |
