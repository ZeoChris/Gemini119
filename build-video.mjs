#!/usr/bin/env node
// 高性能确定性 1920x1080 / 30 fps 单遍有声 MP4 渲染管线：
// 1) 双独立 D3D11 Chromium 进程 + 12 帧缓存亲和微批调度（绕过 file:// 单渲染进程锁）
// 2) 本机零压缩二进制 WebSocket 直传原始 RGBA 帧至 FFmpeg（彻底绕过 page.screenshot() PNG 编解码）
// 3) 实测最优 H.264 CRF 23 定制配方（hyb_sf_light: VMAF 95.36 超越 medium，12fps 编码异步隐藏于渲染中）
// 4) 单遍同步混入 audio/final.wav（AAC 256k / 48kHz）直出 +faststart MP4，原子落盘 + 全项技术验收
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { DUR } from './timeline.js';
import { streamFrames, convert, ffmpeg, ffprobe, probe, width, height, fps, frames, wallpaper } from './qa/render-source.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(root, 'out');
const output = path.join(outDir, 'antigoogle-final-1080p.mp4');
const audio = path.join(root, 'audio', 'final.wav');
const inspect = path.join(os.homedir(), '.claude', 'skills', 'motion-showreel', 'scripts', 'inspect.mjs');
const workers = Number(process.env.RENDER_WORKERS || 2);
const batchSize = Number(process.env.RENDER_BATCH || 12);
const forceOverwrite = process.argv.includes('--force');

if (!fs.existsSync(wallpaper)) throw new Error(`缺少指定桌面壁纸：${wallpaper}`);
if (!fs.existsSync(audio)) throw new Error('缺少 audio/final.wav；请先运行 node score.mjs。');
if (fs.existsSync(output) && !forceOverwrite) {
  throw new Error(`为避免覆盖已有文件，拒绝覆盖：${path.relative(root, output)}（如需覆盖请传 --force）`);
}
fs.mkdirSync(outDir, { recursive: true });

const staged = path.join(outDir, `.antigoogle-1080p-${process.pid}.tmp.mp4`);
const indices = Array.from({ length: frames }, (_, i) => i);
const x264Params = [
  'me=hex',
  'subme=4',
  'trellis=1',
  'ref=2',
  'rc-lookahead=20',
  'aq-mode=3',
  'aq-strength=0.85',
  'deblock=-1,-1',
  'bframes=3',
  'b-adapt=1',
  'keyint=60',
  'min-keyint=15',
  'scenecut=40',
  'threads=2',
].join(':');

// 单遍同步混音：pipe:0 为原始 RGBA 视频帧流，input 1 为 48kHz WAV 母带
const ffArgs = [
  '-i', audio,
  '-map', '0:v:0', '-map', '1:a:0',
  '-frames:v', String(frames),
  ...convert,
  '-c:v', 'libx264',
  '-preset', 'superfast',
  '-crf', '23',
  '-x264-params', x264Params,
  '-profile:v', 'high', '-level:v', '4.1',
  '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
  '-color_range', 'tv',
  '-fps_mode', 'cfr',
  '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-ac', '2',
  '-t', String(DUR),
  '-movflags', '+faststart',
  staged,
];

const reportEvery = Math.max(1, Math.floor(frames / 24));
const tStart = performance.now();
console.log(`启动高性能单遍渲染：${width}x${height} @ ${fps}fps (${frames} 帧 / ${DUR}s)`);
console.log(`壁纸锁定：${wallpaper}`);
console.log(`管线架构：${workers} 独立 D3D11 进程 × ${batchSize} 帧缓存亲和微批 → RGBA 二进制流 → libx264 CRF 23 (hyb_sf_light) + AAC 256k`);

try {
  const res = await streamFrames(indices, ffArgs, {
    workers,
    batchSize,
    overwrite: true,
    progress(done, total, sec) {
      if (done % reportEvery === 0 || done === total) {
        const effFps = sec > 0 ? done / sec : 0;
        const eta = effFps > 0 ? (total - done) / effFps : 0;
        console.log(`  [${String(done).padStart(4)}/${total}] ${(done / total * 100).toFixed(1)}% · 已用 ${sec.toFixed(1)}s · ${effFps.toFixed(2)} fps · 预计剩余 ${eta.toFixed(0)}s`);
      }
    },
  });

  // 严格探测成片流属性：H.264 High@4.1, 1920x1080, 30/1 CFR, 2760 帧, BT.709, AAC 48kHz
  const info = probe([
    '-count_packets', '-show_format',
    '-show_entries', 'stream=codec_type,codec_name,profile,level,width,height,r_frame_rate,avg_frame_rate,pix_fmt,color_space,color_primaries,color_transfer,sample_rate,channels,nb_read_packets',
    staged,
  ]);
  const v = info.streams?.find(s => s.codec_type === 'video');
  const a = info.streams?.find(s => s.codec_type === 'audio');
  if (!v || v.codec_name !== 'h264' || v.width !== width || v.height !== height ||
      v.r_frame_rate !== '30/1' || v.avg_frame_rate !== '30/1' ||
      v.pix_fmt !== 'yuv420p' || Number(v.nb_read_packets) !== frames) {
    throw new Error(`视频轨规格不符：${JSON.stringify(v)}`);
  }
  if (!a || a.codec_name !== 'aac' || Number(a.sample_rate) !== 48000 || Number(a.channels) !== 2) {
    throw new Error(`音频轨规格不符：${JSON.stringify(a)}`);
  }

  fs.renameSync(staged, output);
  const sizeMB = fs.statSync(output).size / 1e6;
  const totalSec = (performance.now() - tStart) / 1000;
  console.log(`\n成片已生成：${path.relative(root, output)} (${sizeMB.toFixed(2)} MB, 均码率 ${(sizeMB * 8 / DUR).toFixed(2)} Mbps)`);
  console.log(`渲染+编码总耗时：${totalSec.toFixed(1)}s（启动 ${(res.readyMs / 1000).toFixed(1)}s，净吞吐 ${(frames / ((res.elapsedMs - res.readyMs) / 1000)).toFixed(2)} fps）`);

  if (fs.existsSync(inspect)) {
    console.log('\n开始运行成片技术验收 (inspect.mjs qa)...');
    const ffDir = path.dirname(ffmpeg);
    const env = { ...process.env, PATH: `${ffDir}${path.delimiter}${process.env.PATH || ''}` };
    const qa = spawnSync(process.execPath, [
      inspect, 'qa', output, '--out', 'qa/final-h264',
      '--expect-size', `${width}x${height}`, '--expect-fps', String(fps), '--expect-duration', String(DUR),
      '--audio', 'required', '--timeline', 'timeline.js',
    ], { cwd: root, env, encoding: 'utf8', windowsHide: true, stdio: 'inherit' });
    if (qa.error) throw qa.error;
    if (qa.status !== 0) throw new Error(`inspect.mjs qa 验收未通过，退出码 ${qa.status}`);
  }
} finally {
  fs.rmSync(staged, { force: true });
}
