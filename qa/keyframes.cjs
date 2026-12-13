// 精简关键帧：node qa/keyframes.cjs [outDir]
// 只渲染一小组命名清晰的关键帧 + 一张带标注的总览拼图（不启动视频预览）。
const fs = require('node:fs'), path = require('node:path');
const { pathToFileURL } = require('node:url');
const root = path.resolve(__dirname, '..');
const out = path.resolve(process.argv[2] || path.join(__dirname, 'cut98'));

const FRAMES = [
  ['01-桌面', 1.60, 'Win10 桌面 · 图标与文件名'],
  ['02-报错弹窗', 46.15, '「巨硬窗户」报错'],
  ['03-四战大字', 54.10, 'WORLD WAR IV 片头'],
  ['04-Google', 58.85, '2.25x GOOGLE 定格'],
  ['05-星尘', 60.25, '星尘消散'],
  ['06-邮件', 65.90, '邮件单板'],
  ['07-拉远', 87.60, '镜头拉远到房间'],
  ['08-起火', 89.65, '屏幕起火'],
  ['09-收尾', 90.75, '收尾定格'],
];

(async () => {
  const { chromium } = require('playwright-core');
  const browser = await chromium.launch({
    channel: 'chrome', headless: true,
    args: ['--allow-file-access-from-files', '--force-color-profile=srgb'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(pathToFileURL(path.join(root, 'index.html')).href);
    await page.waitForFunction(() => window.READY, {}, { timeout: 120000 });
    fs.mkdirSync(out, { recursive: true });
    for (const [name, t] of FRAMES) {
      await page.evaluate(time => window.render(time), t);
      await page.screenshot({ path: path.join(out, name + '.jpg'), type: 'jpeg', quality: 92 });
      console.log('saved', name + '.jpg');
    }
    if (errors.length) { console.error('PAGE ERRORS:\n' + errors.join('\n')); process.exitCode = 1; }

    // 总览拼图：3 列，带编号、名称与时间码（写成同目录 HTML 再截图，避免 about:blank 读不到 file:// 图片）
    const cells = FRAMES.map(([name, t, note]) => `
      <figure>
        <img src="${encodeURI(name + '.jpg')}">
        <figcaption><b>${name}</b><span>${t.toFixed(2)}s · ${note}</span></figcaption>
      </figure>`).join('');
    const html = `<html><body style="margin:0;background:#0d0f13;font:14px/1.4 'Microsoft YaHei',sans-serif;color:#dfe5ee">
      <div style="padding:18px 22px 6px"><div style="font-size:20px;font-weight:700">关键帧总览 · ${FRAMES.length} 帧</div>
      <div style="color:#8a94a6;font-size:13px">按时间顺序排列；每格下方为文件名 · 取帧时间 · 内容</div></div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;padding:12px 22px 22px">${cells}</div>
      <style>figure{margin:0;background:#151920;border:1px solid #262b35;border-radius:8px;overflow:hidden}
      img{display:block;width:100%;height:auto}
      figcaption{padding:8px 10px;display:flex;justify-content:space-between;gap:10px;align-items:baseline}
      figcaption b{font-size:15px}figcaption span{color:#8a94a6;font-size:12px;white-space:nowrap}</style>
    </body></html>`;
    const htmlPath = path.join(out, '_sheet.html');
    fs.writeFileSync(htmlPath, html);
    const sheet = await browser.newPage({ viewport: { width: 1920, height: 1200 }, deviceScaleFactor: 1 });
    await sheet.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load' });
    await sheet.waitForFunction(() => [...document.images].every(i => i.complete && i.naturalWidth > 0), {}, { timeout: 60000 });
    await sheet.screenshot({ path: path.join(out, '00-总览.jpg'), type: 'jpeg', quality: 90, fullPage: true });
    fs.unlinkSync(htmlPath);
    console.log('saved 00-总览.jpg');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
