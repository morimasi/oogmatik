import seedrandom from 'seedrandom';

/**
 * Deterministik rastgelelik ve A/B grubu paralel sınav varyantı motoru.
 * Aynı tohum (seed) ile her zaman birebir aynı sayısal değerler üretilir.
 */
export class MathSeedEngine {
  private rng: seedrandom.PRNG;

  constructor(public readonly seed: string) {
    this.rng = seedrandom(seed);
  }

  public int(min: number, max: number): number {
    const lo = Math.ceil(Math.min(min, max));
    const hi = Math.floor(Math.max(min, max));
    return Math.floor(this.rng() * (hi - lo + 1)) + lo;
  }

  public pick<T>(items: readonly T[]): T {
    if (items.length === 0) {
      throw new Error('MathSeedEngine.pick: boş diziden seçim yapılamaz.');
    }
    return items[this.int(0, items.length - 1)];
  }

  public static createVariantSeed(baseSeed: string, group: 'A' | 'B'): string {
    return `${baseSeed}::GROUP_${group}`;
  }
}
