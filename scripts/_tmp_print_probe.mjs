import { chromium } from '@playwright/test';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const countPdfPages = (buf) => {
  const text = buf.toString('latin1');
  const matches = text.match(/\/Type\s*\/Page[^s]/g);
  return matches ? matches.length : 0;
};

const browser = await chromium.launch({
  headless: true,
  executablePath:
    process.env.USERPROFILE +
    '\\AppData\\Local\\ms-playwright\\chromium_headless_shell-1234\\chrome-headless-shell-win64\\chrome-headless-shell.exe',
});
const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
page.on('pageerror', (err) => console.log('[pageerror]', err.message));

await page.goto('http://localhost:5173/', { waitUntil: 'domcontentloaded', timeout: 90_000 });
await sleep(2500);

const injected = await page.evaluate(() => ({
  core: !!document.getElementById('bdmind-print-core-styles'),
  printStyle: !!document.getElementById('bdmind-print-style'),
  coreText: document.getElementById('bdmind-print-core-styles')?.textContent?.slice(0, 300) ?? '',
}));
console.log('INJECTED', injected);

await page.evaluate(() => {
  document.body.innerHTML = '';
  document.body.className = '';
  document.body.style.margin = '0';

  const overlay = document.createElement('div');
  overlay.id = 'print-overlay';

  const container = document.createElement('div');
  container.className = 'print-pages-container';

  const wrapper = document.createElement('div');
  wrapper.className = 'bdmind-print-wrapper';

  const page = document.createElement('div');
  page.className = 'worksheet-page probe-page';
  page.style.cssText = [
    'box-sizing:border-box',
    'width:210mm',
    'min-height:297mm',
    'padding:5mm',
    'background:white',
    'color:black',
    'display:flex',
    'flex-direction:column',
    "font-family:Lexend, sans-serif",
  ].join(';');

  const header = document.createElement('div');
  header.className = 'worksheet-header';
  header.innerHTML =
    '<h1 style="margin:0 0 6px;font-size:26px">Dikkat ve Görsel Algı Çalışması</h1>' +
    '<p style="margin:0 0 12px">Aşağıdaki maddeleri dikkatlice inceleyiniz.</p>';
  page.appendChild(header);

  const body = document.createElement('div');
  body.className = 'print-content-area';
  body.style.cssText = 'display:flex;flex-direction:column;gap:10px;flex:1';
  for (let i = 1; i <= 12; i += 1) {
    const item = document.createElement('div');
    item.className = 'worksheet-item';
    item.style.cssText =
      'border:1px solid #999;border-radius:8px;padding:10px;min-height:52px;font-size:14px';
    item.textContent = `${i}. Madde: Aşağıdaki şekli inceleyin ve doğru cevabı işaretleyin. A) Elma B) Armut C) Kiraz`;
    body.appendChild(item);
  }
  page.appendChild(body);

  const footer = document.createElement('div');
  footer.textContent = 'SAYFA 1 / 1';
  footer.style.cssText = 'margin-top:auto;padding-top:8px;border-top:2px solid #000;font-size:7px';
  page.appendChild(footer);

  wrapper.appendChild(page);
  container.appendChild(wrapper);
  overlay.appendChild(container);
  document.body.appendChild(overlay);
});

await page.emulateMedia({ media: 'print' });
const printMetrics = await page.evaluate(() => {
  const el = document.querySelector('.probe-page');
  const rect = el.getBoundingClientRect();
  const cs = getComputedStyle(el);
  return {
    width: rect.width,
    height: rect.height,
    minHeight: cs.minHeight,
    breakAfter: cs.breakAfter,
    pageBreakAfter: cs.pageBreakAfter,
    display: cs.display,
    printableHeightPx: ((297 - 16) * 96) / 25.4,
    printableWidthPx: ((210 - 16) * 96) / 25.4,
  };
});
console.log('PRINT MEDIA METRICS (overlay)', printMetrics);

let pdf = await page.pdf({
  format: 'A4',
  printBackground: true,
  margin: { top: '8mm', bottom: '8mm', left: '8mm', right: '8mm' },
});
console.log('PDF PAGES baseline', countPdfPages(pdf));

// Neutralize the two usual suspects and measure again.
await page.evaluate(() => {
  const style = document.createElement('style');
  style.id = 'probe-override';
  style.textContent = `
    @media print {
      .probe-page { min-height: 0 !important; height: auto !important; page-break-after: auto !important; break-after: auto !important; }
      .probe-page::before { display: none !important; }
      .bdmind-print-wrapper { page-break-after: auto !important; break-after: auto !important; }
    }
  `;
  document.head.appendChild(style);
});
pdf = await page.pdf({
  format: 'A4',
  printBackground: true,
  margin: { top: '8mm', bottom: '8mm', left: '8mm', right: '8mm' },
});
console.log('PDF PAGES override', countPdfPages(pdf));

await browser.close();
