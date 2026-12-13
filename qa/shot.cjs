// 抽帧工具：node qa/shot.cjs <outDir> <t1> <t2> ...
// 只读渲染，不改工程文件。
const fs = require('node:fs'), path = require('node:path');
const { pathToFileURL } = require('node:url');
const root = path.resolve(__dirname, '..');
const out = path.resolve(process.argv[2] || path.join(__dirname, 'shots'));
const times = process.argv.slice(3).map(Number).filter(Number.isFinite);
const scale = Number(process.env.SHOT_SCALE || 1);
(async () => {
  const { chromium } = require('playwright-core');
  const browser = await chromium.launch({
    channel: 'chrome', headless: true,
    args: ['--allow-file-access-from-files', '--force-color-profile=srgb'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: scale });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(pathToFileURL(path.join(root, 'index.html')).href);
    await page.waitForFunction(() => window.READY, {}, { timeout: 120000 });
    fs.mkdirSync(out, { recursive: true });
    for (const t of times) {
      await page.evaluate(time => window.render(time), t);
      const name = 't_' + t.toFixed(2).padStart(6, '0') + '.png';
      await page.screenshot({ path: path.join(out, name) });
      console.log('saved', name);
    }
    if (errors.length) { console.error('PAGE ERRORS:\n' + errors.join('\n')); process.exitCode = 1; }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
