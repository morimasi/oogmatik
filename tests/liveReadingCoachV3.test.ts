import { describe, it, expect } from 'vitest';
import { PhonologicalScoringEngine } from '../src/services/phonological/phonologicalScoringEngine';
import { ProsodyAnalyzer } from '../src/services/audio/ProsodyAnalyzer';
import { NeuralTtsService } from '../src/services/audio/NeuralTtsService';

describe('LiveReadingCoach v3.0 — Fonolojik & Prosodi Motoru', () => {
  it('kelime zaman damgalarından >800ms duraksamaları doğru tespit eder', () => {
    const timestamps = [
      { word: 'ali', startMs: 0, endMs: 400 },
      { word: 'okula', startMs: 500, endMs: 900 },
      { word: 'gitti', startMs: 2100, endMs: 2600 }, // 1200ms duraksama
    ];

    const result = PhonologicalScoringEngine.analyzeHesitationsFromTimestamps(timestamps, 800);
    expect(result.hesitationCount).toBe(1);
    expect(result.totalHesitationMs).toBe(1200);
    expect(result.averageHesitationMs).toBe(1200);
    expect(result.flaggedWordIndices).toEqual([2]);
  });

  it('monoton ve vurgulu F0 örneklerini ayırt eder', () => {
    const monotonous = [180, 181, 179, 180, 182];
    const expressive = [160, 210, 185, 240, 175];

    const monoScore = ProsodyAnalyzer.estimateFundamentalFrequency(new Float32Array(256), 16000);
    expect(monoScore).toBeNull(); // Sessiz tampon null dönmeli

    expect(PhonologicalScoringEngine.computeProsodyVarianceScore(monotonous)).toBe(45);
    expect(PhonologicalScoringEngine.computeProsodyVarianceScore(expressive)).toBeGreaterThan(75);
  });

  it('sinüs dalgasından temel frekansı (F0) doğru tahmin eder', () => {
    const sampleRate = 16000;
    const freq = 200; // 200 Hz çocuk/kadın sesi aralığı
    const buffer = new Float32Array(1024);
    for (let i = 0; i < buffer.length; i++) {
      buffer[i] = 0.5 * Math.sin((2 * Math.PI * freq * i) / sampleRate);
    }

    const estimated = ProsodyAnalyzer.estimateFundamentalFrequency(buffer, sampleRate);
    expect(estimated).not.toBeNull();
    expect(estimated!).toBeGreaterThan(190);
    expect(estimated!).toBeLessThan(210);
  });

  it('NeuralTtsService boş metinde güvenli şekilde none döner', async () => {
    const mode = await NeuralTtsService.speakTurkish('   ');
    expect(mode).toBe('none');
  });
});
