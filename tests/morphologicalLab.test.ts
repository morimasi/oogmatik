import { describe, it, expect } from 'vitest';
import { generateOfflineMorphologicalLab } from '../src/services/offlineGenerators/morphologicalLab';

describe('MORPHOLOGICAL_LAB offline generator', () => {
  it('generates valid worksheet with pedagogicalNote and layoutArchitecture blocks', async () => {
    const pages = await generateOfflineMorphologicalLab({
      difficulty: 'Orta',
      itemCount: 6,
      customParams: { focusSuffixType: 'karma' },
    });

    expect(pages).toHaveLength(1);
    const page = pages[0] as unknown as Record<string, unknown>;
    expect(page.title).toBe('Morfolojik Kök & Ek Laboratuvarı');
    expect(typeof page.pedagogicalNote).toBe('string');
    expect((page.pedagogicalNote as string).length).toBeGreaterThan(20);

    const layout = page.layoutArchitecture as { blocks: Array<{ type: string }> };
    expect(layout.blocks).toHaveLength(3);
    expect(layout.blocks.map((b) => b.type)).toEqual(['header', 'table', 'cloze_test']);
  });
});
