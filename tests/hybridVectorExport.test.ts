import { describe, it, expect } from 'vitest';
import { getLexendBase64, registerLexendFontBuffer, resetVectorAssetRegistry } from '../src/services/hybridStudio/vectorAssetRegistry';

describe('Faz 12: Vektörel PDF & Varlık Önbelleği', () => {
  it('vectorAssetRegistry başlangıçta null döner ve sıfırlanabilir', () => {
    resetVectorAssetRegistry();
    expect(getLexendBase64()).toBeNull();
  });

  it('geçersiz buffer verilmediğinde registerLexendFontBuffer çağrısı güvenli şekilde yönetilir', () => {
    resetVectorAssetRegistry();
    expect(() => registerLexendFontBuffer(new ArrayBuffer(0))).toThrow();
  });
});
