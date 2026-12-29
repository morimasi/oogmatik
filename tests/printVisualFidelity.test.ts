/**
 * Yazdırma sırasında SVG, görsel ve renk bütünlüğü regresyon testleri
 * @vitest-environment jsdom
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  uniquifySvgIds,
  prepareClonedImagesForPrint,
  pixelLockElement,
} from '../src/utils/print/CaptureEngine';
import { ensurePrintStyle, injectPrintLockCSS } from '../src/utils/print/CSSInjector';
import { buildExportPages, releaseExportStage } from '../src/utils/print/SmartLayout';

describe('Print Visual Fidelity — SVG, görsel ve renk bütünlüğü', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    document.head.innerHTML = '';
  });

  afterEach(() => {
    releaseExportStage();
    document.body.innerHTML = '';
    document.head.innerHTML = '';
  });

  it('uniquifySvgIds SVG defs ID ve url(#...) referanslarını benzersizleştirir', () => {
    const wrapper = document.createElement('div');
    wrapper.innerHTML = `
      <svg viewBox="0 0 100 100">
        <defs>
          <linearGradient id="grad-1"><stop offset="0%" stop-color="#fff"/></linearGradient>
          <marker id="arrow-1"><path d="M0 0 L10 5 L0 10 z"/></marker>
          <clipPath id="clip-1"><rect width="50" height="50"/></clipPath>
        </defs>
        <rect x="0" y="0" width="100" height="100" fill="url(#grad-1)" clip-path="url(#clip-1)"/>
        <line x1="0" y1="0" x2="80" y2="80" marker-end="url(#arrow-1)"/>
      </svg>
    `;

    uniquifySvgIds(wrapper, 'test_p0');

    const grad = wrapper.querySelector('linearGradient')!;
    const marker = wrapper.querySelector('marker')!;
    const clip = wrapper.querySelector('clipPath')!;
    const rect = wrapper.querySelector('svg > rect')!;
    const line = wrapper.querySelector('svg > line')!;

    expect(grad.id).toBe('test_p0_0_0_grad-1');
    expect(marker.id).toBe('test_p0_0_1_arrow-1');
    expect(clip.id).toBe('test_p0_0_2_clip-1');
    expect(rect.getAttribute('fill')).toBe(`url(#${grad.id})`);
    expect(rect.getAttribute('clip-path')).toBe(`url(#${clip.id})`);
    expect(line.getAttribute('marker-end')).toBe(`url(#${marker.id})`);
  });

  it('uniquifySvgIds tırnaklı url(\'#id\') ve url("#id") referanslarını da günceller', () => {
    const wrapper = document.createElement('div');
    wrapper.innerHTML = `
      <svg viewBox="0 0 100 100">
        <defs>
          <linearGradient id="quoted-grad"><stop offset="0%" stop-color="#000"/></linearGradient>
        </defs>
        <rect x="0" y="0" width="10" height="10" style="fill: url('#quoted-grad')" />
        <rect x="10" y="10" width="10" height="10" fill='url("#quoted-grad")' />
      </svg>
    `;
    uniquifySvgIds(wrapper, 'qtest');
    const grad = wrapper.querySelector('linearGradient')!;
    const rects = wrapper.querySelectorAll('svg > rect');
    expect(rects[0].getAttribute('style')).toContain(`url(#${grad.id})`);
    expect(rects[1].getAttribute('fill')).toBe(`url(#${grad.id})`);
  });

  it('prepareClonedImagesForPrint lazy görselleri eager yapar ve gizleme sınıflarını kaldırır', () => {
    const wrapper = document.createElement('div');
    wrapper.innerHTML = `
      <img src="https://example.com/a.png" loading="lazy" class="opacity-0 blur-sm scale-95" />
    `;
    prepareClonedImagesForPrint(wrapper);

    const img = wrapper.querySelector('img')!;
    expect(img.getAttribute('loading')).toBe('eager');
    expect(img.classList.contains('opacity-0')).toBe(false);
    expect(img.classList.contains('blur-sm')).toBe(false);
    expect(img.classList.contains('scale-95')).toBe(false);
    expect(img.style.getPropertyValue('opacity')).toBe('1');
    expect(img.style.getPropertyValue('visibility')).toBe('visible');
  });

  it('pixelLockElement dahili SVG çocuk elemanlarına px width/height zorlamaz', () => {
    const root = document.createElement('div');
    root.innerHTML = `
      <svg viewBox="0 0 100 100">
        <path id="p1" d="M 10 10 L 90 90" />
        <circle id="c1" cx="50" cy="50" r="20" />
      </svg>
    `;
    document.body.appendChild(root);

    const restore = pixelLockElement(root);
    const path = root.querySelector('#p1') as SVGElement;
    const circle = root.querySelector('#c1') as SVGElement;

    expect(path.style.width).toBe('');
    expect(path.style.height).toBe('');
    expect(circle.style.width).toBe('');
    expect(circle.style.height).toBe('');
    restore();
  });

  it('ensurePrintStyle tüm img elemanlarını width: 100% yapmaz', () => {
    ensurePrintStyle('A4');
    const styleEl = document.getElementById('bdmind-print-style')!;
    const css = styleEl.textContent || '';

    expect(css).toContain('img.print-captured-page-img');
    expect(css).toContain('body.printing-mode #print-overlay svg');
    // Genel #print-overlay img bloğunda max-width dışında width: 100% olmamalı
    const genericImgBlock = css.match(/body\.printing-mode #print-overlay img\s*\{[^}]*\}/);
    expect(genericImgBlock).not.toBeNull();
    expect(genericImgBlock![0]).not.toMatch(/(?<!max-)width:\s*100%/);
  });

  it('injectPrintLockCSS SVG ve alt elemanlarını height: auto kilidinden muaf tutar', () => {
    const styleEl = injectPrintLockCSS('A4', false);
    const css = styleEl.textContent || '';

    expect(css).toContain(':not(svg *)');
    expect(css).toContain(':not(img)');
    expect(css).toContain(':not(canvas)');
    expect(css).toContain('.visual-activity-container');
  });

  it('buildExportPages arka plan rengi olan boş görsel blokları silmez', () => {
    document.body.innerHTML = `
      <div class="worksheet-page">
        <div class="chart-bar" style="width: 24px; height: 80px; background-color: rgb(79, 70, 229);"></div>
        <div class="plain-empty"></div>
        <svg viewBox="0 0 10 10"><defs><linearGradient id="g1"/></defs><rect fill="url(#g1)" width="10" height="10"/></svg>
        <p>Etkinlik içeriği</p>
      </div>
    `;
    const source = document.querySelector('.worksheet-page') as HTMLElement;
    const pages = buildExportPages([source], { paperSize: 'A4' });

    expect(pages).toHaveLength(1);
    const out = pages[0].element;
    expect(out.querySelector('.chart-bar')).not.toBeNull();
    expect(out.querySelector('.plain-empty')).toBeNull();
    const grad = out.querySelector('linearGradient')!;
    const rect = out.querySelector('rect')!;
    expect(grad.id).not.toBe('g1');
    expect(rect.getAttribute('fill')).toBe(`url(#${grad.id})`);
  });
});
