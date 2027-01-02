import { describe, it, expect, beforeEach } from 'vitest';
import { activityService } from '../src/services/generators/ActivityService';
import { ACTIVITY_GENERATOR_REGISTRY } from '../src/services/generators/registry';
import { ACTIVITY_CATEGORIES } from '../src/constants';
import { ActivityType } from '../src/types/activity';
import { GeneratorMode } from '../src/services/generators/core/types';
import { BDMIND_AGENTS, agentService } from '../src/services/agentService';
import { resolveCompactCount, resolveEffectiveDifficulty } from '../src/services/offlineGenerators/compactSheetHelper';
import { generateOfflineFallback } from '../src/services/offlineGenerators/fallback';
import { generateOfflineColorfulSyllableReading } from '../src/services/offlineGenerators/colorfulSyllable';
import { generateOfflineFamilyTreeMatrix } from '../src/services/offlineGenerators/familyTreeMatrix';
import { generateOfflineEsAnlamliKelimeler } from '../src/services/offlineGenerators/esAnlamliKelimeler';
import { generateOfflineVisualInterpretation } from '../src/services/offlineGenerators/visualInterpretation';

describe('Global Üretim Motorları — Ajan Aktivasyonu & Ayar Dinleme', () => {
  beforeEach(() => {
    agentService.deactivateAllAgents();
  });

  it('ACTIVITY_CATEGORIES içindeki tüm global etkinlikler ACTIVITY_GENERATOR_REGISTRY içinde kayıtlıdır', () => {
    const allIds = [...new Set(ACTIVITY_CATEGORIES.flatMap((c) => c.activities))];
    expect(allIds.length).toBeGreaterThanOrEqual(90);
    const missing = allIds.filter((id) => !ACTIVITY_GENERATOR_REGISTRY[id]);
    expect(missing).toEqual([]);
  });

  it('Hızlı modda üretim yaparken 13 Ordinaryüs ajanı otomatik aktif eder ve koordine eder', async () => {
    expect(agentService.isActive()).toBe(false);
    const res = (await activityService.generate(
      ActivityType.COLORFUL_SYLLABLE_READING,
      {
        difficulty: 'Zor',
        topic: 'Bilim Macerası',
        textLength: 'uzun',
        wpmTarget: 90,
        colorPalette: 'green_orange',
        highlightType: 'words',
      },
      GeneratorMode.OFFLINE
    )) as {
      success: boolean;
      data: Array<Record<string, unknown>>;
      agentCoordination: { activeAgentCount: number; coordinated: boolean };
    };

    expect(res.success).toBe(true);
    expect(agentService.isActive()).toBe(true);
    expect(res.agentCoordination.coordinated).toBe(true);
    expect(res.agentCoordination.activeAgentCount).toBe(BDMIND_AGENTS.length);
    expect(res.agentCoordination.activeAgentCount).toBe(13);

    const sheet = res.data[0];
    expect((sheet.agentCoordination as { activeAgentCount: number }).activeAgentCount).toBe(13);
    const settings = sheet.settings as Record<string, unknown>;
    expect(settings.topic).toBe('Bilim Macerası');
    expect(settings.textLength).toBe('uzun');
    expect(settings.wpmTarget).toBe(90);
    expect(settings.colorPalette).toBe('green_orange');
    expect(settings.highlightType).toBe('words');
  });

  it('generateOfflineColorfulSyllableReading textLength ve topic ayarlarına birebir tepki verir', async () => {
    const [shortSheet] = await generateOfflineColorfulSyllableReading({
      difficulty: 'Başlangıç',
      topic: 'Doğa',
      textLength: 'kısa',
    });
    const [longSheet] = await generateOfflineColorfulSyllableReading({
      difficulty: 'Zor',
      topic: 'Uzay',
      textLength: 'uzun',
    });
    expect(shortSheet.title).toContain('Doğa');
    expect(shortSheet.content.paragraphs.length).toBe(1);
    expect(longSheet.title).toContain('Uzay');
    expect(longSheet.content.paragraphs.length).toBe(3);
  });

  it('generateOfflineFamilyTreeMatrix familySize, clueComplexity ve emptyNodesCount ayarlarını dinler', async () => {
    const [sheet] = await generateOfflineFamilyTreeMatrix({
      difficulty: 'Zor',
      familySize: 'extended',
      clueComplexity: 'direct',
      emptyNodesCount: 3,
    });
    expect(sheet.content.nodes.length).toBe(6);
    expect(sheet.content.nodes.filter((n) => n.isHidden).length).toBe(3);
    expect((sheet.settings as Record<string, unknown>).clueComplexity).toBe('direct');
  });

  it('generateOfflineEsAnlamliKelimeler includeAntonyms, layoutType ve syllableColoring ayarlarını taşır', async () => {
    const [sheet] = (await generateOfflineEsAnlamliKelimeler({
      difficulty: 'Orta',
      itemCount: 4,
      includeAntonyms: true,
      layoutType: 'grid',
      syllableColoring: true,
    })) as Array<Record<string, unknown>>;
    const settings = sheet.settings as Record<string, unknown>;
    const content = sheet.content as Record<string, unknown>;
    expect(settings.layoutType).toBe('grid');
    expect(settings.syllableColoring).toBe(true);
    expect(Array.isArray(content.antonymPairs)).toBe(true);
  });

  it('generateOfflineVisualInterpretation itemCountVisual ve topic ayarlarını uygular', async () => {
    const [sheet] = (await generateOfflineVisualInterpretation({
      difficulty: 'Orta',
      topic: 'piknik',
      itemCountVisual: 4,
      visualStyle: 'cartoon',
    })) as unknown as Array<Record<string, unknown>>;
    expect(sheet.title).toContain('piknik');
    const blocks = (sheet.layoutArchitecture as { blocks: Array<{ type: string; content: { items?: unknown[] } }> }).blocks;
    const qBlock = blocks.find((b) => b.type === 'question');
    expect(qBlock?.content.items?.length).toBe(4);
  });

  it('generateOfflineFallback itemCount ve includeSelfEval ayarlarını uygular', async () => {
    const sheet = (await generateOfflineFallback(ActivityType.DIAGNOSTIC_TEST, {
      difficulty: 'Zor',
      topic: 'Dikkat',
      itemCount: 5,
      customParams: { includeSelfEval: false },
    })) as unknown as Record<string, unknown>;
    expect(String(sheet.pedagogicalNote)).toContain('5 madde');
  });

  it('compactSheetHelper Başlangıç/Uzman zorluklarını ve kullanıcı itemCount değerini doğru işler', () => {
    expect(resolveEffectiveDifficulty({ difficulty: 'Başlangıç' })).toBe('Kolay');
    expect(resolveEffectiveDifficulty({ difficulty: 'Uzman' })).toBe('Zor');
    expect(resolveCompactCount({ difficulty: 'Başlangıç' })).toBe(4);
    expect(resolveCompactCount({ difficulty: 'Uzman' })).toBe(8);
    expect(resolveCompactCount({ itemCount: 2 })).toBe(2);
    expect(resolveCompactCount({ itemCount: 12 })).toBe(12);
  });
});
