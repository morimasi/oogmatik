import { describe, it, expect } from 'vitest';
import { defineStudentAbilityFor } from '../src/services/studentRbac';
import { analyzeStudentProgress } from '../src/services/psychometricAnalytics';
import { buildPositiveParentDigest } from '../src/services/parentNotificationService';
import { anonymizeStudentId, recordAITelemetry } from '../src/services/aiTelemetryService';

describe('Öğrencilerim Modülü — Faz 1-4 Entegrasyon Testleri', () => {
  it('RBAC: Veli klinik notları okuyamaz, BEP okuyabilir', () => {
    const parentAbility = defineStudentAbilityFor('parent');
    expect(parentAbility.can('read', 'BEP')).toBe(true);
    expect(parentAbility.can('read', 'ClinicalNotes')).toBe(false);
    expect(parentAbility.can('export', 'ClinicalNotes')).toBe(false);
  });

  it('RBAC: Öğretmen finansal verilere erişemez, BEP güncelleyebilir', () => {
    const teacherAbility = defineStudentAbilityFor('teacher');
    expect(teacherAbility.can('update', 'BEP')).toBe(true);
    expect(teacherAbility.can('read', 'Financial')).toBe(false);
  });

  it('Psikometri: Artan okuma hızı serisinde improving trend ve pozitif z-skoru üretir', () => {
    const summary = analyzeStudentProgress([45, 52, 58, 65, 74]);
    expect(summary.trendDirection).toBe('improving');
    expect(summary.trendSlope).toBeGreaterThan(0.5);
    expect(summary.latestZScore).toBeGreaterThan(0);
  });

  it('Veli Bildirimi: Tanı koyucu dil olmadan olumlu pekiştireç mesajı üretir', () => {
    const digest = buildPositiveParentDigest('Ali', 4, 'Hece Birleştirme');
    expect(digest.encouragementMessage).toContain('Ali');
    expect(digest.encouragementMessage).toContain('4 etkinliği');
    expect(digest.encouragementMessage.toLowerCase()).not.toContain('disleksi');
  });

  it('AI Telemetri: Öğrenci ID anonimleştirilir ve OGR- öneki alır', () => {
    const hash = anonymizeStudentId('student-12345');
    expect(hash.startsWith('OGR-')).toBe(true);
    const event = recordAITelemetry('student-12345', 'v2.1', 'gemini-3.8-flash', 320, false);
    expect(event.anonymousStudentHash).toBe(hash);
    expect(event.latencyMs).toBe(320);
  });
});
