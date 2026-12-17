/**
 * Hibrit Stüdyo v2 — köprü (wiring) testleri.
 *
 * `buildHybridDocument` çıktısında yeni `hxKind` değerleri, `answerKey`
 * ayrımı ve A4 taşma yokluğu doğrulanır.
 */
import { describe, expect, it } from 'vitest';
import { buildHybridDocument } from '../src/services/hybridStudio/hybridImportService';
import { readSnapshotObjects } from '../src/components/hybrid-editor/types/editor.types';
import { normalizeSheet } from '../src/services/hybridStudio/normalizeWorksheet';

const objectsOf = (result: ReturnType<typeof buildHybridDocument>, pageIndex = 0) =>
  readSnapshotObjects(result.doc.pages[pageIndex]?.canvas.json);

describe('v2 köprü — labirent', () => {
  it('parametrelerden üretir, çözümü yalnız answerKey\'e koyar', () => {
    const result = buildHybridDocument({
      activityType: 'MAZE',
      data: {
        title: 'Labirent',
        instruction: 'Başlangıçtan çıkışa ulaş.',
        maze: { cols: 13, rows: 11, algorithm: 'eller', seed: 12, caption: 'Labirent 1' },
      },
    });
    const objects = objectsOf(result);
    expect(objects.filter((object) => object.hxKind === 'maze-wall')).toHaveLength(1);
    expect(objects.some((object) => object.hxKind === 'maze-start')).toBe(true);
    expect(result.answerKey?.[0]?.blockType).toBe('maze');
    expect(JSON.stringify(result.doc)).not.toContain('"solution"');
    expect(result.strategy).toBe('grid');
  });

  it('hazır matrisi olduğu gibi kullanır', () => {
    const matrix = [
      [0, 0, 0, 0, 0],
      [1, 1, 1, 0, 1],
      [0, 0, 0, 0, 0],
      [0, 1, 1, 1, 1],
      [0, 0, 0, 0, 0],
    ];
    const result = buildHybridDocument({ activityType: 'MAZE', data: { maze: { cells: matrix } } });
    expect(objectsOf(result).filter((object) => object.hxKind === 'maze-wall')).toHaveLength(1);
    expect(normalizeSheet({ maze: { cells: matrix } }).mazes).toHaveLength(1);
  });
});

describe('v2 köprü — kelime avı ve çengel', () => {
  it('kelime avını harf harf üretir, yerleşimleri sızdırmaz', () => {
    const result = buildHybridDocument({
      activityType: 'WORD_SEARCH',
      data: {
        title: 'Kelime Avı',
        wordSearch: { words: ['KİTAP', 'KALEM', 'SİLGİ'], cols: 10, rows: 10, seed: 4 },
      },
    });
    const objects = objectsOf(result);
    expect(objects.filter((object) => object.hxKind === 'word-search-letter').length).toBe(100);
    expect(result.answerKey?.[0]?.blockType).toBe('word-search');
    expect(JSON.stringify(result.doc)).not.toContain('placements');
  });

  it('çengel bulmacayı harfleri basmadan üretir', () => {
    const result = buildHybridDocument({
      activityType: 'CROSSWORD',
      data: {
        title: 'Çengel',
        crossword: {
          entries: [
            { answer: 'KİTAP', clue: 'Okunan nesne' },
            { answer: 'KALEM', clue: 'Yazı aracı' },
          ],
        },
      },
    });
    const objects = objectsOf(result);
    expect(objects.some((object) => object.hxKind === 'crossword-cell')).toBe(true);
    expect(result.answerKey?.[0]?.blockType).toBe('crossword');
    expect(JSON.stringify(result.doc)).not.toContain('"KİTAP"');
  });
});

describe('v2 köprü — heceleme, geometri, QR', () => {
  it('heceleme ayarı açıkken paragrafları hecelere böler', () => {
    const result = buildHybridDocument({
      activityType: 'READING',
      data: { title: 'Okuma', paragraphs: ['Kitap okumak güzeldir.'] },
      settings: { syllables: true },
    });
    const objects = objectsOf(result);
    expect(objects.filter((object) => object.hxKind === 'syllable-token').length).toBeGreaterThan(3);
    expect(objects.filter((object) => object.hxKind === 'paragraph')).toHaveLength(0);
  });

  it('geometri sonucunu path olarak üretir', () => {
    const result = buildHybridDocument({
      activityType: 'GEOMETRY',
      data: {
        geometry: {
          operation: 'subtract',
          subject: { kind: 'rect', x: 0, y: 0, width: 200, height: 140 },
          clip: { kind: 'circle', x: 60, y: 20, width: 80, height: 80 },
          caption: 'Eksik parça',
        },
      },
    });
    const objects = objectsOf(result);
    expect(objects.filter((object) => object.hxKind === 'geometry-part')).toHaveLength(1);
    expect(result.answerKey?.[0]?.blockType).toBe('geometry');
    expect(result.strategy).toBe('math-visual');
  });

  it('QR kodunu vektörel üretir ve şema saldırısını reddeder', () => {
    const result = buildHybridDocument({
      activityType: 'QR',
      data: { qr: { value: 'https://example.com/dinle', label: 'Dinle' } },
    });
    expect(objectsOf(result).some((object) => object.hxKind === 'qr-code')).toBe(true);

    const blocked = buildHybridDocument({
      activityType: 'QR',
      data: { qr: { value: 'javascript:alert(1)' } },
    });
    expect(objectsOf(blocked).some((object) => object.hxKind === 'qr-code')).toBe(false);
    expect(blocked.notes.join(' ')).toContain('QR');
  });

  it('answerKey belgeye yazılmaz', () => {
    const result = buildHybridDocument({
      activityType: 'MAZE',
      data: { maze: { cols: 9, rows: 9, seed: 2 } },
    });
    expect(result.answerKey?.length).toBe(1);
    expect(JSON.stringify(result.doc)).not.toContain('answerKey');
  });
});
