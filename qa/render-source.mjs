import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { randomBytes, createHash } from 'node:crypto';
import { once } from 'node:events';
import { spawn, execFileSync } from 'node:child_process';
import { DUR } from '../timeline.js';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const fps = 30, frames = DUR * fps, width = 1920, height = 1080;
const require = createRequire(import.meta.url);
const pw = require.resolve('playwright-core', { paths: [root, path.resolve(root, '../spotlight'), path.join(os.homedir(), 'lemo-opuscar')] });
const { chromium } = require(pw);

function sockets() {
  try { return require('ws').WebSocketServer; }
  catch { return require(path.join(path.dirname(pw), 'lib/utilsBundle.js')).wsServer; }
}

function binary(name) {
  if (process.env[name.toUpperCase()]) return process.env[name.toUpperCase()];
  const bin = process.platform === 'win32' ? name + '.exe' : name;
  return ['../spotlight/bin', '../meritocracy_film/tools/ffmpeg', '../空心claude版/tools/bin']
    .map(d => path.resolve(root, d, bin)).find(p => fs.existsSync(p)) || bin;
}

export const ffmpeg = binary('ffmpeg'), ffprobe = binary('ffprobe');
export const raw = ['-f', 'rawvideo', '-pix_fmt', 'rgba', '-video_size', `${width}x${height}`, '-framerate', String(fps), '-i', 'pipe:0'];
export const convert = ['-filter_threads', '2', '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709:flags=bicubic+accurate_rnd+full_chroma_int,format=yuv420p,setsar=1'];
export const pixels = width * height * 4;
export const sha = filename => createHash('sha256').update(fs.readFileSync(path.resolve(root, filename))).digest('hex');
export const wallpaper = path.resolve(root, 'ai娘.png');
export const signature = () => createHash('sha256').update([sha(wallpaper), sha('index.html'), ...fs.readdirSync(path.join(root, 'js')).filter(n => n.endsWith('.js') && n !== 'audio.js').sort().map(n => sha('js/' + n))].join(':')).digest('hex');

export function probe(args) {
  return JSON.parse(execFileSync(ffprobe, ['-v', 'error', '-of', 'json', ...args], { encoding: 'utf8', windowsHide: true, maxBuffer: 16 << 20 }));
}

function chromeArgs(useGpu) {
  const base = [
    '--allow-file-access-from-files',
    '--force-color-profile=srgb',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
  ];
  if (useGpu && process.platform === 'win32') {
    return [...base, '--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist'];
  }
  return [...base, '--disable-accelerated-2d-canvas', '--disable-gpu'];
}

