import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const rules = readFileSync(resolve(process.cwd(), 'firestore.rules'), 'utf8').replace(/\r\n/g, '\n');

const blockOf = (header: string): string => {
  const start = rules.indexOf(header);
  if (start < 0) throw new Error(`Kural bloğu bulunamadı: ${header}`);
  const headerEnd = rules.indexOf('\n', start);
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

const worksheetsBlock = blockOf('match /saved_worksheets/{worksheetId}');
const assessmentsBlock = blockOf('match /saved_assessments/{assessmentId}');

describe('paylaşım kuralları — sözleşme', () => {
  it('materyal okumasını sahibi, alıcısı ve atanmış öğrenci ile sınırlar', () => {
    expect(worksheetsBlock).toContain('resource.data.userId == request.auth.uid');
    expect(worksheetsBlock).toContain('isSharedRecipient()');
    expect(worksheetsBlock).toContain('resource.data.studentId == request.auth.uid');
    // sharedWith string olabilir; `in` operatörü string üzerinde hata verir.
    expect(worksheetsBlock).toContain("resource.data.sharedWith is string && resource.data.sharedWith == request.auth.uid");
    expect(worksheetsBlock).not.toContain('request.auth.uid in resource.data.sharedWith ||');
  });

  it('alıcının yalnızca kendisini paylaşımdan çıkarmasına izin verir', () => {
    expect(worksheetsBlock).toContain('removesOnlySelfFromShare()');
    expect(worksheetsBlock).toContain('affectedKeys().hasOnly([\'sharedWith\', \'updatedAt\'])');
    expect(worksheetsBlock).toContain('!(request.auth.uid in request.resource.data.sharedWith)');
  });

  it('materyal silmeyi sahibi veya yönetici ile sınırlar', () => {
    expect(worksheetsBlock).toContain('allow delete: if isAdmin() || resource.data.userId == request.auth.uid;');
  });

  it('değerlendirmede alıcıya kendini çıkarma ve kopyayı silme izni verir', () => {
    expect(assessmentsBlock).toContain('isSharedRecipient() && removesOnlySelfFromShare()');
    expect(assessmentsBlock).toContain('|| isSharedRecipient();');
  });
});
