'use strict';
// Windows 10 桌面机位：壁纸 ai娘.png + 经典立体桌面图标 + 任务栏右下角间距校准。
(() => {
  const poly = (c, pts, fill, edge) => {
    c.beginPath(); c.moveTo(...pts[0]);
    for (let i = 1; i < pts.length; i++) c.lineTo(...pts[i]);
    c.closePath(); c.fillStyle = fill; c.fill();
    if (edge) { c.strokeStyle = edge; c.stroke(); }
  };
  const grad = (c, x, y, x1, y1, stops) => {
    const g = c.createLinearGradient(x, y, x1, y1);
    for (const [p, color] of stops) g.addColorStop(p, color);
    return g;
  };

  // 任务栏专用的正视资源管理器图标（带蓝色 U 型书签夹底座）
  function explorerTaskbarIcon(c) {
    c.lineWidth = .85;
    poly(c, [[-22,-17],[-6,-17],[-1,-11],[22,-11],[22,20],[-22,20]], '#dfa434', '#b47f1f');
    poly(c, [[-18,-9],[18,-9],[18,15],[-18,15]], '#fff5d6');
    poly(c, [[-22,0],[-6,0],[-2,-5],[22,-5],[21,20],[-21,20]],
      grad(c, 0, -5, 0, 20, [[0,'#ffe488'],[.62,'#f6c445'],[1,'#dda022']]), '#d99b26');
    c.fillStyle = grad(c, 0, 7, 0, 19, [[0,'#3b8fe0'],[1,'#1b5ca3']]);
    G.rr(c, -12, 7, 24, 12, 1.5); c.fill();
    c.fillStyle = '#eaf4ff';
    c.fillRect(-7, 7, 14, 8);
  }

  // 桌面版 quant-core：Windows 10 经典挺拔立体斜开双页文件夹
  function desktopFolder(c) {
    c.save();
    c.shadowColor = 'rgba(10,16,28,0.34)'; c.shadowBlur = 4.5; c.shadowOffsetX = 1.5; c.shadowOffsetY = 2.5;
    // 后板（含左上阶梯折耳）
    c.lineWidth = .75;
    poly(c, [[-20,-18],[-6,-18],[-2,-14],[19,-14],[19,18],[-20,18]],
      grad(c, -20, -18, -20, 18, [[0,'#dfa32a'],[1,'#c18414']]), '#a36d0e');
    c.shadowColor = 'transparent'; c.shadowBlur = c.shadowOffsetX = c.shadowOffsetY = 0;
    // 内夹两页洁白纸页（完整收在夹板轮廓内）
    c.lineWidth = .5;
    poly(c, [[-16,-11.5],[15,-11.5],[15,15],[-16,15]], '#e8eef5', '#c6d0dc');
    poly(c, [[-15,-9.5],[16,-12],[17,15],[-15,15]],
      grad(c, -15, -12, 17, 15, [[0,'#ffffff'],[1,'#f1f5f9']]), '#c6d0dc');
    // 纸张上缘轻折接触微影
    c.fillStyle = 'rgba(110,68,8,0.18)';
    c.fillRect(-16, -8.5, 34, 1.5);
    // 明快琥珀金黄立体前盖板（微斜张开）
    c.lineWidth = .75;
    poly(c, [[-20,18],[-17,-7],[21,-7],[19,18]],
      grad(c, -17, -7, 19, 18, [[0,'#ffe588'],[.42,'#ffd154'],[1,'#ebb02d']]), '#c98d1a');
    // 顶部暖白倒角亮棱
    c.strokeStyle = 'rgba(255,252,235,0.85)'; c.lineWidth = 1.0;
    c.beginPath(); c.moveTo(-16.5, -6.3); c.lineTo(20.2, -6.3); c.stroke();
    c.restore();
  }

  // 参考图的桶口后沿被纸遮住；前沿和半透明前壁必须在纸之后画。
  function recycle(c) {
    c.save();
    c.lineJoin = c.lineCap = 'round';
    const L = [-19.5,-15.6], B = [-5.7,-20.5], R = [19.5,-13], F = [2.3,-7.7];
    const l = [-15.4,16], f = [1.7,21.4], r = [14.4,17];
    const outline = [L,B,R,r,f,l];
    const edge = (points, color, width) => {
      c.strokeStyle = color; c.lineWidth = width;
      c.beginPath(); c.moveTo(...points[0]);
      for (let i = 1; i < points.length; i++) c.lineTo(...points[i]);
      c.stroke();
    };
    c.save();
    c.shadowColor = 'rgba(10,26,47,.32)'; c.shadowBlur = 3.5; c.shadowOffsetY = 2;
    poly(c, outline, grad(c,-17,-19,10,19,[[0,'#9cbdce'],[.45,'#93a5af'],[1,'#778992']]));
    c.restore();
    poly(c,[L,B,R,F],grad(c,0,-21,0,-8,[[0,'#b6c7cd'],[1,'#526875']]));
    edge([L,B,R], '#aad9ee', 1.9);
    edge([L,B,R], '#e6f9ff', .85);

    // 不规则纸团的亮面与压暗折页共用轮廓；各层旋转错开，保留层间的暗缝。
    function paper(x,y,w,h,angle,flip=1) {
      c.save(); c.translate(x,y); c.rotate(angle); c.scale(flip*w/14,h/12);
      const face = [[-7,1],[-5.3,-3.4],[-2.2,-4.1],[.4,-6],[5.5,-4.4],[5.1,-1.7],[7,1.3],[4.4,5.3],[.6,4.8],[-2.1,6],[-6.6,3.4]];
      poly(c,face,grad(c,-2,-5,2,6,[[0,'#ffffff'],[.54,'#e6e9e8'],[1,'#9ca6ae']]));
      poly(c,[face[0],face[1],face[2],[-1.4,-.2],[-4,2]],'#fdfefe');
      poly(c,[face[2],face[3],face[4],[2,-1.5],[-1.4,-.2]],'#c2c9ce');
      poly(c,[face[3],face[4],[1.2,-3]],'#ffffff');
      poly(c,[face[5],face[6],face[7],[1.6,3.5],[3,.3]],'#b0b9be');
      poly(c,[[-4,2],[-1.4,-.2],[3,.3],[1.6,3.5],face[9]],'#f9faf9');
      poly(c,[face[10],[-4,2],[-1,3.6],face[9]],'#c9d0d2');
      c.restore();
    }
    c.save();
    poly(c,outline,'rgba(216,232,241,.14)'); c.clip();
    paper(-9,11,16,15,-.32); paper(2,13,16,14,.25,-1); paper(11,10,13,15,-.48);
    paper(-3,4,15,12,.12); paper(-13,1,13,15,.27,-1); paper(8,1,17,13,-.72);
    paper(-7,-5,17,13,-.25,-1); paper(13,-7,13,14,.16); paper(2,-6,14,13,.37);
    c.restore();
    paper(-7,-15.2,14.5,13.5,-.16);
    paper(3.6,-14.5,13,13,.37,-1);
    paper(-12,-11.2,10,9,-.22,-1);
    paper(-2,-10,12,10,.18);
    paper(9.7,-10,10,8,-.45);

    poly(c,[L,F,f,l],grad(c,-16,-12,3,21,[[0,'rgba(224,245,255,.51)'],[.52,'rgba(240,249,253,.42)'],[1,'rgba(205,217,224,.42)']]));
    poly(c,[F,R,r,f],grad(c,1,0,18,3,[[0,'rgba(164,179,188,.52)'],[.68,'rgba(146,161,172,.55)'],[1,'rgba(185,205,216,.45)']]));
    poly(c,[L,[-17.1,-14.7],[-13.6,15.3],l], '#cde8f5b8');
    poly(c,[R,[17,-12.1],[12.9,16.2],r], '#b3d4e6b2');
    poly(c,[F,[3.2,-8],[2.7,20.9],f,[.2,20.9],[.6,-8.3]], '#eef9ff84');
    edge([l,f,r], '#a6b6be', 1.3);
    edge([[-14.8,14.8],[1.6,20],[13.8,15.9]], '#dce7eabb', 1.7);
    edge([l,L,F,R,r], '#baddf1', 1.05);
    edge([L,F,R], '#e4f8ff', 1.45);
    edge([[-19,-14.4],[2.3,-6.5],[19,-11.8]], '#9fc0d17a', .7);
    edge([[-18.8,-14.6],[-14.9,15]], '#f0fbffbf', .8);
    c.save();
    c.transform(.82,.25,.08,.90,-9.0,2.6);
    const blueGrad = grad(c, -9, -9, 9, 9, [[0, '#1692de'], [.52, '#0e78c8'], [1, '#085da6']]);
    c.lineCap = 'butt'; c.lineJoin = 'round'; c.lineWidth = 2.75;
    for (let i = 0; i < 3; i++) {
      c.save();
      c.rotate(i * Math.PI * 2 / 3 - 0.12);
      c.strokeStyle = blueGrad;
      c.beginPath();
      c.moveTo(-2.7, -4.4); c.lineTo(0, -9.2); c.lineTo(2.4, -4.9);
      c.stroke();
      poly(c, [[0.5, -4.0], [5.1, -2.1], [4.9, -6.9]], blueGrad);
      c.restore();
    }
    c.restore();

    c.restore();
  }

  // Win10 的 PDF 图标取决于关联的阅读器。带适当圆角的折角白页与连续三环丝带。
  function pdfIcon(c) {
    c.save();
    c.lineWidth = .75; c.lineJoin = 'round';
    const r = 3.0;
    const docPath = () => {
      c.beginPath();
      c.moveTo(-16 + r, -22);
      c.lineTo(6.2, -22);
      c.lineTo(16, -12.2);
      c.lineTo(16, 22 - r);
      c.arcTo(16, 22, 16 - r, 22, r);
      c.lineTo(-16 + r, 22);
      c.arcTo(-16, 22, -16, 22 - r, r);
      c.lineTo(-16, -22 + r);
      c.arcTo(-16, -22, -16 + r, -22, r);
      c.closePath();
    };
    c.shadowColor = 'rgba(21,31,46,.28)'; c.shadowBlur = 2.6; c.shadowOffsetY = 1.4;
    docPath();
    c.fillStyle = grad(c, 0, -22, 0, 22, [[0,'#fff'],[.7,'#fbfbfb'],[1,'#e9ecef']]);
    c.fill();
    c.shadowColor = 'transparent'; c.shadowBlur = c.shadowOffsetY = 0;

    c.save();
    docPath();
    c.clip();
    // 折角柔影与微圆角折页
    poly(c, [[6.0,-12.2],[16,-12.2],[16,-9.6],[7.6,-9.6]], 'rgba(15,23,42,0.12)');
    c.beginPath();
    c.moveTo(6.2, -22);
    c.lineTo(6.2, -12.2 - 1.8);
    c.arcTo(6.2, -12.2, 6.2 + 1.8, -12.2, 1.8);
    c.lineTo(16, -12.2);
    c.closePath();
    c.fillStyle = grad(c, 6.2, -12.2, 10.5, -17, [[0,'#dfe5e9'],[1,'#fefefe']]);
    c.fill();
    c.strokeStyle = '#a5afb5'; c.lineWidth = .65; c.stroke();

    // 连续三环红色丝带
    c.beginPath();
    c.moveTo(-10,7);
    c.bezierCurveTo(-12.6,3.8,1.7,-1.3,7.8,-1.3);
    c.bezierCurveTo(14,-1.3,11.3,4,6,1.5);
    c.bezierCurveTo(.7,-1,-5.9,-13.5,-2.1,-14.2);
    c.bezierCurveTo(2.1,-15,-2.1,-.5,-6.5,5.5);
    c.bezierCurveTo(-7.6,7,-9.1,8.1,-10,7);
    c.closePath(); c.strokeStyle = '#dc241e'; c.lineWidth = 1.78; c.stroke();

    // 底部红签自然裁切进页面圆角内
    c.fillStyle = grad(c, 0, 10, 0, 22, [[0,'#e22b23'],[1,'#c11c19']]);
    c.fillRect(-16, 10, 32, 12);
    c.fillStyle = 'rgba(255,255,255,0.20)';
    c.fillRect(-16, 10, 32, .7);
    c.fillStyle = 'white'; c.font = '700 9.6px ' + G.FONT.UI;
    c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText('PDF', 0, 19.3);
    c.restore();

    docPath();
    c.strokeStyle = '#949da6'; c.lineWidth = .75; c.stroke();
    c.restore();
  }

  // 44×44 中性白底；复用 A 的原矢量轮廓，仅在桌面实例里换色。
  function agIcon(c) {
    c.save();
    c.shadowColor = 'rgba(18,28,47,.28)'; c.shadowBlur = 4.5; c.shadowOffsetX = .6; c.shadowOffsetY = 1.9;
    G.rr(c, -22, -22, 44, 44, 9);
    c.fillStyle = grad(c, -22, -22, 22, 22, [[0,'#ffffff'],[.78,'#ffffff'],[1,'#f9fafc']]);
    c.fill();
    c.shadowColor = 'transparent'; c.shadowBlur = c.shadowOffsetX = c.shadowOffsetY = 0;
    c.strokeStyle = 'rgba(44,60,88,.15)'; c.lineWidth = .65;
    G.rr(c, -21.675, -21.675, 43.35, 43.35, 8.675); c.stroke();

    // 在独立小画布上用原徽标的 alpha 着色，避免改动其他场景的配色。
    const mark = document.createElement('canvas');
    const size = mark.width = mark.height = Math.ceil(44 * G.LS);
    const m = mark.getContext('2d');
    G.drawAgLogo(m, size / 2, size / 2, size * 48 / 44);
    m.globalCompositeOperation = 'source-in';
    // 配色取自片中 Gemini 四芒星的那套色：湖绿 → 天青 → 紫 → 珊瑚粉 → 琥珀，四色向中心汇合。
    m.fillStyle = grad(m, size * .16, size * .84, size * .80, size * .14,
      [[0,'#2fd6c4'],[.26,'#5496ff'],[.50,'#9585ff'],[.74,'#ff7696'],[1,'#ffc45c']]);
    m.fillRect(0, 0, size, size);
    // 四芒星中心那枚透亮白芯同样落到 A 的腰部，让多色收进同一点而不是五段色带。
    m.globalCompositeOperation = 'source-atop';
    const core = m.createRadialGradient(size * .50, size * .52, 0, size * .50, size * .52, size * .30);
    core.addColorStop(0, 'rgba(255,255,255,.62)');
    core.addColorStop(.45, 'rgba(255,255,255,.20)');
    core.addColorStop(1, 'rgba(255,255,255,0)');
    m.fillStyle = core;
    m.fillRect(0, 0, size, size);
    c.drawImage(mark, -22, -22, 44, 44);
    c.restore();
  }

  // 均衡折行：不拆散 Fx、.pdf 等英文/扩展名 token，完整保留文件名
  function wrapLabel(c, text, maxW) {
    const tokens = text.match(/[A-Za-z0-9._-]+|[一-鿿]|[^\s]/g) || [text];
    const lines = [''];
    for (const tk of tokens) {
      const i = lines.length - 1;
      const next = lines[i] + tk;
      if (lines[i] && c.measureText(next).width > maxW) lines.push(tk);
      else lines[i] = next;
    }
    return lines;
  }

  function desktop(wallpaper) {
    const w = document.createElement('canvas'); w.width = G.SW; w.height = G.SH;
    const c = w.getContext('2d'); c.scale(G.LS, G.LS);

    if (wallpaper && wallpaper.width > 0 && wallpaper.height > 0) {
      const k = Math.max(G.LW / wallpaper.width, G.LH / wallpaper.height);
      const dw = wallpaper.width * k, dh = wallpaper.height * k;
      c.drawImage(wallpaper, (G.LW - dw) / 2, (G.LH - dh) / 2, dw, dh);
      c.fillStyle = 'rgba(8,12,20,0.06)';
      c.fillRect(0, 0, G.LW, G.LH);
      const shield = c.createRadialGradient(66, 165, 30, 66, 165, 360);
      shield.addColorStop(0, 'rgba(8,14,24,0.11)');
      shield.addColorStop(.55, 'rgba(8,14,24,0.04)');
      shield.addColorStop(1, 'rgba(8,14,24,0)');
      c.fillStyle = shield;
      c.fillRect(0, 0, 520, 560);
    } else {
      c.fillStyle = grad(c, 0, 950, 2560, 440, [[0,'#007bbb'],[.29,'#0089d0'],[.66,'#0060b0'],[1,'#102969']]);
      c.fillRect(0, 0, G.LW, G.LH);
    }

    const items = [
      [0, '回收站', recycle],
      [1, '重大历史机遇', desktopFolder],
      [2, '海水过滤器和电鳗发电器对Fx市场行情的影响.pdf', pdfIcon],
      [3, 'Antigoogle', agIcon],
    ];
    items.forEach(([i, name, glyph]) => {
      c.save();
      c.translate(64, 52 + i * 114);
      glyph(c);
      c.shadowColor = 'transparent'; c.shadowBlur = c.shadowOffsetY = 0;

      c.font = '400 14.5px ' + G.FONT.UI;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      const lines = wrapLabel(c, name, 118);
      lines.forEach((line, li) => {
        const ly = 39 + li * 16.5;
        c.fillStyle = '#ffffff';
        c.shadowColor = 'rgba(0,0,0,0.75)'; c.shadowBlur = 5.0; c.shadowOffsetY = 1.2;
        c.fillText(line, 0, ly);
        c.shadowColor = 'rgba(0,0,0,0.92)'; c.shadowBlur = 1.6; c.shadowOffsetY = .9;
        c.fillText(line, 0, ly);
      });
      c.restore();
    });
    return w;
  }

  function taskbar(c, t) {
    const y = 1390, mid = 1415, end = G.LW, ui = G.FONT.UI;
    c.save();
    c.fillStyle = grad(c, 0, y, end, y, [[0,'#121820ed'],[.5,'#141921f0'],[1,'#161b23f4']]);
    c.fillRect(0, y, end, 50);
    c.fillStyle = 'rgba(255,255,255,0.10)'; c.fillRect(0, y, end, 1);
    for (const pts of [
      [[17,1409],[24,1408],[24,1414],[17,1414]],
      [[26,1408],[35,1406.5],[35,1414],[26,1414]],
      [[17,1416],[24,1416],[24,1422],[17,1421]],
      [[26,1416],[35,1416],[35,1423.5],[26,1422]],
    ]) poly(c, pts, '#f2f3f4');

    c.save(); c.translate(77, mid); c.scale(.57, .57); explorerTaskbarIcon(c); c.restore();
    // Antigoogle 任务栏按钮只在窗口真正启动后出现（启动前桌面仅有开始与资源管理器）
    if (t >= G.T.winOpen0) {
      c.globalAlpha = clamp((t - G.T.winOpen0) / .20);
      c.fillStyle = 'rgba(255,255,255,0.11)'; c.fillRect(108, y + 1, 214, 49);
      c.fillStyle = '#76b9ed'; c.fillRect(108, y + 48, 214, 2);
      G.drawAgDesktopMark(c, 130, mid, 24);
      c.fillStyle = '#f1f3f4'; c.font = '15px ' + ui; c.textAlign = 'left'; c.textBaseline = 'middle';
      c.fillText('Antigoogle', 151, mid);
      c.globalAlpha = 1;
    }

    // 右下角托盘：严格按 Win10 间距排列，同时让「中」(x=2362) 与居中时钟/日期 (x=2456) 留出宽裕净空
    c.strokeStyle = '#f0f2f5'; c.lineWidth = 1.3; c.lineJoin = 'round'; c.lineCap = 'round';
    c.beginPath();
    // 折叠小箭头 (x=2262)
    c.moveTo(2257, mid + 2); c.lineTo(2262, mid - 3); c.lineTo(2267, mid + 2);
    // Wi-Fi 信号弧 (x=2294) + 底座圆点
    for (let i = 0; i < 3; i++) {
      const a = 7.8 - i * 2.5;
      c.moveTo(2294 - a, mid - 3 + i * 2.8);
      c.quadraticCurveTo(2294, mid - 10 + i * 3.6, 2294 + a, mid - 3 + i * 2.8);
    }
    // 音量喇叭 (x=2326)：对照电脑.webp Win10 原生紧凑比例（纤细喇叭主体宽 6px + 两道紧凑弧线，总宽约 12px，与网络图标严格均衡）
    c.moveTo(2320.0, mid - 2.4); c.lineTo(2322.6, mid - 2.4); c.lineTo(2326.0, mid - 5.6);
    c.lineTo(2326.0, mid + 5.6); c.lineTo(2322.6, mid + 2.4); c.lineTo(2320.0, mid + 2.4); c.closePath();
    c.stroke();
    c.beginPath();
    c.arc(2326.0, mid, 3.0, -0.72, 0.72);
    c.stroke();
    c.strokeStyle = 'rgba(240,242,245,0.68)';
    c.beginPath();
    c.arc(2326.0, mid, 5.6, -0.78, 0.78);
    c.stroke();
    c.strokeStyle = '#f0f2f5';
    c.fillStyle = '#f0f2f5';
    c.beginPath(); c.arc(2294, mid + 5.2, 1.3, 0, Math.PI * 2); c.fill();

    // 输入法指示「中」：聚焦时全高微亮底块，中心 x=2364
    if (t >= G.T.focus && t < G.T.send) {
      c.fillStyle = 'rgba(255,255,255,0.11)';
      c.fillRect(2350, y + 1, 28, 49);
    }
    c.save();
    c.fillStyle = '#f0f2f5';
    c.font = '15.5px ' + ui; c.textAlign = 'center'; c.textBaseline = 'middle';
    // 对齐字形本身的上下边界，不沿用启动按钮留下的文字基线。
    const { actualBoundingBoxAscent: top, actualBoundingBoxDescent: bottom } = c.measureText('中');
    const offset = Number.isFinite(top - bottom) ? (top - bottom) / 2 : 0;
    c.fillText('中', 2364, mid + offset);
    c.restore();

    // 时钟 25:61:999 / 日期 NaN/NaN/NaN 独立居中于 x=2456
    c.fillStyle = '#f0f2f5'; c.textAlign = 'center';
    c.font = '15px ' + ui; c.fillText(G.clockStr(), 2456, mid - 9);
    c.font = '13px ' + ui; c.fillText(G.dateStr(), 2456, mid + 10);

    // 操作中心通知气泡 (x=2524) + 最右端「显示桌面」分割竖线 (x=2553)
    c.beginPath();
    c.moveTo(2516, mid - 7); c.lineTo(2532, mid - 7); c.lineTo(2532, mid + 3);
    c.lineTo(2525, mid + 3); c.lineTo(2521, mid + 7); c.lineTo(2521, mid + 3);
    c.lineTo(2516, mid + 3); c.closePath(); c.stroke();
    c.fillStyle = '#f0f2f5';
    c.fillRect(2520, mid - 3.5, 8, 1);
    c.fillRect(2520, mid - 1, 6, 1);
    c.fillStyle = 'rgba(255,255,255,0.22)'; c.fillRect(end - 7, y + 1, 1, 49);
    c.restore();
  }

  G.Win10 = { desktop, taskbar, icons: { agIcon, pdfIcon, desktopFolder, recycle, explorerTaskbarIcon } };
})();
