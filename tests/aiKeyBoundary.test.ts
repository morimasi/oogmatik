import { readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve, relative, join } from 'node:path';
import { describe, expect, it } from 'vitest';

function walkFiles(directory: string): string[] {
  const files: string[] = [];

  for (const entry of readdirSync(directory)) {
    const fullPath = join(directory, entry);
    const stats = statSync(fullPath);
    if (stats.isDirectory()) {
      if (!entry.startsWith('.') && entry !== 'node_modules' && entry !== 'dist') {
        files.push(...walkFiles(fullPath));
      }
    } else if (/\.(ts|tsx|js|jsx|html)$/.test(entry)) {
      files.push(fullPath);
    }
  }

  return files;
}

describe('AI key boundary', () => {
  it('does not embed Gemini secret names in client source', () => {
    const clientRoot = resolve(process.cwd(), 'src');
    const secretReferences = walkFiles(clientRoot)
      .filter((file) => {
        const source = readFileSync(file, 'utf8');
          if (relative(process.cwd(), file).startsWith('src\\api-handlers\\') ||
            relative(process.cwd(), file).startsWith('src/api-handlers/')) {
            return false;
          }
        return (
          source.includes('process.env.GEMINI_API_KEY') ||
          source.includes('process.env.GOOGLE_API_KEY') ||
          source.includes('process.env.API_KEY')
        );
      })
      .map((file) => relative(process.cwd(), file));

    expect(secretReferences).toEqual([]);
  });

  it('keeps Gemini key selection in the server generate endpoint', () => {
    const generate = readFileSync(resolve(process.cwd(), 'api/generate.ts'), 'utf8');

    expect(generate).toContain("process.env.GEMINI_API_KEY");
    expect(generate).not.toContain('NEXT_PUBLIC_');
    expect(generate).not.toContain('VITE_GEMINI');
  });
});
