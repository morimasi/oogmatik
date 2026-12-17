/**
 * `hypher` ve Türkçe heceleme desenleri için minimal tip tanımları.
 *
 * Her iki paket de tip bildirimi yayınlamıyor; `any` kullanmamak için yalnız
 * kullandığımız yüzeyi (kurucu + `hyphenate`) burada tanımlıyoruz.
 */

declare module 'hypher' {
  export interface HyphenationPatterns {
    patterns: Record<string, string>;
    leftmin?: number;
    rightmin?: number;
    exceptions?: string;
  }

  export default class Hypher {
    constructor(patterns: HyphenationPatterns);
    hyphenate(word: string): string[];
    hyphenateText(text: string, hyphenChar?: string): string;
  }
}

declare module 'hyphenation.tr' {
  import type { HyphenationPatterns } from 'hypher';

  const patterns: HyphenationPatterns;
  export default patterns;
}
