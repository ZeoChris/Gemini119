#!/usr/bin/env node
// 视频封面代码渲染器（支持 16:9 1920x1080 与 4:3 1600x1200 各自独立构图与排版，非简单裁剪）：
// 同源采集 4K 周期表 119 Gm 特写帧 + 实景爆燃高潮帧，沿严格斜率 1 发光白线分割，叠加厚重高可读性标题。
// 用法：node render-cover.mjs [16x9|4x3|all]（默认 all）
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(root, 'out');
const mode = process.argv[2] || 'all';
const require = createRequire(import.meta.url);
const pw = require.resolve('playwright-core', {
  paths: [root, path.resolve(root, '../spotlight'), path.join(os.homedir(), 'lemo-opuscar')],
});
const { chromium } = require(pw);

fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: [
    '--allow-file-access-from-files',
    '--force-color-profile=srgb',
    '--use-gl=angle',
    '--use-angle=d3d11',
    '--ignore-gpu-blocklist',
  ],
});

try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const href = pathToFileURL(path.join(root, 'index.html'));
  href.searchParams.set('offline', '1');
  await page.goto(href.href);
  await page.waitForFunction(() => window.READY === true, null, { timeout: 150000 });

  const outputs = await page.evaluate(async (renderMode) => {
    const titleChars = 'Gemini 119？震惊瘫坐！仿佛坐在电脑前看到核弹爆炸！';
    await document.fonts.load('900 130px "Gemonis Sans"', titleChars);
    await document.fonts.load('800 130px "Gemonis Sans"', titleChars);
    await document.fonts.ready;

    // 同源采集两张无损基础母板（仅渲染一次，供 16:9 与 4:3 共用）
    // 1) 4K 原生周期表（t=9.85：已选中 119 Gm，紫色光晕 + 详情卡完整高亮）
    G.Screen.draw(9.85);
    const ptCanvas = document.createElement('canvas');
    ptCanvas.width = G.Screen.cv.width;
    ptCanvas.height = G.Screen.cv.height;
    ptCanvas.getContext('2d', { alpha: false }).drawImage(G.Screen.cv, 0, 0);

    // 2) 实景电脑爆燃高潮帧：
    //    - 16:9 用 t=90.55（火柱挺拔）
    //    - 4:3 用 t=89.65（火舌饱满向右舒展，顺应 45° 斜线走势，自然冲顶零接缝）
    window.render(90.55);
    const fireCanvas = document.createElement('canvas');
    fireCanvas.width = 1920;
    fireCanvas.height = 1080;
    fireCanvas.getContext('2d', { alpha: false }).drawImage(document.querySelector('#cv'), 0, 0);

    let fireCanvas4x3 = fireCanvas;
    if (renderMode === 'all' || renderMode === '4x3') {
      window.render(89.65);
      fireCanvas4x3 = document.createElement('canvas');
      fireCanvas4x3.width = 1920;
      fireCanvas4x3.height = 1080;
      fireCanvas4x3.getContext('2d', { alpha: false }).drawImage(document.querySelector('#cv'), 0, 0);
    }

    const FONT = '"Gemonis Sans", "Microsoft YaHei", "SimHei", sans-serif';

    // 通用工具：斜率 1 光学发光白线
    function drawGlowingDiagonal(c, W, H, xTop, xBot, coreWidth) {
      c.save();
      c.lineCap = 'butt';
      c.globalCompositeOperation = 'screen';
      const glowLayers = [
        { w: coreWidth * 12.2, a: 0.12, blur: 28, col: '215,232,255' },
        { w: coreWidth * 5.0,  a: 0.34, blur: 12, col: '238,246,255' },
        { w: coreWidth * 2.15, a: 0.78, blur: 4,  col: '255,255,255' },
      ];
      for (const g of glowLayers) {
        c.save();
        c.shadowColor = `rgba(${g.col},${g.a})`;
        c.shadowBlur = g.blur;
        c.strokeStyle = `rgba(${g.col},${g.a})`;
        c.lineWidth = g.w;
        c.beginPath(); c.moveTo(xBot - 36, H + 36); c.lineTo(xTop + 36, -36); c.stroke();
        c.restore();
      }
      c.globalCompositeOperation = 'source-over';
      c.strokeStyle = '#ffffff';
      c.lineWidth = coreWidth;
      c.beginPath(); c.moveTo(xBot - 36, H + 36); c.lineTo(xTop + 36, -36); c.stroke();
      c.restore();
    }

    // 通用工具：按实际墨迹外包框光学居中绘制厚重黑体标题
    function drawHeadlineRow(c, runs, centerX, baselineY, strokeW, shadowOff) {
      const glyphs = [];
      let cursor = 0;
      let minInkX = Infinity, maxInkX = -Infinity;
      for (const r of runs) {
        c.font = r.font;
        for (const ch of r.text) {
          const m = c.measureText(ch);
          cursor += (r.preTrack || 0);
          const left = cursor - m.actualBoundingBoxLeft;
          const right = cursor + m.actualBoundingBoxRight;
          if (ch !== ' ') {
            if (left < minInkX) minInkX = left;
            if (right > maxInkX) maxInkX = right;
          }
          glyphs.push({ ch, x: cursor, y: baselineY + (r.dy || 0), font: r.font, fill: r.fill, stroke: r.stroke || '#080a0e' });
          cursor += m.width + (r.track || 0);
        }
      }
      const shift = centerX - (minInkX + maxInkX) / 2;
      for (const g of glyphs) g.x += shift;

      c.save();
      c.textAlign = 'left';
      c.textBaseline = 'alphabetic';
      c.lineJoin = 'round';
      c.miterLimit = 2;

      c.shadowColor = 'rgba(0,0,0,0.72)';
      c.shadowBlur = 14;
      c.shadowOffsetX = 0;
      c.shadowOffsetY = shadowOff + 4;
      for (const g of glyphs) {
        c.font = g.font;
        c.strokeStyle = '#040507';
        c.lineWidth = strokeW + 2;
        c.strokeText(g.ch, g.x, g.y + shadowOff);
        c.fillStyle = '#040507';
        c.fillText(g.ch, g.x, g.y + shadowOff);
      }

      c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetX = 0; c.shadowOffsetY = 0;
      for (const g of glyphs) {
        c.font = g.font;
        c.strokeStyle = g.stroke;
        c.lineWidth = strokeW;
        c.strokeText(g.ch, g.x, g.y);
      }
      for (const g of glyphs) {
        c.font = g.font;
        c.fillStyle = g.fill;
        c.fillText(g.ch, g.x, g.y);
      }
      c.restore();
    }

    function applyFilmGrain(c, W, H, seed) {
      const grain = document.createElement('canvas');
      grain.width = 256; grain.height = 256;
      const gc = grain.getContext('2d');
      const gi = gc.createImageData(256, 256);
      const rng = G.rng(seed);
      for (let i = 0; i < gi.data.length; i += 4) {
        const v = rng() > 0.5 ? 255 : 0;
        gi.data[i] = gi.data[i + 1] = gi.data[i + 2] = v;
        gi.data[i + 3] = Math.round(rng() * 6);
      }
      gc.putImageData(gi, 0, 0);
      c.save();
      c.fillStyle = c.createPattern(grain, 'repeat');
      c.fillRect(0, 0, W, H);
      c.restore();
    }

    // ==================== 1) 16:9 专属构图 (1920x1080) ====================
    function render16x9() {
      const W = 1920, H = 1080;
      const X_TOP = 1500, X_BOT = 420; // 过中心 (960,540)，严格斜率 +1
      const out = document.createElement('canvas');
      out.width = W; out.height = H;
      const c = out.getContext('2d', { alpha: false });
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = 'high';

      // 左半区
      c.save();
      c.beginPath(); c.moveTo(0, 0); c.lineTo(X_TOP, 0); c.lineTo(X_BOT, H); c.lineTo(0, H); c.closePath(); c.clip();
      c.fillStyle = '#0d1016'; c.fillRect(0, 0, W, H);
      {
        const LS = G.LS;
        const sx = 520 * LS, sy = 190 * LS, sw = 1040 * LS, sh = 700 * LS;
        const scale = 1.36;
        c.save();
        c.translate(540, 360); c.rotate(-0.010); c.translate(-540, -360);
        c.filter = 'contrast(1.06) brightness(1.06)';
        c.drawImage(ptCanvas, sx, sy, sw, sh, -22, 16, (sw / LS) * scale, (sh / LS) * scale);
        c.filter = 'none';
        const spot = c.createRadialGradient(540, 275, 190, 560, 320, 820);
        spot.addColorStop(0, 'rgba(0,0,0,0)');
        spot.addColorStop(0.68, 'rgba(4,6,10,0.08)');
        spot.addColorStop(1, 'rgba(4,6,10,0.44)');
        c.fillStyle = spot; c.fillRect(0, 0, W, H);
        c.restore();
      }
      c.restore();

      // 右半区
      c.save();
      c.beginPath(); c.moveTo(X_TOP, 0); c.lineTo(W, 0); c.lineTo(W, H); c.lineTo(X_BOT, H); c.closePath(); c.clip();
      c.fillStyle = '#1b1d22'; c.fillRect(0, 0, W, H);
      {
        const s = 1.36;
        const dx = 1592 - 1254 * s;
        const dy = 374 - 290 * s;
        c.filter = 'contrast(1.05) saturate(1.06)';
        c.drawImage(fireCanvas, 0, 0, 1920, 1080, dx, dy, 1920 * s, 1080 * s);
        c.filter = 'none';
        const vigR = c.createRadialGradient(1555, 340, 140, 1490, 440, 960);
        vigR.addColorStop(0, 'rgba(0,0,0,0)');
        vigR.addColorStop(0.70, 'rgba(0,0,0,0.06)');
        vigR.addColorStop(1, 'rgba(0,0,0,0.36)');
        c.fillStyle = vigR; c.fillRect(0, 0, W, H);
      }
      c.restore();

      drawGlowingDiagonal(c, W, H, X_TOP, X_BOT, 4.4);

      c.save();
      const botGrad = c.createLinearGradient(0, 665, 0, H);
      botGrad.addColorStop(0, 'rgba(5,7,11,0)');
      botGrad.addColorStop(0.38, 'rgba(5,7,11,0.56)');
      botGrad.addColorStop(0.78, 'rgba(4,6,10,0.84)');
      botGrad.addColorStop(1, 'rgba(3,4,8,0.92)');
      c.fillStyle = botGrad; c.fillRect(0, 665, W, H - 665);
      c.restore();

      drawHeadlineRow(c, [
        { text: 'Gemini', font: `900 138px ${FONT}`, fill: '#FFFFFF', track: -2 },
        { text: ' ', font: `900 96px ${FONT}`, fill: '#FFFFFF', track: -6 },
        { text: '119', font: `900 150px ${FONT}`, fill: '#FFE23B', track: -4, dy: 2 },
        { text: '？', font: `900 136px ${FONT}`, fill: '#FFE23B', preTrack: 8, track: -24 },
        { text: '震惊瘫坐', font: `900 140px ${FONT}`, fill: '#FF3E2D', track: -2 },
        { text: '！', font: `900 140px ${FONT}`, fill: '#FF3E2D', preTrack: -16, track: -20 },
      ], W / 2, 858, 20, 8);

      drawHeadlineRow(c, [
        { text: '仿佛坐在电脑前看到', font: `900 108px ${FONT}`, fill: '#F7F9FC', track: -1.5 },
        { text: '核弹爆炸', font: `900 118px ${FONT}`, fill: '#FFE23B', track: -1.5, dy: 2 },
        { text: '！', font: `900 118px ${FONT}`, fill: '#FFE23B', preTrack: -14, track: -18, dy: 2 },
      ], W / 2, 1006, 17, 7);

      applyFilmGrain(c, W, H, 1192026);
      return out.toDataURL('image/png');
    }

    // ==================== 2) 4:3 专属重构版 (1600x1200) ====================
    // 并非裁剪 16:9，而是充分利用 4:3 的高纵深与紧凑对角张力重新取景、重新布局标题层级：
    // - 严格斜率 +1 分割线过中心 (800,600): (200,1200) -> (1400,0)
    // - 左上宽域完整展现「119 Gm 銡 / 接么奈 119 銡 / Gemonis」详情大卡 + 完整第 1~8 周期元素表，
    //   并让左下发紫光的第 8 周期「119 Gm」高亮选格完整显露在标题上方，形成上下双重“119”视觉锚点！
    // - 右下纵深域重新锚定爆燃破口至 (1348, 520)，让完整冲天火柱、浓烟、显示器焦裂屏幕、飞溅火星、
    //   金属支架底座与桌垫机械键盘/鼠标一角全部落入斜线右侧，告别顶角挤切，呈现极强的桌前爆炸临场感！
    // - 底部专为 4:3 窄宽重新调校字号、描边与三色高对比双行排版（留足上方 73% 黄金画面）。
    function render4x3() {
      const W = 1600, H = 1200;
      const X_TOP = 1400, X_BOT = 200; // Δx=1200, Δy=-1200 => 斜率严格 +1.000，正穿中心 (800, 600)
      const out = document.createElement('canvas');
      out.width = W; out.height = H;
      const c = out.getContext('2d', { alpha: false });
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = 'high';

      // ---------------- 左半区：4K 周期表 119 Gemonis 专属竖向纵深取景 ----------------
      c.save();
      c.beginPath(); c.moveTo(0, 0); c.lineTo(X_TOP, 0); c.lineTo(X_BOT, H); c.lineTo(0, H); c.closePath(); c.clip();
      c.fillStyle = '#0d1016'; c.fillRect(0, 0, W, H);
      {
        // 4:3 专属全纵深构图（完整囊括顶部「选择推理模型」栏、中上大号 119 Gm 详情卡与左下发光第 8 周期 119 Gm 格）
        const LS = G.LS; // 1.5
        const sx = 492 * LS, sy = 128 * LS, sw = 1096 * LS, sh = 960 * LS;
        const scale = 1.09;
        const dw = (sw / LS) * scale, dh = (sh / LS) * scale;

        c.save();
        c.translate(520, 420);
        c.rotate(-0.008);
        c.translate(-520, -420);
        c.filter = 'contrast(1.06) brightness(1.06)';
        c.drawImage(ptCanvas, sx, sy, sw, sh, 10, 6, dw, dh);
        c.filter = 'none';

        // 柔和摄影暗角，聚焦左上 119 详情卡与左下发光 119 格
        const spot = c.createRadialGradient(470, 320, 210, 480, 420, 860);
        spot.addColorStop(0, 'rgba(0,0,0,0)');
        spot.addColorStop(0.70, 'rgba(4,6,10,0.08)');
        spot.addColorStop(1, 'rgba(4,6,10,0.44)');
        c.fillStyle = spot; c.fillRect(0, 0, W, H);
        c.restore();
      }
      c.restore();

      // ---------------- 右半区：电脑爆燃实景专属纵深重构（满高无接缝冲顶构图） ----------------
      c.save();
      c.beginPath(); c.moveTo(X_TOP, 0); c.lineTo(W, 0); c.lineTo(W, H); c.lineTo(X_BOT, H); c.closePath(); c.clip();
      c.fillStyle = '#1c1e23'; c.fillRect(0, 0, W, H);
      {
        // 以 1.15x 铺满整个 1200 高度（dy = -8，无任何墙面接缝），
        // 破口锚定在 (1438, 326)，整柱炽烈火焰与浓烟自然冲顶且完整留在斜线右侧，
        // 墙面插座自然推出画外，下方清晰呈现焦裂黑屏、飞溅火星与桌前纵深。
        const s = 1.15;
        const dw = 1920 * s, dh = 1080 * s;
        const dx = 1438 - 1254 * s;
        const dy = -8;

        c.filter = 'contrast(1.05) saturate(1.06)';
        c.drawImage(fireCanvas4x3, 0, 0, 1920, 1080, dx, dy, dw, dh);
        c.filter = 'none';

        // 右侧聚焦火焰高光的自然压暗
        const vigR = c.createRadialGradient(1420, 330, 160, 1280, 520, 980);
        vigR.addColorStop(0, 'rgba(0,0,0,0)');
        vigR.addColorStop(0.68, 'rgba(0,0,0,0.08)');
        vigR.addColorStop(1, 'rgba(0,0,0,0.38)');
        c.fillStyle = vigR; c.fillRect(0, 0, W, H);
      }
      c.restore();

      // ---------------- 斜率 1 光学发光白线 ----------------
      drawGlowingDiagonal(c, W, H, X_TOP, X_BOT, 4.4);

      // ---------------- 底部托底压暗（从 y=800 平滑收深，完整保留上方周期表 119 格与爆燃主体） ----------------
      c.save();
      const botGrad = c.createLinearGradient(0, 795, 0, H);
      botGrad.addColorStop(0, 'rgba(5,7,11,0)');
      botGrad.addColorStop(0.36, 'rgba(5,7,11,0.58)');
      botGrad.addColorStop(0.76, 'rgba(4,6,10,0.86)');
      botGrad.addColorStop(1, 'rgba(3,4,8,0.94)');
      c.fillStyle = botGrad; c.fillRect(0, 795, W, H - 795);
      c.restore();

      // ---------------- 4:3 专属醒目大字标题（适配 1600 宽与 1200 高的黄金节奏与留白） ----------------
      drawHeadlineRow(c, [
        { text: 'Gemini', font: `900 124px ${FONT}`, fill: '#FFFFFF', track: -2 },
        { text: ' ', font: `900 84px ${FONT}`, fill: '#FFFFFF', track: -6 },
        { text: '119', font: `900 136px ${FONT}`, fill: '#FFE23B', track: -4, dy: 2 },
        { text: '？', font: `900 122px ${FONT}`, fill: '#FFE23B', preTrack: 8, track: -22 },
        { text: '震惊瘫坐', font: `900 126px ${FONT}`, fill: '#FF3E2D', track: -2 },
        { text: '！', font: `900 126px ${FONT}`, fill: '#FF3E2D', preTrack: -14, track: -18 },
      ], W / 2, 988, 19, 8);

      drawHeadlineRow(c, [
        { text: '仿佛坐在电脑前看到', font: `900 94px ${FONT}`, fill: '#F7F9FC', track: -1.5 },
        { text: '核弹爆炸', font: `900 104px ${FONT}`, fill: '#FFE23B', track: -1.5, dy: 2 },
        { text: '！', font: `900 104px ${FONT}`, fill: '#FFE23B', preTrack: -12, track: -16, dy: 2 },
      ], W / 2, 1126, 16, 7);

      applyFilmGrain(c, W, H, 4311926);
      return out.toDataURL('image/png');
    }

    const res = {};
    if (renderMode === 'all' || renderMode === '16x9') res['cover-1080p.png'] = render16x9();
    if (renderMode === 'all' || renderMode === '4x3') res['cover-4x3.png'] = render4x3();
    return res;
  }, mode);

  for (const [name, dataUrl] of Object.entries(outputs)) {
    const dest = path.join(outDir, name);
    fs.writeFileSync(dest, Buffer.from(dataUrl.split(',')[1], 'base64'));
    console.log(`封面已渲染：${path.relative(root, dest)} (${(fs.statSync(dest).size / 1e6).toFixed(2)} MB)`);
  }
} finally {
  await browser.close();
}
