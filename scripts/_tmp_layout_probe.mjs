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
await sleep(2500);

await page.evaluate(() => {
  document.body.innerHTML = '';
  document.body.className = '';

  const container = document.createElement('div');
  container.id = 'probe-root';

  const page = document.createElement('div');
  page.className =
    'worksheet-page ultra-print-page print-page group mb-8 shadow-2xl relative bg-white flex flex-col';
  page.style.cssText =
    'box-sizing:border-box;padding:5mm;width:210mm;min-height:297mm;color:black;background:white;font-family:Lexend,sans-serif;font-size:16px;line-height:1.6;display:flex;flex-direction:column';

  const zoom = document.createElement('div');
  zoom.className = 'w-full flex-1 flex flex-col relative';
  zoom.style.cssText = 'zoom:1;width:100%;max-width:100%';

  const childrenWrapper = document.createElement('div');
  childrenWrapper.className = 'flex-1 flex flex-col';

  const sheet = document.createElement('div');
  sheet.className =
    "flex flex-col min-h-[297mm] h-full font-['Lexend'] text-zinc-900 bg-white p-8 print:p-4 overflow-hidden professional-worksheet relative";

  const header = document.createElement('div');
  header.className =
    'pedagogical-header mb-2 w-full border-b-2 border-zinc-900 pb-1 print:mb-0.5 print:pb-0.5 print:border-b';
  header.innerHTML =
    '<div class="flex items-start justify-between gap-6 print:gap-1"><div class="flex-1">' +
    '<h3 class="text-3xl font-black text-black uppercase tracking-tighter leading-tight mb-1 print:text-lg print:mb-0">EKSİK PARÇALARI TAMAMLA</h3>' +
    '<p class="instruction text-base font-bold text-zinc-700 leading-normal italic print:text-[10px] print:leading-tight">Cümlelerdeki boşlukları anlam bütünlüğüne uygun şekilde doldurun.</p>' +
    '</div></div>';
  sheet.appendChild(header);

  const content = document.createElement('div');
  content.className = 'flex-1 flex flex-col gap-8 print:gap-4 mt-6';

  const bank = document.createElement('div');
  bank.className = 'p-6 print:p-3 bg-zinc-900 rounded-[2.5rem] shadow-xl relative overflow-hidden';
  bank.innerHTML =
    '<div class="flex items-center gap-3 mb-4 print:mb-2"><div class="w-8 h-8 rounded-xl bg-orange-500"></div>' +
    '<div><p class="text-[7px] font-black text-orange-400 uppercase tracking-widest leading-none mb-1">HAVUZU KULLAN</p>' +
    '<h4 class="text-sm font-black text-white uppercase tracking-tight">KAVRAM BANKASI</h4></div></div>' +
    '<div class="flex flex-wrap gap-2 relative z-10">' +
    Array.from({ length: 10 }, (_, i) => `<div class="px-3 py-1.5 bg-white/10 rounded-xl text-[10px] font-bold text-white border border-white/5 uppercase tracking-tight">KELİME${i + 1}</div>`).join('') +
    '</div>';
  content.appendChild(bank);

  const list = document.createElement('div');
  list.className = 'flex-1 space-y-4 print:space-y-2';
  for (let i = 1; i <= 8; i += 1) {
    const item = document.createElement('div');
    item.className =
      'group relative p-6 print:p-3 bg-zinc-50/50 border-2 border-zinc-100 rounded-[2rem] hover:bg-zinc-100 transition-all flex gap-6 items-start';
    item.innerHTML =
      '<div class="w-10 h-10 rounded-2xl bg-white border-2 border-zinc-200 flex items-center justify-center shrink-0 shadow-sm"><span class="text-xs font-black text-zinc-400">' + i + '</span></div>' +
      '<div class="flex-1 space-y-2"><p class="text-lg print:text-[13px] font-medium leading-relaxed text-zinc-800">' +
      'Bu uzun cümlede eksik olan bölümü bulunuz ve uygun kelime ile tamamlayınız. Cevabınızı kutucuğa yazınız. ' +
      'Cümleyi bir bütün olarak değerlendirmeyi unutmayın.</p></div>' +
      '<div class="w-6 h-6 rounded-lg border-2 border-zinc-200 shrink-0 mt-1"></div>';
    list.appendChild(item);
  }
  content.appendChild(list);

  const insight = document.createElement('div');
  insight.className = 'grid grid-cols-4 gap-6 print:gap-3 items-stretch mt-auto';
  insight.innerHTML =
    '<div class="col-span-3 p-6 print:p-3 bg-indigo-50/50 border-2 border-indigo-100 rounded-[2.5rem] relative overflow-hidden flex items-center gap-6">' +
    '<div class="w-14 h-14 rounded-[1.5rem] bg-white flex items-center justify-center shadow-lg border border-indigo-100 shrink-0"></div>' +
    '<div><h5 class="text-[9px] font-black text-indigo-600 uppercase tracking-widest mb-1">DİLSEL VERİ</h5>' +
    '<p class="text-[11px] print:text-[9px] font-bold text-zinc-600 leading-snug italic max-w-xl">Eksik kelimeleri bulmak için cümleyi bir bütün olarak değerlendirin.</p></div></div>' +
    '<div class="p-6 bg-amber-50 border-2 border-amber-100 rounded-[2.5rem]"></div>';
  content.appendChild(insight);

  sheet.appendChild(content);
  childrenWrapper.appendChild(sheet);

  const footer = document.createElement('div');
  footer.className =
    'mt-auto pt-4 border-t-2 border-zinc-900 flex justify-between items-center text-[7px] font-black uppercase tracking-[0.4em] text-zinc-400';
  footer.innerHTML = '<span>Bursa Disleksi EduMind • Nöro-Mimari Motoru v7.0</span><span>SAYFA 1 / 1</span>';

  zoom.appendChild(childrenWrapper);
  zoom.appendChild(footer);
  page.appendChild(zoom);
  container.appendChild(page);
  document.body.appendChild(container);
});

const layoutResult = await page.evaluate(async () => {
  const mod = await import('/src/utils/print/SmartLayout.ts');
  const source = document.querySelector('.worksheet-page');

  const before = {
    pageHeight: source.getBoundingClientRect().height,
    sheetHeight: source.querySelector('.professional-worksheet')?.getBoundingClientRect().height,
    headerHeight: source.querySelector('.pedagogical-header')?.getBoundingClientRect().height,
    contentHeight: source.querySelector('.flex-1.flex.flex-col.gap-8')?.getBoundingClientRect().height,
  };

  const result = mod.buildExportPages([source], {
    paperSize: 'A4',
    marginMm: 8,
    footerReservePx: 23,
  });

  const summaries = result.map((p) => {
    const text = (p.element.textContent || '').replace(/\s+/g, ' ').trim();
    return {
      index: p.index,
      continuation: p.isContinuation,
      height: Math.round(p.element.getBoundingClientRect().height),
      itemCount: p.element.querySelectorAll('.worksheet-item, .professional-worksheet .rounded-\\[2rem\\]').length,
      headers: p.element.querySelectorAll('.pedagogical-header').length,
      hasBank: text.includes('KAVRAM BANKASI'),
      hasItems: text.includes('Bu uzun cümlede'),
      text: text.slice(0, 100),
    };
  });
  mod.releaseExportStage();
  return { before, total: result.length, summaries };
});
console.log('LAYOUT', JSON.stringify(layoutResult, null, 2));

await browser.close();
