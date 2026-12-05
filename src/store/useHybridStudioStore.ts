import { create } from 'zustand';
import type { HybridSyncStats } from '../services/hybridStudio/hybridSyncService';

/**
 * Gömülü Hibrit Düzenleme Modu durumu.
 *
 * `A4EditorPanel` ile aynı desende çalışır: içerik alanı (ContentArea) bu
 * store'u okuyarak stüdyoyu çalışma kâğıdı görünümünün **içinde** açar; sol
 * taraftaki etkinlik ayarları (`GeneratorView`) ekranda kalır.
 */

export interface HybridSyncReport extends HybridSyncStats {
  at: number;
}

/**
 * Görünüm modu:
 * - `fidelity`: gerçek çalışma kâğıdı sayfaları raster arka plan olarak basılır
 *   (birebir içerik/görünüm/yerleşim, tüm özel React bileşenleri dahil).
 * - `vector`: jeneratör katmanı yeniden üretilir; her öğe ayrı düzenlenebilir.
 */
export type HybridRenderMode = 'fidelity' | 'vector';

export interface HybridStudioState {
  isOpen: boolean;
  activityType: string | null;
  /** Kullanıcı raster arka plan istedi mi? (legacy şablon sadakati) */
  rasterBackground: boolean;
  /** El çizimi (roughjs) çerçeve ve ayırıcılar açık mı? */
  sketchStyle: boolean;
  /** Varsayılan: birebir görünüm. */
  renderMode: HybridRenderMode;
  lastReport: HybridSyncReport | null;
  open: (activityType: string) => void;
  close: () => void;
  toggle: (activityType: string) => void;
  setRasterBackground: (value: boolean) => void;
  setSketchStyle: (value: boolean) => void;
  setRenderMode: (mode: HybridRenderMode) => void;
  reportSync: (stats: HybridSyncStats) => void;
  reset: () => void;
}

export const useHybridStudioStore = create<HybridStudioState>((set) => ({
  isOpen: false,
  activityType: null,
  rasterBackground: false,
  sketchStyle: false,
  renderMode: 'fidelity',
  lastReport: null,
  open: (activityType) => set({ isOpen: true, activityType }),
  close: () => set({ isOpen: false, lastReport: null }),
  toggle: (activityType) =>
    set((state) => ({ isOpen: !state.isOpen, activityType, lastReport: state.lastReport })),
  setRasterBackground: (value) => set({ rasterBackground: value }),
  setSketchStyle: (value) => set({ sketchStyle: value }),
  setRenderMode: (mode) => set({ renderMode: mode }),
  reportSync: (stats) => set({ lastReport: { ...stats, at: Date.now() } }),
  reset: () =>
    set({
      isOpen: false,
      activityType: null,
      lastReport: null,
      rasterBackground: false,
      sketchStyle: false,
      renderMode: 'fidelity',
    }),
}));
