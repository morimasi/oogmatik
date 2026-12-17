import { describe, expect, it } from 'vitest';
import { ActivityType } from '../src/types/activity';
import { activityService } from '../src/services/generators/ActivityService';
import { GeneratorMode } from '../src/services/generators/core/types';

describe('ActivityService soru sayısı ayarları', () => {
  it('Harita Dedektifi üretiminde seçilen 10 soruyu korur', async () => {
    const result: unknown = await activityService.generate(
      ActivityType.MAP_INSTRUCTION,
      {
        worksheetCount: 1,
        itemCount: 10,
        difficulty: 'Orta',
        mapType: 'turkey',
        mapInstructionTypes: ['spatial_logic'],
      },
      GeneratorMode.OFFLINE
    );
    const data =
      result && typeof result === 'object'
        ? (result as Record<string, unknown>).data
        : undefined;
    const first = Array.isArray(data) ? data[0] : undefined;
    const instructions =
      first && typeof first === 'object'
        ? (first as Record<string, unknown>).instructions
        : undefined;

    expect(Array.isArray(instructions) ? instructions : []).toHaveLength(10);
  });
});
