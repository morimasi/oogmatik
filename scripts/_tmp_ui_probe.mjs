import { chromium } from '@playwright/test';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({
  headless: true,
  executablePath:
    process.env.USERPROFILE +
    '\\AppData\\Local\\ms-playwright\\chromium_headless_shell-1234\\chrome-headless-shell-win64\\chrome-headless-shell.exe',
});
const page = await browser.newPage({ viewport: { width: 1600, height: 1100 } });
page.on('pageerror', (err) => console.log('[pageerror]', err.message));

await page.goto('http://localhost:5173/', { waitUntil: 'domcontentloaded', timeout: 90_000 });
await sleep(4000);

const summary = await page.evaluate(() => {
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none';
  };
  const buttons = Array.from(document.querySelectorAll('button'))
    .filter(visible)
    .map((b) => ({ text: (b.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60), title: b.title }));
  const headings = Array.from(document.querySelectorAll('h1,h2,h3,h4,button,a,span'))
    .filter(visible)
    .map((el) => (el.textContent || '').replace(/\s+/g, ' ').trim())
    .filter((t) => t.length > 0 && t.length < 50);
  return {
    bodyClasses: document.body.className,
    buttons: buttons.slice(0, 80),
    uniqueTexts: [...new Set(headings)].slice(0, 160),
    printContainers: document.querySelectorAll('#print-container').length,
    worksheetPages: document.querySelectorAll('.worksheet-page').length,
  };
});
console.log(JSON.stringify(summary, null, 2));

await page.screenshot({ path: 'scripts/_tmp_initial.png', fullPage: false });
await browser.close();
