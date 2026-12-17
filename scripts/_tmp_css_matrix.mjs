import { chromium } from '@playwright/test';

const browser = await chromium.launch({
  headless: true,
  executablePath:
    process.env.USERPROFILE +
    '\\AppData\\Local\\ms-playwright\\chromium_headless_shell-1234\\chrome-headless-shell-win64\\chrome-headless-shell.exe',
});
const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });

const countPdfPages = (buf) => {
  const text = buf.toString('latin1');
  const matches = text.match(/\/Type\s*\/Page[^s]/g);
  return matches ? matches.length : 0;
};

const buildDoc = ({ margin, width, minHeight, breakAfter }) => `<!doctype html>
<html><head><meta charset="utf-8"><style>
  @page { size: A4 portrait; margin: ${margin}; }
  html, body { margin: 0; padding: 0; background: #fff; }
  .worksheet-page {
    width: ${width};
    min-height: ${minHeight};
    padding: 5mm;
    box-sizing: border-box;
    background: #fff;
    display: flex;
    flex-direction: column;
    ${breakAfter ? 'page-break-after: always; break-after: page;' : ''}
  }
  .content-area { display: flex; flex-direction: column; flex: 1; gap: 10px; }
  .worksheet-item { border: 1px solid #999; border-radius: 8px; padding: 10px; min-height: 52px; font-size: 14px; }
  .footer { margin-top: auto; padding-top: 8px; border-top: 2px solid #000; font-size: 7px; }
</style></head>
<body>
  <div class="worksheet-page">
    <div style="margin-bottom:8px">
      <h1 style="margin:0 0 6px;font-size:26px">Dikkat ve Görsel Algı Çalışması</h1>
      <p style="margin:0 0 12px">Aşağıdaki maddeleri dikkatlice inceleyiniz.</p>
    </div>
    <div class="content-area">
      ${Array.from({ length: 12 }, (_, i) => `<div class="worksheet-item">${i + 1}. Madde: Aşağıdaki şekli inceleyin ve doğru cevabı işaretleyin. A) Elma B) Armut C) Kiraz</div>`).join('')}
    </div>
    <div class="footer">SAYFA 1 / 1</div>
  </div>
</body></html>`;

const cases = [
  { name: 'A current: 210x297 + break, page margin 8mm', opts: { margin: '8mm', width: '210mm', minHeight: '297mm', breakAfter: true } },
  { name: 'B no min-height, keep break', opts: { margin: '8mm', width: '210mm', minHeight: '0', breakAfter: true } },
  { name: 'C keep min-height, no break', opts: { margin: '8mm', width: '210mm', minHeight: '297mm', breakAfter: false } },
  { name: 'D no min-height, no break', opts: { margin: '8mm', width: '210mm', minHeight: '0', breakAfter: false } },
  { name: 'E width 194mm, min-height 281mm, break', opts: { margin: '8mm', width: '194mm', minHeight: '281mm', breakAfter: true } },
  { name: 'F page margin 0, 210x297, break', opts: { margin: '0', width: '210mm', minHeight: '297mm', breakAfter: true } },
  { name: 'G width 100%, min-height 281mm, break', opts: { margin: '8mm', width: '100%', minHeight: '281mm', breakAfter: true } },
  { name: 'H width 210mm, min-height 281mm, break', opts: { margin: '8mm', width: '210mm', minHeight: '281mm', breakAfter: true } },
];

for (const c of cases) {
  await page.setContent(buildDoc(c.opts), { waitUntil: 'load' });
  const measured = await page.evaluate(() => {
    const el = document.querySelector('.worksheet-page');
    const r = el.getBoundingClientRect();
    return { w: Math.round(r.width), h: Math.round(r.height) };
  });
  const pdf = await page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true });
  console.log(String(countPdfPages(pdf)).padEnd(2), `${measured.w}x${measured.h}`.padEnd(10), c.name);
}

await browser.close();
