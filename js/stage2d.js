'use strict';
// ============================================================================
//  stage2d.js —— 高潮金属片头 → 2.25x GOOGLE 星尘坍缩 → 瑞士深曜石邮件 → 纪录片桌面爆燃实景
// ============================================================================
(() => {
  const T = G.T;
  const UI = G.FONT.UI;

  let cv, c, W, H;
  let stars = [], errorStill;
  const DISPLAY = '"Arial Black", Arial, sans-serif';
  const LETTER = 'Georgia, "Gemonis Serif", "Times New Roman", serif';
  const META = 'Consolas, "Courier New", monospace';
  const ANCHOR_RED = '#EA4335';
  let metrics, screenSurface, screenCtx, mailStill, dustPlate, brushedTile, brushedPattern;

  const MAIL = { x: 180, y: 88, w: 1560, h: 904, r: 2, divX: 520, colX: 576 };

  // 屏幕与桌面反光采同一时刻，不能各重绘一次星尘与邮件。
  let screenTime;
  function screenFrame(t, M) {
    if (screenTime !== t) {
      const scene = c;
      c = screenCtx;
      try { drawClimax(t, M); screenTime = t; }
      finally { c = scene; }
    }
    return screenSurface;
  }

  function makeCanvas(w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    return canvas;
  }

  function ramp(ctx, x, y, ex, ey, stops) {
    const g = ctx.createLinearGradient(x, y, ex, ey);
    for (const [p, color] of stops) g.addColorStop(p, color);
    return g;
  }

  function initParticles() {
    const R = G.rng(4049);
    stars = [];
    for (let i = 0; i < 470; i++) {
      stars.push({
        x: R(), y: R(),
        r: 0.48 + Math.pow(R(), 2.2) * 2.3,
        phase: R() * Math.PI * 2,
        spd: 1.1 + R() * 3.1,
        hue: R() < 0.30 ? '#C4D3E8' : (R() < 0.16 ? '#E8DFD1' : '#DCE6F5'),
        a: 0.24 + R() * 0.72,
        depth: 0.35 + R() * 0.85,
      });
    }
  }

  // 左对齐、中基线下只测一次 O 的墨迹边界：三处共用的唯一字模与光学中心
  function ensureMetrics() {
    if (metrics) return metrics;
    const mc = makeCanvas(132, 132).getContext('2d', { willReadFrequently: true });
    const S_MAIL = 82, face = `900 ${S_MAIL}px ${DISPLAY}`;
    mc.font = face;
    mc.textAlign = 'left'; mc.textBaseline = 'middle';
    const width = s => mc.measureText(s).width;
    const ink = mc.measureText('O');
    const inkX = (ink.actualBoundingBoxRight - ink.actualBoundingBoxLeft) / 2;
    const inkY = (ink.actualBoundingBoxDescent - ink.actualBoundingBoxAscent) / 2;
    const anchorOW = ink.actualBoundingBoxLeft + ink.actualBoundingBoxRight;
    const anchorOH = ink.actualBoundingBoxAscent + ink.actualBoundingBoxDescent;

    const warPre = 'W', warPost = 'RLD WAR IV：Gm', warScale = 118 / S_MAIL;
    const warStart = -(width(warPre) + ink.width + width(warPost)) / 2;
    const warInkX = warStart + width(warPre) + inkX;

    const mailPre = 'C', mailPost = 'NGRATULATIONS!', wMailPre = width(mailPre), wMailO = ink.width;
    const mailStartX = MAIL.colX, anchorOX = mailStartX + wMailPre + inkX, anchorOY = 294;

    const chars = 'GOOGLE';
    const colors = ['#4285F4', ANCHOR_RED, '#FBBC05', '#4285F4', '#34A853', ANCHOR_RED];
    const dustColors = ['#6AB7FF', ANCHOR_RED, '#FFCF64', '#9A98FF', '#64E9BF', '#FF817E'];
    const hexRgb = h => { const n = parseInt(h.slice(1), 16); return `${n >> 16 & 255},${n >> 8 & 255},${n & 255}`; };
    const gTrack = 2.8;
    const gLetters = Array.from(chars, (ch, i) => ({
      ch, col: colors[i], dustCol: dustColors[i], dustRGB: hexRgb(dustColors[i]), dist: Math.abs(i - 1),
      x: width(chars.slice(0, i)) + gTrack * i,
    }));
    const mG = mc.measureText('G'), mE = mc.measureText('E');
    const gLeftInk = gLetters[0].x - mG.actualBoundingBoxLeft;
    const gRightInk = gLetters[5].x + mE.actualBoundingBoxRight;
    const gTotalW = gRightInk - gLeftInk;
    const anchorLeft = gLetters[1].x + inkX;
    const gCenterOffsetFromO = (gLeftInk + gRightInk) / 2 - anchorLeft;
    const S_HERO = clamp(920 / gTotalW, 2.1, 2.3);
    const heroOX = W / 2 - gCenterOffsetFromO * S_HERO;
    const heroOY = H / 2;

    const R = G.rng(39091);
    for (const [i, gl] of gLetters.entries()) {
      gl.x -= anchorLeft;
      if (i === 1) continue;
      mc.clearRect(0, 0, 132, 132); mc.fillText(gl.ch, 16, 66);
      const mask = mc.getImageData(0, 0, 132, 132).data;
      gl.dust = [];
      for (let y = 12; y < 115; y += 2) for (let x = 8; x < 118; x += 2) {
        if (mask[(y * 132 + x) * 4 + 3] < 170 || R() < .44) continue;
        const hero = R() < .06;
        gl.dust.push({
          x: x - 16, y: y - 66,
          r: hero ? 2.3 + R() * 1.9 : .55 + R() ** 2 * 1.5,
          seed: R(), a: R(),
          curl: (R() - .5) * 2,
          angle: R() * Math.PI * 2,
          depth: .4 + R() * .6,
          hero,
        });
      }
    }

    metrics = {
      S_MAIL, face, inkX, inkY, anchorOW, anchorOH,
      warPre, warPost, warScale, warStart, warInkX,
      mailPre, mailPost, wMailPre, wMailO, mailStartX, anchorOX, anchorOY,
      gLetters, S_HERO, heroOX, heroOY,
    };
    return metrics;
  }

  // ---------------- 光学、噪声与金属拉丝底板 ----------------
  const NOISE_MASK = 127;
  let noiseTile, grain, darkNoisePattern, vignettePlate;

  function sampleFog(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = (iy & NOISE_MASK) * 128, b = ((iy + 1) & NOISE_MASK) * 128;
    const l = ix & NOISE_MASK, r = (ix + 1) & NOISE_MASK;
    return lerp(lerp(noiseTile[a + l], noiseTile[a + r], u), lerp(noiseTile[b + l], noiseTile[b + r], u), v);
  }

  // 火场矩形与破口：192x224 高精度流体平滑气体（双倍平滑输出），精确锚定 BURN_X=1254, BURN_Y=290
  const panel = { x: 499, y: 178, w: 912, h: 513 };
  const DESK_Y = 748, DESK_END = 1048, WORLD_X = -320, WORLD_W = 2560;
  const BURN_X = 1254, BURN_Y = 290;
  const FIRE = { x: 920, y: -290, w: 660, h: 770 };
  let roomPlate, gearPlate, glassPlate, scarPlate, emberCrackPlate;
  let mouseFirePlate, mouseScreenPlate;
  let reflScreenBuf, reflScreenCtx, reflLumBuf, reflLumCtx, reflFireBuf, reflFireCtx, fresnelMask, woodSpecTile;
  let bloom1, bloom1Ctx, bloom2, bloom2Ctx;

  function initThermal() {
    const R = G.rng(82741);
    noiseTile = Float32Array.from({ length: 128 * 128 }, () => R());

    // 胶片颗粒与暗部 CMOS 噪点瓦片
    const tile = makeCanvas(251, 237), ctx = tile.getContext('2d');
    const pixels = ctx.createImageData(tile.width, tile.height);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const dark = R() < .59;
      pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = dark ? 0 : 124;
      pixels.data[i + 3] = R() * (dark ? 16 : 6);
    }
    ctx.putImageData(pixels, 0, 0);
    grain = c.createPattern(tile, 'repeat');

    const dTile = makeCanvas(251, 237), dCtx = dTile.getContext('2d');
    const dp = dCtx.createImageData(251, 237);
    for (let i = 0; i < dp.data.length; i += 4) {
      const n = (R() - .5) * 28;
      dp.data[i] = clamp(128 + n, 0, 255);
      dp.data[i + 1] = clamp(126 + n * .92, 0, 255);
      dp.data[i + 2] = clamp(134 + n * 1.12, 0, 255);
      dp.data[i + 3] = 22;
    }
    dCtx.putImageData(dp, 0, 0);
    darkNoisePattern = c.createPattern(dTile, 'repeat');

    // 钛金水平微拉丝纹理
    brushedTile = makeCanvas(128, 64);
    const bt = brushedTile.getContext('2d');
    const rb = G.rng(6019);
    for (let y = 0; y < 64; y++) {
      const light = rb() > .5;
      bt.fillStyle = light ? `rgba(255,255,255,${.02 + rb() * .045})` : `rgba(0,0,0,${.03 + rb() * .05})`;
      bt.fillRect(0, y, 128, 1);
    }
    brushedPattern = c.createPattern(brushedTile, 'repeat');

    vignettePlate = makeCanvas(W, H);
    const optics = vignettePlate.getContext('2d');
    optics.translate(W / 2, H / 2); optics.scale(W / 2, H / 2);
    const vignette = optics.createRadialGradient(0, 0, .55, 0, 0, 1.48);
    vignette.addColorStop(0, 'rgba(2,4,8,0)');
    vignette.addColorStop(1, 'rgba(2,4,8,.38)');
    optics.fillStyle = vignette; optics.fillRect(-1, -1, 2, 2);

    // 桌面反射与双级零模糊 Bloom 缓冲
    reflScreenBuf = makeCanvas(160, 90);
    reflScreenCtx = reflScreenBuf.getContext('2d', { alpha: false });
    reflLumBuf = makeCanvas(8, 4);
    reflLumCtx = reflLumBuf.getContext('2d', { willReadFrequently: true });
    reflFireBuf = makeCanvas(128, 128);
    reflFireCtx = reflFireBuf.getContext('2d');
    bloom1 = makeCanvas(192, 108);
    bloom1Ctx = bloom1.getContext('2d');
    bloom2 = makeCanvas(96, 54);
    bloom2Ctx = bloom2.getContext('2d');
    fireReady = false;
  }

  let fireReady = false;
  function ensureFire() {
    if (fireReady) return;
    const frames = Math.ceil((T.end - T.ignition) * G.FPS) + 3;
    G.Fire.init(frames, {
      x: (BURN_X - FIRE.x) * (G.Fire.W / FIRE.w),
      y: (BURN_Y - FIRE.y) * (G.Fire.H / FIRE.h),
    });
    fireReady = true;
  }

  const glowTiles = new Map();
  function glow(ctx, x, y, rx, ry, rgb, alpha) {
    if (alpha < .001) return;
    let tile = glowTiles.get(rgb);
    if (!tile) {
      tile = makeCanvas(192, 192);
      const light = tile.getContext('2d');
      const g = light.createRadialGradient(96, 96, 0, 96, 96, 95);
      g.addColorStop(0, `rgb(${rgb})`);
      g.addColorStop(.39, `rgba(${rgb},.52)`);
      g.addColorStop(.73, `rgba(${rgb},.12)`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      light.fillStyle = g;
      light.fillRect(0, 0, 192, 192);
      glowTiles.set(rgb, tile);
    }
    const a = ctx.globalAlpha, q = ctx.imageSmoothingQuality;
    ctx.globalAlpha = a * alpha;
    ctx.imageSmoothingQuality = 'low';
    ctx.drawImage(tile, x - rx, y - ry, rx * 2, ry * 2);
    ctx.imageSmoothingQuality = q;
    ctx.globalAlpha = a;
  }

  function sensorGrain(t, amount = 1, lowLight = 0) {
    c.save();
    const tick = Math.floor(t * G.FPS);
    const x = (tick * 67) % 251, y = (tick * 97) % 237;
    c.translate(x, y);
    c.globalAlpha = amount;
    c.fillStyle = grain;
    c.fillRect(-x, -y, W, H);
    if (lowLight > .01) {
      c.globalCompositeOperation = 'soft-light';
      c.globalAlpha = lowLight;
      c.fillStyle = darkNoisePattern;
      c.fillRect(-x, -y, W, H);
    }
    c.restore();
  }

  function holdSystemError() {
    if (!errorStill) {
      const last = T.stageIn - 1 / G.FPS, out = document.querySelector('#cv');
      G.Screen.draw(last); G.Camera2D.draw(last);
      const fit = Math.min(out.width / W, out.height / H), w = W * fit, h = H * fit;
      errorStill = makeCanvas(W, H);
      errorStill.getContext('2d').drawImage(out, (out.width - w) / 2, (out.height - h) / 2, w, h, 0, 0, W, H);
    }
    c.drawImage(errorStill, 0, 0);
  }

  function makeDustPlate() {
    const w = 396, h = 224, tile = makeCanvas(w, h), p = tile.getContext('2d');
    const im = p.createImageData(w, h);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      const u = x / w, v = y / h;
      const n = sampleFog(u * 5 + 35, v * 6 + 9);
      const m = sampleFog(u * 23 + 8, v * 18 + 49);
      const rib = v - .45 - .36 * (u - .38) + .12 * (n - .5);
      const field = Math.exp(-rib * rib * 34) * clamp(n * .71 + m * .46 - .26);
      const core = Math.exp(-((u - .52) ** 2 * 10 + (v - .51) ** 2 * 4));
      // 第二团冷青星云 + 一抹暖色尘埃，让星尘段有明确的「天象」而不是纯黑底
      const haze = Math.exp(-((u - .20) ** 2 * 6 + (v - .26) ** 2 * 8)) * clamp(n * .8 + .22);
      const warm = Math.exp(-((u - .80) ** 2 * 7 + (v - .74) ** 2 * 9)) * clamp(m * .9 + .12);
      im.data[i] = 9 + 22 * field + 16 * haze + 26 * warm + 4 * core;
      im.data[i + 1] = 12 + 32 * field + 26 * haze + 15 * warm + 5 * core;
      im.data[i + 2] = 18 + 48 * field + 38 * haze + 12 * warm + 8 * core;
      im.data[i + 3] = 255;
    }
    p.putImageData(im, 0, 0);
    return tile;
  }

  function drawCosmicBg(t, alpha) {
    if (alpha < .001) return;
    c.save();
    const drift = Math.sin((t - T.shrink0) * .21);
    c.globalAlpha = alpha;
    c.drawImage(dustPlate, -18 + drift * 12, -11, W + 36, H + 22);
    const emerged = E.o2(inv(T.shrink0, T.shrink1, t));
    const reading = sstep(T.mailHit, T.mailHit + 1.1, t);
    const radialExpand = 1 - .08 * (1 - emerged);
    for (const s of stars) {
      const px = (s.x * W + (t - T.shrink0) * 4 * s.depth + W) % W;
      const py = (s.y * H + drift * 12 * s.depth + H) % H;
      const x = W / 2 + (px - W / 2) * radialExpand;
      const y = H / 2 + (py - H / 2) * radialExpand;
      const tw = .80 + .20 * Math.sin(t * s.spd * .5 + s.phase);
      c.globalAlpha = alpha * emerged * s.a * tw * lerp(.88, .46, reading);
      c.fillStyle = s.hue;
      const size = s.r * (.48 + .28 * s.depth);
      c.beginPath(); c.arc(x, y, size, 0, Math.PI * 2); c.fill();
      // 亮星带十字星芒，星尘段因此「璀璨」而不是一堆灰点
      if (s.r > 1.55) {
        const ray = size * (3.2 + 2.6 * tw);
        c.globalAlpha = alpha * emerged * s.a * tw * lerp(.62, .30, reading);
        c.strokeStyle = s.hue; c.lineWidth = .6;
        c.beginPath();
        c.moveTo(x - ray, y); c.lineTo(x + ray, y);
        c.moveTo(x, y - ray * .82); c.lineTo(x, y + ray * .82);
        c.stroke();
      }
    }
    c.restore();
  }

  // ---------------- 高潮片头 → 2.25x GOOGLE → 锚点 O 连续迁徙 ----------------
  const SWEEP_ANGLE = -.12;

  function sweepAt(t) {
    const dt = t - T.sweep;
    return dt < 0 || dt >= 1.15 ? null : lerp(-220, W + 240, E.sine(dt / 1.15));
  }

  function titleInk(M) {
    return ramp(c, 0, -M.anchorOH / 2, 0, M.anchorOH / 2, [
      [0, '#E7ECF1'], [.17, '#A9B5C3'], [.38, '#C3CCD5'], [.46, '#F4F2EB'],
      [.51, '#ADB4BD'], [.61, '#747C8A'], [.88, '#686E79'], [1, '#949CA9'],
    ]);
  }

  // 冷光只在同一组钛金字模内掠过，不在黑底上留一道光条。
  function titleGlint(t, pose) {
    const q = inv(T.titleWar + .09, T.titleWar + 1.36, t);
    if (q <= 0 || q >= 1) return null;
    const x = (lerp(120, W - 120, E.sine(q)) - pose.x) / pose.s;
    const w = 142 / pose.s;
    return ramp(c, x - w, -w * .29, x + w, w * .29, [
      [0, 'rgba(208,230,255,0)'], [.34, 'rgba(208,230,255,.12)'],
      [.49, 'rgba(247,252,255,.51)'], [.57, 'rgba(221,236,255,.23)'], [1, 'rgba(208,230,255,0)'],
    ]);
  }

  function poseAt(t, M) {
    const S_WAR = M.warScale;
    const S_TARGET = W * .95 / M.anchorOW;
    const S_HERO = M.S_HERO;

    // 阶段 A：WORLD WAR IV 钛金片头收敛
    if (t < T.zoomO0) {
      const seat = 1 - E.o4(inv(T.titleWar, T.zoomO0, t));
      const base = S_WAR * (1 + .08 * seat);
      return { x: W / 2 + M.warInkX * base, y: H / 2, s: base };
    }
    // 阶段 B：光学推近至 95% 屏宽墨迹
    if (t < T.zoomO1) {
      const z = E.io3(inv(T.zoomO0, T.zoomO1, t));
      const s = S_WAR * Math.pow(S_TARGET / S_WAR, z);
      const panK = (1 / S_WAR - 1 / s) / (1 / S_WAR - 1 / S_TARGET);
      return { x: lerp(W / 2 + M.warInkX * S_WAR, W / 2, panK), y: H / 2, s };
    }
    // 阶段 C：95% 短停 → 斜扫染红 → 指数回拉呈现 2.25x 居中 GOOGLE
    const pullStart = T.sweep + .15;
    if (t < pullStart) return { x: W / 2, y: H / 2, s: S_TARGET };
    if (t < T.googleReady) {
      const p = E.io3(inv(pullStart, T.googleReady, t));
      const s = S_TARGET * Math.pow(S_HERO / S_TARGET, p);
      const pullK = (1 / S_TARGET - 1 / s) / (1 / S_TARGET - 1 / S_HERO);
      return { x: lerp(W / 2, M.heroOX, pullK), y: H / 2, s };
    }
    // 居中英雄定格
    if (t < T.shrink0) return { x: M.heroOX, y: M.heroOY, s: S_HERO };
    // 阶段 D：星尘消散 + 红 O 连续缩放平移落位到邮件标题
    if (t < T.mailHit) {
      const u = E.io3(inv(T.shrink0, T.shrink1, t));
      return {
        x: lerp(M.heroOX, M.anchorOX, u),
        y: lerp(M.heroOY, M.anchorOY, u) - 18 * Math.sin(u * Math.PI),
        s: Math.pow(S_HERO, 1 - u),
      };
    }
    // 阶段 E：读信期间协同微推近
    const zoom = mailZoom(t);
    return {
      x: W / 2 + (M.anchorOX - W / 2) * zoom.s,
      y: H / 2 + (M.anchorOY - H / 2) * zoom.s,
      s: zoom.s,
    };
  }

  function drawAnchor(t, M, pose, war, sweep) {
    c.save();
    c.translate(pose.x, pose.y); c.scale(pose.s, pose.s);
    c.font = M.face; c.textAlign = 'left'; c.textBaseline = 'middle';
    const metal = war || sweep !== null;
    c.fillStyle = metal ? titleInk(M) : ANCHOR_RED;
    c.fillText('O', -M.inkX, -M.inkY);
    if (metal && brushedPattern) {
      c.save(); c.globalCompositeOperation = 'overlay'; c.globalAlpha = .26;
      c.fillStyle = brushedPattern; c.fillText('O', -M.inkX, -M.inkY);
      c.restore();
    }
    if (war) {
      const spec = titleGlint(t, pose);
      if (spec) { c.fillStyle = spec; c.fillText('O', -M.inkX, -M.inkY); }
    } else if (sweep !== null) {
      const nx = Math.cos(SWEEP_ANGLE), ny = Math.sin(SWEEP_ANGLE);
      const d = ((sweep - pose.x) * nx + (H / 2 - pose.y) * ny) / pose.s;
      const f = 34 / pose.s;
      c.fillStyle = ramp(c, (d - f) * nx, (d - f) * ny, (d + f) * nx, (d + f) * ny, [
        [0, ANCHOR_RED], [.32, '#F35E4D'], [.54, '#FFC0A7'], [.72, 'rgba(248,250,255,.46)'], [1, 'rgba(248,250,255,0)'],
      ]);
      c.fillText('O', -M.inkX, -M.inkY);
    }
    c.restore();
  }

  function drawClimax(t, M) {
    if (t < T.titleWar) { holdSystemError(); return; }
    const sweep = sweepAt(t), war = t < T.sweep;
    c.fillStyle = '#0A0B0E'; c.fillRect(0, 0, W, H);
    c.drawImage(vignettePlate, 0, 0, W, H);

    const pose = poseAt(t, M);
    const cosAlpha = sstep(T.shrink0, T.shrink1, t);
    drawCosmicBg(t, cosAlpha);
    if (!war && t < T.shrink1) {
      // 移动的是低饱和的背景散射；实色字标和 O 的轮廓保持锐利。
      const light = sstep(T.sweep + .55, T.googleReady, t) * (1 - cosAlpha);
      const hx = lerp(W / 2, M.anchorOX + 56, cosAlpha);
      const hy = lerp(H / 2, M.anchorOY + 85, cosAlpha);
      glow(c, hx, hy, 590, 224, '92,153,203', .16 * light);
      glow(c, hx - 110, hy + 36, 430, 146, '72,144,150', .065 * light);
    }

    if (war) {
      c.save();
      c.translate(pose.x, pose.y); c.scale(pose.s, pose.s);
      c.font = M.face; c.textAlign = 'left'; c.textBaseline = 'middle';
      const trackShift = 10 * (1 - E.o4(inv(T.titleWar, T.titleWar + .90, t)));
      const drawTitle = ink => {
        c.fillStyle = ink;
        c.fillText(M.warPre, M.warStart - M.warInkX - trackShift, -M.inkY);
        c.fillText(M.warPost, M.wMailO - M.inkX + trackShift, -M.inkY);
      };
      drawTitle(titleInk(M));
      if (brushedPattern) {
        c.save(); c.globalCompositeOperation = 'overlay'; c.globalAlpha = .24;
        drawTitle(brushedPattern);
        c.restore();
      }
      const spec = titleGlint(t, pose);
      if (spec) drawTitle(spec);
      c.restore();

      // 电影片头眉标
      const eyebrowA = sstep(T.titleWar + .20, T.titleWar + .55, t) * (1 - sstep(T.zoomO0 - .35, T.zoomO0, t));
      if (eyebrowA > .01) {
        c.save();
        c.globalAlpha = eyebrowA * .78;
        c.font = `400 11px ${META}`; c.fillStyle = '#B8BEC8';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        const eb = 'PROTOCOL 119  ·  CONTAINMENT EVENT';
        const ew = c.measureText(eb).width;
        c.fillText(eb, W / 2, H / 2 - 104);
        c.fillStyle = 'rgba(200,206,216,0.35)';
        c.fillRect(W / 2 - ew / 2 - 56, H / 2 - 104, 40, 1);
        c.fillRect(W / 2 + ew / 2 + 16, H / 2 - 104, 40, 1);
        c.restore();
      }
    } else {
      if (t < T.shrink0) {
        drawGoogleHeroLetters(t, M, pose);
      } else if (t < T.mailLand) {
        drawCollapsingLetters(M, pose, (t - T.shrink0) / (T.shrink1 - T.shrink0));
      }
      drawEmailCard(t, M);
    }

    drawAnchor(t, M, pose, war, sweep);

    // 先打开遮幅，再让大 O 撑满画面；保留全幅本身的上下出画。
    if (t < T.zoomO0 + .95) {
      const openK = sstep(T.zoomO0, T.zoomO0 + .95, t);
      const barH = 138 * (1 - openK);
      if (barH > .5) {
        c.fillStyle = '#050608';
        c.fillRect(0, 0, W, barH);
        c.fillRect(0, H - barH, W, barH);
      }
      sensorGrain(t, .55 * (1 - openK));
    }
  }

  function drawGoogleHeroLetters(t, M, pose) {
    for (const [i, gl] of M.gLetters.entries()) {
      if (i === 1) continue;
      const enterT = T.sweep + 1.05 + gl.dist * .045;
      const alpha = sstep(enterT, enterT + .48, t);
      if (alpha <= .005) continue;
      const expand = lerp(10, 0, E.o3(inv(enterT, enterT + .52, t))) * (i < 1 ? -1 : 1);
      c.save();
      c.translate(pose.x + pose.s * gl.x + expand, pose.y);
      c.scale(pose.s, pose.s);
      c.globalAlpha = alpha;
      c.font = M.face; c.textBaseline = 'middle'; c.textAlign = 'left';
      c.fillStyle = gl.col;
      c.fillText(gl.ch, 0, -M.inkY);
      c.restore();
    }
  }

  function drawCollapsingLetters(M, pose, q) {
    // 由字形像素出发，顺弧线收向邮件标题下方的红色刻度。
    const ax = M.anchorOX, ay = M.anchorOY + 66;
    for (const [i, gl] of M.gLetters.entries()) {
      if (i === 1) continue;
      const qStart = (4 - gl.dist) * .045;
      const charA = 1 - sstep(qStart, qStart + .30, q);
      const sChar = M.S_HERO * (1 - .12 * sstep(qStart, qStart + .32, q));
      if (charA > .005) {
        c.save();
        c.translate(M.heroOX + gl.x * M.S_HERO, M.heroOY);
        c.scale(sChar, sChar);
        c.globalAlpha = charA;
        c.font = M.face; c.textBaseline = 'middle'; c.textAlign = 'left';
        c.fillStyle = gl.col;
        c.fillText(gl.ch, 0, -M.inkY);
        c.restore();
      }
      c.save();
      const rgb = gl.dustRGB;
      for (const [k, d] of gl.dust.entries()) {
        const localQ = inv(qStart + d.seed * .16, .93 + d.a * .24, q);
        if (localQ <= 0 || localQ >= 1) continue;
        const x0 = M.heroOX + (gl.x + d.x) * M.S_HERO;
        const y0 = M.heroOY + (d.y - M.inkY) * M.S_HERO;
        const dx = ax - x0;
        const x1 = x0 + .20 * dx + 142 * Math.cos(d.angle) * d.depth;
        const y1 = y0 + 114 * Math.sin(d.angle) * d.depth + 50;
        const x2 = ax - .39 * dx + d.curl * 100;
        const y2 = ay + (380 + d.curl * 150) * d.depth;
        const x3 = ax + d.curl * 27, y3 = ay + (d.seed - .5) * 24;
        const u = localQ, v = 1 - u;
        const px = v ** 3 * x0 + 3 * v * v * u * x1 + 3 * v * u * u * x2 + u ** 3 * x3;
        const py = v ** 3 * y0 + 3 * v * v * u * y1 + 3 * v * u * u * y2 + u ** 3 * y3;
        const vx = v * v * (x1 - x0) + 2 * v * u * (x2 - x1) + u * u * (x3 - x2);
        const vy = v * v * (y1 - y0) + 2 * v * u * (y2 - y1) + u * u * (y3 - y2);
        const rx = (px - pose.x) / (pose.s * M.anchorOW * .5 + 9);
        const ry = (py - pose.y) / (pose.s * M.anchorOH * .5 + 9);
        const clearAnchor = sstep(.75, 1.4, rx * rx + ry * ry);
        const tw = Math.sin(q * (24 + d.seed * 19) + d.angle);
        const twinkle = .72 + .28 * tw ** 4;
        const flash = Math.max(0, tw) ** 10;
        // 越靠近锚点越暗：尘流是「化开」而不是在一点堆成白斑
        const converge = 1 - .74 * sstep(.40, .96, u);
        const alpha = sstep(0, .10, u) * (1 - sstep(.86, 1, u)) * (.58 + .42 * d.a) * clearAnchor * twinkle * converge;
        if (alpha < .012) continue;
        const stretch = Math.sin(u * Math.PI) * d.depth;
        const length = d.r + Math.min(14, Math.hypot(vx, vy) * .052) * stretch;
        const angle = Math.atan2(vy, vx), width = d.r * (.72 + .31 * d.depth);
        // 星云雾：每隔几颗铺一团柔光，尘流因此有体积和辉光，而不是一堆孤立小点
        if (k % 9 === 0) {
          c.globalCompositeOperation = 'screen';
          c.globalAlpha = 1;
          glow(c, px, py, 44 + 36 * d.depth, 38 + 32 * d.depth, rgb, alpha * .12);
        }
        c.globalCompositeOperation = 'lighter';
        c.fillStyle = gl.dustCol;
        // 色光是柔亮的短尾，中心留亮芯；亮星常驻十字星芒并随闪烁伸缩。
        c.globalAlpha = alpha * (.09 + d.a * .09);
        c.beginPath(); c.ellipse(px, py, length * 1.9, width * 2.6, angle, 0, Math.PI * 2); c.fill();
        c.globalAlpha = alpha * .64;
        c.beginPath(); c.ellipse(px, py, length, width, angle, 0, Math.PI * 2); c.fill();
        if (d.a > .72) {
          c.globalAlpha = alpha * .56;
          c.fillStyle = '#F6F8FF';
          c.beginPath(); c.ellipse(px, py, Math.max(.6, length * .34), width * .44, angle, 0, Math.PI * 2); c.fill();
        }
        if (d.a > .88 || d.hero) {
          const ray = (d.hero ? 1.9 : 1.1) * width * (2.2 + 2.8 * stretch) * (.62 + .38 * flash);
          c.globalAlpha = alpha * (d.hero ? .50 + .42 * flash : .38 + .34 * flash);
          c.strokeStyle = d.hero ? '#FFFFFF' : gl.dustCol;
          c.lineWidth = d.hero ? .85 : .65;
          c.beginPath();
          c.moveTo(px - ray, py); c.lineTo(px + ray, py);
          c.moveTo(px, py - ray * .8); c.lineTo(px, py + ray * .8);
          c.stroke();
          if (d.hero) {
            c.globalAlpha = alpha * .42;
            c.beginPath();
            c.moveTo(px - ray * .5, py - ray * .5); c.lineTo(px + ray * .5, py + ray * .5);
            c.moveTo(px - ray * .5, py + ray * .5); c.lineTo(px + ray * .5, py - ray * .5);
            c.stroke();
          }
        }
      }
      c.restore();
    }
  }

  // ---------------- 瑞士非对称深曜石邮件单板（原稿一字不改） ----------------
  const MAIL_BODY = [
    { txt: 'Dear Valued User,', bold: true, col: '#EEF1F6', gap: 14 },
    { txt: 'We are writing to formally inform you that your Antigoogle account has been suspended with immediate effect.', col: '#CDD4DF', gap: 16 },
    { txt: 'Following an automated telemetry audit, our systems detected that you were using the model Gemini 119 Gemonis without prior clearance. The resulting computational cascade caused both your remaining quota and the entirety of our corporate liquidity reserves to evaporate instantaneously.', col: '#CDD4DF', gap: 16 },
    { txt: 'On a brighter note, due to our corporate insolvency and inability to financially sustain the Gemini 119 Gemonis, we have locked down your account. Consequently, all processes in your account have flown away, which has ultimately resulted in the official cancellation of World War IV.', col: '#CDD4DF', gap: 16, mark: 'the official cancellation of World War IV' },
    { txt: 'We appreciate your involuntary contribution to global peace.', col: '#CDD4DF', gap: 24 },
    { txt: 'Sincerely,', col: '#98A3B5', gap: 4 },
    { txt: 'Antigoogle Trust & Financial Containment Division', bold: true, col: '#EEF1F6', gap: 0 },
  ];
  let mailLayoutCache = null;

  function mailLayout() {
    if (mailLayoutCache) return mailLayoutCache;
    const mc = makeCanvas(8, 8).getContext('2d');
    const size = 21.5, x0 = MAIL.colX, maxW = 820, top = 394, leading = 30.5;
    const blocks = MAIL_BODY.map(p => {
      const font = `${p.bold ? 700 : 400} ${size}px ${LETTER}`;
      mc.font = font;
      const words = p.txt.split(' ');
      if (p.mark) {
        // 按完整词组换行，标注前的冠词不单独挂在上一行。保留末词原有标点。
        const before = p.txt.slice(0, p.txt.indexOf(p.mark)).trim();
        const start = before ? before.split(' ').length : 0;
        const count = p.mark.split(' ').length;
        words.splice(start, count, words.slice(start, start + count).join(' '));
      }
      const lines = [''];
      for (const word of words) {
        const i = lines.length - 1, next = lines[i] ? lines[i] + ' ' + word : word;
        if (lines[i] && mc.measureText(next).width > maxW) lines.push(word); else lines[i] = next;
      }
      return { ...p, font, lines };
    });
    let y = top;
    for (const b of blocks) { b.y = y; y += b.lines.length * leading + b.gap; }
    mailLayoutCache = { blocks, size, leading, x0, maxW, bottom: y };
    return mailLayoutCache;
  }

  function mailZoom(t) {
    const k = sstep(T.mailHit + .5, T.pullOut0, t);
    return { s: 1 + .022 * k, cx: W / 2, cy: H / 2 };
  }

  function drawEmailCard(t, M) {
    const age = t - T.mailHit;
    if (age < 0) return;
    if (!mailStill) {
      mailStill = makeCanvas(W, H);
      const scene = c;
      c = mailStill.getContext('2d');
      paintMail(M);
      c = scene;
    }
    const zoom = mailZoom(t);
    const openK = E.o3(inv(0, .38, age));
    const clipL = lerp(M.anchorOX, MAIL.x - 10, openK);
    const clipR = lerp(M.anchorOX, MAIL.x + MAIL.w + 10, openK);

    c.save();
    c.translate(zoom.cx, zoom.cy); c.scale(zoom.s, zoom.s); c.translate(-zoom.cx, -zoom.cy);

    c.save();
    c.beginPath(); c.rect(clipL, MAIL.y - 24, clipR - clipL, MAIL.h + 48); c.clip();
    c.globalAlpha = E.o3(inv(0, .30, age));
    c.drawImage(mailStill, 0, 0);
    c.restore();

    paintMailLive(age, M);
    c.restore();
  }

  // 静态建筑级深曜石底板（页眉、左栏瑞士案卷索引、页脚，不含正文与网格生长动画）
  function paintMail(M) {
    const { x: mx, y: my, w: mw, h: mh, r, divX, colX } = MAIL;
    c.save();
    // 底板填充
    c.fillStyle = ramp(c, mx, my, mx + mw, my + mh, [[0,'#14171D'],[.42,'#101318'],[1,'#0C0E13']]);
    c.beginPath(); c.roundRect(mx, my, mw, mh, r); c.fill();

    c.save();
    c.beginPath(); c.roundRect(mx, my, mw, mh, r); c.clip();
    // 左侧 340px 瑞士索引微沉底色
    c.fillStyle = 'rgba(6,8,12,0.36)';
    c.fillRect(mx, my, divX - mx, mh);
    // 两处极克制物理光源：左上冷银漫射 + 锚点 O 背后微弱红晕
    glow(c, mx + 120, my + 40, 460, 260, '180,196,222', .045);
    glow(c, M.anchorOX, M.anchorOY, 150, 88, '234,67,53', .055);
    c.restore();

    // 1px 阳极氧化倒角描边
    c.lineWidth = 1;
    c.strokeStyle = ramp(c, mx, my, mx + mw, my + mh, [
      [0, 'rgba(230,236,246,0.24)'],
      [.38, 'rgba(180,192,210,0.09)'],
      [1, 'rgba(120,132,150,0.05)'],
    ]);
    c.beginPath(); c.roundRect(mx + .5, my + .5, mw - 1, mh - 1, r); c.stroke();

    // 左栏：徽标与瑞士案卷索引
    const lx = mx + 44;
    c.textBaseline = 'middle'; c.textAlign = 'left';
    G.drawAgDesktopMark(c, lx + 14, my + 58, 28);
    c.font = `700 14px ${UI}`; c.fillStyle = '#EEF1F6';
    c.fillText('ANTIGOOGLE', lx + 38, my + 50);
    c.font = `400 10.5px ${META}`; c.fillStyle = '#6B7587';
    c.fillText('TRUST & CONTAINMENT', lx + 38, my + 69);

    c.font = `400 10px ${META}`; c.fillStyle = '#6B7587';
    c.fillText('DISPATCH NO.', lx, 256);
    c.font = `700 13px ${META}`; c.fillStyle = '#A8B3C5';
    c.fillText('GM-119 / 0001', lx, 276);
    c.font = `400 10.5px ${META}`; c.fillStyle = '#6B7587';
    c.fillText('EXECUTIVE DIRECTIVE', lx, 314);

    const railItems = [
      ['01 · SUBJECT MODEL', 'Gemini 119 Gemonis'],
      ['02 · ACCOUNT STATE', 'Suspended (Immediate)'],
      ['03 · RESERVE DELTA', '-100.00% Liquidity'],
      ['04 · GLOBAL EVENT', 'World War IV · Cancelled'],
    ];
    railItems.forEach(([k, v], idx) => {
      const iy = 406 + idx * 58;
      c.font = `400 10px ${META}`; c.fillStyle = '#6B7587';
      c.fillText(k, lx, iy);
      c.font = `400 12.5px ${META}`; c.fillStyle = '#A8B3C5';
      c.fillText(v, lx, iy + 18);
      if (idx < railItems.length - 1) {
        c.fillStyle = 'rgba(226,232,242,0.055)';
        c.fillRect(lx, iy + 36, 252, 1);
      }
    });
    c.font = `400 10px ${META}`; c.fillStyle = 'rgba(168,179,197,0.42)';
    c.fillText("47°22'N  08°32'E  ·  ISO-119", lx, 898);

    // 右栏页眉：From / Subject（原稿一字不改）+ 克制状态徽标
    c.textBaseline = 'middle'; c.textAlign = 'left';
    c.font = `400 13.5px ${META}`; c.fillStyle = '#6B7587';
    c.fillText('From:', colX, 128);
    const fromLabelW = c.measureText('From: ').width;
    c.font = `600 18px ${UI}`; c.fillStyle = '#EEF1F6';
    const fromOrg = 'Antigoogle Trust & Financial Containment';
    c.fillText(fromOrg, colX + fromLabelW + 6, 128);
    const fromOrgW = c.measureText(fromOrg).width;
    c.font = `400 14.5px ${META}`; c.fillStyle = '#98A3B5';
    c.fillText('no-reply@antigoogle.com', colX + fromLabelW + fromOrgW + 18, 128);

    c.font = `400 13.5px ${META}`; c.fillStyle = '#6B7587';
    c.fillText('Subject:', colX, 166);
    const subjLabelW = c.measureText('Subject: ').width;
    c.font = `500 19px ${UI}`; c.fillStyle = '#D6DDE8';
    c.fillText('Notice of Account Suspension & Global Incident Resolution', colX + subjLabelW + 6, 166);

    // 右上克制线框状态徽标（不与文字碰撞）
    const bx = mx + mw - 44 - 208, by = 115, bw = 208, bh = 26;
    c.strokeStyle = 'rgba(234,67,53,0.36)'; c.lineWidth = 1;
    c.beginPath(); c.roundRect(bx + .5, by + .5, bw - 1, bh - 1, 2); c.stroke();
    c.fillStyle = ANCHOR_RED;
    c.beginPath(); c.arc(bx + 14, by + bh / 2, 3.5, 0, Math.PI * 2); c.fill();
    c.font = `400 11px ${META}`; c.fillStyle = '#D8DEE9';
    c.fillText('STATUS · SUSPENDED', bx + 26, by + bh / 2 + .5);
    c.textAlign = 'right'; c.font = `400 10.5px ${META}`; c.fillStyle = '#6B7587';
    c.fillText('REF · GM-119-0001', mx + mw - 44, 166);

    // 页脚静音注记
    c.textAlign = 'left'; c.font = `400 10px ${META}`; c.fillStyle = '#6B7587';
    c.fillText('CONFIDENTIAL · AUTOMATED AUDIT', lx, 964);
    c.fillText('ANTIGOOGLE TRUST & FINANCIAL CONTAINMENT DIVISION', colX, 964);
    c.textAlign = 'right'; c.fillStyle = '#A8B3C5';
    c.fillText('PAGE 01 / 01', mx + mw - 44, 964);
    c.restore();
  }

  // 逐帧建筑化显影：网格生长、锚点 O 两侧显影标题、正文段入、香槟金标注
  function paintMailLive(age, M) {
    const { blocks, leading, x0 } = mailLayout();
    const { x: mx, y: my, w: mw, h: mh, divX } = MAIL;
    c.save();
    c.beginPath(); c.roundRect(mx, my, mw, mh, MAIL.r); c.clip();

    // 1) 标题 C 与 NGRATULATIONS! 严格在锚点 O 两侧分开显影，绝对不触碰 O
    const titleK = E.o3(inv(.08, .44, age));
    if (titleK > 0) {
      c.save();
      c.font = M.face; c.textBaseline = 'middle'; c.textAlign = 'left';
      c.fillStyle = '#F4F6F9';
      c.globalAlpha = titleK;

      c.save();
      c.beginPath(); c.rect(mx, 204, M.mailStartX + M.wMailPre - mx + 1, 156); c.clip();
      c.fillText(M.mailPre, M.mailStartX - 10 * (1 - titleK), M.anchorOY - M.inkY);
      c.restore();

      const postX = M.mailStartX + M.wMailPre + M.wMailO;
      c.save();
      c.beginPath(); c.rect(postX - 1, 204, (mx + mw - postX) * titleK + 2, 156); c.clip();
      c.fillText(M.mailPost, postX, M.anchorOY - M.inkY);
      c.restore();
      c.restore();
    }

    // 2) 瑞士金属网格细线从交叉轴精密生长
    const gridK = E.o3(inv(.16, .56, age));
    if (gridK > 0) {
      c.save();
      c.fillStyle = 'rgba(226,232,242,0.11)';
      c.fillRect(divX, my, 1, mh * gridK);
      for (const gy of [204, 360, 936]) {
        const lw = (divX - mx) * gridK, rw = (mx + mw - divX) * gridK;
        c.fillRect(divX - lw, gy, lw + rw, 1);
      }
      // y=360 线上锚点 O 正下方 40x2px 红基准刻度承接尾迹，正文无扫光。
      glow(c, M.anchorOX, 360, 55, 12, '234,67,53', .15 * gridK * (1 - sstep(.34, .9, age)));
      c.fillStyle = ANCHOR_RED;
      c.globalAlpha = gridK;
      c.fillRect(M.anchorOX - 20 * gridK, 359.5, 40 * gridK, 2);
      c.restore();
    }

    // 3) 正文 7 段逐段浮现；标注画在原排版下方，不拆字形。
    c.textBaseline = 'top'; c.textAlign = 'left';
    const mk = E.o3(inv(2.65, 3.45, age));
    blocks.forEach((b, i) => {
      const k = E.o3(inv(.55 + i * .30, 1.10 + i * .30, age));
      if (k <= 0) return;
      c.globalAlpha = k;
      c.font = b.font;
      let y = b.y + (1 - k) * 6;
      for (const line of b.lines) {
        const mark = b.mark ? line.indexOf(b.mark) : -1;
        if (mk > 0 && mark >= 0) {
          const preW = c.measureText(line.slice(0, mark)).width;
          const w = c.measureText(line.slice(0, mark + b.mark.length)).width - preW;
          c.fillStyle = `rgba(218,198,158,${.075 * mk})`;
          c.fillRect(x0 + preW - 2, y + 2, (w + 4) * mk, leading - 6);
          c.fillStyle = `rgba(218,198,158,${.46 * mk})`;
          c.fillRect(x0 + preW, y + leading - 4, w * mk, 1);
        }
        c.fillStyle = b.col;
        c.fillText(line, x0, y);
        y += leading;
      }
    });
    c.restore();
  }

  // ---------------- 纪录片级桌面实景与物理燃烧 ----------------
  function pathPoly(ctx, points) {
    ctx.beginPath(); ctx.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]);
    ctx.closePath();
  }
  function poly(ctx, points, fill) { pathPoly(ctx, points); ctx.fillStyle = fill; ctx.fill(); }
  function rounded(ctx, x, y, w, h, r, fill) { ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }

  let _brushedPat, _beadPat;
  function metalPattern(ctx, brushed) {
    if (brushed && _brushedPat) return _brushedPat;
    if (!brushed && _beadPat) return _beadPat;
    const w = brushed ? 256 : 128, h = brushed ? 64 : 128;
    const tile = makeCanvas(w, h), tc = tile.getContext('2d');
    const im = tc.createImageData(w, h), R = G.rng(brushed ? 4109 : 7321);
    if (brushed) {
      // 连续各向异性阳极氧化细拉丝：按行生成细微金属反光起伏 + 高频微粒，完全无短横线拼接伪影
      const rowBias = Float32Array.from({ length: h }, () => (R() - .5) * 2 + (R() - .5));
      for (let y = 0, i = 0; y < h; y++) {
        const rb = rowBias[y] * 3.8 + (y > 0 ? rowBias[y - 1] * 1.4 : 0);
        for (let x = 0; x < w; x++, i += 4) {
          const streak = (sampleFog(x * .08, y * 1.9 + 11) - .5) * 9.5;
          const micro = (R() - .5) * 3.0;
          const v = rb + streak + micro;
          const bright = v >= 0;
          im.data[i] = im.data[i + 1] = bright ? 215 : 8;
          im.data[i + 2] = bright ? 228 : 12;
          im.data[i + 3] = Math.round(clamp(Math.abs(v) * 2.1, 0, 26));
        }
      }
      tc.putImageData(im, 0, 0);
      _brushedPat = ctx.createPattern(tile, 'repeat');
      return _brushedPat;
    }
    // 细喷砂阳极铝/哑光工程塑料连续微粒：均匀亚像素颗粒感，无方块斑点
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      const n = (R() - .5) * 11 + (sampleFog(x * .65 + 7, y * .65 + 29) - .5) * 5;
      const bright = n >= 0;
      im.data[i] = im.data[i + 1] = bright ? 210 : 8;
      im.data[i + 2] = bright ? 222 : 12;
      im.data[i + 3] = Math.round(clamp(Math.abs(n) * 1.7, 0, 22));
    }
    tc.putImageData(im, 0, 0);
    _beadPat = ctx.createPattern(tile, 'repeat');
    return _beadPat;
  }

  function paintRoomPlates() {
    // 1:1 全分辨率清晰烘焙墙壁，绝不做半分辨率背景虚化
    const wallPlate = makeCanvas(WORLD_W, 820);
    const wall = wallPlate.getContext('2d', { alpha: false });
    wall.translate(-WORLD_X, 72);
    G.Location.wall(wall);

    const R = G.rng(2174);
    const deskPlate = makeCanvas(WORLD_W, 440);
    const d = deskPlate.getContext('2d');
    d.translate(-WORLD_X, -DESK_Y);

    // 真实室内自然照度下的美式胡桃木桌面（不再过暗发死，纹理清晰柔和）
    d.fillStyle = ramp(d, 0, DESK_Y, 0, DESK_END, [[0,'#2b1e17'],[.28,'#4a3428'],[.68,'#422f24'],[1,'#291d16']]);
    d.fillRect(WORLD_X, DESK_Y, WORLD_W, DESK_END - DESK_Y);

    // 1536x266 实木木纹烘焙 + 独立清漆微高光调制贴图
    const tex = makeCanvas(1536, 266), texCtx = tex.getContext('2d');
    const im = texCtx.createImageData(tex.width, tex.height), pores = G.rng(87201);
    woodSpecTile = makeCanvas(640, 120);
    const wsCtx = woodSpecTile.getContext('2d'), wsIm = wsCtx.createImageData(640, 120);

    for (let j = 0, i = 0; j < tex.height; j++) for (let k = 0; k < tex.width; k++, i += 4) {
      const X = k / tex.width, Z = j / tex.height, depth = Z / (.55 + .45 * Z), board = Math.floor(depth * 4.7);
      const along = X * 6 + board * 13, across = depth * 4.7 - board;
      const wander = sampleFog(along * .44 + 11, across * 2.4 + board) * .19;
      const annual = Math.hypot((X - .19 - board * .063) * 3.6, across * 1.65 + .3 + wander);
      const groove = (.5 + .5 * Math.cos(annual * 49 + sampleFog(along * 4, across * 6))) ** 9;
      const fibre = sampleFog(along * 3 + 18, (across + wander) * 93 + board * 31);
      const n = 14 * (fibre - .5) - 6.5 * groove + 4.5 * (sampleFog(along + 3, across * 6) - .5) + (pores() - .5) * 2.2;
      const seam = across < .010 ? 5 : 0, tint = [2, 4, -2, 2, 0][board];
      im.data[i]     = clamp(88 + tint + n - seam, 0, 255);
      im.data[i + 1] = clamp(64 + tint * .6 + n * .78 - seam, 0, 255);
      im.data[i + 2] = clamp(48 + tint * .4 + n * .62 - seam, 0, 255);
      im.data[i + 3] = 212;
    }
    texCtx.putImageData(im, 0, 0);
    d.drawImage(tex, WORLD_X, DESK_Y, WORLD_W, DESK_END - DESK_Y);

    for (let j = 0, i = 0; j < 120; j++) for (let k = 0; k < 640; k++, i += 4) {
      const X = k / 640, Z = j / 120;
      const spec = clamp(.55 + .40 * (sampleFog(X * 14 + 3, Z * 28 + 9) - .5), .25, 1.0);
      wsIm.data[i] = wsIm.data[i + 1] = wsIm.data[i + 2] = Math.round(spec * 255);
      wsIm.data[i + 3] = 255;
    }
    wsCtx.putImageData(wsIm, 0, 0);

    // 纵向木导管与微观磨损
    d.save(); d.beginPath(); d.rect(WORLD_X, DESK_Y, WORLD_W, DESK_END - DESK_Y); d.clip();
    for (let i = 0; i < 240; i++) {
      const z = R(), y = DESK_Y + 300 * z * z;
      const x = WORLD_X + R() * WORLD_W, span = 4 + R() ** 2 * 220;
      const tilt = .007 * (x - 960) * z, sway = (R() - .5) * (1.2 + 4.5 * z);
      d.lineWidth = .25 + z * R() * 1.5;
      d.globalAlpha = .016 + R() ** 2 * .12;
      d.strokeStyle = i % 4 ? '#785a45' : '#120b08';
      d.beginPath(); d.moveTo(x, y + tilt);
      d.bezierCurveTo(x + span * .3, y + tilt + sway, x + span * .75, y + tilt + sway, x + span, y + tilt + sway * .4);
      d.stroke();
    }
    d.restore();

    // 桌前实木立面厚度与倒角高光
    d.fillStyle = ramp(d, 0, DESK_END, 0, DESK_END + 130, [[0,'#241914'],[.022,'#49362b'],[.12,'#2c2019'],[.15,'#140f0d'],[1,'#07080b']]);
    d.fillRect(WORLD_X, DESK_END, WORLD_W, 140);
    d.fillStyle = 'rgba(190,158,132,0.16)';
    d.fillRect(WORLD_X, DESK_END, WORLD_W, 1.5);

    G.Location.table(d);
    roomPlate = makeCanvas(WORLD_W, 1260);
    const room = roomPlate.getContext('2d', { alpha: false });
    room.drawImage(wallPlate, 0, 0, WORLD_W, 820);
    room.drawImage(deskPlate, 0, 820);

    gearPlate = makeCanvas(WORLD_W, 1260);
    paintGear(gearPlate.getContext('2d'));
    paintGlass();

    // 预烘焙桌面反射垂直菲涅尔衰减遮罩
    fresnelMask = makeCanvas(16, 128);
    const fm = fresnelMask.getContext('2d');
    const fg = fm.createLinearGradient(0, 0, 0, 128);
    fg.addColorStop(0, 'rgba(255,255,255,0.90)');
    fg.addColorStop(.32, 'rgba(255,255,255,0.42)');
    fg.addColorStop(.68, 'rgba(255,255,255,0.08)');
    fg.addColorStop(1, 'rgba(255,255,255,0)');
    fm.fillStyle = fg; fm.fillRect(0, 0, 16, 128);
  }

  const KEYBOARD = { x: 590, y: 858, w: 576, back: -.020 };
  const MAT_BACK = 834;
  // 与桌垫共享同一远距微透视（焦距自然、拒绝生硬梯形），机壳前后垂直收口并保留 6° 打字倾角。
  const DESK_PERSP = .00022;

  function keyboardPoint(u, v, lift = 0) {
    const { x, y, w } = KEYBOARD, kx = x + u * w;
    const ky = y + 124 * v;
    return [kx + (kx - 955) * DESK_PERSP * (ky - MAT_BACK), ky - lift];
  }

  function paintKeyboard(ctx) {
    // 75% 机械键盘：透视投影由机身、键帽和后置 USB-C 接口共享。
    const { x, y, w } = KEYBOARD;
    const caseLift = v => 10.6 - 3.2 * v;
    const keyQuad = (l, t, r, b, lift = 0) => [[l, t], [r, t], [r, b], [l, b]]
      .map(([u, v]) => keyboardPoint(u, v, typeof lift === 'function' ? lift(v) : lift));

    // 1) 贴合桌面接触阴影 + 垂直收口铝金属底壳（背高前低 6° 倾角，无外撇梯形裙边）
    const baseFoot = keyQuad(-.005, KEYBOARD.back + .006, 1.005, 1.012, 0);
    const lidTop = keyQuad(-.004, KEYBOARD.back, 1.004, 1.006, caseLift);
    const frontWall = [lidTop[3], lidTop[2], baseFoot[2], baseFoot[3]];
    const leftWall = [lidTop[0], lidTop[3], baseFoot[3], baseFoot[0]];
    const rightWall = [lidTop[1], baseFoot[1], baseFoot[2], lidTop[2]];

    poly(ctx, baseFoot, 'rgba(6,7,9,0.88)');
    poly(ctx, leftWall, ramp(ctx, lidTop[0][0], lidTop[0][1], baseFoot[3][0], baseFoot[3][1], [[0,'#444a53'],[1,'#262a31']]));
    poly(ctx, rightWall, '#181a1f');
    poly(ctx, frontWall, ramp(ctx, x, lidTop[3][1], x, baseFoot[3][1], [[0,'#323740'],[.45,'#20232a'],[1,'#121419']]));
    poly(ctx, lidTop, ramp(ctx, x, y, x + w, y + 124, [[0,'#3e434b'],[.52,'#2f343c'],[1,'#212429']]));
    // 顶面左上迎窗 CNC 倒角亮棱 + 前缘细微金属折光
    ctx.strokeStyle = 'rgba(210,222,236,0.34)'; ctx.lineWidth = 1.0;
    ctx.beginPath(); ctx.moveTo(lidTop[3][0], lidTop[3][1]); ctx.lineTo(lidTop[0][0], lidTop[0][1]); ctx.lineTo(lidTop[1][0], lidTop[1][1]); ctx.stroke();
    ctx.strokeStyle = 'rgba(200,214,230,0.18)'; ctx.lineWidth = 0.75;
    ctx.beginPath(); ctx.moveTo(lidTop[3][0], lidTop[3][1]); ctx.lineTo(lidTop[2][0], lidTop[2][1]); ctx.stroke();

    // 2) 内凹黑色定位板底槽
    const well = keyQuad(.013, .028, .987, .982, v => caseLift(v) - 2.6);
    poly(ctx, well, '#08090c');

    const R = G.rng(398);
    const rows = [
      [['ESC',1.18,1], ...'1234567890'.split('').map(k => [k,1,0]), ['-',1,0], ['=',1,0], ['⌫',1.56,1]],
      [['TAB',1.38,1], ...'QWERTYUIOP'.split('').map(k => [k,1,0]), ['[',1,0], [']',1,0], ['\\',1.36,1]],
      [['CAPS',1.66,1], ...'ASDFGHJKL'.split('').map(k => [k,1,0]), [';',1,0], ["'",1,0], ['↵',2.08,1]],
      [['SHIFT',2.14,1], ...'ZXCVBNM'.split('').map(k => [k,1,0]), [',',1,0], ['.',1,0], ['/',1,0], ['SHIFT',2.56,1]],
      [['CTRL',1.25,1], ['FN',1.1,1], ['WIN',1.25,1], ['ALT',1.25,1], ['',5.04,0], ['ALT',1.2,1], ['←',.85,1], ['↓',.85,1], ['→',.85,1]],
    ];
    for (let row = 0; row < rows.length; row++) {
      const keys = rows[row], t = .048 + .184 * row + .002 * row * row, b = t + .168 + row * .003;
      const vMid = (t + b) * .5;
      const span = keys.reduce((s, [, units]) => s + units, 0);
      let u = .018;
      for (const [keyLabel, units, isMod] of keys) {
        const right = u + units * .964 / span;
        const oemBoost = [2.4, 0.9, 0.0, 1.0, 1.8][row];
        const baseL = caseLift(vMid) - 4.4;
        const lift = caseLift(vMid) + oemBoost * .85 - R() * .18;
        const foot = keyQuad(u + .001, t + .003, right - .002, b - .002, baseL);
        const cap = keyQuad(u + .0045, t + .016, right - .0065, b - .022, lift);

        poly(ctx, foot, '#0a0b0f');
        const cxMid = (cap[0][0] + cap[1][0]) * .5;
        const screenTopLit = Math.exp(-((cxMid - 955) ** 2) / 140000) * (1 - row * 0.08);
        const leftSkirt = isMod ? '#2d3138' : '#353941';
        const rightSkirt = isMod ? '#15171b' : '#191b20';
        const frontSkirt = ramp(ctx, cap[3][0], cap[3][1], foot[2][0], foot[2][1],
          [[0, isMod ? '#23272e' : '#2a2e36'], [1, isMod ? '#121418' : '#16181d']]);
        poly(ctx, [cap[0], cap[3], foot[3], foot[0]], leftSkirt);
        poly(ctx, [cap[1], foot[1], foot[2], cap[2]], rightSkirt);
        poly(ctx, [cap[3], cap[2], foot[2], foot[3]], frontSkirt);

        G.Location.cap(ctx, cap, row, 'ASDWEN'.includes(keyLabel) ? 1 : 0, screenTopLit, 0, u);

        if (keyLabel) {
          const [tx, ty] = keyboardPoint(u + .010, t + (b - t) * .36);
          ctx.font = `600 ${keyLabel.length > 2 ? 4.4 : 5.4 + row * .20}px ${UI}`;
          ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          ctx.fillStyle = isMod ? 'rgba(196,204,216,0.78)' : 'rgba(218,226,238,0.84)';
          ctx.fillText(keyLabel, tx, ty - lift + .8);
        }
        u = right;
      }
    }
  }

  function contact(ctx, x, y, rx, ry, strength) {
    ctx.save(); ctx.translate(x, y); ctx.scale(rx, ry);
    const a = ctx.createRadialGradient(0, 0, .12, 0, 0, 1);
    a.addColorStop(0, `rgba(7,6,8,${strength})`);
    a.addColorStop(.52, `rgba(9,8,10,${strength * .72})`);
    a.addColorStop(1, 'rgba(9,8,10,0)');
    ctx.fillStyle = a; ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

  // 真 3D 射线步进（Raymarching）无线人体工学鼠标：
  // 与键盘共享同一透视机位（俯视约 35° + 偏右离轴视角），3× 超采样离线烘焙：
  // 宽短饱满比例 + 哑光深炭灰 PBT 微磨砂顶壳（零亮壳光泽斑、零装饰假贴纸）+
  // 清晰利落的 0.4mm 分体按键微缝 + 精细防滑齿滚轮与微钛窄环 + 细腻侧拇指磨砂触感区。
  const MOUSE = { cx: 1292, cy: 916, angle: -0.09, w: 152, h: 170 };

  function paintMouse(ctx) {
    // 1) 真实方向性软投影（左窗光投向右下）+ 紧贴底缘的环境接触暗影
    ctx.save();
    ctx.translate(MOUSE.cx, MOUSE.cy);
    ctx.rotate(MOUSE.angle);
    contact(ctx, 11, 13, 52, 62, 0.44);
    contact(ctx, 5, 15, 42, 53, 0.72);
    contact(ctx, 1, 10, 35, 45, 0.90);
    ctx.restore();

    // 2) 3× 超采样 3D 射线步进离线烘焙
    const SS = 3;
    const W2 = MOUSE.w * SS, H2 = MOUSE.h * SS;
    const baseCv = makeCanvas(W2, H2), baseCtx = baseCv.getContext('2d');
    const scrCv = makeCanvas(W2, H2), scrCtx = scrCv.getContext('2d');
    const fireCv = makeCanvas(W2, H2), fireCtx = fireCv.getContext('2d');
    const bImg = baseCtx.createImageData(W2, H2);
    const sImg = scrCtx.createImageData(W2, H2);
    const fImg = fireCtx.createImageData(W2, H2);
    const rng = G.rng(119834);

    // 3D 尺寸（单位 mm；x: 左负右正，y: 前负后正，z: 垂直桌面向上）
    // 仅略微修长（L: 49.5 -> 53.0，半宽 32.4 -> 31.0），避免矮胖也绝不细长
    const L = 53.0, pitch = 0.62;
    const cosP = Math.cos(pitch), sinP = Math.sin(pitch);
    const offX = 0.0;
    const cosA = Math.cos(MOUSE.angle), sinA = Math.sin(MOUSE.angle);
    const pxPerMm = 1.62;

    // 平面外轮廓：宽厚饱满、前肩利落、中腰微收、掌托圆厚收尾（前区严格对称，避免滚轮偏斜）
    function halfBounds(y) {
      const v = y / L, av = Math.abs(v);
      if (av >= 1) return null;
      const expCap = v < 0 ? 2.95 : 2.60;
      const cap = Math.pow(Math.max(0, 1 - Math.pow(av, expCap)), v < 0 ? 0.50 : 0.48);
      const waistL = 1.65 * Math.exp(-(((v + 0.04) / 0.32) ** 2));
      const waistR = 1.45 * Math.exp(-(((v + 0.08) / 0.33) ** 2));
      const palm   = 2.00 * Math.exp(-(((v - 0.36) / 0.38) ** 2));
      const frontShoulder = 1.0 + 0.042 * v - 0.025 * v * v;
      const xl = (-31.0 * frontShoulder + waistL - 0.90 * palm) * cap;
      const xr = ( 31.0 * frontShoulder - waistR + 1.00 * palm) * cap;
      return [xl, xr, v, cap];
    }

    // 开口随轮胎尺寸变化，每侧只留一条机械间隙，且严格沿机身中轴居中。
    const wheelX = 0.0, wheelY = -30.2, wheelHalf = 3.18, wheelRadius = 8.2;
    const wellHX = wheelHalf + .17, wellHY = wheelRadius + .15;
    function evalShell(x, y) {
      const hb = halfBounds(y);
      if (!hb) return null;
      const [xl, xr, v] = hb;
      const mid = (xl + xr) * 0.5, half = (xr - xl) * 0.5;
      if (half <= 0.4) return null;
      const u = (x - mid) / half;
      const u2 = u * u;
      if (u2 >= 1) return null;

      // 纵向脊线：前鼻顺滑接地、中后掌托饱满隆起至 ~31.5mm，右侧微收斜坡
      const archY = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v), v < 0 ? 2.55 : 2.30)), 0.48);
      const spineProfile = 0.82 + 0.14 * v + 0.24 * Math.exp(-(((v - 0.14) / 0.44) ** 2))
        - 0.19 * sstep(-0.12, -0.94, v);
      const archX = Math.pow(Math.max(0, 1 - u2), 0.43);
      const ergonomicTilt = 1.0 - 0.025 * u;
      let zTop = 31.5 * archY * spineProfile * archX * ergonomicTilt;

      // 左侧拇指承托内凹曲面（柔和连贯，绝不切出假竖条纹）
      const thumbHollow = Math.exp(-(((u + 0.84) / 0.23) ** 2 + ((v + 0.05) / 0.38) ** 2));
      zTop -= 1.95 * thumbHollow * archX;

      // 左右主按键指腹轻凹引导槽
      const btnMask = sstep(-0.04, -0.40, v) * sstep(-0.96, -0.72, v);
      const lFinger = Math.exp(-(((u + 0.42) / 0.26) ** 2));
      const rFinger = Math.exp(-(((u - 0.42) / 0.26) ** 2));
      zTop -= 1.40 * (lFinger + 0.90 * rFinger) * btnMask;

      // 真实结构 1：清晰可辨的分体式按键盖板微弧合模缝（从滚轮后向左右肩部舒展）
      const dxC = x - wheelX;
      const absX = Math.abs(dxC);
      let splitSeam = 0, splitLip = 0;
      if (absX > 3.8 && absX < 30.2 && y > -26.5 && y < -9.5) {
        const yCurve = -15.4 - 4.0 * Math.pow((absX - 3.8) / 25.5, 1.32);
        const dist = y - yCurve;
        const ad = Math.abs(dist);
        const sideFade = sstep(3.8, 5.2, absX) * sstep(30.2, 26.8, absX);
        if (ad < 0.72) {
          splitSeam = (1 - ad / 0.72) * sideFade;
          zTop -= 0.78 * splitSeam;
        } else if (dist >= 0.72 && dist < 1.85) {
          // 合模缝后沿轻微高出按键盖板，承接清晰折光棱
          splitLip = Math.sin(((dist - 0.72) / 1.13) * Math.PI) * sideFade;
          zTop += 0.24 * splitLip;
        }
      }

      // 槽唇、前中缝和 DPI 键
      let grooveType = 0; // 1: well, 2: front seam, 3: well rim chamfer
      let dpiZone = 0;    // 1: button cap, 2: seam ring
      const dDpi = Math.hypot(dxC / 1.35, (y + 13.0) / 2.25);
      if (absX < wellHX && Math.abs(y - wheelY) < wellHY) {
        const wy = (y - wheelY) / wellHY, wx = dxC / wellHX;
        // 圆角矩形槽口（贴合滚轮两侧平行边与前后圆弧）
        const corner = Math.hypot(Math.max(0, Math.abs(wx) - 0.62) / 0.38, Math.max(0, Math.abs(wy) - 0.72) / 0.28);
        if (corner < 1.0) {
          const edgeMetric = Math.max(Math.abs(wx), Math.abs(wy), corner);
          const wDepth = sstep(1.0, 0.94, edgeMetric);
          zTop -= 2.25 * wDepth;
          grooveType = wDepth > 0.35 ? 1 : 3;
        }
      } else if (absX < 0.56 && y <= wheelY - wellHY + 0.15 && y > -52.2) {
        const seamFade = sstep(-52.2, -48.2, y);
        zTop -= 1.15 * (1 - absX / 0.56) * seamFade;
        grooveType = 2;
      } else if (dDpi < 1.0) {
        if (dDpi > 0.74) {
          zTop -= 0.28 * (1 - Math.abs(dDpi - 0.87) / 0.13);
          dpiZone = 2;
        } else {
          zTop += 0.18 * sstep(0.74, 0.44, dDpi);
          dpiZone = 1;
        }
      }

      // 底部内收底裙（形成清晰贴垫倒角与底缘阴影）
      const zBot = 3.2 * Math.pow(u2, 2.8) + 2.0 * Math.pow(Math.abs(v), 3.8);
      if (zTop <= zBot) return null;
      return { zTop, zBot, u, v, half, grooveType, splitSeam, splitLip, dpiZone };
    }

    // 3D 滚轮圆柱体（完整柱高直至侧缘微倒角 + 细窄深钛环 + 中央 20 道防滑橡胶齿，严丝合缝贴合槽口）
    function evalWheel(x, y) {
      const dx = x - wheelX, dy = y - wheelY;
      if (Math.abs(dx) > wheelHalf || Math.abs(dy) > wheelRadius) return null;
      const r = Math.sqrt(Math.max(0, wheelRadius ** 2 - dy * dy));
      const isRim = Math.abs(dx) > 2.52;
      const ang = Math.atan2(dy, r);
      const rib = isRim ? 0 : 0.38 * Math.tanh(2.5 * Math.cos(ang * 20));
      const edgeDrop = 0.36 * sstep(wheelHalf - .38, wheelHalf, Math.abs(dx));
      return { z: 14.8 + 0.16 * dy + r - edgeDrop + rib, isRim, dy, r, ang, dx, rib };
    }

    const rayPoint = (sx, sy, z) => [sx + offX * z, sy / cosP + z * (sinP / cosP)];

    // 统一写实四向室内柔光（与键盘和桌垫同源）
    const toLocal = (wx, wy, wz) => {
      const lx = wx * cosA + wy * sinA, ly = -wx * sinA + wy * cosA;
      const len = Math.hypot(lx, ly, wz) || 1;
      return [lx / len, ly / len, wz / len];
    };
    const Lwin  = toLocal(-0.74, -0.22, 0.64); // 左窗天光
    const Ltop  = toLocal(-0.08,  0.10, 0.99); // 室内顶部柔光
    const Lfill = toLocal( 0.78,  0.20, 0.56); // 右侧墙/桌面微弱反弹光
    const Lscr  = toLocal(-0.32, -0.74, 0.59); // 屏幕漫射光
    const Lfire = toLocal( 0.34, -0.80, 0.49); // 右上爆燃火光
    const Vlen = Math.hypot(-offX, sinP, cosP);
    const Vdir = [-offX / Vlen, sinP / Vlen, cosP / Vlen];

    const ggx = (N, Lvec, rough) => {
      const ndl = Math.max(0, N[0] * Lvec[0] + N[1] * Lvec[1] + N[2] * Lvec[2]);
      if (ndl <= 0) return [0, 0];
      let hx = Lvec[0] + Vdir[0], hy = Lvec[1] + Vdir[1], hz = Lvec[2] + Vdir[2];
      const hl = Math.hypot(hx, hy, hz) || 1;
      hx /= hl; hy /= hl; hz /= hl;
      const ndh = Math.max(0, N[0] * hx + N[1] * hy + N[2] * hz);
      const a = rough * rough, a2 = a * a;
      const d = ndh * ndh * (a2 - 1) + 1;
      return [ndl, (a2 / (Math.PI * d * d + 1e-5)) * ndl];
    };

    const stepZ = 0.72;
    for (let py = 0, idx = 0; py < H2; py++) {
      const sy = (py - H2 * 0.54) / (pxPerMm * SS);
      for (let px = 0; px < W2; px++, idx += 4) {
        const sx = (px - W2 * 0.50) / (pxPerMm * SS);

        let hit = null, zPrev = 39.5;
        for (let z = 39.0; z >= 0; z -= stepZ) {
          const [x, y] = rayPoint(sx, sy, z);
          const sh = evalShell(x, y);
          if (!sh) { zPrev = z; continue; }

          const wh = evalWheel(x, y);
          if (wh && wh.z > sh.zTop && z <= wh.z) {
            let lo = z, hi = zPrev;
            for (let it = 0; it < 6; it++) {
              const midZ = (lo + hi) * 0.5;
              const [mx, my] = rayPoint(sx, sy, midZ);
              const mw = evalWheel(mx, my);
              if (mw && midZ <= mw.z) lo = midZ; else hi = midZ;
            }
            const [fx, fy] = rayPoint(sx, sy, lo);
            const fw = evalWheel(fx, fy);
            hit = { x: fx, y: fy, z: lo, kind: fw.isRim ? 'rim' : 'wheel', sh, wh: fw };
            break;
          }
          if (z <= sh.zTop && z >= sh.zBot) {
            let lo = z, hi = zPrev;
            for (let it = 0; it < 6; it++) {
              const midZ = (lo + hi) * 0.5;
              const [mx, my] = rayPoint(sx, sy, midZ);
              const ms = evalShell(mx, my);
              if (ms && midZ <= ms.zTop && midZ >= ms.zBot) lo = midZ; else hi = midZ;
            }
            const [fx, fy] = rayPoint(sx, sy, lo);
            const fs = evalShell(fx, fy) || sh;
            hit = { x: fx, y: fy, z: lo, kind: 'shell', sh: fs };
            break;
          }
          zPrev = z;
        }
        if (!hit) continue;

        const { x, y, z, kind, sh, wh } = hit;

        // 连续解析梯度法线
        const eps = 0.24;
        let nx = 0, ny = 0, nz = 1;
        if (kind === 'wheel' || kind === 'rim') {
          const cosRib = Math.cos(wh.ang * 20);
          const sech2 = 1 / Math.cosh(2.5 * cosRib) ** 2;
          const ribSlope = kind === 'rim' ? 0 : -0.34 * 2.5 * sech2 * Math.sin(wh.ang * 20);
          nx = wh.dx * 0.14;
          ny = wh.dy / wheelRadius + ribSlope - 0.16;
          nz = Math.max(0.24, wh.r / wheelRadius);
        } else {
          const sR = evalShell(x + eps, y), sL = evalShell(x - eps, y);
          const sD = evalShell(x, y + eps), sU = evalShell(x, y - eps);
          if (sR && sL && sD && sU) {
            nx = (sL.zTop - sR.zTop) / (2 * eps);
            ny = (sU.zTop - sD.zTop) / (2 * eps);
            nz = 1.0;
          } else {
            nx = sh.u * 1.25;
            ny = sh.v * 0.62;
            nz = 0.38;
          }
        }
        const nL = Math.hypot(nx, ny, nz) || 1;
        nx /= nL; ny /= nL; nz /= nL;

        // 真实精细哑光 PBT / 类肤涂层的微粒肌理：无大块斑驳，无竖纹，仅细腻连续磨砂微粒
        const sideMatte = sstep(0.76, 0.92, Math.abs(sh.u)) * sstep(-0.34, -0.14, sh.v) * sstep(0.62, 0.42, sh.v);
        const fingerZone = (Math.exp(-(((sh.u + 0.42) / 0.25) ** 2)) + Math.exp(-(((sh.u - 0.42) / 0.25) ** 2)))
          * Math.exp(-(((sh.v + 0.55) / 0.30) ** 2));
        const microF1 = sampleFog(x * 1.6 + 23, y * 1.6 + 61) - 0.5;
        const microF2 = sampleFog(x * 3.8 + 89, y * 3.8 + 17) - 0.5;
        const pAmp = kind === 'shell' ? (0.036 + 0.022 * sideMatte) : 0.012;

        let pnx = nx + (microF1 * 0.45 + microF2 * 0.55) * pAmp;
        let pny = ny - (microF1 * 0.55 - microF2 * 0.45) * pAmp;
        let pnz = nz;
        const pL = Math.hypot(pnx, pny, pnz) || 1;
        const N = [pnx / pL, pny / pL, pnz / pL];

        const ndv = Math.max(0.06, N[0] * Vdir[0] + N[1] * Vdir[1] + N[2] * Vdir[2]);
        const fresnel = 0.024 + 0.16 * Math.pow(1 - ndv, 3.2);

        // 材质属性：深炭灰磨砂 PBT 顶壳 + 按键区微提亮分件层次 + 清晰钛银滚轮环与深槽反差
        const isFrontBtn = sh.v < -0.28 ? sstep(-0.26, -0.34, sh.v) : 0;
        let albedo = 0.226 - 0.042 * sideMatte + 0.016 * isFrontBtn + 0.012 * fingerZone + 0.036 * sh.splitLip;
        let rough  = 0.56 + 0.16 * sideMatte - 0.05 * isFrontBtn - 0.05 * fingerZone;
        let specWeight = 0.095 - 0.032 * sideMatte + 0.018 * fingerZone + 0.025 * sh.splitLip;

        if (kind === 'rim') {
          albedo = 0.36; rough = 0.32; specWeight = 0.30; // 克制精致的深钛金属细环，不抢胎面主体
        } else if (kind === 'wheel') {
          albedo = 0.115 + 0.055 * Math.max(0, wh.rib / 0.38); rough = 0.50; specWeight = 0.15;
        } else if (sh.dpiZone === 1) {
          albedo = 0.232; rough = 0.48; specWeight = 0.12;
        } else if (sh.dpiZone === 2) {
          albedo = 0.075; rough = 0.78; specWeight = 0.02;
        } else if (sh.grooveType === 1) {
          albedo = 0.024; rough = 0.86; specWeight = 0.01;
        } else if (sh.grooveType === 3) {
          albedo = 0.242; rough = 0.48; specWeight = 0.12; // 滚轮槽口细腻倒角
        } else if (sh.grooveType === 2) {
          albedo = 0.028; rough = 0.82; specWeight = 0.015;
        } else if (sh.splitSeam > 0.08) {
          albedo *= (1 - 0.82 * sh.splitSeam);
        }

        // 3D 环境光遮蔽（底部贴垫深接缝 + 滚轮井深影）
        const edgeRatio = (z - sh.zBot) / Math.max(1.5, sh.zTop - sh.zBot);
        const baseAO = 0.30 + 0.70 * sstep(0.0, 0.26, edgeRatio) * sstep(0.0, 5.5, z);
        // 仅凹槽内壁受遮蔽。轮胎露出机壳，不继承下方槽底的暗影。
        const wellAO = kind === 'shell' && sh.grooveType === 1 ? .38 : 1;
        const ao = baseAO * wellAO;

        const [dWin,  sWin]  = ggx(N, Lwin, rough);
        const [dTop,  sTop]  = ggx(N, Ltop, rough + 0.08);
        const [dFill, sFill] = ggx(N, Lfill, rough + 0.10);
        const [dScr,  sScr]  = ggx(N, Lscr, rough);
        const [dFire, sFire] = ggx(N, Lfire, rough);

        // 精细哑光颗粒散射（亚像素微细起伏，真实拍照质感）
        const fineGrain = microF2 * (0.006 + 0.0025 * sideMatte) + (rng() - 0.5) * 0.0032;
        const hemi = 0.26 * (0.55 + 0.45 * N[2]);
        const diffWin  = albedo * 0.82 * dWin;
        const diffTop  = albedo * 0.46 * dTop;
        const diffFill = albedo * 0.30 * dFill;
        const rimEdge  = fresnel * (0.16 * Math.max(0, 0.74 * N[0] + 0.36 * N[2]) + 0.22 * Math.max(0, -0.70 * N[0] + 0.40 * N[2]));
        const specTerm = specWeight * (0.82 * sWin + 0.48 * sTop + 0.24 * sFill) + rimEdge;
        const lum = ao * (albedo * hemi + diffWin + diffTop + diffFill + specTerm) + fineGrain;

        const warmBias = ao * diffFill * 12;
        const coolMetal = kind === 'rim' ? 6 : 0;
        const r = clamp(lum * 224 + warmBias * 1.15 - coolMetal * 0.3, 0, 255);
        const g = clamp(lum * 231 + warmBias * 0.75 + coolMetal * 0.2, 0, 255);
        const b = clamp(lum * 244 + 1.5 + coolMetal, 0, 255);

        const rimDist = 1 - sh.u * sh.u;
        const alpha = clamp(sstep(0.0, 0.032, rimDist) * sstep(0.0, 1.2, sh.zTop - sh.zBot), 0, 1);

        bImg.data[idx]     = r;
        bImg.data[idx + 1] = g;
        bImg.data[idx + 2] = b;
        bImg.data[idx + 3] = Math.round(alpha * 255);

        const scrE = ao * (albedo * 0.46 * dScr + specWeight * 0.68 * sScr);
        sImg.data[idx]     = clamp(scrE * 170, 0, 255);
        sImg.data[idx + 1] = clamp(scrE * 200, 0, 255);
        sImg.data[idx + 2] = clamp(scrE * 238, 0, 255);
        sImg.data[idx + 3] = Math.round(alpha * 255);

        const fireE = ao * (albedo * 1.15 * dFire + specWeight * 1.48 * sFire);
        fImg.data[idx]     = clamp(fireE * 255, 0, 255);
        fImg.data[idx + 1] = clamp(fireE * 136, 0, 255);
        fImg.data[idx + 2] = clamp(fireE * 48, 0, 255);
        fImg.data[idx + 3] = Math.round(alpha * 255);
      }
    }

    baseCtx.putImageData(bImg, 0, 0);
    scrCtx.putImageData(sImg, 0, 0);
    fireCtx.putImageData(fImg, 0, 0);
    mouseScreenPlate = scrCv;
    mouseFirePlate = fireCv;

    ctx.save();
    ctx.translate(MOUSE.cx, MOUSE.cy);
    ctx.rotate(MOUSE.angle);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(baseCv, -MOUSE.w / 2, -MOUSE.h / 2, MOUSE.w, MOUSE.h);
    ctx.restore();
  }

  function paintHousing(ctx) {
    const { x, y, w, h } = panel, bottom = y + h;
    const brushedPat = metalPattern(ctx, true);
    const beadPat = metalPattern(ctx, false);

    // 1) 真实人体工学金属支架：柔化投向右后方的自然阴影 + 连续拉丝阳极立柱 + 穿线硅胶护套孔 + CNC 薄底座
    const neck = [[934, bottom + 14], [976, bottom + 14], [984, 774], [926, 774]];
    const base = [[906, 756], [1004, 756], [1122, 792], [1106, 804], [804, 804], [788, 792]];
    // 支架右后侧柔和半影（模糊过渡，告别生硬三角黑块）
    ctx.save();
    ctx.filter = 'blur(5.5px)';
    poly(ctx, [[972, bottom + 14], [992, bottom + 14], [1004, 775], [980, 775]], 'rgba(10,12,15,0.42)');
    ctx.restore();

    poly(ctx, neck, ramp(ctx, 926, 0, 984, 0, [[0,'#636972'],[.24,'#464b53'],[.62,'#2d3137'],[1,'#1c1e23']]));
    ctx.save(); ctx.clip();
    ctx.fillStyle = brushedPat; ctx.fillRect(924, bottom + 12, 62, 774 - bottom);
    ctx.fillStyle = ramp(ctx, 0, bottom + 14, 0, bottom + 54, [[0,'rgba(4,5,7,0.88)'],[1,'rgba(4,5,7,0)']]);
    ctx.fillRect(924, bottom + 12, 62, 54);
    ctx.fillStyle = ramp(ctx, 0, 766, 0, 776, [[0,'rgba(5,6,9,0)'],[1,'rgba(5,6,9,0.62)']]);
    ctx.fillRect(924, 766, 62, 10);
    ctx.restore();
    ctx.strokeStyle = 'rgba(202,216,232,0.28)'; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(934.2, bottom + 14); ctx.lineTo(926.4, 773.5); ctx.stroke();

    // 支架中央理线孔 + 哑光橡胶穿线护圈 + 隐约内部线束
    ctx.save();
    rounded(ctx, 947, bottom + 36, 16, 26, 8, '#14161a');
    ctx.clip();
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(952, bottom + 34); ctx.bezierCurveTo(951.5, bottom + 44, 952, bottom + 54, 952.5, bottom + 64);
    ctx.strokeStyle = '#0f1115'; ctx.lineWidth = 3.8; ctx.stroke();
    ctx.strokeStyle = 'rgba(168,184,204,0.20)'; ctx.lineWidth = .6; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(958, bottom + 34); ctx.bezierCurveTo(958.5, bottom + 44, 958, bottom + 54, 957.5, bottom + 64);
    ctx.strokeStyle = '#171a1f'; ctx.lineWidth = 3.0; ctx.stroke();
    ctx.strokeStyle = 'rgba(176,192,212,0.22)'; ctx.lineWidth = .5; ctx.stroke();
    ctx.fillStyle = 'rgba(4,5,7,0.74)'; ctx.fillRect(947, bottom + 36, 16, 5);
    ctx.restore();
    ctx.beginPath(); ctx.roundRect(947, bottom + 36, 16, 26, 8);
    ctx.strokeStyle = 'rgba(200,210,224,0.20)'; ctx.lineWidth = .85; ctx.stroke();

    // 金属薄底座：连续拉丝纹理 + 接触暗影 + 倒角高光棱
    poly(ctx, [[788,792],[804,804],[1106,804],[1122,792],[1122,798],[1106,810],[804,810],[788,798]],
      ramp(ctx, 788, 792, 1122, 810, [[0,'#2e3239'],[.45,'#191c22'],[1,'#0d0f13']]));
    poly(ctx, base, ramp(ctx, 788, 756, 1122, 804, [[0,'#50555e'],[.38,'#383c44'],[.76,'#24272d'],[1,'#181a1f']]));
    ctx.save(); ctx.clip();
    ctx.fillStyle = brushedPat; ctx.fillRect(788, 754, 336, 54);
    contact(ctx, 955, 773, 46, 8, 0.72);
    ctx.restore();
    ctx.strokeStyle = ramp(ctx, 788, 792, 1122, 792, [[0,'rgba(220,232,244,0.48)'],[.45,'rgba(170,182,196,0.24)'],[1,'rgba(72,78,86,0.22)']]);
    ctx.lineWidth = .95;
    ctx.beginPath(); ctx.moveTo(789, 792); ctx.lineTo(804, 803.5); ctx.lineTo(1106, 803.5); ctx.lineTo(1121, 792); ctx.stroke();

    // 2) 真实三维阳极金属 + 贴合抗眩玻璃显示器机身（无扁平矢量描边、无粗糙线条噪点）
    // 2a) 后退三维金属背壳边缘（圆角顺滑吻合，呈现真实机身厚度与透视后缩）
    rounded(ctx, x - 5.0, y - 9.2, w + 15.2, h + 26.2, 4.4,
      ramp(ctx, x - 5, y - 9, x + w + 10, bottom + 17, [[0,'#30353e'],[.45,'#1e2127'],[1,'#111317']]));
    ctx.save();
    ctx.strokeStyle = 'rgba(148,162,178,0.16)'; ctx.lineWidth = 0.75;
    ctx.beginPath(); ctx.roundRect(x - 4.7, y - 8.9, w + 14.6, h + 25.6, 4.2); ctx.stroke();
    ctx.restore();

    // 2b) 主 CNC 阳极氧化钛灰铝合金框体（左/上迎光厚实立体渐变，右/下自然收深）
    rounded(ctx, x - 7.0, y - 7.0, w + 14.0, h + 25.2, 3.6, '#0a0c0f');
    rounded(ctx, x - 6.4, y - 6.4, w + 12.8, h + 24.0, 3.2,
      ramp(ctx, x - 6.4, y - 6.4, x + w + 6.4, bottom + 17.6, [[0,'#3c424c'],[.32,'#262a32'],[.74,'#181b21'],[1,'#14161b']]));

    // 细腻连续微颗粒阳极铝表面（仅在边框金属区域，与下巴金属连续拉丝自然衔接）
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x - 6.4, y - 6.4, w + 12.8, h + 9.0, 3.2);
    ctx.rect(x - 2.0, y - 2.0, w + 4.0, h + 4.0);
    ctx.clip('evenodd');
    // 实体斜角面：左、顶迎窗受光斜坡 + 右暗收面
    poly(ctx, [[x - 6.4, y - 6.4], [x - 2.0, y - 2.0], [x - 2.0, bottom + 2.6], [x - 6.4, bottom + 2.6]],
      ramp(ctx, x - 6.4, y, x - 2.0, y, [[0,'#4f5763'],[.42,'#383e47'],[1,'#202329']]));
    poly(ctx, [[x - 6.4, y - 6.4], [x + w + 6.4, y - 6.4], [x + w + 2.0, y - 2.0], [x - 2.0, y - 2.0]],
      ramp(ctx, x, y - 6.4, x + w, y - 2.0, [[0,'#464e59'],[.38,'#2c3139'],[.82,'#1e2127'],[1,'#181b20']]));
    ctx.fillStyle = beadPat;
    ctx.fillRect(x - 6.4, y - 6.4, w + 12.8, h + 9.0);
    // 左外缘 & 顶外缘柔和 CNC 倒角反光（右侧/底侧自然融入暗影，绝无全周卡通描边线）
    ctx.fillStyle = ramp(ctx, x - 6.4, y - 6.4, x - 6.4, bottom + 14, [
      [0,'rgba(216,228,242,0.52)'],[.55,'rgba(176,190,208,0.34)'],[1,'rgba(110,120,136,0.14)']
    ]);
    ctx.fillRect(x - 6.4, y - 4.0, 1.15, h + 20);
    ctx.fillStyle = ramp(ctx, x - 6.4, y - 6.4, x + w + 6.4, y - 6.4, [
      [0,'rgba(210,224,240,0.44)'],[.42,'rgba(148,162,178,0.20)'],[.85,'rgba(80,88,100,0.06)'],[1,'rgba(40,44,52,0)']
    ]);
    ctx.fillRect(x - 4.0, y - 6.4, w + 8.0, 1.05);
    ctx.restore();

    // 下巴铝合金横条：细腻连续横向拉丝 + 上缘迎光倒角 + 底沿内卷阴影
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x - 6.4, bottom + 2.2, w + 12.8, 15.6, [0, 0, 3.2, 3.2]);
    ctx.clip();
    ctx.fillStyle = ramp(ctx, x, bottom + 2.2, x + w, bottom + 17.8, [[0,'#3b414b'],[.35,'#2b3038'],[.74,'#1e2127'],[1,'#16191e']]);
    ctx.fillRect(x - 6.4, bottom + 2.2, w + 12.8, 15.6);
    ctx.fillStyle = brushedPat;
    ctx.fillRect(x - 6.4, bottom + 2.2, w + 12.8, 15.6);
    ctx.fillStyle = ramp(ctx, 0, bottom + 2.2, 0, bottom + 17.8, [
      [0,'rgba(202,218,236,0.16)'],[.16,'rgba(202,218,236,0.02)'],[.76,'rgba(0,0,0,0)'],[1,'rgba(4,5,7,0.58)']
    ]);
    ctx.fillRect(x - 6.4, bottom + 2.2, w + 12.8, 15.6);
    ctx.restore();

    // 2c) 玻璃与中框之间的物理胶条暗槽 + Flush 光学玻璃 BM 黑框
    rounded(ctx, x - 2.9, y - 2.9, w + 5.8, h + 5.2, 1.6, '#040507');
    rounded(ctx, x - 2.1, y - 2.1, w + 4.2, h + 4.2, 1.2, '#090b0f');
    // 玻璃内缘左/上极细微窗光倒角反光
    ctx.save();
    ctx.strokeStyle = ramp(ctx, x - 2.0, y - 2.0, x + w * 0.55, y + h * 0.55, [
      [0,'rgba(176,196,220,0.18)'],[.45,'rgba(130,148,172,0.06)'],[1,'rgba(80,90,105,0)']
    ]);
    ctx.lineWidth = 0.75;
    ctx.beginPath(); ctx.roundRect(x - 1.8, y - 1.8, w + 3.6, h + 3.6, 1.0); ctx.stroke();
    ctx.restore();

    // 下巴与玻璃交界物理 1.0px 暗缝 + 上唇金属微高光
    ctx.fillStyle = 'rgba(3,4,6,0.92)';
    ctx.fillRect(x - 3, bottom + 2.0, w + 6, 1.0);
    ctx.fillStyle = ramp(ctx, x, bottom + 3, x + w, bottom + 3, [
      [0,'rgba(216,228,244,0.28)'],[.45,'rgba(186,204,228,0.18)'],[1,'rgba(110,122,138,0.06)']
    ]);
    ctx.fillRect(x - 2, bottom + 3.0, w + 4, 0.85);

    // 下巴中央低对比度阳极暗刻标志条 + 右下微凹电源指示槽 + 底沿 OSD 物理按键微凸起
    ctx.fillStyle = 'rgba(186,198,214,0.12)';
    ctx.fillRect(x + w * .488, bottom + 9.8, w * .024, 1.1);
    rounded(ctx, x + w - 17.5, bottom + 8.2, 6, 2.8, 1, '#0b0d11');
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = '#121419';
      ctx.fillRect(x + w - 58 + i * 11, bottom + 17.6, 5.5, 1.2);
    }
  }

  function paintMonitorPower(ctx) {
    const [x, y] = G.Location.powerExit, dy = y - DESK_Y, radius = 2.1;
    // [相对出线口的横向偏移, 相对桌背的画面纵坐标, 至桌面的投影高度]。
    // 一条绳芯贯穿墙桌交界：从护套垂落，贴桌后留少量余量，再抬到显示器背面。
    const curves = [
      [[0, dy, 12 - dy], [0, dy + 28, 12 - dy - 28], [8, -48, 65], [3, -17, 37]],
      [[3, -17, 37], [.5, -1.5, 23], [-8, 9, 6], [-34, 6, radius]],
      // 桌面段：贴着桌后沿一路向左（略带自然松弛的起伏），从底座后方穿过
      [[-34, 6, radius], [-130, 3, radius], [-300, 7, radius], [-470, 4, radius]],
      // 收向立柱：越过底座后沿，在立柱右肩处抬起
      [[-470, 4, radius], [-540, 3, radius], [-590, 2, radius], [-618, -6, 8]],
      // 沿立柱右侧向上，钻到立柱与机身背后（被 paintHousing 画出的立柱遮住）
      [[-618, -6, 8], [-630, -14, 16], [-640, -28, 30], [-650, -44, 46]],
      [[-650, -44, 46], [-656, -52, 56], [-660, -58, 62],
        [955 - x, 700 - DESK_Y, 66]],
    ];
    const samples = [], steps = 24;
    for (const [n, [a, b, c, d]] of curves.entries()) {
      for (let i = n ? 1 : 0; i <= steps; i++) {
        const t = i / steps, s = 1 - t;
        const p = k => s ** 3 * a[k] + 3 * s * s * t * b[k] + 3 * s * t * t * c[k] + t ** 3 * d[k];
        samples.push([x + p(0), DESK_Y + p(1), p(2)]);
      }
    }
    const trace = (project, start = 0) => {
      ctx.beginPath();
      for (let i = start; i < samples.length; i++) {
        const p = project(samples[i], i);
        if (i === start) ctx.moveTo(...p); else ctx.lineTo(...p);
      }
    };
    const onWall = ([px, py, gap]) => {
      const depth = py + gap - DESK_Y;
      return [px + 1.7 + .24 * depth, py + .7 + .16 * depth];
    };
    const onDesk = ([px, py, gap]) => [px + 1 + .22 * gap, py + 1.05 * gap];
    const shadow = (top, bottom, blur, width, ink, project, start = 0) => {
      ctx.save(); ctx.beginPath(); ctx.rect(WORLD_X, top, WORLD_W, bottom - top); ctx.clip();
      ctx.filter = `blur(${blur}px)`;
      trace(project, start); ctx.lineWidth = width; ctx.strokeStyle = ink; ctx.stroke();
      ctx.restore();
    };
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    shadow(-72, DESK_Y, 2.9, 5.2, ramp(ctx, 0, y, 0, DESK_Y,
      [[0,'rgba(8,9,11,0.50)'],[.64,'rgba(8,9,11,0.38)'],[1,'rgba(8,9,11,0.24)']]), onWall, 1);
    shadow(DESK_Y, DESK_END, 2.6, 5.1, ramp(ctx, x - 690, 0, x + 10, 0,
      [[0,'rgba(10,8,8,0)'],[.22,'rgba(10,8,8,0.29)'],[.72,'rgba(10,8,8,0.53)'],[1,'rgba(10,8,8,0.16)']]), onDesk, steps + 4);
    shadow(DESK_Y, DESK_END, .72, 3.4, ramp(ctx, x - 640, 0, x - 5, 0,
      [[0,'rgba(8,7,8,0)'],[.24,'rgba(8,7,8,0.63)'],[.79,'rgba(8,7,8,0.64)'],[1,'rgba(8,7,8,0)']]), onDesk, steps + 7);

    // 较 USB 更粗的哑光电源护套；亮面用曲线法线偏移，转弯时不会跳到背光侧。
    ctx.lineCap = 'butt';
    trace(p => p); ctx.lineWidth = radius * 2; ctx.strokeStyle = '#111215'; ctx.stroke();
    const towardWindow = (offset) => ([px, py], i) => {
      const a = samples[Math.max(0, i - 1)], b = samples[Math.min(samples.length - 1, i + 1)];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const nx = (b[1] - a[1]) / len, ny = (a[0] - b[0]) / len;
      const lit = (-.82 * nx - .57 * ny) * offset;
      return [px + nx * lit, py + ny * lit];
    };
    trace(towardWindow(.54)); ctx.lineWidth = 2.45;
    ctx.strokeStyle = ramp(ctx, 0, y, 0, DESK_Y + 32, [[0,'#25272c'],[.39,'#30333a'],[.76,'#24262a'],[1,'#29292b']]); ctx.stroke();
    trace(towardWindow(1.18)); ctx.lineWidth = .70;
    ctx.strokeStyle = ramp(ctx, 0, y, 0, DESK_Y + 32, [[0,'rgba(184,191,204,0)'],[.31,'rgba(184,191,204,0.17)'],
      [.76,'rgba(184,191,204,0.11)'],[1,'rgba(189,167,149,0.28)']]); ctx.stroke();
    ctx.restore();
  }

  function paintKeyboardCable(ctx) {
    // 从 USB-C 护套平直出线，沿桌面留一点自然余量，再拐入显示器底座背后。
    const [x, y] = keyboardPoint(.54, KEYBOARD.back, 5.2);
    const curves = [
      [[0, -8.5], [0, -18.5], [6, -27.7], [24, -32.8]],
      [[24, -32.8], [42, -37.9], [62, -53], [57, -118]],
    ];
    const samples = [];
    for (const [n, [a, b, c, d]] of curves.entries()) {
      for (let i = n ? 1 : 0; i <= 32; i++) {
        const t = i / 32, r = 1 - t;
        const p = k => r ** 3 * a[k] + 3 * r * r * t * b[k] + 3 * r * t * t * c[k] + t ** 3 * d[k];
        const xy = p(0), surface = p(1) + 8;
        // 护套处线悬起，落到垫面后贴面；出垫边时随厚度平顺下降。
        const mat = 1.2 * sstep(MAT_BACK - 5, MAT_BACK + 2, y + surface);
        const lift = 1.55 + mat + 6 * (1 - sstep(0, .88, n + t));
        samples.push([xy, surface - lift, surface - mat]);
      }
    }
    const lead = (shadow = false, dx = 0, dy = 0) => {
      ctx.beginPath();
      for (let i = 0; i < samples.length; i++) {
        const [px, py, surface] = samples[i], Y = (shadow ? surface : py) + dy;
        if (i === 0) ctx.moveTo(px + dx, Y); else ctx.lineTo(px + dx, Y);
      }
    };
    ctx.save();
    ctx.beginPath(); ctx.rect(WORLD_X, DESK_Y, WORLD_W, DESK_END - DESK_Y); ctx.clip();
    ctx.translate(x, y); ctx.lineCap = ctx.lineJoin = 'round';
    ctx.save(); ctx.filter = 'blur(1.3px)';
    lead(true, 1.2, .6);
    ctx.strokeStyle = ramp(ctx, 0, -48, 0, -22, [[0, 'rgba(7,6,8,0.55)'], [1, 'rgba(7,6,8,0)']]);
    ctx.lineWidth = 3.5; ctx.stroke();
    ctx.restore();
    lead(); ctx.strokeStyle = '#18191d'; ctx.lineWidth = 2.9; ctx.stroke();
    lead(false, -.48, -.38); ctx.strokeStyle = 'rgba(171,175,185,0.24)'; ctx.lineWidth = .75; ctx.stroke();
    // 插头末端稍微压进机壳轮廓，后绘制的壳体遮住插入部分。
    rounded(ctx, -2.15, -10, 4.3, 4.0, 1.2, '#25272c');
    rounded(ctx, -4.6, -8.1, 9.2, 8.4, 1.35,
      ramp(ctx, -4.6, -7, 4.6, -2, [[0, '#45474c'], [.4, '#2b2d32'], [1, '#181a1f']]));
    ctx.restore();
  }

  function paintGear(ctx) {
    ctx.save();
    ctx.translate(-WORLD_X, 72);
    // 先画底座的接触影，线材在底座与屏幕实体之前合成。
    contact(ctx, 980, 796, 260, 44, .64);
    contact(ctx, 955, 802, 165, 9, .94);

    // 全幅实色沉稳微纤维桌垫：与键盘共用同一微透视消失点，自然平展不呈夸张梯形
    const matPts = [[516, MAT_BACK], [1414, MAT_BACK], [1434, 1022], [496, 1022]];
    ctx.save();
    ctx.shadowColor = 'rgba(6,5,7,0.65)'; ctx.shadowBlur = 4; ctx.shadowOffsetX = 3; ctx.shadowOffsetY = 3.5;
    poly(ctx, matPts, '#16181c');
    ctx.shadowColor = 'transparent'; ctx.shadowBlur = ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
    pathPoly(ctx, matPts); ctx.clip();
    ctx.fillStyle = ramp(ctx, 496, 834, 1434, 1022, [[0,'#22252b'],[.48,'#1b1e23'],[1,'#15171b']]);
    ctx.fillRect(490, 830, 956, 200);
    const weave = G.rng(441);
    for (let i = 0; i < 17000; i++) {
      const wx = 496 + weave() * 940, wy = 834 + weave() * 188;
      ctx.fillStyle = i % 3 ? 'rgba(190,196,204,0.04)' : 'rgba(4,5,7,0.14)';
      ctx.fillRect(wx, wy, 1.4, .85);
    }
    ctx.restore();
    ctx.save();
    pathPoly(ctx, matPts);
    ctx.strokeStyle = '#21242a'; ctx.lineWidth = 2.0; ctx.stroke();
    ctx.restore();

    contact(ctx, 878, 976, 336, 24, .58);
    contact(ctx, 878, 984, 308, 9, .82);
    paintMonitorPower(ctx);
    paintKeyboardCable(ctx);
    paintKeyboard(ctx);
    paintMouse(ctx);

    paintHousing(ctx);
    ctx.restore();
  }

  const fractures = [
    [[752, 112], [734, 130], [686, 155], [647, 191], [607, 196], [581, 215], [495, 233], [422, 281], [352, 292], [246, 349]],
    [[686, 155], [661, 145], [637, 109], [605, 94], [579, 59], [548, 45]],
    [[607, 196], [594, 173], [559, 150], [527, 147]],
    [[495, 233], [468, 223], [441, 183], [340, 150], [300, 153]],
    [[352, 292], [339, 323], [281, 377], [242, 387]],
    [[752, 112], [744, 153], [765, 191], [754, 230], [764, 286], [746, 354], [773, 400], [766, 475], [784, 513]],
    [[754, 230], [731, 249], [702, 257], [674, 291], [613, 302], [561, 386], [520, 403]],
    [[746, 354], [714, 379], [678, 416], [634, 424], [609, 470]],
    [[752, 112], [781, 94], [817, 92], [849, 66], [877, 55], [907, 21]],
    [[765, 191], [797, 177], [835, 184], [854, 175], [873, 176], [909, 154]],
    [[752, 112], [755, 78], [776, 53], [782, 0]],
    [[781, 94], [791, 121], [779, 153], [765, 191]],
  ];

  // 屏幕玻璃与受损层：熄屏面板本体（不再画任何会被误读成「屏幕后面有光源」的大片柔光）
  function paintGlass() {
    const { w, h } = panel;
    glassPlate = makeCanvas(w, h);
    const g = glassPlate.getContext('2d', { alpha: false });
    g.fillStyle = ramp(g, 20, 40, 790, 476, [[0,'#171b20'],[.42,'#101317'],[.78,'#0c0e12'],[1,'#100f12']]);
    g.fillRect(0, 0, w, h);
    // 只保留一道极淡、极窄的斜向玻璃反光（漫反射的窗光，不是发光体）
    g.save();
    g.filter = 'blur(22px)';
    g.fillStyle = 'rgba(150,168,186,0.045)';
    g.beginPath();
    g.moveTo(0, 0); g.lineTo(210, 0); g.lineTo(60, h); g.lineTo(0, h); g.closePath();
    g.fill();
    g.restore();

    // 焦炭破口 + LCD 热损伤晕环
    scarPlate = makeCanvas(w, h);
    const scar = scarPlate.getContext('2d');
    const charTile = makeCanvas(380, 215), cc = charTile.getContext('2d');
    const burn = cc.createImageData(380, 215);
    for (let y = 0, i = 0; y < 215; y++) for (let x = 0; x < 380; x++, i += 4) {
      const u = x * w / 380, v = y * h / 215;
      const fold = sampleFog(x * .083 + 77, y * .069 + 12);
      const speck = sampleFog(x * .52 + 32, y * .48 + 80);
      const lobe = 1 - Math.hypot((u - 758 - (112 - v) * .42) / 218, (v - 98) / 188);
      const dark = sstep(.08, .72, lobe + .34 * (fold - .5) + .12 * (speck - .5));
      const halo = sstep(.04, .28, lobe) * (1 - sstep(.34, .68, lobe));
      const crust = sstep(.24, .68, lobe) * Math.max(0, speck - .46);
      burn.data[i]     = clamp(10 + 70 * crust + 28 * halo + 10 * fold, 0, 255);
      burn.data[i + 1] = clamp(7 + 34 * crust + 12 * halo + 6 * fold, 0, 255);
      burn.data[i + 2] = clamp(7 + 12 * crust + 10 * halo + 5 * fold, 0, 255);
      burn.data[i + 3] = Math.round(244 * dark);
    }
    cc.putImageData(burn, 0, 0);
    scar.drawImage(charTile, 0, 0, w, h);

    // 独立发光裂纹与熔蚀脉冲层 (emberCrackPlate)
    emberCrackPlate = makeCanvas(w, h);
    const ec = emberCrackPlate.getContext('2d');
    const buildJagged = (pts, fleck) => {
      const out = [pts[0]];
      for (let p = 1; p < pts.length; p++) {
        const [x0, y0] = pts[p - 1], [x1, y1] = pts[p];
        const steps = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 11));
        for (let j = 1; j < steps; j++) {
          out.push([lerp(x0, x1, j / steps) + (fleck() - .5) * 4.2, lerp(y0, y1, j / steps) + (fleck() - .5) * 4.8]);
        }
        out.push([x1, y1]);
      }
      return out;
    };
    const strokePts = (ctx, pts, ox = 0, oy = 0) => {
      ctx.beginPath(); ctx.moveTo(pts[0][0] + ox, pts[0][1] + oy);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0] + ox, pts[i][1] + oy);
      ctx.stroke();
    };

    for (const [i, path] of fractures.entries()) {
      const pts = buildJagged(path, G.rng(823 + i));
      scar.lineWidth = i % 3 === 0 ? 1.5 : .95;
      scar.strokeStyle = 'rgba(4,4,6,0.72)';
      strokePts(scar, pts);

      // 独立全反射橙金火光刃（正确位移坐标点重建路径）
      ec.lineWidth = i % 3 === 0 ? 1.35 : .85;
      ec.strokeStyle = ramp(ec, 752, 112, path.at(-1)[0], path.at(-1)[1], [
        [0, 'rgba(255,226,164,0.92)'],
        [.22, 'rgba(255,140,42,0.68)'],
        [.58, 'rgba(220,76,22,0.22)'],
        [1, 'rgba(180,60,20,0)'],
      ]);
      strokePts(ec, pts, .6, -.7);
    }

    // 破口熔融焦红余烬圈（温和，避免变成紫橙球遮住火舌细节）
    const emberGrad = ec.createRadialGradient(754, 112, 10, 754, 112, 74);
    emberGrad.addColorStop(0, 'rgba(255,216,130,0.52)');
    emberGrad.addColorStop(.45, 'rgba(235,76,16,0.36)');
    emberGrad.addColorStop(.80, 'rgba(140,20,4,0.12)');
    emberGrad.addColorStop(1, 'rgba(90,8,0,0)');
    ec.fillStyle = emberGrad;
    ec.beginPath(); ec.ellipse(754, 112, 92, 52, -.12, 0, Math.PI * 2); ec.fill();

    const R = G.rng(7785);
    for (let i = 0; i < 640; i++) {
      const a = R() * 2 * Math.PI, r = (R() ** 1.5) * 124;
      const x = 755 + Math.cos(a) * r * 1.22, y = 110 + Math.sin(a) * r * .78;
      scar.fillStyle = i % 5 ? `rgba(6,5,6,${.22 + R() * .66})` : 'rgba(170,120,90,0.42)';
      scar.fillRect(x, y, .3 + R() * 2.1, .35 + R() * 2.6);
    }
  }

  // 统一桌面漫反射与半哑光倒影：严格以屏幕实时采样亮度驱动，只照亮屏幕前方的桌面与键鼠，绝不在显示器背后/底座后沿制造冷白假光源
  let curScreenLight = 0.12;
  function drawDeskReflections(t, M, damage, hot) {
    const sc = screenFrame(t, M);
    reflScreenCtx.drawImage(sc, 0, 0, 160, 90);
    reflLumCtx.drawImage(reflScreenBuf, 0, 0, 8, 4);
    const ld = reflLumCtx.getImageData(0, 0, 8, 4).data;
    let sumL = 0;
    for (let i = 0; i < ld.length; i += 4) sumL += (0.299 * ld[i] + 0.587 * ld[i + 1] + 0.114 * ld[i + 2]) / 255;
    const meanLum = sumL / 32; // 暗黑邮件时约 0.09~0.11，符合真实低照度屏幕物理发光
    const screenStrength = clamp((0.12 + 1.85 * meanLum) * (1 - 0.80 * damage), 0.02, 0.90);
    curScreenLight = screenStrength;

    // 1) 屏幕面光只投向屏幕前方桌面与键鼠区域（从底座前缘 DESK_Y+75 开始温和扩散，绝不打亮底座后方与墙桌交接线）
    c.save();
    c.beginPath(); c.rect(WORLD_X, DESK_Y + 48, WORLD_W, DESK_END - DESK_Y - 48); c.clip();
    c.globalCompositeOperation = 'screen';
    glow(c, panel.x + panel.w * .5, DESK_Y + 130, 740, 160, '182,202,226', .24 * screenStrength);
    c.restore();

    // 2) 半哑光胡桃木漆面上的屏幕像素级模糊垂直倒影 + 火焰倒影（仅在木面区域，桌垫不反镜影）
    const rxW = 240, rxH = 90;
    if (!fresnelMask._buf) {
      fresnelMask._buf = makeCanvas(rxW, rxH);
      fresnelMask._ctx = fresnelMask._buf.getContext('2d');
      fresnelMask._soft = makeCanvas(52, 28);
      fresnelMask._softCtx = fresnelMask._soft.getContext('2d');
    }
    const rbc = fresnelMask._ctx;
    rbc.clearRect(0, 0, rxW, rxH);
    rbc.globalCompositeOperation = 'source-over';
    rbc.globalAlpha = .34 * Math.max(0.18, screenStrength);
    if (rbc.globalAlpha > .005) {
      fresnelMask._softCtx.drawImage(reflScreenBuf, 0, 0, 52, 28);
      rbc.save();
      rbc.translate(0, rxH);
      rbc.scale(1, -1);
      rbc.drawImage(fresnelMask._soft, 44, 0, 152, rxH);
      rbc.restore();
    }
    if (hot.flux > .01) {
      reflFireCtx.clearRect(0, 0, 128, 128);
      reflFireCtx.drawImage(G.Fire.fireCanvas, 0, 0, 128, 128);
      rbc.globalAlpha = .52 * hot.flux;
      rbc.save();
      rbc.translate(0, rxH);
      rbc.scale(1, -1);
      rbc.drawImage(reflFireBuf, 108, 0, 128, rxH);
      rbc.restore();
    }
    rbc.globalCompositeOperation = 'destination-in';
    rbc.globalAlpha = 1;
    rbc.drawImage(fresnelMask, 0, 0, rxW, rxH);
    rbc.globalCompositeOperation = 'source-over';

    c.save();
    c.beginPath();
    c.rect(WORLD_X, DESK_Y, WORLD_W, DESK_END - DESK_Y);
    c.moveTo(516, MAT_BACK); c.lineTo(496, 1022); c.lineTo(1434, 1022); c.lineTo(1414, MAT_BACK); c.closePath();
    c.clip('evenodd');
    c.globalCompositeOperation = 'screen';
    c.imageSmoothingQuality = 'low';
    c.drawImage(fresnelMask._buf, panel.x - 240, DESK_Y, 1440, 220);
    c.restore();
  }

  // 屏幕光 + 火灾火光对桌垫、键帽、鼠标、支架底座的统一物理照明（无显示器背后假光晕）
  function paintScreenGearLight(damage, hot) {
    const s = curScreenLight;
    c.save();
    c.globalCompositeOperation = 'screen';
    // 1) 屏幕前倾面对桌垫中上部、键帽与鼠标正面的克制微光（按屏幕实时亮度缩放，不照亮底座后面）
    glow(c, 955, 862, 330, 82, '182,202,226', .22 * s);
    // 2) 火焰对桌面与鼠标的动态照明
    if (hot.flux > .005) {
      const f = hot.flux;
      glow(c, 1245, 835, 360, 145, '245,126,48', .26 * f);
      glow(c, 1020, 778, 145, 38, '248,136,56', .24 * f);
    }
    if (mouseScreenPlate && mouseFirePlate) {
      c.save();
      c.translate(MOUSE.cx, MOUSE.cy);
      c.rotate(MOUSE.angle);
      if (hot.flux > .005) {
        c.globalAlpha = clamp(hot.flux * 0.88);
        c.drawImage(mouseFirePlate, -MOUSE.w / 2, -MOUSE.h / 2, MOUSE.w, MOUSE.h);
      }
      c.globalAlpha = clamp(s * 0.65);
      c.drawImage(mouseScreenPlate, -MOUSE.w / 2, -MOUSE.h / 2, MOUSE.w, MOUSE.h);
      c.restore();
    }
    c.restore();
  }

  function drawMonitor(t, M, damage, hot, motion) {
    const { x, y, w, h } = panel;
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    if (damage < 1) c.drawImage(screenFrame(t, M), x, y, w, h);
    if (motion > .001) {
      c.globalAlpha = Math.max(damage, motion * .15);
      c.drawImage(glassPlate, x, y);
    }
    if (damage > 0) {
      c.globalAlpha = sstep(0, .52, damage);
      c.drawImage(scarPlate, x, y);
      c.globalAlpha = 1;
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = (.45 + .55 * hot.flux) * sstep(0, .35, damage);
      c.drawImage(emberCrackPlate, x, y);
      glow(c, hot.x, y + 76, 170, 146, '230,96,32', .30 * hot.flux);
      c.restore();
    }
    c.restore();
    if (damage < 1) {
      c.fillStyle = `rgba(150,170,181,${.26 * (1 - damage)})`;
      c.fillRect(x + w - 16, y + h + 9, 3, 1.5);
    }
  }

  function paintRoomLight(hot) {
    const { x, flux } = hot;
    if (flux < .002) return;
    c.save(); c.beginPath(); c.rect(WORLD_X, -72, WORLD_W, DESK_Y + 72); c.clip();
    c.globalCompositeOperation = 'screen';
    // 火焰主光对后墙的照射（强光集中在破口上方与右侧外墙）
    glow(c, x + 55, 118, 540, 440, '240,126,52', flux * .36);
    glow(c, 1595, 574, 260, 210, '205,98,38', flux * .07);
    c.restore();
    c.save(); c.beginPath(); c.rect(WORLD_X, DESK_Y, WORLD_W, DESK_END - DESK_Y); c.clip();
    c.globalCompositeOperation = 'screen';
    glow(c, x + 20, 796, 480, 118, '216,96,32', flux * .42);
    c.restore();
  }

  function paintHotEdges(hot) {
    const { x, flux } = hot;
    if (flux < .002) return;
    const p = panel, right = p.x + p.w;
    c.save(); c.globalAlpha = flux;
    // 烧穿顶框烟熏炭黑与熔融发红微边（严格限于屏幕右上局部灼烧处）
    c.fillStyle = 'rgba(8,7,8,0.86)';
    c.fillRect(1140, p.y - 7, 236, 8);
    c.fillStyle = ramp(c, x - 220, 0, x + 200, 0, [
      [0,'rgba(132,71,42,0)'],[.42,'rgba(220,92,28,0.56)'],[.68,'rgba(255,212,138,0.92)'],[1,'rgba(166,85,48,0.12)'],
    ]);
    c.fillRect(x - 220, p.y - 7, right + 6 - x + 220, 2.5);
    c.fillRect(x - 190, p.y - 2.5, right + 2 - x + 190, .9);
    // 右侧边框仅保留柔和且紧贴起火破口处的局部火光漫反射，不再画出向下延伸的亮条
    c.fillStyle = ramp(c, 0, p.y + 8, 0, p.y + 155, [
      [0,'rgba(225,112,48,0.42)'],[.42,'rgba(176,78,34,0.22)'],[1,'rgba(95,55,40,0)'],
    ]);
    poly(c, [[right + 2, p.y - 2], [right + 6, p.y - 1], [right + 6, p.y + 155], [right + 2, p.y + 155]], c.fillStyle);
    c.restore();
  }

  // 三层级火星：保留破口爆燃飞溅与稀疏上升余烬，避免在显示器顶框处堆出成排斜向黄色条纹
  function drawOutsideSparks(time, alpha) {
    if (alpha < .002) return;
    c.save(); c.lineCap = 'round';
    const g = 290, kDrag = 1.85;

    // Tier A: 36 颗爆燃瞬时飞溅 (0..0.75s)
    for (let i = 0; i < 36; i++) {
      const r = G.hash(i, 189), life = .36 + r * .44;
      const t = time - G.hash(i, 191) * .04;
      if (t < 0 || t >= life) continue;
      const ang = -Math.PI * (.08 + .84 * G.hash(i, 192));
      const spd = 280 + G.hash(i, 193) * 520;
      const vx0 = Math.cos(ang) * spd, vy0 = Math.sin(ang) * spd;
      const dragT = (1 - Math.exp(-kDrag * t)) / kDrag;
      const x = BURN_X + (G.hash(i, 194) - .5) * 90 + vx0 * dragT;
      const y = BURN_Y + (G.hash(i, 195) - .5) * 24 + vy0 * dragT + .5 * g * t * t;
      const vx = vx0 * Math.exp(-kDrag * t), vy = vy0 * Math.exp(-kDrag * t) + g * t;
      const expT = .018;
      c.globalAlpha = (1 - t / life) ** 1.6 * alpha;
      c.strokeStyle = r > .45 ? '#fff2c8' : '#ff9838';
      c.lineWidth = .85 + 1.35 * r;
      c.beginPath(); c.moveTo(x - vx * expT, y - vy * expT); c.lineTo(x, y); c.stroke();
    }

    // Tier B: 38 颗稀疏热羽流飘升火星（离开顶框后再完全显影，缩短拖尾为细腻余烬点/短弧）
    for (let i = 0; i < 38; i++) {
      const r = G.hash(i, 89), life = .52 + r * .95;
      const period = life + G.hash(i, 98) * 1.35;
      const sinceBirth = time - r * .32;
      if (sinceBirth < 0) continue;
      const t = sinceBirth % period, k = t / life;
      if (k >= 1) continue;
      const vx = (G.hash(i, 65) - .56) * 260, vy = -165 - r * 280;
      const swirl = Math.sin(t * (9 + 8 * r) + i) * 34 * k;
      const x = BURN_X + (G.hash(i, 99) - .5) * 150 + vx * t + swirl;
      const y = BURN_Y - 14 + r * 20 + vy * t + 70 * t * t;
      // 避开显示器顶框金属棱带（y 在 panel.y - 20 到 panel.y + 8 之间不画亮黄短线）
      const bezelClear = sstep(panel.y + 4, panel.y - 26, y);
      if (bezelClear < 0.04) continue;
      const flick = .35 + .65 * Math.sin(t * 37 + i) ** 2;
      const exposure = .009 + .004 * r;
      c.globalAlpha = sstep(0, .05, t) * (1 - k) ** 1.8 * flick * bezelClear * alpha;
      c.strokeStyle = r > .72 ? '#ffe2a6' : '#f07c2e';
      c.lineWidth = .7 + 1.15 * r;
      c.beginPath(); c.moveTo(x - vx * exposure, y - (vy + 140 * t) * exposure); c.lineTo(x, y); c.stroke();
    }

    // Tier C: 20 颗桌面弹跳重渣火星
    for (let i = 0; i < 20; i++) {
      const r = G.hash(i, 241), period = 1.65 + G.hash(i, 242) * .8;
      const since = time - G.hash(i, 243) * .35;
      if (since < 0) continue;
      const t = since % period;
      const x0 = BURN_X + (G.hash(i, 244) - .5) * 120, y0 = BURN_Y + 12;
      const vx = (G.hash(i, 245) - .52) * 320, vy = 80 + r * 120, gg = 560;
      const yFloor = DESK_Y + 28 + 135 * G.hash(i, 246);
      const tHit = (-vy + Math.sqrt(vy * vy + 2 * gg * Math.max(1, yFloor - y0))) / gg;
      let x, y, dvx = vx, dvy = vy + gg * t;
      if (t <= tHit) {
        x = x0 + vx * t; y = y0 + vy * t + .5 * gg * t * t;
      } else {
        const t2 = t - tHit, xHit = x0 + vx * tHit;
        const vy2 = -.34 * (vy + gg * tHit), vx2 = .62 * vx;
        x = xHit + vx2 * t2;
        y = Math.min(yFloor, yFloor + vy2 * t2 + .5 * gg * t2 * t2);
        dvx = vx2; dvy = vy2 + gg * t2;
      }
      const fade = 1 - sstep(tHit + .25, period - .1, t);
      if (fade <= .01) continue;
      c.globalAlpha = fade * alpha;
      c.strokeStyle = r > .5 ? '#ffca7a' : '#ef6d24';
      c.lineWidth = 1.2 + 1.2 * r;
      c.beginPath(); c.moveTo(x - dvx * .020, y - dvy * .020); c.lineTo(x, y); c.stroke();
    }
    c.restore();
  }

  function drawOutsideBurningComputer(t, M) {
    const k = sstep(T.pullOut0, T.pullOut1, t);
    if (k === 0) {
      drawClimax(t, M);
      return;
    }
    const motion = sstep(.025, .86, k);
    const time = t - T.pullOut0;
    const lit = t >= T.ignition, age = Math.max(0, t - T.ignition);
    // 3 秒熊熊爆燃期内：首帧剧烈后坐力 + 约 1.35s 处一次内部元件二次爆燃微震，全片零断弦突兀顿挫
    const surgeAge = Math.max(0, age - 1.35);
    const surgeJolt = lit && age >= 1.35 ? Math.exp(-11 * surgeAge) * (1 - sstep(.18, .32, surgeAge)) : 0;
    const recoil = lit ? Math.exp(-6.5 * age) * (1 - sstep(.45, .75, age)) : 0;
    const hx = motion * (Math.sin(time * 2.17) * 3.1 + G.fbm(time * 1.31, 71) * 4.8)
      + recoil * 11 * Math.cos(age * 42) + surgeJolt * 2.6 * Math.cos(surgeAge * 48);
    const hy = motion * (Math.cos(time * 1.74) * 2.4 + G.fbm(time * 1.57, 72) * 3.8)
      - recoil * 8 * Math.sin(age * 36) - surgeJolt * 2.0 * Math.sin(surgeAge * 42);
    const s0 = W / panel.w, s1 = 1.0;
    const basePose = Math.pow(s0, 1 - k);
    const pose = basePose * (1 - .016 * sstep(T.pullOut1, T.end, t) - .007 * recoil);
    const panK = Math.abs(s1 - s0) > 1e-4 ? (1 / s0 - 1 / basePose) / (1 / s0 - 1 / s1) : k;
    const targetCX = lerp(W / 2, panel.x - 50 + panel.w / 2, panK);
    const targetCY = lerp(H / 2, panel.y + 13 + panel.h / 2, panK);
    const x = targetCX - (panel.w / 2) * pose + hx;
    const y = targetCY - (panel.h / 2) * pose + hy;

    const damage = lit ? .34 + .66 * sstep(0, .55, age) : 0;
    const fire = lit ? .86 + .14 * sstep(0, .20, age) : 0;
    const hot = { x: BURN_X, y: BURN_Y, flux: 0 };
    if (lit) {
      ensureFire();
      const flk = .90 + .12 * G.fbm(age * 6.8, 188) + .07 * Math.sin(age * 14.9);
      const info = G.Fire.colorize(age);
      hot.x = FIRE.x + info.x * FIRE.w;
      hot.y = FIRE.y + info.y * FIRE.h;
      hot.flux = info.flux * fire * flk;
    }
    if (!roomPlate) paintRoomPlates();

    c.fillStyle = '#202226'; c.fillRect(0, 0, W, H);
    c.save();
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    const rollOut = recoil * 0.0042 * Math.sin(age * 34) + surgeJolt * 0.0014 * Math.sin(surgeAge * 40);
    if (Math.abs(rollOut) > 1e-5) {
      c.translate(W / 2, H / 2);
      c.rotate(rollOut);
      c.translate(-W / 2, -H / 2);
    }
    c.translate(x, y);
    c.scale(pose, pose); c.translate(-panel.x, -panel.y);

    c.imageSmoothingQuality = 'low';
    c.drawImage(roomPlate, WORLD_X, -72);
    if (motion > .02) drawDeskReflections(t, M, damage, hot);

    // 极其柔和的自动曝光（保留真实室内光线氛围，不再一团黑）
    const aeDarken = lit ? .12 * sstep(.05, .48, age) * (.88 + .12 * clamp(hot.flux)) : 0;
    if (aeDarken > .002) {
      c.fillStyle = `rgba(6,9,14,${aeDarken})`;
      c.fillRect(WORLD_X, -72, WORLD_W, 1260);
    }

    if (lit) paintRoomLight(hot);
    c.imageSmoothingQuality = 'medium';
    c.drawImage(gearPlate, WORLD_X, -72);
    if (motion > .02) paintScreenGearLight(damage, hot);
    c.imageSmoothingQuality = 'high';
    drawMonitor(t, M, damage, hot, motion);
    if (lit) {
      paintHotEdges(hot);
      G.Fire.draw(c, age, FIRE.x, FIRE.y, FIRE.w, FIRE.h, fire);
      drawOutsideSparks(age, fire * .75);
    }
    c.restore();

    // 两级零模糊光学 Bloom + 局部破口爆燃闪白（绝不给全屏蒙一层灰白）
    if (lit) {
      bloom1Ctx.clearRect(0, 0, 192, 108);
      bloom1Ctx.save();
      bloom1Ctx.translate(x * .1, y * .1);
      bloom1Ctx.scale(pose * .1, pose * .1);
      bloom1Ctx.translate(-panel.x, -panel.y);
      bloom1Ctx.globalAlpha = .72 * fire;
      bloom1Ctx.drawImage(G.Fire.fireCanvas, FIRE.x, FIRE.y, FIRE.w, FIRE.h);
      bloom1Ctx.drawImage(G.Fire.coreCanvas, FIRE.x, FIRE.y, FIRE.w, FIRE.h);
      bloom1Ctx.restore();

      bloom2Ctx.clearRect(0, 0, 96, 54);
      bloom2Ctx.drawImage(bloom1, 0, 0, 96, 54);

      c.save();
      c.globalCompositeOperation = 'screen';
      c.imageSmoothingQuality = 'low';
      c.globalAlpha = .38 * fire; c.drawImage(bloom1, 0, 0, W, H);
      c.globalAlpha = .20 * fire; c.drawImage(bloom2, 0, 0, W, H);
      c.restore();

      // 局部破口首帧爆燃过曝高光核
      const flash = Math.exp(-age * 13.0);
      if (flash > .005) {
        c.save();
        c.globalCompositeOperation = 'screen';
        const bx = x + (BURN_X - panel.x) * pose, by = y + (BURN_Y - panel.y) * pose;
        glow(c, bx, by, 380, 310, '255,220,165', .68 * flash);
        c.restore();
      }
    }

    if (motion > 0) {
      c.save(); c.globalAlpha = (.78 + .15 * aeDarken) * motion;
      c.drawImage(vignettePlate, 0, 0, W, H);
      c.restore();
      sensorGrain(t, .64 * motion, (.25 + .55 * aeDarken) * motion);
    }
  }

  function locationPlate() {
    if (!roomPlate) paintRoomPlates();
    const plate = makeCanvas(WORLD_W, 1260);
    const p = plate.getContext('2d');
    p.drawImage(roomPlate, 0, 0);
    p.drawImage(gearPlate, 0, 0);
    return { plate, panel, originX: WORLD_X, originY: -72 };
  }

  G.Stage2D = {
    locationPlate,
    init(w, h) {
      W = w; H = h;
      cv = makeCanvas(W, H);
      c = cv.getContext('2d', { alpha: false });
      screenTime = undefined;
      screenSurface = makeCanvas(W, H);
      screenCtx = screenSurface.getContext('2d', { alpha: false });
      metrics = errorStill = mailStill = roomPlate = gearPlate = glassPlate = scarPlate = emberCrackPlate = null;
      initParticles();
      initThermal();
      dustPlate = makeDustPlate();
      this.cv = cv;
      return cv;
    },
    draw(t) {
      const M = ensureMetrics();
      c.setTransform(1, 0, 0, 1, 0, 0);
      if (t < T.pullOut0) drawClimax(t, M);
      else drawOutsideBurningComputer(t, M);
      return cv;
    },
  };
})();
