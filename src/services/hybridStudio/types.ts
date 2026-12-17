/**
 * Hibrit stüdyo jeneratör köprüsü — tipler ve strateji sözleşmeleri.
 *
 * Belge modeli tipleri (`HybridObjectSpec`, `HybridOrigin`, `HybridGeneratorMeta`)
 * `components/hybrid-editor/types/editor.types.ts` içinde tanımlıdır; burada
 * yalnız dönüştürücü katmanın kendi tipleri tutulur ve model tipleri yeniden
 * dışa aktarılır. Böylece tek doğruluk kaynağı korunur.
 */

export type {
  HybridGeneratorMeta,
  HybridGeneratorSource,
  HybridGeneratorStrategy,
  HybridLayer,
  HybridObjectSpec,
  HybridOrigin,
} from '../../components/hybrid-editor/types/editor.types';

/** Dönüştürme sonucu kullanıcıya gösterilen katman özeti. */
export interface HybridLayerSummary {
  generator: number;
  user: number;
  background: number;
  pages: number;
  strategy: string;
}

/** Stüdyo durum çubuğunda gösterilen senkron raporu. */
export interface HybridSyncReport {
  signature: string;
  keptUser: number;
  replacedGenerator: number;
  clampedUser: number;
  at: number;
}
