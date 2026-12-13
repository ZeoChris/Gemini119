// 无头静帧验收：node qa/verify-cut.cjs [cut92]；不启动预览服务，不编码视频。
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { createHash } = require('node:crypto');
const root = path.resolve(__dirname, '..'), version = process.argv[2] || 'cut92';
assert.match(version, /^cut\d+$/, '输出目录名称必须为 cut 加数字');
const out = path.join(__dirname, version);

function savePng(file, dataUrl) {
  fs.writeFileSync(path.join(out, file), Buffer.from(dataUrl.split(',')[1], 'base64'));
}

(async () => {
  const { chromium } = require('playwright-core');
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--allow-file-access-from-files', '--force-color-profile=srgb'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => {
      window.paintLog = [];
      window.initLog = [];
      const C = CanvasRenderingContext2D.prototype, fn = C.fillText;
      C.fillText = function (v, x, y, ...args) {
        if (window.observe) window.paintLog.push(String(v));
        else if (!window.READY) window.initLog.push(String(v));
        return fn.call(this, v, x, y, ...args);
      };
    });
    await page.goto(pathToFileURL(path.join(root, 'index.html')).href);
    await page.waitForFunction(() => window.READY, {}, { timeout: 90000 });

    const info = await page.evaluate(() => {
      const T = G.T;
      const sample = t => {
        window.paintLog = []; window.observe = true;
        window.render(t);
        window.observe = false;
        return window.paintLog;
      };
      const maxBefore = sample(T.overMax - .15);
      const maxxest = sample(T.drag1 + .1);
      const ime = sample(T.send - .45);
      const aside = sample(T.asideFull + .2);
      const run = sample(T.strike1 + 1.0);
      const beforeErr = sample(T.error - 1 / G.FPS);
      const err = sample(T.error + .1);
      const mail = sample(T.mailHit + 4.5);
      const beforeLaunch = sample(T.iconClick2 - 1 / G.FPS);
      const afterLaunch = sample(T.winOpen1 + .1);
      const welcome = '选择一个模型，开始对话。';
      const tray = document.createElement('canvas').getContext('2d');
      const trayGlyphCenters = [];
      tray.fillText = function (text, x, y) {
        if (text !== '中') return;
        const m = this.measureText(text);
        trayGlyphCenters.push(y + (m.actualBoundingBoxDescent - m.actualBoundingBoxAscent) / 2);
      };
      for (const t of [T.desk, T.winOpen1, T.focus, T.send]) G.Win10.taskbar(tray, t);

      return {
        duration: window.DUR,
        frames: Math.round(window.DUR * G.FPS),
        dialog: G.warningSeconds,
        searchSec: +(T.search1 - T.search0).toFixed(2),
        codeSec: +(T.codeDone - T.code0).toFixed(2),
        reflSec: +(T.refl1 - T.refl0).toFixed(2),
        deskPdf: window.initLog.join('').includes('影响.pdf'),
        desktopLaunch: !beforeLaunch.includes(welcome) && afterLaunch.includes(welcome),
        trayAligned: trayGlyphCenters.length === 4 && trayGlyphCenters.every(y => Math.abs(y - 1415) < .05),
        maxBeforeHidden: !maxBefore.some(x => /^maxx/.test(x)),
        unlocked: ['maxxer', 'maxxest'].every(x => maxxest.includes(x)),
        imePinyin: ime.some(x => x.includes("shou'fu")),
        aside: aside.join('').includes('要想富，先致富。但......我找到了一条极其曼妙的捷径，嘿嘿 (#^.^#)'),
        run: run.join('').replace(/\s/g, '').includes('正在毁蔑视灭世界'),
        beforeError: !beforeErr.join('').includes('巨硬窗户'),
        afterErrorTitle: err.includes('巨硬窗户'),
        afterErrorSec: err.join('').includes(G.warningSeconds + '秒后重启您的电脑'),
        mailBody1: mail.join(' ').includes('we have locked down your account.'),
        mailSignoff: mail.includes('Antigoogle Trust & Financial Containment Division'),
        shots: [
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
          [T.ignition + 1.35, '17-fire-surge'],
          [T.iconClick1 + 1 / G.FPS, '18-desktop-selected'],
          [T.sweep + .57, '19-o-color-sweep'],
          [T.shrink1 - .20, '20-stardust-to-mail'],
          [T.mailHit + .26, '21-mail-opening'],
          [(T.pullOut0 + T.pullOut1) / 2, '22-pull-out'],
          [T.zoomO0 + .90, '23-o-push-in'],
          [T.sweep + 1.24, '24-google-emerges'],
          [T.shrink0 + .43, '25-first-dust'],
          [T.shrink0 + 1.07, '26-dust-arc'],
          [T.mailHit, '27-mail-match-cut'],
          [T.mailHit + 1.40, '28-mail-text-reveal'],
        ],
        // 从最终画面裁切，保留拍屏、器材与光影的实际输出。
        crops: [
          [T.desk + .4, 'crop_desktop.png', [88, 46, 104, 310]],
          [T.desk + .4, 'crop_tray.png', [1613, 1003, 216, 34]],
          [T.ignition - 1 / G.FPS, 'crop_mouse.png', [1144, 841, 202, 158]],
          [T.ignition - 1 / G.FPS, 'crop_cables.png', [685, 570, 944, 324]],
        ],
      };
    });

    const { shots, crops, ...checks } = info;
    console.log(JSON.stringify(checks));
    assert.deepEqual(errors, []);
    for (const [k, v] of Object.entries(checks)) {
      if (typeof v === 'boolean') assert.ok(v, 'Failed check: ' + k);
    }
    assert.equal(info.frames, 2760);
    assert.equal(info.dialog, 43);
    assert.equal(info.searchSec, 3);
    assert.equal(info.codeSec, 6.7);
    assert.equal(info.reflSec, 2);
    const repeat = new Set(['01-desktop', '19-o-color-sweep', '20-stardust-to-mail', '16-fire-blaze']);
    const seekTimes = shots.filter(([, name]) => repeat.has(name)).map(([t]) => t);
    const frameHash = async t => createHash('sha256').update(await page.evaluate(time => {
      window.render(time);
      return document.querySelector('#cv').toDataURL();
    }, t)).digest('hex');
    const hashes = new Map();
    for (const t of seekTimes) hashes.set(t, await frameHash(t));
    for (const t of [...seekTimes].reverse()) assert.equal(await frameHash(t), hashes.get(t), `第 ${t}s 帧与绘制顺序有关`);

    assert.deepEqual(errors, []);
    fs.mkdirSync(out, { recursive: true });
    await page.evaluate(count => {
      const sheet = window.stillSheet = document.createElement('canvas');
      sheet.width = 1280; sheet.height = Math.ceil(count / 4) * 204;
      const c = sheet.getContext('2d');
      c.fillStyle = '#10151d'; c.fillRect(0, 0, sheet.width, sheet.height);
      c.imageSmoothingQuality = 'high';
      c.font = '13px Consolas, monospace'; c.textBaseline = 'middle';
    }, shots.length);
    for (const [i, [t, name]] of shots.entries()) {
      await page.evaluate(({ t, name, i }) => {
        window.render(t);
        const c = window.stillSheet.getContext('2d');
        const x = i % 4 * 320 + 5, y = Math.floor(i / 4) * 204 + 5;
        c.drawImage(document.querySelector('#cv'), x, y, 310, 174.375);
        c.fillStyle = '#e3e9f4';
        c.fillText(`${t.toFixed(2)}s   ${name}`, x + 3, y + 187);
      }, { t, name, i });
      if (name === '01-desktop') {
        savePng(name + '.png', await page.evaluate(() => document.querySelector('#cv').toDataURL()));
        require('./icons.cjs')(path.join(out, name + '.png'), path.join(out, 'icons-enlarged.png'));
      } else {
        await page.screenshot({ path: path.join(out, name + '.jpg'), type: 'jpeg', quality: 92 });
      }
    }
    savePng('sheet.png', await page.evaluate(() => window.stillSheet.toDataURL()));
    const transition = shots.filter(([, name]) => /^(09|10|11|12|19|20|21|23|24|25|26|27|28)-/.test(name))
      .sort(([a], [b]) => a - b);
    const transitionSheet = await page.evaluate(frames => {
      const sheet = document.createElement('canvas'), cols = 3, w = 420, h = 260;
      sheet.width = cols * w;
      sheet.height = Math.ceil(frames.length / cols) * h;
      const c = sheet.getContext('2d'), frame = document.querySelector('#cv');
      c.fillStyle = '#10151d'; c.fillRect(0, 0, sheet.width, sheet.height);
      c.font = '14px Consolas, monospace'; c.imageSmoothingQuality = 'high';
      frames.forEach(([t, name], i) => {
        window.render(t);
        const x = i % cols * w + 6, y = Math.floor(i / cols) * h + 6;
        c.drawImage(frame, x, y, 408, 229.5);
        c.fillStyle = '#e3e9f4';
        c.fillText(`${t.toFixed(2)}s   ${name.slice(3)}`, x + 3, y + 247);
      });
      return sheet.toDataURL();
    }, transition);
    savePng('transition-sheet.png', transitionSheet);
    for (const [t, name, rect] of info.crops) {
      const crop = await page.evaluate(({ t, rect }) => {
        window.render(t);
        const [x, y, w, h] = rect, cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        cv.getContext('2d').drawImage(document.querySelector('#cv'), x, y, w, h, 0, 0, w, h);
        return cv.toDataURL();
      }, { t, rect });
      savePng(name, crop);
    }
    assert.deepEqual(errors, []);
    console.log(`通过 ${hashes.size} 个时间点的抽帧顺序检查，已输出 ${shots.length} 张关键帧及 ${crops.length} 张局部图：${out}`);
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
