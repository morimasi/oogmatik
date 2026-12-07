import { chromium } from '@playwright/test';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({
  headless: true,
  executablePath:
    process.env.USERPROFILE +
    '\\AppData\\Local\\ms-playwright\\chromium_headless_shell-1234\\chrome-headless-shell-win64\\chrome-headless-shell.exe',
});
const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
page.on('pageerror', (err) => console.log('[pageerror]', err.message));

await page.goto('http://localhost:5173/', { waitUntil: 'domcontentloaded', timeout: 90_000 });
await sleep(2000);

const duplicateRoot = await page.evaluate(async () => {
  const { collectPages } = await import('/src/utils/print/CaptureEngine.ts');
  document.body.innerHTML = '';

  const outer = document.createElement('div');
  outer.id = 'print-container';

  const inner = document.createElement('div');
  inner.id = 'print-container';
  inner.className = 'flex flex-col items-center';

  for (let i = 1; i <= 3; i += 1) {
    const p = document.createElement('div');
    p.className = 'worksheet-page';
    p.textContent = `Sayfa ${i}`;
    inner.appendChild(p);
  }
  outer.appendChild(inner);
  document.body.appendChild(outer);

  const collected = collectPages('#print-container');
  return {
    roots: document.querySelectorAll('#print-container').length,
    collected: collected.length,
    texts: collected.map((p) => p.textContent),
  };
});
console.log('DUPLICATE ROOT', duplicateRoot);

// Single root for comparison
const singleRoot = await page.evaluate(async () => {
  const { collectPages } = await import('/src/utils/print/CaptureEngine.ts');
  document.body.innerHTML = '';

  const outer = document.createElement('div');
  outer.id = 'print-container';
  for (let i = 1; i <= 3; i += 1) {
    const p = document.createElement('div');
    p.className = 'worksheet-page';
    p.textContent = `Sayfa ${i}`;
    outer.appendChild(p);
  }
  document.body.appendChild(outer);

  const collected = collectPages('#print-container');
  return { collected: collected.length };
});
console.log('SINGLE ROOT', singleRoot);

await browser.close();