// 多独立 Chromium 进程 + 缓存亲和连续微批调度 + 本机临时二进制 RGBA WebSocket 通道直传 FFmpeg。
// 每个进程拥有独立的渲染器进程（绕过 file:// 单进程锁），按 batchSize 连续帧块认领，既保证多核并行又最大化命中场景缓存。
export async function streamFrames(indices, argv, {
  workers = 2,
  batchSize = 12,
  useGpu = process.env.RENDER_CPU !== '1',
  overwrite = false,
  progress = () => {},
  references = new Map(),
} = {}) {
  const procs = Math.max(1, Math.min(workers, Math.ceil(indices.length / Math.max(1, batchSize))));
  const Server = sockets(), key = randomBytes(18).toString('hex');
  const channel = new Server({
    host: '127.0.0.1', port: 0, path: '/' + key, maxPayload: pixels, perMessageDeflate: false,
    verifyClient: ({ origin }) => origin === 'null' || origin === 'file://',
  });
  let browsers = [], ff, log = '', failed, complete = false;
  const started = performance.now();
  let rejectRun;
  const fault = new Promise((_, reject) => { rejectRun = reject; });
  fault.catch(() => {});
  const fail = error => { if (!failed && !complete) { failed = error; rejectRun(error); } };
  const stop = () => fail(new Error('渲染被中止'));
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, stop);
  channel.on('error', fail);

  try {
    await once(channel, 'listening');
    const launchOpts = {
      ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
      headless: true,
      args: chromeArgs(useGpu),
    };
    browsers = await Promise.all(Array.from({ length: procs }, () => chromium.launch(launchOpts)));
    const expectedWall = pathToFileURL(wallpaper).href;
    const pages = await Promise.all(browsers.map(async b => {
      const page = await b.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
      page.on('pageerror', fail);
      page.on('crash', () => fail(new Error('离线画布崩溃')));
      const href = pathToFileURL(path.join(root, 'index.html'));
      href.searchParams.set('offline', '1');
      await page.goto(href.href);
      await page.waitForFunction(() => window.READY === true || document.querySelector('#msg')?.textContent, null, { timeout: 150000 });
      const init = await page.evaluate(() => {
        const cv = document.querySelector('#cv');
        return [window.READY, cv.width, cv.height, G.FPS, window.DUR, G.sourceWallpaper, document.querySelector('#msg')?.textContent];
      });
      if (init[0] !== true || init[1] !== width || init[2] !== height || init[3] !== fps || init[4] !== DUR || init[5] !== expectedWall) {
        throw Error('画布或指定壁纸未就绪：' + JSON.stringify(init));
      }
      return page;
    }));
    const readyMs = performance.now() - started;

    const ffFlags = ['-nostdin', '-nostats', '-hide_banner', '-loglevel', 'info', overwrite ? '-y' : '-n', ...raw, ...argv];
    ff = spawn(ffmpeg, ffFlags, { cwd: root, stdio: ['pipe', 'ignore', 'pipe'], windowsHide: true });
    ff.stderr.setEncoding('utf8');
    ff.stderr.on('data', s => { log = (log + s).slice(-32000); });
    ff.stdin.on('error', e => fail(Error(e.message + ' ' + log.slice(-1200))));
    ff.on('error', fail);

    let count = 0, nextBatchStart = 0;
    const maxLead = Math.max(batchSize * (procs + 1), 24);
    let resolveWritten;
    const allWritten = new Promise(resolve => { resolveWritten = resolve; });
    const closed = new Promise(resolve => ff.once('close', code => {
      if (code !== 0 || count !== indices.length) fail(Error(`编码中断 ${code}，${count}/${indices.length}：${log.slice(-1600)}`));
      resolve(code);
    }));

    const waiting = new Map();
    const socks = [];

    const dispatch = sock => {
      if (failed) return;
      if (sock.batchPos === undefined || sock.batchPos >= sock.batchEnd) {
        if (nextBatchStart >= indices.length) {
          sock.finished = true;
          sock.send('end');
          return;
        }
        // 背压控制：防止较快的 worker 无限超前堆积内存
        if (nextBatchStart - count >= maxLead) {
          sock.paused = true;
          return;
        }
        sock.batchPos = nextBatchStart;
        sock.batchEnd = Math.min(indices.length, nextBatchStart + batchSize);
        nextBatchStart = sock.batchEnd;
      }
      if (sock.batchPos - count >= maxLead) {
        sock.paused = true;
        return;
      }
      const seq = sock.batchPos++;
      sock.seq = seq;
      sock.send(String(indices[seq]));
    };

    const resumePaused = () => {
      for (const s of socks) {
        if (s.paused && !s.finished && s.seq === undefined) {
          s.paused = false;
          dispatch(s);
        }
      }
    };

    let writing = false;
    async function flush() {
      if (writing) return;
      writing = true;
      try {
        while (waiting.has(count)) {
          const { buf, sock } = waiting.get(count);
          waiting.delete(count);
          const index = indices[count];
          if (references.has(index)) fs.writeFileSync(references.get(index), buf);
          const writable = ff.stdin.write(buf);
          count++;
          progress(count, indices.length, (performance.now() - started) / 1000);
          if (!writable) await once(ff.stdin, 'drain');
          if (!sock.finished && sock.seq === undefined && !sock.paused) dispatch(sock);
          resumePaused();
        }
        if (count === indices.length) resolveWritten();
      } finally { writing = false; }
    }

    channel.on('connection', sock => {
      socks.push(sock);
      sock.on('error', fail);
      sock.on('message', (buf, binary) => {
        if (!binary || buf.length !== pixels || sock.seq === undefined || waiting.has(sock.seq)) {
          return fail(Error('帧长度或编号错误'));
        }
        waiting.set(sock.seq, { buf, sock });
        sock.seq = undefined;
        // 只要仍在安全内存窗口内，立刻派发本批次下一帧以保持浏览器与 FFmpeg 流水线重叠
        if (waiting.size < maxLead) dispatch(sock);
        else sock.paused = true;
        flush().catch(fail);
      });
      dispatch(sock);
    });

    const render = pages.map(page => page.evaluate(endpoint => new Promise((resolve, reject) => {
      const cv = document.querySelector('#cv'), ctx = cv.getContext('2d');
      const socket = new WebSocket(endpoint);
      let done = false;
      socket.onerror = () => reject(Error('离线像素通道连接失败'));
      socket.onclose = () => { if (!done) reject(Error('像素流提前关闭')); };
      socket.onmessage = ({ data }) => {
        if (data === 'end') { done = true; socket.close(); resolve(); return; }
        try {
          window.render(Number(data) / G.FPS);
          socket.send(ctx.getImageData(0, 0, cv.width, cv.height).data.buffer);
        } catch (e) { reject(e); }
      };
    }), `ws://127.0.0.1:${channel.address().port}/${key}`));

    await Promise.race([Promise.all([Promise.all(render), allWritten]), fault]);
    if (count !== indices.length) throw Error(`缺少源帧：${count}/${indices.length}`);
    ff.stdin.end();
    await Promise.race([closed, fault]);
    if (failed) throw failed;
    complete = true;
    return { count, readyMs, elapsedMs: performance.now() - started, log, procs, useGpu };
  } finally {
    for (const signal of ['SIGINT', 'SIGTERM']) process.removeListener(signal, stop);
    if (ff && ff.exitCode === null) { ff.stdin.destroy(); ff.kill(); }
    for (const client of channel.clients) client.terminate();
    channel.close();
    await Promise.all(browsers.map(b => b.close().catch(() => {})));
  }
}
