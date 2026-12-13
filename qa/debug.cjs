// 诊断：打印页面错误与 #msg
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const root = path.resolve(__dirname, '..');
(async () => {
  const { chromium } = require('playwright-core');
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--allow-file-access-from-files', '--force-color-profile=srgb'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    page.on('pageerror', e => console.log('PAGEERROR:', e.message, '\n', e.stack));
    page.on('console', m => console.log('CONSOLE', m.type(), m.text()));
    page.on('requestfailed', r => console.log('REQFAIL', r.url(), r.failure()?.errorText));
    await page.goto(pathToFileURL(path.join(root, 'index.html')).href);
    await page.waitForTimeout(8000);
    console.log('READY=', await page.evaluate(() => window.READY));
    console.log('msg=', await page.evaluate(() => document.querySelector('#msg').textContent));
    console.log('fonts=', await page.evaluate(() => [...document.fonts].length));
  } finally { await browser.close(); }
})();
