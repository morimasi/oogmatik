import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Firestore kural testleri emülatör ister. Emülatör olmadan da güvenlik sınırı
 * kuralların metninden doğrulanır: kural gevşetilirse bu test kırılır.
 */
const rules = readFileSync(resolve(process.cwd(), 'firestore.rules'), 'utf8')
  .replace(/\r\n/g, '\n');

const blockOf = (header: string): string => {
  const start = rules.indexOf(header);
  if (start < 0) throw new Error(`Kural bloğu bulunamadı: ${header}`);
  const headerEnd = rules.indexOf('\n', start);
  // Açılış süslü parantezi başlık satırının sonundadır; yol içindeki
  // {scope} gibi yer tutucular sayılmaz.
  const open = headerEnd < 0 ? -1 : rules.lastIndexOf('{', headerEnd);
  if (open < 0) throw new Error(`Blok açılışı yok: ${header}`);
  let depth = 0;
  for (let i = open; i < rules.length; i += 1) {
    if (rules[i] === '{') depth += 1;
    if (rules[i] === '}') {
      depth -= 1;
      if (depth === 0) return rules.slice(open, i + 1);
    }
  }
  throw new Error(`Blok kapanışı yok: ${header}`);
};

const shareBlock = blockOf('match /shared_profile_content/{shareId}');
const shareValidator = blockOf('function validSharedProfileContent(data)');
const metricsValidator = blockOf('function validSharedProfileMetrics(metrics)');
const userBlock = blockOf('match /users/{userId}');
const notesBlock = blockOf('match /profile_notes/{scope}');

describe('profile Firestore kuralları — sözleşme', () => {
  it('paylaşım kaydını yalnız sahip ve alıcıya okutur', () => {
    expect(shareBlock).toContain('resource.data.ownerId == request.auth.uid');
    expect(shareBlock).toContain('resource.data.recipientId == request.auth.uid');
    expect(shareBlock).not.toMatch(/allow read[^\n]*if isAuthenticated\(\)\s*;/);
  });

  it('paylaşım oluşturmada sahipliği istemciden gelen kimliğe bırakmaz', () => {
    expect(shareBlock).toContain('request.resource.data.ownerId == request.auth.uid');
    expect(shareBlock).toContain('request.resource.data.recipientId != request.auth.uid');
    expect(shareBlock).toContain('validSharedProfileContent(request.resource.data)');
  });

  it('güncellemeyi yalnız okundu alanıyla sınırlar', () => {
    expect(shareBlock).toContain("affectedKeys().hasOnly(['readAt'])");
  });

  it('silmeyi sahip, alıcı veya yönetici ile sınırlar', () => {
    expect(shareBlock).toContain('allow delete: if isAdmin()');
    expect(shareBlock).toContain('resource.data.ownerId == request.auth.uid');
    expect(shareBlock).toContain('resource.data.recipientId == request.auth.uid');
  });

  it('paylaşım kaydında yalnız izin verilen alanları kabul eder', () => {
    expect(shareValidator).toContain("data.keys().hasOnly([");
    expect(shareValidator).toContain("data.permission == 'view'");
    expect(shareValidator).toContain("data.moduleType in ['overview', 'reports', 'analysis', 'plans']");
    expect(shareValidator).toContain('validSharedProfileSnapshot(data.snapshot)');
  });

  it('paylaşılan özette yalnız toplu metrikleri kabul eder', () => {
    expect(metricsValidator).toContain('metrics.keys().hasOnly([');
    for (const metric of ['totalStudents', 'totalMaterials', 'totalAssessments', 'totalPlans', 'totalGoals', 'averageAttention']) {
      expect(metricsValidator).toContain(metric);
    }
    expect(metricsValidator).not.toContain('studentName');
    expect(metricsValidator).not.toContain('diagnosis');
  });

  it('profil notlarını kullanıcı ve izinli kapsamlarla sınırlar', () => {
    expect(userBlock).toContain('match /profile_notes/{scope}');
    expect(notesBlock).toContain("scope in ['overview', 'analysis', 'reports']");
    expect(notesBlock).toContain('allow read: if isOwner(userId) && validScope()');
    expect(notesBlock).toContain('validProfileNotes()');
  });
});
