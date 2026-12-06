import { describe, it, expect } from 'vitest';
import {
  syllabifyTurkishWord,
  countTurkishSyllables,
  evaluateTurkishReadability,
  formatBionicWord,
} from '../src/utils/turkishReadability';
import { createFSRSCard, scheduleFSRSCard } from '../src/services/superStudioFSRS';

describe('Super Türkçe Stüdyosu — Türkçe Okunabilirlik & Heceleme Motoru', () => {
  it('Türkçe kelimeleri doğru hecelerine ayırır', () => {
    expect(syllabifyTurkishWord('merhaba')).toEqual(['mer', 'ha', 'ba']);
    expect(syllabifyTurkishWord('kitaplık')).toEqual(['ki', 'tap', 'lık']);
    expect(syllabifyTurkishWord('ev')).toEqual(['ev']);
  });

  it('Metindeki toplam hece sayısını hesaplar', () => {
    const count = countTurkishSyllables('Merhaba dünya');
    expect(count).toBe(5);
  });

  it('Ateşman okunabilirlik puanını ve ZPD uyumunu hesaplar', () => {
    const easyText = 'Ali topu tut. Ayşe eve gel. Kedi süt içti.';
    const report = evaluateTurkishReadability(easyText, 2);
    expect(report.wordCount).toBe(9);
    expect(report.sentenceCount).toBe(3);
    expect(report.atesmanScore).toBeGreaterThan(60);
    expect(report.zpdMatch).toBe(true);
  });

  it('Biyonik okuma için kelime sabitleme noktalarını ayırır', () => {
    expect(formatBionicWord('okuma')).toEqual({ bold: 'oku', normal: 'ma' });
    expect(formatBionicWord('a')).toEqual({ bold: 'a', normal: '' });
  });
});

describe('Super Türkçe Stüdyosu — FSRS Aralıklı Tekrar Motoru', () => {
  it('Kart oluşturur ve İyi (3) derecelendirmesiyle kararlılığı artırır', () => {
    const now = new Date('2026-12-06T10:00:00.000Z');
    const card = createFSRSCard('c1', 'Azim', 'Bir işteki engelleri yenme kararlılığı', now);
    expect(card.reps).toBe(0);
    expect(card.stability).toBe(1);

    const next = scheduleFSRSCard(card, 3, now);
    expect(next.reps).toBe(1);
    expect(next.stability).toBeGreaterThan(1);
    expect(new Date(next.dueIso).getTime()).toBeGreaterThan(now.getTime());
  });
});
