// @vitest-environment jsdom
/**
 * DomToBlocksAdapter birim testleri.
 */
import { describe, it, expect } from 'vitest';
import { extractBlocksFromPages } from '../src/utils/print/DomToBlocksAdapter';

describe('extractBlocksFromPages', () => {
  it('metin, başlık, yönerge, kart, tablo ve not içeren sayfayı PrintBlock dizisine çevirir', () => {
    const page = document.createElement('div');
    page.className = 'worksheet-page';
    page.innerHTML = `
      <h1>Cümlede 5N1K</h1>
      <div class="activity-instruction">Soruları okuyup cevaplayınız.</div>
      <div data-keep-together="true">
        <strong>Tren vaktinde hareket etti.</strong>
        <p>Nerede?</p>
      </div>
      <table>
        <thead><tr><th>Alan</th><th>Skor</th></tr></thead>
        <tbody><tr><td>Okuma</td><td>%85</td></tr></tbody>
      </table>
      <div class="pedagogical-note">Öğretmen notu burada yer alır.</div>
      <button class="no-print">Gizli Buton</button>
    `;

    const { blocks, hasRichGraphics } = extractBlocksFromPages([page]);
    expect(hasRichGraphics).toBe(false);
    expect(blocks.some((b) => b.type === 'header' && b.title === 'Cümlede 5N1K')).toBe(true);
    expect(blocks.some((b) => b.type === 'instruction')).toBe(true);
    expect(blocks.some((b) => b.type === 'card')).toBe(true);
    expect(blocks.some((b) => b.type === 'table')).toBe(true);
    expect(blocks.some((b) => b.type === 'note')).toBe(true);
    expect(blocks.some((b) => 'text' in b && b.text === 'Gizli Buton')).toBe(false);
  });

  it('büyük SVG veya img içeren sayfalarda hasRichGraphics=true döndürür', () => {
    const page = document.createElement('div');
    page.innerHTML = `<h1>Harita</h1><img src="/map.png" alt="harita" />`;

    const { hasRichGraphics } = extractBlocksFromPages([page]);
    expect(hasRichGraphics).toBe(true);
  });
});
