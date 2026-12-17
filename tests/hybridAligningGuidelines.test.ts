/**
 * Mıknatıslı hizalama — saf geometri testleri.
 *
 * Fabric tuvali jsdom'da kurulamadığı için `contextTop` çizimi burada test
 * edilmez; yakalama matematiği ve hedef filtresi (asıl hata kaynağı) doğrulanır.
 */
import { describe, expect, it } from 'vitest';
import {
  collectAlignTargets,
  findSnapForBox,
} from '../src/components/hybrid-editor/utils/aligningGuidelines';

describe('hizalama hedefleri', () => {
  it('sayfa merkezi ve marjları ekler', () => {
    const targets = collectAlignTargets([], 794, 1123);
    expect(targets.vertical).toContain(397);
    expect(targets.vertical).toContain(56);
    expect(targets.vertical).toContain(794 - 56);
    expect(targets.horizontal).toContain(561.5);
    expect(targets.horizontal).toContain(64);
  });

  it('raster arka planı ve yazı kılavuzunu hedef saymaz', () => {
    const targets = collectAlignTargets(
      [
        { left: 10, top: 10, width: 100, height: 50, hxOrigin: 'generator-bg' },
        { left: 200, top: 200, width: 100, height: 50, hxKind: 'tracing-guide' },
        { left: 300, top: 300, width: 100, height: 50, hxOrigin: 'generator' },
      ],
      794,
      1123,
      { includePageCenter: false, includeMargins: false }
    );
    expect(targets.vertical).toEqual([300, 350, 400]);
    expect(targets.horizontal).toEqual([300, 325, 350]);
  });

  it('hedefleri yinelenmez biçimde döndürür', () => {
    const targets = collectAlignTargets(
      [
        { left: 100, top: 100, width: 50, height: 50 },
        { left: 100, top: 100, width: 50, height: 50 },
      ],
      794,
      1123,
      { includePageCenter: false, includeMargins: false }
    );
    expect(targets.vertical).toHaveLength(3);
  });
});

describe('snap matematiği', () => {
  const targets = { vertical: [150], horizontal: [80] };

  it('sol kenarı hedefe yakalar', () => {
    const snap = findSnapForBox({ left: 147, top: 20, width: 100, height: 40 }, targets, 6);
    expect(snap.deltaX).toBe(3);
    expect(snap.lineX).toBe(150);
    expect(snap.deltaY).toBeNull();
  });

  it('merkez yakalamada delta doğrudur', () => {
    const snap = findSnapForBox({ left: 97, top: 20, width: 100, height: 40 }, targets, 6);
    expect(snap.deltaX).toBe(3);
  });

  it('eşik dışını yakalamaz', () => {
    const snap = findSnapForBox({ left: 143, top: 20, width: 100, height: 40 }, targets, 6);
    expect(snap.deltaX).toBeNull();
  });

  it('dönmüş/ölçeklenmiş nesnenin bbox kutusuyla çalışır', () => {
    // 90° dönmüş 200×40 nesnenin eksen hizalı kutusu 40×200 olur.
    const snap = findSnapForBox({ left: 130, top: 0, width: 40, height: 200 }, { vertical: [150], horizontal: [] }, 6);
    expect(snap.deltaX).toBe(0);
  });
});
