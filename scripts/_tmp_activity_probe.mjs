import { chromium } from '@playwright/test';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({
  headless: true,
  executablePath:
    process.env.USERPROFILE +
    '\\AppData\\Local\\ms-playwright\\chromium_headless_shell-1234\\chrome-headless-shell-win64\\chrome-headless-shell.exe',
});
const page = await browser.newPage({ viewport: { width: 1600, height: 1200 } });
page.on('pageerror', (err) => console.log('[pageerror]', err.message));
page.on('console', (msg) => {
  if (msg.type() === 'error') console.log('[console.error]', msg.text().slice(0, 300));
});

await page.goto('http://localhost:5173/', { waitUntil: 'domcontentloaded', timeout: 90_000 });
await sleep(3000);

await page.addScriptTag({
  type: 'module',
  content: `
    import { mountActivity, measureCurrent, dumpPageTree } from '/src/_tmp_probe_mount.tsx';
    window.__probe = { mountActivity, measureCurrent, dumpPageTree };
    window.__probeReady = true;
  `,
});
await page.waitForFunction(() => window.__probeReady === true, null, { timeout: 60_000 });

const activities = process.argv.slice(2);
const list = activities.length > 0 ? activities : ['MISSING_PARTS', 'FUTOSHIKI', 'NUMBER_SEARCH'];

for (const type of list) {
  const mounted = await page.evaluate(async (t) => {
    try {
      return await window.__probe.mountActivity(t, { difficulty: 'Kolay' });
    } catch (error) {
      return { error: String(error && error.stack ? error.stack : error) };
    }
  }, type);
  console.log('\n=== ' + type + ' ===');
  console.log(JSON.stringify(mounted, null, 2));

  if (!mounted.error) {
    const tree = await page.evaluate(() => window.__probe.dumpPageTree(5));
    console.log('TREE ' + JSON.stringify(tree, null, 2));

    const measured = await page.evaluate(async () => {
      try {
        return await window.__probe.measureCurrent();
      } catch (error) {
        return { error: String(error && error.stack ? error.stack : error) };
      }
    });
    console.log('MEASURE', JSON.stringify(measured, null, 2));
  }
}

await browser.close();
