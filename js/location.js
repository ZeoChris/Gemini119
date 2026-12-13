'use strict';
// 纯程序化真实室内桌景：完全消除背景虚化与墙壁假斑马条，统一左窗单向光源 + 真实 3D 窗洞百叶 + 真实质感金属与胡桃木桌面。
(() => {
  const sat = x => Math.max(0, Math.min(1, x));
  const OUTLET = { x: 1577, y: 574, scale: .86, axis: 42, reliefEnd: 81 };
  const canvas = (w, h) => { const a = document.createElement('canvas'); a.width = w; a.height = h; return a; };
  const grad = (c, x, y, X, Y, stops) => {
    const g = c.createLinearGradient(x, y, X, Y);
    for (const [k, v] of stops) g.addColorStop(k, v);
    return g;
  };
  function quad(c, p, fill) {
    c.beginPath(); c.moveTo(...p[0]);
    for (const q of p.slice(1)) c.lineTo(...q);
    c.closePath(); c.fillStyle = fill; c.fill();
  }

  function wall(c) {
    const left = -320, top = -72, w = 2560, h = 820;
    // 1:1 清晰哑光浅暖灰室内墙壁：从左侧百叶窗柔和散射亮部平滑过渡到右侧室内自然微暗（绝无生硬条纹）
    const a = canvas(w, h), p = a.getContext('2d'), im = p.createImageData(w, h), rng = G.rng(91304);
    const widths = [2, 10, 44, 180], fields = widths.map(step => {
      const nx = Math.ceil(w / step) + 2, ny = Math.ceil(h / step) + 2;
      return { step, nx, d: Float32Array.from({ length: nx * ny }, () => rng() - .5) };
    });
    const sample = (f, x, y) => {
      const u = x / f.step, v = y / f.step, i = Math.floor(u), j = Math.floor(v);
      let k = u - i, l = v - j; k *= k * (3 - 2 * k); l *= l * (3 - 2 * l);
      const n = j * f.nx + i, d = f.d;
      return (d[n] * (1 - k) + d[n + 1] * k) * (1 - l) + (d[n + f.nx] * (1 - k) + d[n + f.nx + 1] * k) * l;
    };
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      const X = x + left, Y = y + top;
      // 左侧窗洞发射出的广角连续漫射天光 + 室内顶部自然漫射环境光
      const winSpread = Math.exp(-((X - 20) ** 2 / 2200000 + (Y - 240) ** 2 / 1400000));
      const roomAmbient = 0.36 * (1 - 0.18 * sat((Y - 100) / 600));
      const broad = sample(fields[2], x, y) * 2.6 + sample(fields[3], x, y) * 5.2;
      const micro = sample(fields[1], x, y) * 1.6 + sample(fields[0], x, y) * 0.9;
      const cornerAO = sat((Y - 690) / 60) * 7.0 + sat((X - 1380) / 1120) * 5.0;
      const v = 46 + winSpread * 52 + roomAmbient * 36 + broad + micro - cornerAO;
      // 自然中性灰略偏暖室内乳胶漆（避免死蓝黑塑料夜场感）
      im.data[i]     = sat((v * .98 + 4) / 255) * 255;
      im.data[i + 1] = sat((v * .99 + 4) / 255) * 255;
      im.data[i + 2] = sat((v * 1.01 + 5) / 255) * 255;
      im.data[i + 3] = 255;
    }
    p.putImageData(im, 0, 0);
    c.drawImage(a, left, top, w, h);

    // 桌背靠墙微弱环境接触阴影
    c.fillStyle = grad(c, 0, 720, 0, 748, [[0, 'rgba(10,11,13,0)'], [1, 'rgba(10,11,13,0.44)']]);
    c.fillRect(left, 720, w, 28);

    // ---------------- 真实立体内凹窗洞与 3D 百叶（清晰自然，无斑马伪光带） ----------------
    c.save();
    // 窗洞右壁内凹厚度 (x: 244 -> 296)：真实建筑纵深面，上方受室外直接天光更亮
    quad(c, [[244,-88],[296,-98],[296,608],[244,580]],
      grad(c, 244, -40, 296, 560, [[0,'#a2aeb6'],[.45,'#87939b'],[1,'#626c74']]));
    // 窗台平面 (y: 580 -> 608)：承接上方天光
    quad(c, [[-320,580],[244,580],[296,608],[-320,608]],
      grad(c, 0, 580, 0, 608, [[0,'#bdc8ce'],[.48,'#9ea8ae'],[1,'#7d868c']]));
    // 窗台外沿高光倒角与立面厚度
    c.fillStyle = '#c8d2d8'; c.fillRect(-320, 606, 622, 2.2);
    quad(c, [[-320,608],[302,608],[302,624],[-320,624]],
      grad(c, 0, 608, 0, 624, [[0,'#5d656b'],[1,'#42484e']]));
    // 窗台下墙面接触投影
    c.fillStyle = grad(c, 0, 624, 0, 650, [[0,'rgba(12,14,18,0.42)'],[1,'rgba(12,14,18,0)']]);
    c.fillRect(-320, 624, 624, 26);

    // 窗洞内室外自然天空（柔和亮度渐变）
    quad(c, [[-320,-105],[244,-88],[244,580],[-320,596]],
      grad(c, -80, -60, 244, 560, [[0,'#f6fafc'],[.40,'#e1ebf2'],[.80,'#c2d2dc'],[1,'#a7bac6']]));

    // 铝合金内窗框凹槽与竖挺
    c.fillStyle = '#3f474d'; c.fillRect(236, -90, 10, 674);
    c.fillStyle = '#7b858b'; c.fillRect(241, -90, 3, 672);

    // 顶部百叶窗盒
    quad(c, [[-320,-105],[244,-88],[244,-60],[-320,-72]],
      grad(c, 0, -100, 0, -60, [[0,'#9ea8ae'],[.6,'#7a848b'],[1,'#495157']]));

    // 25 片真实倾斜弧形百叶叶片（倾斜朝向室外下方：上方见天光透亮边、中段亚光铝灰、底沿厚实暗棱、梯带拉绳）
    c.save();
    c.beginPath(); quad(c, [[-320,-62],[242,-62],[242,580],[-320,596]], 'transparent'); c.clip();
    for (let i = 0; i < 26; i++) {
      const y = -48 + i * 25.0, tilt = (i - 12) * .10;
      // 叶片与叶片缝隙间真实天光辉晕
      const slit = grad(c, 0, y - 5, 0, y + 6, [
        [0, 'rgba(250,253,255,0)'], [.5, 'rgba(250,253,255,0.42)'], [1, 'rgba(250,253,255,0)'],
      ]);
      c.fillStyle = slit;
      c.fillRect(-320, y - 5, 562, 11);

      // 叶片本身弧面渐变
      quad(c, [[-320, y], [242, y + tilt], [242, y + tilt + 13.6], [-320, y + 14.5]],
        grad(c, 0, y, 0, y + 14.2, [[0,'#e6edf2'],[.16,'#b7c4cd'],[.58,'#85949e'],[.90,'#56636c'],[1,'#343f47']]));
      c.strokeStyle = 'rgba(255,255,255,0.78)'; c.lineWidth = 1.0;
      c.beginPath(); c.moveTo(-320, y + .6); c.lineTo(242, y + tilt + .6); c.stroke();
      c.strokeStyle = 'rgba(20,26,31,0.72)'; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(-320, y + 13.9); c.lineTo(242, y + tilt + 13.1); c.stroke();
    }
    for (const tx of [48, 204]) {
      c.fillStyle = 'rgba(18,22,26,0.34)'; c.fillRect(tx + 2, -62, 2.2, 650);
      c.fillStyle = '#c8d0d6'; c.fillRect(tx, -62, 2.2, 650);
    }
    c.restore();

    // 百叶在右侧内壁 (244..296) 上投出的柔和衍射光影（随进深衰减并融入室内漫射环境）
    c.save();
    c.beginPath(); quad(c, [[244,-88],[296,-98],[296,608],[244,580]], 'transparent'); c.clip();
    c.filter = 'blur(3.2px)';
    for (let i = 0; i < 26; i++) {
      const y = -48 + i * 25.0 + (i - 12) * .10;
      const tY = sat((y + 50) / 630);
      const yFade = 0.52 + 0.48 * Math.sin(tY * Math.PI);
      const a0 = (0.20 * yFade).toFixed(3), a1 = (0.10 * yFade).toFixed(3), a2 = (0.025 * yFade).toFixed(3);
      const sg = grad(c, 244, y + 8, 296, y + 20, [
        [0, `rgba(26,32,38,${a0})`], [.45, `rgba(26,32,38,${a1})`], [.85, `rgba(26,32,38,${a2})`], [1, 'rgba(26,32,38,0)'],
      ]);
      quad(c, [[238, y + 1], [302, y + 15.5], [302, y + 27.5], [238, y + 13]], sg);
    }
    c.restore();
    c.restore();

    // 显示器与支架在后墙上的真实软阴影（紧贴左窗斜投方向，平滑柔边避免右侧壁出现“暗槽-亮斑”假光源感）
    c.save();
    c.filter = 'blur(42px)';
    quad(c, [[508,186],[1450,194],[1464,722],[506,708]], 'rgba(12,14,18,0.24)');
    c.restore();
    c.save();
    c.filter = 'blur(7px)';
    quad(c, [[936,684],[1012,688],[1026,748],[940,748]], 'rgba(10,12,15,0.48)');
    c.restore();

    // 清晰锐利的 86 墙面五孔插座 + 插入下三孔的直角 AC 电源插头
    c.save();
    c.translate(OUTLET.x, OUTLET.y); c.scale(OUTLET.scale, OUTLET.scale);
    const box = (x, y, bw, bh, r, fill) => { c.beginPath(); c.roundRect(x, y, bw, bh, r); c.fillStyle = fill; c.fill(); };
    c.shadowColor = 'rgba(12,14,18,0.46)'; c.shadowOffsetX = 3.8; c.shadowOffsetY = 3.4; c.shadowBlur = 4.5;
    box(0, 0, 86, 86, 3.5, '#595d59');
    c.shadowColor = 'transparent'; c.shadowBlur = c.shadowOffsetX = c.shadowOffsetY = 0;
    box(.6, .6, 84.8, 84.8, 3.2, grad(c, 0, 0, 86, 86, [[0,'#989c97'],[.25,'#868a85'],[.82,'#6e726d'],[1,'#565a56']]));
    box(4.4, 4.4, 77.2, 77.2, 2.0, '#626661');
    box(5.2, 5.2, 75.6, 75.6, 1.6, grad(c, 5, 5, 81, 81, [[0,'#8c908b'],[.65,'#7d817c'],[1,'#6a6e69']]));
    c.strokeStyle = 'rgba(230,234,232,0.38)'; c.lineWidth = .85;
    c.beginPath(); c.moveTo(6, 78); c.lineTo(6, 6); c.lineTo(79, 6); c.stroke();
    const slot = (x, y, angle) => {
      c.save(); c.translate(x, y); c.rotate(angle);
      box(-2.5, -6.2, 5.0, 12.4, 1, '#92958f');
      box(-2.0, -5.5, 4.0, 11.0, .8, '#262927');
      box(-1.2, -4.0, 2.4, 8.0, .4, '#131514');
      c.fillStyle = 'rgba(195,180,150,0.30)';
      c.fillRect(-.4, -2.5, .8, 5);
      c.restore();
    };
    slot(31, 23, 0); slot(52, 23, 0); slot(42, 45, 0); slot(29, 61, -.54); slot(55, 61, .54);

    // 插入下三孔插座（中心 x=42, y=54）的国标五边形斜肩三脚电源插头 + 柔韧锥形应力护套
    c.save();
    const tracePlug = (ox = 0, oy = 0, inset = 0) => {
      const k = 1 - inset * 0.04;
      const pts = [
        [34.5, 35.8], // 顶左（对应上地线孔）
        [49.5, 35.8], // 顶右
        [62.0, 48.2], // 右斜肩（国标三脚插头标志性 45° 切角肩）
        [61.2, 62.6], // 右腰
        [57.2, 69.6], // 右下收角
        [26.8, 69.6], // 左下收角
        [22.8, 62.6], // 左腰
        [22.0, 48.2], // 左斜肩
      ].map(([px, py]) => [42 + (px - 42) * k + ox, 52.8 + (py - 52.8) * k + oy]);
      const r = Math.max(1.4, 3.2 - inset * 0.35);
      c.beginPath();
      for (let i = 0; i < pts.length; i++) {
        const prev = pts[(i + pts.length - 1) % pts.length];
        const curr = pts[i];
        const next = pts[(i + 1) % pts.length];
        const v1x = prev[0] - curr[0], v1y = prev[1] - curr[1], l1 = Math.hypot(v1x, v1y) || 1;
        const v2x = next[0] - curr[0], v2y = next[1] - curr[1], l2 = Math.hypot(v2x, v2y) || 1;
        const p1 = [curr[0] + v1x / l1 * r, curr[1] + v1y / l1 * r];
        const p2 = [curr[0] + v2x / l2 * r, curr[1] + v2y / l2 * r];
        if (i === 0) c.moveTo(p1[0], p1[1]); else c.lineTo(p1[0], p1[1]);
        c.quadraticCurveTo(curr[0], curr[1], p2[0], p2[1]);
      }
      c.closePath();
    };
    const relief = () => {
      const { axis, reliefEnd } = OUTLET;
      c.beginPath();
      c.moveTo(axis - 5.2, 68.2); c.lineTo(axis + 5.2, 68.2);
      c.lineTo(axis + 3.1, reliefEnd); c.lineTo(axis - 3.1, reliefEnd);
      c.closePath();
    };

    // 1) 克制自然的方向性软投影（左窗斜光向右下微投，与面板自然贴合不突兀）
    c.shadowColor = 'rgba(10,12,15,0.42)'; c.shadowOffsetX = 3.0; c.shadowOffsetY = 2.6; c.shadowBlur = 3.8;
    relief(); c.fillStyle = '#24272c'; c.fill();
    tracePlug(0, 0, 0); c.fillStyle = '#25282e'; c.fill();
    c.shadowColor = 'transparent'; c.shadowBlur = c.shadowOffsetX = c.shadowOffsetY = 0;

    // 2) 插头侧面物理厚度（向右下露出一圈窄侧壁，体现弯头插入插座的真实立体厚度）
    tracePlug(1.4, 1.2, 0);
    c.fillStyle = grad(c, 22, 36, 63, 71, [[0,'#2e3238'],[.5,'#1f2228'],[1,'#14161b']]);
    c.fill();

    // 3) 底部防弯折锥形应力护套（哑光软胶 + 3 道柔和防折肋）
    relief();
    c.fillStyle = grad(c, 36.8, 68, 47.2, OUTLET.reliefEnd, [[0,'#373b42'],[.52,'#262930'],[1,'#191b20']]);
    c.fill();
    for (let i = 0; i < 3; i++) {
      c.fillStyle = 'rgba(8,10,13,0.58)'; c.fillRect(38.4 + i * .28, 71.2 + i * 2.9, 7.2 - i * .56, .85);
      c.fillStyle = 'rgba(205,214,226,0.12)'; c.fillRect(38.4 + i * .28, 72.1 + i * 2.9, 7.2 - i * .56, .45);
    }

    // 4) 国标五边形斜肩插头正面主体（哑光中性深灰 PVC，自然协调不发死黑）
    tracePlug(0, 0, 0);
    c.fillStyle = grad(c, 22, 36, 62, 70, [[0,'#464b54'],[.32,'#343840'],[.78,'#252930'],[1,'#1c1f25']]);
    c.fill();
    c.strokeStyle = 'rgba(12,14,18,0.42)'; c.lineWidth = 0.7;
    c.stroke();

    // 5) 顺应五边形斜肩轮廓的浅内凹拔插台阶面 + 两侧手指防滑微肋
    tracePlug(0, 0.3, 4.4);
    c.fillStyle = grad(c, 26, 40, 58, 66, [[0,'#2b2f36'],[.55,'#32363e'],[1,'#393e47']]);
    c.fill();
    c.strokeStyle = 'rgba(10,12,15,0.40)'; c.lineWidth = 0.65;
    c.stroke();
    // 两侧对称防滑抓握横纹（克制细腻）
    for (let i = 0; i < 3; i++) {
      const gy = 53.5 + i * 3.1;
      c.fillStyle = 'rgba(10,12,16,0.45)';
      c.fillRect(24.0, gy, 3.6, 0.85);
      c.fillRect(56.4, gy, 3.6, 0.85);
      c.fillStyle = 'rgba(210,220,232,0.12)';
      c.fillRect(24.0, gy + 0.85, 3.6, 0.45);
      c.fillRect(56.4, gy + 0.85, 3.6, 0.45);
    }

    // 6) 左上迎窗斜肩与顶沿柔和倒角漫射光
    c.strokeStyle = 'rgba(222,230,240,0.28)'; c.lineWidth = 0.85;
    c.beginPath();
    c.moveTo(23.5, 61.5); c.lineTo(22.9, 48.8);
    c.lineTo(35.0, 36.8); c.lineTo(48.8, 36.8);
    c.stroke();
    c.restore();
    c.restore();
  }

  function table(c) {
    // 左侧窗天光斜照桌面左半边（自然连续从左亮渐变至右侧暗部）
    c.save();
    c.beginPath(); c.rect(-320, 748, 2560, 300); c.clip();
    c.fillStyle = grad(c, -260, 750, 1340, 1000, [
      [0, 'rgba(235,244,252,0.28)'],
      [.34, 'rgba(195,212,226,0.11)'],
      [.70, 'rgba(110,104,96,0)'],
      [1, 'rgba(10,10,14,0.16)'],
    ]);
    c.fillRect(-320, 748, 2560, 300);
    c.filter = 'blur(9px)';
    // 显示器底座与桌垫向右下方柔和投影
    quad(c, [[525,748],[1455,748],[1540,782],[650,775]], 'rgba(10,10,13,0.40)');
    quad(c, [[825,782],[1080,774],[1180,806],[860,808]], 'rgba(10,10,14,0.38)');
    c.restore();
  }

  // 全立体四棱台机械键帽（统一真实三光源模型：左窗斜光 + 上方屏幕漫射 + 右上火灾火光）
  const caps = new Map();
  function cap(ctx, quadPts, row, wear, screenTopLit = 0, fireTopLit = 0, keyPosU = 0.5) {
    const kind = Math.min(6, Math.round((quadPts[1][0] - quadPts[0][0]) / 28));
    const bucketS = Math.round(screenTopLit * 8);
    const bucketF = Math.round(fireTopLit * 8);
    const bucketU = Math.round(keyPosU * 4);
    const key = `${kind}:${row}:${wear}:${bucketS}:${bucketF}:${bucketU}`;
    let a = caps.get(key);
    if (!a) {
      a = canvas(Math.max(36, kind * 36), 34);
      const p = a.getContext('2d'), im = p.createImageData(a.width, 34), r = G.rng(791 + row * 121 + kind * 7 + wear);
      const winFall = 1 - 0.55 * keyPosU;
      for (let j = 0, i = 0; j < 34; j++) for (let k = 0; k < a.width; k++, i += 4) {
        const u = (k + .5) / a.width, v = (j + .5) / 34;
        const dx = Math.min(u, 1 - u) * a.width, dy = Math.min(v, 1 - v) * 34;
        const corner = Math.hypot(Math.max(0, 3.6 - dx), Math.max(0, 3.6 - dy));
        const dish = -6.5 * Math.exp(-((u - .5) ** 2 * 6.8 + (v - .48) ** 2 * 8.2));
        const screenRim = (4.5 + 16.0 * screenTopLit) * Math.exp(-dy / 2.6) * (v < .5 ? 1 : -.15);
        const screenFill = 8.5 * screenTopLit * (1 - 0.4 * v);
        const leftWin = (5.5 * Math.exp(-dx / 2.8) * (u < .5 ? 1 : -.45) + 4.5) * winFall;
        const sheen = (wear ? 6.5 : 2.0) * Math.exp(-((u - .42) ** 2 * 7 + (v - .58) ** 2 * 9));
        const base = 42 - row * .50 + dish + screenRim + screenFill + leftWin + sheen + (r() - .5) * 1.8;
        const fireAdd = fireTopLit * (12 + 20 * Math.exp(-dy / 3.0) * (v < .5 ? 1 : 0) + 10 * Math.exp(-((1 - u) * a.width) / 4));
        im.data[i]     = sat((base - 1.0 + fireAdd * 1.35) / 255) * 255;
        im.data[i + 1] = sat((base + .5 + screenTopLit * 2.0 + fireAdd * 0.62) / 255) * 255;
        im.data[i + 2] = sat((base + 2.5 + screenTopLit * 4.5 + winFall * 2.0 + fireAdd * 0.18) / 255) * 255;
        im.data[i + 3] = Math.round(255 * sat(4.0 - corner));
      }
      p.putImageData(im, 0, 0);
      caps.set(key, a);
    }
    const [o, x, , y] = quadPts;
    ctx.save();
    ctx.transform((x[0] - o[0]) / a.width, (x[1] - o[1]) / a.width, (y[0] - o[0]) / a.height, (y[1] - o[1]) / a.height, o[0], o[1]);
    ctx.drawImage(a, 0, 0);
    ctx.restore();
  }

  const powerExit = [OUTLET.x + OUTLET.axis * OUTLET.scale, OUTLET.y + (OUTLET.reliefEnd - .4) * OUTLET.scale];
  G.Location = { wall, table, cap, powerExit };
})();
