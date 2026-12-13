'use strict';
// 爆炸前的纯 2D 拍屏。主线程先更新 G.Screen，再调用本模块合成到输出画布。
(() => {
  const W = 1920, H = 1080;
  const panel = { x: 80, y: 45, w: 1760, h: 990 };
  const padX = 240, padY = 160;
  const rgbSamples = 512;
  // 模拟相机的固定采样格与最终输出分辨率分离，避免更换导出尺寸时改变运镜和光学效果。
  const sensorPitchX = W / 2080, sensorPitchY = H / 1160;
  let output, c, room, reflection, vignette, pulse, rgb;

  function layer(w, h, scale = 0.5) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(w * scale);
    canvas.height = Math.ceil(h * scale);
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    return [canvas, ctx];
  }

  function paintRoom() {
    const [canvas, ctx] = layer(W + 2 * padX, H + 2 * padY, 1);
    ctx.translate(padX, padY);
    // 开场在同一台真实比例的显示器前；首尾共用材质、背光和接触影，而非两套布景。
    const room=G.Stage2D.locationPlate(), q=panel.w/room.panel.w;
    ctx.drawImage(room.plate,panel.x+(room.originX-room.panel.x)*q,panel.y+(room.originY-room.panel.y)*q,room.plate.width*q,room.plate.height*q);
    return canvas;
  }

  function paintReflection() {
    const [canvas, ctx] = layer(544, 604);
    // 预先模糊窗格，不对整个屏幕做逐帧模糊。
    ctx.filter = 'blur(8px)';
    ctx.translate(72, 48);
    ctx.transform(1, .048, -.17, 1, 0, 0);
    const glass = ctx.createLinearGradient(0, 0, 230, 470);
    glass.addColorStop(0, 'rgba(197,215,238,.76)');
    glass.addColorStop(.55, 'rgba(161,186,211,.47)');
    glass.addColorStop(1, 'rgba(133,165,194,.08)');
    ctx.fillStyle = glass;
    for (const x of [0, 164]) {
      for (const [y, h] of [[0, 154], [172, 260]]) {
        ctx.beginPath(); ctx.roundRect(x, y, 146, h, 5); ctx.fill();
      }
    }
    return canvas;
  }

  function paintVignette() {
    const [canvas, ctx] = layer(W, H, 1);
    ctx.translate(W / 2, H * .48);
    ctx.scale(W / 2, H / 2);
    const grad = ctx.createRadialGradient(0, 0, .28, 0, 0, 1.42);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(.54, 'rgba(0,0,0,.018)');
    grad.addColorStop(.84, 'rgba(0,0,0,.105)');
    grad.addColorStop(1, 'rgba(0,0,0,.38)');
    ctx.fillStyle = grad;
    ctx.fillRect(-1, -.96, 2, 2);
    return canvas;
  }

  function paintPulse() {
    const [canvas, ctx] = layer(256, 1, 1);
    const grad = ctx.createLinearGradient(0, 0, 256, 0);
    grad.addColorStop(0, 'rgba(139,123,255,.58)');
    grad.addColorStop(.14, 'rgba(98,146,255,.11)');
    grad.addColorStop(.4, 'rgba(104,95,255,0)');
    grad.addColorStop(.6, 'rgba(166,89,255,0)');
    grad.addColorStop(.88, 'rgba(188,104,255,.12)');
    grad.addColorStop(1, 'rgba(224,121,255,.59)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 1);
    return canvas;
  }

  function makeRgbPattern() {
    const [canvas, ctx] = layer(320,180,1);
    const image=ctx.createImageData(canvas.width,canvas.height), wave=Float32Array.from({length:rgbSamples},(_,i)=>Math.cos(i*2*Math.PI/rgbSamples));
    return {canvas,ctx,image,wave};
  }

  function cameraAt(t) {
    // G.track 只处理标量与数组；相机关键帧是对象，缩放在对数空间、平移在屏幕空间插值以避免 S 形横向漂移。
    const keys = G.camKeys;
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      const [end, b, easing = 'sine'] = keys[i];
      if (t > end) continue;
      const [start, a] = keys[i - 1];
      const k = G.E[easing](inv(start, end, t));
      const zoom = a.zoom * Math.pow(b.zoom / a.zoom, k);
      const panK = Math.abs(b.zoom - a.zoom) > 1e-4
        ? (1 / a.zoom - 1 / zoom) / (1 / a.zoom - 1 / b.zoom)
        : k;
      return {
        x: lerp(a.x, b.x, panK), y: lerp(a.y, b.y, panK), zoom,
        shake: lerp(a.shake, b.shake, k), focusBlur: lerp(a.focusBlur, b.focusBlur, k),
      };
    }
    return keys[keys.length - 1][1];
  }

  // 将略倾斜的显示栅格投到传感器，再减去最近的采样谐波。二次相位令条纹在场内渐变，远离拍频时自然消失。
  function beatField(fx,fy,phase,bx,by,phaseY,blur) {
    const {canvas,ctx,image,wave}=rgb, data=image.data, stride=W/canvas.width;
    const residual=(v,p)=>v-Math.round(v*p)/p;
    const ax=residual(fx,sensorPitchX), ay=residual(fy,sensorPitchY), cx=residual(bx,sensorPitchX), cy=residual(by,sensorPitchY);
    const mtf=(a,b)=>(1-sstep(.046,.105,Math.hypot(a,b)))*Math.exp(-2.8*blur*blur);
    const amp=mtf(ax,ay)*16, cross=mtf(cx,cy)*6;
    if(amp+cross<.3)return;
    for(let j=0,k=0;j<canvas.height;j++){
      const y=(j+.5)*stride-H/2;
      for(let i=0;i<canvas.width;i++,k+=4){
        const x=(i+.5)*stride-W/2, skew=x*y*.0000027+x*x*.0000019;
        const h=((phase+ax*x+ay*y+fx*skew)*512)|0;
        const v=((phaseY+cx*x+cy*y+by*(y*y*.0000017+skew*.21))*512)|0;
        const lum=cross*(wave[v&511]-1);
        for(let ch=0;ch<3;ch++)data[k+ch]=255+lum+amp*(wave[(h+ch*171)&511]-1);
        data[k+3]=255;
      }
    }
    ctx.putImageData(image,0,0);c.drawImage(canvas,0,0,W,H);
  }

  G.Camera2D = {
    init(canvas) {
      output = canvas;
      c = canvas.getContext('2d', { alpha: false });
      room ??= paintRoom();
      reflection ??= paintReflection();
      vignette ??= paintVignette();
      pulse ??= paintPulse();
      rgb = makeRgbPattern();
      return canvas;
    },
    draw(t) {
      if (!c || !Number.isFinite(t) || t >= G.T.stageIn || !output.width || !output.height) return;
      const screen = G.Screen?.cv;
      if (!screen?.width || !screen.height) return;

      const { x, y, w, h } = panel;
      const fit = Math.min(output.width / W, output.height / H);
      const left = (output.width - W * fit) / 2, top = (output.height - H * fit) / 2;
      const pose = cameraAt(t);
      const dt = t - G.T.overMax;
      const shock = dt >= 0 ? Math.exp(-9 * dt) * (1 - sstep(.3, .55, dt)) : 0;
      const dx = pose.shake * (2.9 * G.fbm(t * 1.65, 119) + Math.sin(t * 2.2)) + 8 * shock * Math.cos(dt * 48);
      const dy = pose.shake * (2.5 * G.fbm(t * 1.45, 120) + Math.sin(t * 1.7 + 1)) - 5 * shock * Math.cos(dt * 40);
      const roll = .008 + .003 * pose.shake * G.fbm(t * 1.25, 121) + .004 * shock * Math.cos(dt * 52);
      const zoom = pose.zoom * (1 + .011 * shock);
      const px = x + w * pose.x / G.LW, py = y + h * pose.y / G.LH;
      const co = Math.cos(roll), si = Math.sin(roll);
      const u = px - (co * dx + si * dy) / zoom, v = py + (si * dx - co * dy) / zoom;
      const hw = (W / 2 * Math.abs(co) + H / 2 * Math.abs(si)) / zoom + 2;
      const hh = (H / 2 * Math.abs(co) + W / 2 * Math.abs(si)) / zoom + 2;
      const covered = u - hw >= x && u + hw <= x + w && v - hh >= y && v + hh <= y + h;

      c.save();
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';
      c.filter = 'none';
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = 'high';
      if (left > 0 || top > 0 || !covered) {
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.fillStyle = '#06080d';
        c.fillRect(0, 0, output.width, output.height);
      }
      c.setTransform(fit, 0, 0, fit, left, top);
      if (left > 0 || top > 0) {
        c.beginPath(); c.rect(0, 0, W, H); c.clip();
      }

      c.save();
      c.translate(W / 2 + dx, H / 2 + dy);
      c.rotate(roll);
      c.scale(zoom, zoom);
      c.translate(-px, -py);
      if (!covered) {
        c.imageSmoothingQuality = 'low';
        c.drawImage(room, -padX, -padY, W + 2 * padX, H + 2 * padY);
        c.fillStyle = t < G.T.wake ? '#52442c' : '#9acee9';
        c.fillRect(x + w - 31, y + h + 17, 5, 2.4);
        c.beginPath(); c.roundRect(x, y, w, h, 3); c.clip();
      }
      c.imageSmoothingQuality = 'medium';
      if (pose.focusBlur > .12) c.filter = `blur(${pose.focusBlur * fit}px)`;
      c.drawImage(screen, x, y, w, h);
      c.filter = 'none';

      c.imageSmoothingQuality = 'low';
      if (rgb && t >= G.T.wake && fit > .45) {
        const cols = screen.width / w, rows = screen.height / h;
        c.save();
        c.setTransform(fit, 0, 0, fit, left, top);
        c.globalCompositeOperation = 'multiply';
        c.globalAlpha=.40*sstep(.45,.85,fit);
        beatField(cols*co/zoom,cols*si/zoom,(u-x)*cols,-rows*si/zoom,rows*co/zoom,(v-y)*rows+.33,pose.focusBlur);
        c.restore();
      }

      // 使用时间轴的实际端点：refl0 前为 10%，refl1 起为 25%，中间恰好两秒。
      c.globalAlpha = lerp(.10, .25, inv(G.T.refl0, G.T.refl1, t));
      c.drawImage(reflection, 1120 - (px - W / 2) * .064 + 5 * Math.sin(t * 1.3),
        86 - (py - H / 2) * .072, 544, 604);
      if (shock > .001) {
        c.globalAlpha = .28 * shock;
        c.drawImage(pulse, x, y, w, h);
      }
      c.restore();
      c.drawImage(vignette, 0, 0, W, H);
      c.restore();
      return output;
    },
  };
})();
