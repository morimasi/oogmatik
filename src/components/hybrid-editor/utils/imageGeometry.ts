/**
 * Fabric görsel geometrisi.
 *
 * Fabric v6'da bir `Image` nesnesinin `width`/`height` değerleri **hedef boyut
 * değil, kaynak bitmap'ten okunacak pencere (kırpma)** anlamına gelir:
 *
 * ```ts
 * sW = Math.min(width * scaleX, naturalWidth);   // kaynaktan alınan bölge
 * maxDestW = Math.min(width, naturalWidth);      // tuvale basılan genişlik
 * ```
 *
 * Bu yüzden 2.4× çözünürlükte yakalanmış bir A4 raster (ör. 1906×2695) için
 * `width: 794` yazmak görseli küçültmez; bitmap'in yalnız sol üst 794×1123
 * dilimini ham piksel boyutuyla basar. Sonuç: sayfa "kesilmiş" ve 2.4× büyük
 * görünür. Doğru temsil, `width/height` = doğal piksel boyutu ve hedef boyutun
 * `scaleX/scaleY` ile taşınmasıdır (PDF içe aktarma yolu da bunu yapar).
 */

export interface ImageGeometryInput {
  naturalWidth: number;
  naturalHeight: number;
  /** Nesnenin bildirilen (hedef) genişliği. */
  width: number;
  /** Nesnenin bildirilen (hedef) yüksekliği. */
  height: number;
  scaleX?: number;
  scaleY?: number;
}

export interface ImageGeometry {
  width: number;
  height: number;
  scaleX: number;
  scaleY: number;
}

/**
 * Hedef boyutu doğal boyut + ölçek çiftine çevirir.
 *
 * - Doğal boyut bilinmiyorsa (görsel henüz çözülmedi) `null` döner.
 * - Nesne zaten doğal boyuttaysa değişiklik gerekmez, `null` döner.
 */
export const resolveImageGeometry = (input: ImageGeometryInput): ImageGeometry | null => {
  const naturalWidth = Math.max(0, input.naturalWidth);
  const naturalHeight = Math.max(0, input.naturalHeight);
  if (naturalWidth <= 0 || naturalHeight <= 0) return null;

  const width = input.width > 0 ? input.width : naturalWidth;
  const height = input.height > 0 ? input.height : naturalHeight;
  const scaleX = input.scaleX && Number.isFinite(input.scaleX) ? input.scaleX : 1;
  const scaleY = input.scaleY && Number.isFinite(input.scaleY) ? input.scaleY : 1;

  const alreadyNatural =
    Math.abs(width - naturalWidth) < 1 && Math.abs(height - naturalHeight) < 1;
  if (alreadyNatural) return null;

  return {
    width: naturalWidth,
    height: naturalHeight,
    scaleX: (width * scaleX) / naturalWidth,
    scaleY: (height * scaleY) / naturalHeight,
  };
};
