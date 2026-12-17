/**
 * BDMIND - NeuralTtsService (v3.0)
 * Piper TTS (@realtimex/piper-tts-web) + OPFS önbellekli nöral Türkçe seslendirme.
 * Paket kurulu değilse veya cihaz desteklemiyorsa otomatik olarak window.speechSynthesis fallback'ine düşer.
 */

export class NeuralTtsService {
  private static piperModule: { predict?: (opts: { text: string; voiceId: string }) => Promise<Blob> } | null = null;
  private static isPiperAttempted = false;

  /**
   * Verilen Türkçe metni nöral TTS (Piper) ile seslendirir; mümkün değilse tarayıcı SpeechSynthesis kullanır.
   */
  public static async speakTurkish(
    text: string,
    options: { rate?: number; pitch?: number; voiceId?: string; onEnd?: () => void } = {}
  ): Promise<'piper' | 'webspeech' | 'none'> {
    const cleanText = text.trim();
    if (!cleanText) {
      options.onEnd?.();
      return 'none';
    }

    // 1. Nöral Piper TTS (dinamik import — paket yoksa sessizce fallback)
    if (!this.isPiperAttempted) {
      this.isPiperAttempted = true;
      try {
        const dynamicImport = new Function('m', 'return import(m)') as (m: string) => Promise<typeof NeuralTtsService.piperModule>;
        this.piperModule = await dynamicImport('@realtimex/piper-tts-web');
      } catch {
        this.piperModule = null;
      }
    }

    if (this.piperModule?.predict && typeof Audio !== 'undefined') {
      try {
        const wavBlob = await this.piperModule.predict({
          text: cleanText,
          voiceId: options.voiceId ?? 'tr_TR-dfki-medium',
        });
        const url = URL.createObjectURL(wavBlob);
        const audio = new Audio(url);
        audio.playbackRate = options.rate ?? 0.92;
        audio.onended = () => {
          URL.revokeObjectURL(url);
          options.onEnd?.();
        };
        await audio.play();
        return 'piper';
      } catch {
        // Piper başarısızsa Web Speech fallback'ine devam et
      }
    }

    // 2. Fallback: Tarayıcı SpeechSynthesis
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = 'tr-TR';
      utterance.rate = options.rate ?? 0.88;
      utterance.pitch = options.pitch ?? 1.12;
      utterance.onend = () => options.onEnd?.();
      window.speechSynthesis.speak(utterance);
      return 'webspeech';
    }

    options.onEnd?.();
    return 'none';
  }
}
