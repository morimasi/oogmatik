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

export interface HybridStudioState {
  isOpen: boolean;
  activityType: string | null;
  /** Kullanıcı raster arka plan istedi mi? (legacy şablon sadakati) */
  rasterBackground: boolean;
  lastReport: HybridSyncReport | null;
  open: (activityType: string) => void;
  close: () => void;
  toggle: (activityType: string) => void;
  setRasterBackground: (value: boolean) => void;
  reportSync: (stats: HybridSyncStats) => void;
  reset: () => void;
}

export const useHybridStudioStore = create<HybridStudioState>((set) => ({
  isOpen: false,
  activityType: null,
  rasterBackground: false,
  lastReport: null,
  open: (activityType) => set({ isOpen: true, activityType }),
  close: () => set({ isOpen: false, lastReport: null }),
  toggle: (activityType) =>
    set((state) => ({ isOpen: !state.isOpen, activityType, lastReport: state.lastReport })),
  setRasterBackground: (value) => set({ rasterBackground: value }),
  reportSync: (stats) => set({ lastReport: { ...stats, at: Date.now() } }),
  reset: () => set({ isOpen: false, activityType: null, lastReport: null, rasterBackground: false }),
}));
