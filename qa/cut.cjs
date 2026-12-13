// 抽帧工具（按 G.T 命名）：node qa/cut.cjs <outDir> [name1 name2 ...]
// 只读渲染，不改工程文件。
const fs = require('node:fs'), path = require('node:path');
const { pathToFileURL } = require('node:url');
const root = path.resolve(__dirname, '..');
const out = path.resolve(process.argv[2] || path.join(__dirname, 'cut93'));
const only = process.argv.slice(3);

(async () => {
  const { chromium } = require('playwright-core');
  const browser = await chromium.launch({
    channel: 'chrome', headless: true,
    args: ['--allow-file-access-from-files', '--force-color-profile=srgb'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(pathToFileURL(path.join(root, 'index.html')).href);
    await page.waitForFunction(() => window.READY, {}, { timeout: 120000 });

    const shots = await page.evaluate(() => {
      const T = G.T;
      return [
        [T.desk + .4, '01-desktop'],
        [T.hoverGm + .5, '02-periodic-119'],
        [T.drag1 + .1, '03-maxxest'],
        [T.send - .45, '04-ime-pinyin'],
        [T.asideFull + .2, '05-aside'],
        [T.codeDone + .2, '06-code-67676767'],
        [T.strike1 + 1.0, '07-run-strike'],
        [T.error + .15, '08-error-dialog'],
        [T.titleWar + .6, '09-world-war-iv'],
        [T.zoomO1 - .02, '10-O95'],
        [T.googleReady + .25, '11-google-hero'],
        [T.shrink0 + .75, '12-google-stardust'],
        [T.mailHit + 4.5, '13-mail-dark'],
        [T.ignition - 1 / 30, '14-pre-fire'],
        [T.ignition, '15-fire-entry'],
        [T.ignition + 0.65, '16-fire-blaze'],
        [T.guitarSnap + 0.15, '17-snap'],
      ];
    });

    fs.mkdirSync(out, { recursive: true });
    for (const [t, name] of shots) {
      if (only.length && !only.some(o => name.includes(o))) continue;
      await page.evaluate(time => window.render(time), t);
      await page.screenshot({ path: path.join(out, name + '.jpg'), type: 'jpeg', quality: 92 });
      console.log('saved', name, t.toFixed(2));
    }
    if (errors.length) { console.error('PAGE ERRORS:\n' + errors.join('\n')); process.exitCode = 1; }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
