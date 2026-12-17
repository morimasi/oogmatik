import { describe, expect, it } from 'vitest';
import { getFidelityCaptureDisposition } from '../src/components/hybrid-editor/fidelityCapture';

describe('birebir arka plan yakalama geçerliliği', () => {
  it('güncel üretim imzasını yakaladıysa arka planı uygular', () => {
    expect(getFidelityCaptureDisposition('same', 'same', 'fidelity')).toBe('apply');
  });

  it('yakalama sürerken üretim değiştiyse güncel sayfayı yeniden yakalar', () => {
    expect(getFidelityCaptureDisposition('old', 'new', 'fidelity')).toBe('retry');
  });

  it('düzenleme modu vektöre döndüyse eski raster yakalamasını yok sayar', () => {
    expect(getFidelityCaptureDisposition('same', 'same', 'vector')).toBe('discard');
  });
});
