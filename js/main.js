'use strict';
(async () => {
  const cv = document.querySelector('#cv');
  const designW = G.OUT_W, designH = G.OUT_H;
  window.DUR = G.DUR;
  const params = new URLSearchParams(location.search);
  cv.width = Math.round(+(params.get('w') || designW) * devicePixelRatio);
  cv.height = Math.round(+(params.get('h') || designH) * devicePixelRatio);
  G.offline = params.get('offline') === '1';
  const ctx = cv.getContext('2d', { alpha: false, willReadFrequently: G.offline });
  const sample = G.ELEMENTS.map(e => e.zh).join('') + '接么奈 119 銡 Antigoogle';
  await Promise.all(['400 24px "Gemonis Sans"', '700 24px "Gemonis Sans"', '400 24px "Gemonis Serif"', '700 24px "Gemonis Serif"'].map(font => document.fonts.load(font, sample)));
  // Canvas 不触发 DOM 字体预加载；锁定所有本地分片后再烘焙文字层。
  await Promise.all(Array.from(document.fonts, face => face.load()));
  await document.fonts.ready;
  // 桌面壁纸：项目目录下的 ai娘.png，加载失败时退回纯色渐变，不让整片停摆。
  const wallpaper = await new Promise(resolve => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = encodeURI('ai娘.png');
  });
  if (G.offline) {
    if (!wallpaper?.naturalWidth) throw new Error('离线导出缺少桌面壁纸 ai娘.png');
    G.sourceWallpaper = wallpaper.currentSrc;
  }
  G.Screen.init(wallpaper);
  // 布景底板（噪声纹理、房间、器材）先于拍屏镜头就绪：镜头开场就要用到同一块桌景。
  const stage = G.Stage2D.init(designW, designH);
  G.Camera2D.init(cv);
  window.render = time => {
    const t = clamp(time, 0, G.DUR - 1 / (G.FPS * 2));
    if (t < G.T.stageIn) {
      G.Screen.draw(t);
      G.Camera2D.draw(t);
    } else {
      G.Stage2D.draw(t);
      const fit = Math.min(cv.width / designW, cv.height / designH);
      const w = designW * fit, h = designH * fit;
      if (w < cv.width || h < cv.height) {
        ctx.fillStyle = '#06080d';
        ctx.fillRect(0, 0, cv.width, cv.height);
      }
      ctx.drawImage(stage, (cv.width - w) / 2, (cv.height - h) / 2, w, h);
      ctx.globalAlpha = 1;
    }
  };
  window.render(0);
  window.READY = true;
})().catch(error => {
  document.querySelector('#msg').textContent = error.message;
  throw error;
});
