// @vitest-environment jsdom
/**
 * Tek sayfa yazdırma hattı regresyon testleri.
 *
 * Kapsam:
 *  - Aynı sayfayı iki kez döndüren iç içe #print-container kökleri
 *  - Sayfa kromunun (alt bilgi / SAYFA x / y) içerik köküne dahil edilmemesi
 *  - Taşan sayfanın alt bilgiyle birlikte tek kağıda sığdırılması
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { collectPages } from '../src/utils/print/CaptureEngine';
import {
  buildExportPages,
  computeSinglePageFitScale,
  findPageContentRoot,
  releaseExportStage,
} from '../src/utils/print/SmartLayout';
import { applySinglePageBudget } from '../src/services/generators/singlePageBudget';

const mockRectHeight = (el: HTMLElement, height: number): void => {
  Object.defineProperty(el, 'scrollHeight', { value: height, configurable: true });
  el.getBoundingClientRect = () =>
    ({
      x: 0,
      y: 0,
      top: 0,
      left: 0,
      right: 700,
      bottom: height,
      width: 700,
      height,
      toJSON: () => ({}),
    }) as DOMRect;
};

afterEach(() => {
  document.body.innerHTML = '';
  releaseExportStage();
});

describe('collectPages — aynı kökün iki kez taranması', () => {
  it('iç içe iki #print-container aynı sayfaları döndürse bile her sayfayı bir kez toplar', () => {
    const outer = document.createElement('div');
    outer.id = 'print-container';

    const inner = document.createElement('div');
    inner.id = 'print-container';

    const page1 = document.createElement('div');
    page1.className = 'worksheet-page';
    page1.textContent = 'Sayfa 1';
    const page2 = document.createElement('div');
    page2.className = 'worksheet-page';
    page2.textContent = 'Sayfa 2';

    inner.appendChild(page1);
    inner.appendChild(page2);
    outer.appendChild(inner);
    document.body.appendChild(outer);

    const pages = collectPages('#print-container');

    expect(pages).toHaveLength(2);
    expect(pages[0]).toBe(page1);
    expect(pages[1]).toBe(page2);
  });
});

describe('findPageContentRoot — krom ayrımı', () => {
  it('A4 alt bilgisini içerik kökünün dışında bırakır', () => {
    const page = document.createElement('div');
    page.className = 'worksheet-page';
    page.innerHTML = `
      <div class="zoom-wrap">
        <div class="print-content-area">
          <div class="sheet">
            <h1>Başlık</h1>
            <p>İçerik</p>
          </div>
        </div>
        <div class="page-footer">Bursa Disleksi • SAYFA 1 / 1</div>
      </div>
    `;
    document.body.appendChild(page);

    const footer = page.querySelector('.page-footer') as HTMLElement;
    const content = page.querySelector('.print-content-area') as HTMLElement;
    const root = findPageContentRoot(page);

    expect(root).not.toBe(page);
    expect(root.contains(footer)).toBe(false);
    expect(root.contains(content) || root === content).toBe(true);
  });

  it('açık .print-content-area işaretini krom aramadan döndürür', () => {
    const page = document.createElement('div');
    page.className = 'worksheet-page';
    page.innerHTML = `
      <div class="worksheet-header">Başlık</div>
      <div class="print-content-area"><p>Asıl içerik</p></div>
      <div class="footer">SAYFA 1 / 1</div>
    `;
    document.body.appendChild(page);

    const root = findPageContentRoot(page);
    expect(root.classList.contains('print-content-area')).toBe(true);
  });
});

describe('computeSinglePageFitScale — tek sayfaya ölçekleme', () => {
  it('hafif taşan içeriği okunabilir ölçekle tek sayfaya sığdırır', () => {
    expect(computeSinglePageFitScale(1200, 1000)).toBeCloseTo(1000 / 1200, 3);
  });

  it('aşırı taşan içeriği ölçeklemek yerine sayfalamaya bırakır', () => {
    expect(computeSinglePageFitScale(2000, 1000)).toBeNull();
  });

  it('geçersiz ölçümlerde güvenli biçimde null döner', () => {
    expect(computeSinglePageFitScale(0, 1000)).toBeNull();
    expect(computeSinglePageFitScale(1000, 0)).toBeNull();
    expect(computeSinglePageFitScale(Number.NaN, 1000)).toBeNull();
  });
});

describe('buildExportPages — alt bilgi yalnız başına sayfa üretmez', () => {
  it('taşan sayfayı alt bilgiyle birlikte tek kağıda sığdırır', () => {
    const page = document.createElement('div');
    page.className = 'worksheet-page';
    page.innerHTML = `
      <div class="zoom-wrap">
        <div class="page-body" data-page-content="true">
          <h1 class="worksheet-header">Dikkat Çalışması</h1>
          <div class="items">
            ${Array.from({ length: 12 }, (_, i) => `<div class="worksheet-item">Madde ${i + 1}</div>`).join('')}
          </div>
        </div>
        <div class="page-footer">Bursa Disleksi • SAYFA 1 / 1</div>
      </div>
    `;
    document.body.appendChild(page);

    const body = page.querySelector('.page-body') as HTMLElement;
    const header = page.querySelector('.worksheet-header') as HTMLElement;
    const items = page.querySelector('.items') as HTMLElement;
    const footer = page.querySelector('.page-footer') as HTMLElement;

    // Gerçek tarayıcı ölçümlerini taklit et: sayfa 1230px, içerik 1200px.
    mockRectHeight(page, 1230);
    mockRectHeight(body, 1200);
    mockRectHeight(header, 100);
    mockRectHeight(items, 1100);
    mockRectHeight(footer, 30);

    const pages = buildExportPages([page], {
      paperSize: 'A4',
      marginMm: 8,
      continuationLabel: 'Devam',
    });

    expect(pages).toHaveLength(1);
    const text = pages[0].element.textContent ?? '';
    expect(text).toContain('Dikkat Çalışması');
    expect(text).toContain('Madde 12');
    expect(text).toContain('SAYFA 1 / 1');
  });
});

describe('applySinglePageBudget — jeneratör sayaç takma adları', () => {
  it('MISSING_PARTS için blankCount da bütçeye çekilir', () => {
    const res = applySinglePageBudget('MISSING_PARTS', { difficulty: 'Kolay' });
    expect( (res as any).itemCount).toBe(4);
    expect( (res as any).blankCount).toBe(4);
  });

  it('mevcut özel sayaç anahtarlarında istenen sayıyı korur', () => {
    const res = applySinglePageBudget('PATTERN_COMPLETION', { puzzleCount: 12 });
    expect( (res as any).puzzleCount).toBe(12);
    expect( (res as any).itemCount).toBe(12);
  });
});

describe('Baskı CSS — A4 taşması ve çift sayfa', () => {
  it('tema baskı kuralları worksheet-page yüksekliğini A4 kağıda kilitlemez', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/styles/theme-tokens.css'), 'utf8');
    const printBlock = css.slice(css.indexOf('@media print'));
    expect(printBlock).not.toContain('min-height: var(--page-h)');
    expect(printBlock).toContain('min-height: 0 !important');
    expect(printBlock).toContain('break-before: page');
  });
});
