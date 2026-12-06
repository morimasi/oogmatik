/**
 * BDMIND - ProsodyAnalyzer (v3.0)
 * Web Audio API AnalyserNode üzerinden sıfır bağımlılıklı gerçek zamanlı F0 (temel frekans) hesaplayıcı.
 * Monoton okuma vs. vurgulu/akıcı okuma ayrımı için kullanılır.
 */

export class ProsodyAnalyzer {
  /**
   * Zaman alanı ses tamponundan (Float32Array) autocorrelation ile temel frekans (Hz) tahmin eder.
   * Geçerli insan/çocuk sesi aralığı: 75 Hz - 450 Hz.
   */
  public static estimateFundamentalFrequency(buffer: Float32Array, sampleRate: number): number | null {
    const size = buffer.length;
    if (size < 256 || sampleRate <= 0) return null;

    let rms = 0;
    for (let i = 0; i < size; i++) {
      rms += buffer[i] * buffer[i];
    }
    rms = Math.sqrt(rms / size);
    if (rms < 0.015) return null; // Sessizlik eşiği

    const minLag = Math.floor(sampleRate / 450);
    const maxLag = Math.min(Math.floor(sampleRate / 75), Math.floor(size / 2));
    if (maxLag <= minLag) return null;

    let bestLag = -1;
    let bestCorrelation = 0;

    for (let lag = minLag; lag <= maxLag; lag++) {
      let correlation = 0;
      for (let i = 0; i < size - lag; i++) {
        correlation += buffer[i] * buffer[i + lag];
      }
      if (correlation > bestCorrelation) {
        bestCorrelation = correlation;
        bestLag = lag;
      }
    }

    if (bestLag <= 0) return null;
    const frequency = sampleRate / bestLag;
    return frequency >= 75 && frequency <= 450 ? Math.round(frequency * 10) / 10 : null;
  }
}
