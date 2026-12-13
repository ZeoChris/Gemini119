'use strict';
// ============================================================================
//  fire.js —— 摄影纪录片级物理燃烧引擎（零噪点平滑火焰气体 + 真实翻滚碳黑浓烟）
//    核心原则：真实火焰是高温发光气体，内部亮度过渡必须丝滑连续，绝无砂砾/毛刺噪点！
//    1) 192x224 稳定流体（2x子步 + 修正泊松 SOR + 平滑连续涡旋喷嘴 + 开放顶边）
//    2) 双三次平滑放大 + 多层软边光晕气体着色（白热内芯 -> 炽金 -> 亮橙 -> 暗红烟缘）
//    3) 独立体积感黑烟柱（暗炭黑主体 + 底部火光炽橙透射），彻底告别涂抹噪点感
// ============================================================================
(() => {
  const W = 192, H = 224, N = W * H, DT = 1 / G.FPS, SUB = 2, subDt = DT / SUB;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const sstep = (a, b, v) => { const k = clamp((v - a) / (b - a || 1e-9), 0, 1); return k * k * (3 - 2 * k); };
  const T_MAX = 1.65, S_MAX = 1.25;

  // 256 级黑体辐射 LUT：干净丝滑的温度-色度响应曲线
  const bbLUT = new Uint8Array(256 * 4);
  (() => {
    const stops = [
      [0.00, [0,   0,   0,   0]],
      [0.10, [140, 18,  2,   80]],
      [0.24, [235, 68,  10,  210]],
      [0.46, [255, 142, 24,  245]],
      [0.70, [255, 212, 88,  255]],
      [0.88, [255, 245, 198, 255]],
      [1.00, [255, 254, 246, 255]],
    ];
    for (let i = 0; i < 256; i++) {
      const t = i / 255;
      let s0 = stops[0], s1 = stops[stops.length - 1];
      for (let j = 1; j < stops.length; j++) {
        if (t <= stops[j][0]) { s0 = stops[j - 1]; s1 = stops[j]; break; }
      }
      const k = clamp((t - s0[0]) / (s1[0] - s0[0] || 1e-6), 0, 1);
      for (let c = 0; c < 4; c++) bbLUT[i * 4 + c] = Math.round(s0[1][c] + (s1[1][c] - s0[1][c]) * k);
    }
  })();

  function simulate(frames, src) {
    const sx = src.x, sy = src.y;
    const u = new Float32Array(N), v = new Float32Array(N), T = new Float32Array(N), S = new Float32Array(N);
    const u2 = new Float32Array(N), v2 = new Float32Array(N), T2 = new Float32Array(N), S2 = new Float32Array(N);
    const p = new Float32Array(N), div = new Float32Array(N), curl = new Float32Array(N);
    const out = [];

    const at = (f, x, y) => {
      x = clamp(x, 0, W - 1.001); y = clamp(y, 0, H - 1.001);
      const i = x | 0, j = y | 0, fx = x - i, fy = y - j, k = j * W + i;
      return (f[k] * (1 - fx) + f[k + 1] * fx) * (1 - fy) + (f[k + W] * (1 - fx) + f[k + W + 1] * fx) * fy;
    };
    const advect = (dst, field, uu, vv, dt) => {
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const k = j * W + i;
        dst[k] = at(field, i - uu[k] * dt, j - vv[k] * dt);
      }
    };

    const BUOY = 520, SMOKE_BUOY = 105, COOL = 1.52, COOL_SMOKE = 0.24, VORT = 58;
    const jets = [
      { ox: -13, oy: 2,  rx: 11, ry: 5.5, ph: 0.0, gain: 0.90 },
      { ox:   0, oy: 0,  rx: 15, ry: 7.2, ph: 2.1, gain: 1.28 },
      { ox:  12, oy: 2,  rx: 10, ry: 5.0, ph: 4.3, gain: 0.85 },
    ];

    // 预置自然升腾扭曲火舌初始态
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const sway = Math.sin(j * 0.16) * 5.5;
      const dx = (i - (sx + sway)) / 22;
      const dy = (j - (sy - 14)) / 28;
      const d = dx * dx + dy * dy;
      if (d >= 1) continue;
      const k = (1 - d) ** 1.15, idx = j * W + i;
      T[idx] = T_MAX * k;
      S[idx] = S_MAX * 0.52 * k;
      u[idx] += (i - sx) * 3.5 * k + Math.cos(j * 0.18) * 18 * k;
      v[idx] -= (100 + 30 * Math.sin(i * 0.22)) * k;
    }

    const warmup = 18;
    for (let step = -warmup; step < frames; step++) {
      for (let sub = 0; sub < SUB; sub++) {
        const tm = step + sub / SUB;
        for (const jet of jets) {
          const jx = sx + jet.ox + Math.sin(tm * 0.36 + jet.ph) * 4.5 + Math.cos(tm * 0.72 + jet.ph) * 2.0;
          const jy = sy + jet.oy;
          const x0 = Math.max(1, Math.floor(jx - jet.rx)), x1 = Math.min(W - 2, Math.ceil(jx + jet.rx));
          const y0 = Math.max(1, Math.floor(jy - jet.ry)), y1 = Math.min(H - 2, Math.ceil(jy + jet.ry));
          const pulse = 0.84 + 0.30 * Math.sin(tm * 0.52 + jet.ph);
          for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
            const dx = (i - jx) / jet.rx, dy = (j - jy) / jet.ry, d = dx * dx + dy * dy;
            if (d >= 1) continue;
            const k = (1 - d) ** 1.25;
            const flick = 0.78 + 0.38 * G.noise2(i * 0.11, j * 0.09 - tm * 0.42, 31);
            const idx = j * W + i;
            T[idx] = Math.min(T_MAX, T[idx] + 10.6 * jet.gain * pulse * k * flick * subDt);
            S[idx] = Math.min(S_MAX, S[idx] + 3.8 * jet.gain * k * subDt);
            u[idx] += (Math.sin(tm * 0.28 + jet.ph) * 30 + (i - jx) * 2.2) * k * subDt;
            v[idx] -= 78 * jet.gain * k * subDt;
          }
        }

        for (let k = 0; k < N; k++) v[k] -= (BUOY * T[k] + SMOKE_BUOY * S[k]) * subDt;

        for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
          const k = j * W + i;
          curl[k] = 0.5 * (v[k + 1] - v[k - 1]) - 0.5 * (u[k + W] - u[k - W]);
        }
        for (let j = 2; j < H - 2; j++) for (let i = 2; i < W - 2; i++) {
          const k = j * W + i;
          let nx = Math.abs(curl[k + 1]) - Math.abs(curl[k - 1]);
          let ny = Math.abs(curl[k + W]) - Math.abs(curl[k - W]);
          const len = Math.hypot(nx, ny) + 1e-5; nx /= len; ny /= len;
          u[k] += VORT * subDt * (ny * curl[k]);
          v[k] -= VORT * subDt * (nx * curl[k]);
        }

        advect(u2, u, u, v, subDt);
        advect(v2, v, u, v, subDt);
        advect(T2, T, u, v, subDt);
        advect(S2, S, u, v, subDt);

        for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
          const k = j * W + i;
          u2[k] += 0.03 * (0.25 * (u2[k - 1] + u2[k + 1] + u2[k - W] + u2[k + W]) - u2[k]);
          v2[k] += 0.03 * (0.25 * (v2[k - 1] + v2[k + 1] + v2[k - W] + v2[k + W]) - v2[k]);
        }

        for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
          const k = j * W + i;
          div[k] = 0.5 * (u2[k + 1] - u2[k - 1] + v2[k + W] - v2[k - W]);
        }
        p.fill(0);
        for (let it = 0; it < 16; it++) {
          for (let j = 1; j < H - 1; j++) {
            let k = j * W + 1;
            for (let i = 1; i < W - 1; i++, k++) {
              const pGs = (p[k - 1] + p[k + 1] + p[k - W] + p[k + W] - div[k]) * 0.25;
              p[k] += 1.56 * (pGs - p[k]);
            }
          }
        }

        for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
          const k = j * W + i;
          u[k] = u2[k] - 0.5 * (p[k + 1] - p[k - 1]);
          v[k] = v2[k] - 0.5 * (p[k + W] - p[k - W]);
          const temp = T2[k];
          const soot = 1.7 * temp * Math.max(0, 1 - temp / T_MAX) * subDt;
          T[k] = temp * (1 - COOL * subDt);
          S[k] = clamp(S2[k] * (1 - COOL_SMOKE * subDt) + soot, 0, S_MAX);
        }

        for (let i = 0; i < W; i++) {
          u[i] = u[W + i]; v[i] = v[W + i];
          T[i] = T[W + i] * 0.94; S[i] = S[W + i] * 0.96;
          u[(H - 1) * W + i] = 0; v[(H - 1) * W + i] = 0;
        }
        for (let j = 0; j < H; j++) {
          u[j * W] = u[j * W + 1] * 0.85; v[j * W] = v[j * W + 1] * 0.85;
          u[j * W + W - 1] = u[j * W + W - 2] * 0.85; v[j * W + W - 1] = v[j * W + W - 2] * 0.85;
        }
      }

      if (step >= 0) {
        out.push({ T: new Float32Array(T), S: new Float32Array(S) });
      }
    }
    return out;
  }

  let frames = null, localSrc = { x: 100, y: 175 };
  let fireCanvas, fireCtx, rawFireCanvas, rawFireCtx, smokeCanvas, smokeCtx, coreCanvas, coreCtx;
  let fireImg, smokeImg, coreImg, cachedIdx = -1, cachedInfo = null;

  function colorize(ageSec) {
    const idx = clamp(Math.round(Math.max(0, ageSec) * G.FPS), 0, frames.length - 1);
    if (idx === cachedIdx && cachedInfo) return cachedInfo;

    const frame = frames[idx];
    const Tf = frame.T, Sf = frame.S;
    const fd = fireImg.data, sd = smokeImg.data, cd = coreImg.data;
    const srcX = localSrc.x, srcY = localSrc.y;
    let emission = 0, momentX = 0, momentY = 0;

    // 零噪点平滑气体着色：完全尊重流体温度与烟密度场，边缘用光滑 sstep 羽化
    for (let y = 0, k = 0, i = 0; y < H; y++) {
      for (let x = 0; x < W; x++, k++, i += 4) {
        const tNorm = clamp(Tf[k] / T_MAX, 0, 1);
        const smoke = clamp(Sf[k] / S_MAX, 0, 1);

        // 连续丝滑温度映射（尖锐收束的火焰舌尖，彻底消除顶部长条橙色虚雾）
        const tCurve = Math.pow(tNorm, 0.92);
        const alphaMask = sstep(0.11, 0.30, tCurve);
        const lutIdx = (clamp(tCurve * 1.18, 0, 1) * 255) | 0;
        const lb = lutIdx * 4;
        const fr = bbLUT[lb], fg = bbLUT[lb + 1], fb = bbLUT[lb + 2];
        const fa = Math.round(bbLUT[lb + 3] * alphaMask);
        fd[i] = fr; fd[i + 1] = fg; fd[i + 2] = fb; fd[i + 3] = fa;

        const coreMask = sstep(0.58, 0.88, tCurve);
        cd[i] = fr; cd[i + 1] = fg; cd[i + 2] = fb; cd[i + 3] = Math.round(fa * coreMask);

        // 体积黑烟 + 底部炽橙透光
        const xm = x > 0 ? k - 1 : k, xp = x < W - 1 ? k + 1 : k;
        const ym = y > 0 ? k - W : k, yp = y < H - 1 ? k + W : k;
        const sx = (Sf[xp] - Sf[xm]) / S_MAX, sy = (Sf[yp] - Sf[ym]) / S_MAX;
        const invL = 1 / (Math.hypot(sx, sy) + 0.08);
        const lx = srcX - x, ly = srcY - y;
        const dFire = Math.hypot(lx, ly) + 1;
        const ndotlFire = clamp((sx * lx + sy * ly) * invL / dFire, 0, 1);
        const underLit = Math.exp(-dFire / 42) * (0.28 + 0.72 * ndotlFire) + clamp(tNorm * 1.15, 0, 1) * 0.38;
        const winLit = clamp(-sx * invL, 0, 1) * 0.18;

        const sa = clamp(Math.pow(smoke, 0.74) * 1.12, 0, 0.92) * (1 - 0.88 * (fa / 255));
        sd[i]     = clamp(14 + 210 * underLit + 36 * winLit, 0, 255);
        sd[i + 1] = clamp(13 + 78 * underLit + 42 * winLit, 0, 255);
        sd[i + 2] = clamp(15 + 14 * underLit + 48 * winLit, 0, 255);
        sd[i + 3] = Math.round(255 * sa);

        const w = (fa / 255) * tCurve;
        emission += w;
        momentX += x * w;
        momentY += y * w;
      }
    }

    rawFireCtx.putImageData(fireImg, 0, 0);
    smokeCtx.putImageData(smokeImg, 0, 0);
    coreCtx.putImageData(coreImg, 0, 0);

    // 紧致微光晕 + 清晰火焰主体，保留清晰灵动的火舌轮廓
    fireCtx.clearRect(0, 0, W * 2, H * 2);
    fireCtx.save();
    fireCtx.imageSmoothingEnabled = true; fireCtx.imageSmoothingQuality = 'high';
    fireCtx.filter = 'blur(2.4px)';
    fireCtx.globalAlpha = 0.50;
    fireCtx.drawImage(rawFireCanvas, 0, 0, W * 2, H * 2);
    fireCtx.filter = 'none';
    fireCtx.globalAlpha = 0.92;
    fireCtx.drawImage(rawFireCanvas, 0, 0, W * 2, H * 2);
    fireCtx.restore();

    cachedIdx = idx;
    cachedInfo = {
      flux: clamp(emission / 1950, 0.28, 1.0),
      x: (momentX / (emission || 1)) / W,
      y: (momentY / (emission || 1)) / H,
    };
    return cachedInfo;
  }

  G.Fire = {
    W, H,
    init(frameCount, src) {
      if (src) localSrc = src;
      frames = simulate(frameCount || 93, localSrc);
      rawFireCanvas = document.createElement('canvas'); rawFireCanvas.width = W; rawFireCanvas.height = H;
      fireCanvas = document.createElement('canvas'); fireCanvas.width = W * 2; fireCanvas.height = H * 2;
      smokeCanvas = document.createElement('canvas'); smokeCanvas.width = W; smokeCanvas.height = H;
      coreCanvas = document.createElement('canvas'); coreCanvas.width = W; coreCanvas.height = H;
      rawFireCtx = rawFireCanvas.getContext('2d');
      fireCtx = fireCanvas.getContext('2d');
      smokeCtx = smokeCanvas.getContext('2d');
      coreCtx = coreCanvas.getContext('2d');
      fireImg = rawFireCtx.createImageData(W, H);
      smokeImg = smokeCtx.createImageData(W, H);
      coreImg = coreCtx.createImageData(W, H);
      cachedIdx = -1;
      return frames.length;
    },
    get frames() { return frames ? frames.length : 0; },
    get fireCanvas() { return fireCanvas; },
    get coreCanvas() { return coreCanvas; },
    colorize,
    draw(ctx, ageSec, x, y, w, h, gain = 1) {
      const info = colorize(ageSec);
      ctx.save();
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.globalAlpha = 0.92 * gain;
      ctx.drawImage(smokeCanvas, x, y, w, h);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.95 * gain;
      ctx.drawImage(fireCanvas, x, y, w, h);
      ctx.globalAlpha = 0.50 * gain;
      ctx.drawImage(coreCanvas, x, y, w, h);
      ctx.restore();
      return info;
    },
  };
})();
