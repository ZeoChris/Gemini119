// 火势预演离线调试：node qa/firetest.cjs <outDir>
// 不改工程文件，只把 fire.js 的温度场画成 PNG。
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), zlib = require('node:zlib');
const root = path.resolve(__dirname, '..');
const out = path.resolve(process.argv[2] || path.join(__dirname, 'fire'));
const hash = (n, s = 0) => {
  let h = (n | 0) * 374761393 + (s | 0) * 668265263;
  h = (h ^ (h >>> 13)) * 1274126177;
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967296;
};
const G = { FPS: 30, hash2: (x, y, s = 0) => hash((x | 0) * 73856093 ^ (y | 0) * 19349663, s) };
const sandbox = { G, document: { createElement: () => ({ getContext: () => ({ createImageData: () => ({ data: new Uint8ClampedArray(4) }), putImageData() {} }) }) }, console };
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(root, 'js/fire.js'), 'utf8'), sandbox);

const cell = 3, FX = 870, FY = -280, BX = 1254, BY = 290;
const src = { x: (BX - FX) / cell, y: (BY - FY) / cell, rx: 104 / cell, ry: 22 / cell };
const t0 = Date.now();
const frames = sandbox.G.Fire.init(140, src);
console.log('simulated', frames, 'frames in', Date.now() - t0, 'ms');

function png(w, h, rgb) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3); }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td) >>> 0);
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
let table = null;
function crc32(buf) {
  if (!table) { table = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; table[n] = c >>> 0; } }
  let c = 0xffffffff;
  for (const b of buf) c = table[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

fs.mkdirSync(out, { recursive: true });
const W = sandbox.G.Fire.W, H = sandbox.G.Fire.H, scale = 2;
for (const f of [0, 5, 12, 20, 30, 45, 60, 90, 120]) {
  const fr = sandbox.G.Fire._frames[f];
  const rgb = Buffer.alloc(W * scale * H * scale * 3);
  for (let y = 0; y < H * scale; y++) for (let x = 0; x < W * scale; x++) {
    const k = (y >> 1) * W + (x >> 1);
    const t = Math.min(1, fr.T[k] / 255 * 1.6 / 1.25);
    const o = (y * W * scale + x) * 3;
    rgb[o] = 255 * Math.min(1, t * 2.3);
    rgb[o + 1] = 255 * Math.pow(Math.max(0, Math.min(1, (t - .22) / .58)), 1.25);
    rgb[o + 2] = 255 * Math.pow(Math.max(0, Math.min(1, (t - .60) / .40)), 2.1);
  }
  fs.writeFileSync(path.join(out, `fire_${String(f).padStart(3, '0')}.png`), png(W * scale, H * scale, rgb));
}
console.log('wrote frames to', out);
