import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = resolve(process.cwd());

describe('governance and security public surfaces', () => {
  it('does not expose Gemini/API secrets through Vite define', () => {
    const viteConfig = readFileSync(resolve(root, 'vite.config.ts'), 'utf8');

    expect(viteConfig).not.toContain("'process.env.API_KEY'");
    expect(viteConfig).not.toContain("'process.env.GEMINI_API_KEY'");
    expect(viteConfig).not.toContain("'process.env.GOOGLE_API_KEY'");
  });

  it('provides crawl and index discovery files', () => {
    expect(existsSync(resolve(root, 'public/robots.txt'))).toBe(true);
    expect(existsSync(resolve(root, 'public/sitemap.xml'))).toBe(true);
  });

  it('provides required public legal disclosures', () => {
    const expectedPages = [
      'gizlilik.html',
      'cerez-politikasi.html',
      'kullanim-sartlari.html',
      'kvkk-aydinlatma.html',
    ];

    for (const page of expectedPages) {
      expect(existsSync(resolve(root, 'public', page))).toBe(true);
    }
  });

  it('avoids global body saturation and animated login orbs', () => {
    const index = readFileSync(resolve(root, 'index.html'), 'utf8');
    const login = readFileSync(resolve(root, 'src/pages/LoginPage.tsx'), 'utf8');

    expect(index).not.toMatch(/body\s*\{[^}]*filter:\s*saturate/si);
    expect(login).not.toMatch(/animate-pulse/);
  });

  it('shows public pricing and login actions on the landing page', () => {
    const landing = readFileSync(resolve(root, 'src/pages/LandingPage.tsx'), 'utf8');

    expect(landing).toContain('openLogin');
    expect(landing).toMatch(/149\s*₺|149₺|149 TL|999\s*₺|999₺|999 TL/);
  });

  it('uses the AppError envelope and strips OCR data URLs', () => {
    const apiGenerate = readFileSync(resolve(root, 'api/generate.ts'), 'utf8');
    const ocrService = readFileSync(resolve(root, 'src/services/ocrService.ts'), 'utf8');

    expect(apiGenerate).toContain('success: false');
    expect(apiGenerate).toContain('timestamp:');
    expect(ocrService).toContain("base64Image.match(/^data:");
    expect(ocrService).toContain('const rawData =');
  });
});
