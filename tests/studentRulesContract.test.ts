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

describe('öğrenci modülü kuralları — sözleşme', () => {
  it('klinik notlar için kural bloğu vardır', () => {
    expect(() => blockOf('match /clinical_notes/{noteId}')).not.toThrow();
  });

  it('klinik notlara yalnızca yönetici veya öğrenciye atanmış öğretmen erişir', () => {
    const block = blockOf('match /clinical_notes/{noteId}');
    expect(block).toContain('isAssignedTeacherForStudent()');
    expect(block).toContain('canCreateForStudent()');
    expect(block).toContain('allow read: if isAdmin() || isAssignedTeacherForStudent();');
    expect(block).toContain('allow create: if isAdmin() || canCreateForStudent();');
    expect(block).toContain('request.auth.uid in get(');
    expect(block).not.toContain('allow read: if isAuthenticated()');
  });

  it('saved_curriculums okumasını sahip ve yönetici ile sınırlar', () => {
    const block = blockOf('match /saved_curriculums/{curriculumId}');
    expect(block).toContain('allow read: if isAdmin() || (isAuthenticated() && resource.data.userId == request.auth.uid);');
    expect(block).not.toContain('allow read: if isAuthenticated();');
  });

  it('geri dönüşüm kutusuna yedek yazmayı öğretmen ve yönetici ile sınırlar', () => {
    const block = blockOf('match /recycle_bin/{itemId}');
    expect(block).toContain('allow create: if isAdmin() || isTeacher();');
    expect(block).toContain('allow read, update, delete: if isAdmin();');
  });
});
