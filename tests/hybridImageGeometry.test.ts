/**
 * Raster arka plan geometrisi — "kesilmiş sayfa" regresyon testi.
 *
 * Fabric'te görselin `width/height` değeri hedef boyut değil kaynak kırpma
 * penceresidir. Birebir modda A4 sayfası 2.4× yakalandığı için bitmap doğal
 * boyutu 1906×2695 olur; spec'e `width: 794` yazılırsa tuval yalnız sol üst
 * dilimi ham boyutta basıyordu. Bu test hedef boyutun ölçeğe taşındığını
 * doğrular.
 */
import { describe, expect, it } from 'vitest';
import { resolveImageGeometry } from '../src/components/hybrid-editor/utils/imageGeometry';
import { A4_HEIGHT, A4_WIDTH } from '../src/services/hybridStudio/layout';

describe('görsel geometrisi', () => {
  it('yüksek çözünürlüklü rasterı A4 kutusuna sığdırır', () => {
    const naturalWidth = Math.round(A4_WIDTH * 2.4);
    const naturalHeight = Math.round(A4_HEIGHT * 2.4);
    const geometry = resolveImageGeometry({
      naturalWidth,
      naturalHeight,
      width: A4_WIDTH,
      height: A4_HEIGHT,
    });

    expect(geometry).not.toBeNull();
    expect(geometry?.width).toBe(naturalWidth);
    expect(geometry?.height).toBe(naturalHeight);
    expect(geometry?.scaleX).toBeCloseTo(A4_WIDTH / naturalWidth, 6);
    expect(geometry?.scaleY).toBeCloseTo(A4_HEIGHT / naturalHeight, 6);

    // Tuvalde kapladığı alan tam A4 olmalı — kırpma yok.
    expect((geometry?.width ?? 0) * (geometry?.scaleX ?? 0)).toBeCloseTo(A4_WIDTH, 4);
    expect((geometry?.height ?? 0) * (geometry?.scaleY ?? 0)).toBeCloseTo(A4_HEIGHT, 4);
  });

  it('doğal boyuttaki nesneyi değiştirmez', () => {
    expect(
      resolveImageGeometry({
        naturalWidth: 1906,
        naturalHeight: 2695,
        width: 1906,
        height: 2695,
      })
    ).toBeNull();
  });

  it('doğal boyut bilinmiyorsa dokunmaz', () => {
    expect(
      resolveImageGeometry({
        naturalWidth: 0,
        naturalHeight: 0,
        width: A4_WIDTH,
        height: A4_HEIGHT,
      })
    ).toBeNull();
  });

  it('mevcut ölçeği koruyarak hedef boyutu yeniden hesaplar', () => {
    const geometry = resolveImageGeometry({
      naturalWidth: 1000,
      naturalHeight: 1000,
      width: 500,
      height: 500,
      scaleX: 2,
      scaleY: 2,
    });
    expect(geometry).toEqual({ width: 1000, height: 1000, scaleX: 1, scaleY: 1 });
  });
});
