'use strict';
// ============================================================================
//  util.js —— 通用数学、缓动、确定性随机数与 2D 噪声
// ============================================================================
const G = window.G = {};
G.FPS = 30;
G.DUR = 92;                  // 成片总时长（秒）
G.OUT_W = 1920;              // 输出成片 1080P
G.OUT_H = 1080;
G.SW = 3840; G.SH = 2160;    // 内部 2D 屏幕高清离屏画布 (2x 1080p)
G.LS = 1.5;                  // 逻辑像素 2560x1440 (150% DPI)
G.LW = 2560; G.LH = 1440;

const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, k) => a + (b - a) * k;
const inv = (a, b, v) => clamp((v - a) / (b - a || 1e-9));
const sstep = (a, b, v) => { const k = inv(a, b, v); return k * k * (3 - 2 * k); };
const E = G.E = {
  lin: k => k,
  io: k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2,
  io3: k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2,
  io4: k => k < .5 ? 8 * k * k * k * k : 1 - Math.pow(-2 * k + 2, 4) / 2,
  o2: k => 1 - (1 - k) * (1 - k),
  o3: k => 1 - Math.pow(1 - k, 3),
  o4: k => 1 - Math.pow(1 - k, 4),
  i2: k => k * k,
  i3: k => k * k * k,
  i4: k => k * k * k * k,
  sine: k => .5 - .5 * Math.cos(Math.PI * k),
  oBack: k => { const c = 1.55; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); },
};
Object.assign(window, { clamp, lerp, inv, sstep });

G.hash = (n, s = 0) => {
  let h = (n | 0) * 374761393 + (s | 0) * 668265263;
  h = (h ^ (h >>> 13)) * 1274126177;
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967296;
};
G.hash2 = (x, y, s = 0) => G.hash((x | 0) * 73856093 ^ (y | 0) * 19349663, s);
G.rng = seed => {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
G.noise = (x, s = 0) => {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return lerp(G.hash(i, s), G.hash(i + 1, s), u) * 2 - 1;
};
G.fbm = (x, s = 0, oct = 3) => {
  let v = 0, a = .5, f = 1, n = 0;
  for (let k = 0; k < oct; k++) { v += G.noise(x * f, s + k * 17) * a; n += a; a *= .5; f *= 2.03; }
  return v / n;
};
G.noise2 = (x, y, s = 0) => {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = G.hash2(ix, iy, s), b = G.hash2(ix + 1, iy, s), c = G.hash2(ix, iy + 1, s), d = G.hash2(ix + 1, iy + 1, s);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
};
G.track = (keys, t) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const a = keys[i - 1], b = keys[i], k = (E[b[2] || 'sine'])(inv(a[0], b[0], t));
      if (Array.isArray(a[1])) return a[1].map((v, j) => lerp(v, b[1][j], k));
      return lerp(a[1], b[1], k);
    }
  }
  return keys[keys.length - 1][1];
};
G.step = (keys, t, def) => {
  let v = def;
  for (const k of keys) { if (t >= k[0]) v = k[1]; else break; }
  return v;
};
G.fmt = n => n.toLocaleString('en-US');
