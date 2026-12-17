import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('screening disclaimer', () => {
  it('clearly excludes diagnosis and requires continuation consent', () => {
    const intro = readFileSync(resolve(process.cwd(), 'src/components/Screening/ScreeningIntro.tsx'), 'utf8');

    expect(intro).toContain('tıbbi bir tanı aracı değildir');
    expect(intro).toContain('Okudum, onaylıyorum.');
    expect(intro).toMatch(/eğitimsel yönlendirme|education|eğitim amaçlı/i);
  });
});
