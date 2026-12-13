// 从同一张 1080p 桌面帧裁出图标，不再单独绘制矢量稿。
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const local = path.resolve(__dirname, '../../spotlight/bin/ffmpeg.exe');
const ffmpeg = process.env.FFMPEG || (fs.existsSync(local) ? local : 'ffmpeg');

function enlarge(src, out) {
  const crops = [[107,54], [107,132], [106,211], [106,289]];
  const filter = crops.map(([x,y],i) => `[0:v]crop=40:40:${x}:${y}:exact=1[icon${i}]`).join(';') +
    ';[icon0][icon1][icon2][icon3]hstack=inputs=4,scale=iw*7:ih*7:flags=neighbor';
  execFileSync(ffmpeg, ['-v','error','-y','-i',src,'-filter_complex',filter,'-frames:v','1',out]);
}
module.exports = enlarge;
if (require.main === module) {
  const out = path.resolve(process.argv[2] || 'qa/cut109/icons-enlarged.png');
  enlarge(process.argv[3] || path.join(path.dirname(out),'01-desktop.png'), out);
}
