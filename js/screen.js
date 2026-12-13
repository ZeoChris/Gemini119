'use strict';
// ============================================================================
//  screen.js —— Windows 桌面、壁纸、任务栏、Antigoogle 窗口与「巨硬窗户」Win10 报错弹窗
// ============================================================================
(() => {
  const T = G.T;
  let cv, c, wall, shellPlate, shellKey;

  // 离线只缓存已经展开的静态外壳。启动、右栏展开与代码滚动仍走完整绘制。
  function backdrop(t) {
    if (!G.offline || t <= T.winOpen1 + .18 || (t >= T.code0 && t < T.codeDone)) return wall;
    const key = t < T.send ? 'empty' : t < T.code0 ? 'chat' : 'done';
    if (shellKey !== key) {
      if (!shellPlate) {
        shellPlate = document.createElement('canvas');
        shellPlate.width = G.SW; shellPlate.height = G.SH;
      }
      const base = shellPlate.getContext('2d', { alpha: false });
      base.setTransform(1,0,0,1,0,0);
      base.drawImage(wall,0,0);
      base.setTransform(G.LS,0,0,G.LS,0,0);
      G.Antigoogle.drawShell(base,t);
      shellKey = key;
    }
    return shellPlate;
  }

  function cursorKind(t, p) {
    if (t < T.winOpen0) return 'arrow';
    const r = G.inputRect(t);
    if (t >= T.focus && t < T.send && p[0] >= r.x && p[0] <= r.x + r.w && p[1] >= r.y && p[1] <= r.y + 100) return 'ibeam';
    if (t >= T.ptOpen && t < T.ptClose) return 'hand';
    if (t >= T.sliderOpen && t <= T.sliderClose) return 'hand';
    if (t >= T.permOpen && t <= T.permCont + .1) return 'hand';
    const ctrl = G.ctrlOf(r);
    const hit = b => p[0] >= b.x && p[0] <= b.x + b.w && p[1] >= b.y && p[1] <= b.y + b.h;
    if (t < T.send && (hit(ctrl.model) || hit(ctrl.think) || hit(ctrl.perm))) return 'hand';
    return 'arrow';
  }

  function drawCursor(p, kind) {
    c.save();
    c.translate(p[0], p[1]);
    c.lineJoin = 'miter'; c.miterLimit = 6; c.lineCap = 'butt';
    const traceArrow = () => {
      c.beginPath();
      c.moveTo(0, 0); c.lineTo(0, 17.2); c.lineTo(4.1, 13.3);
      c.lineTo(7.3, 20.2); c.lineTo(9.6, 19.1); c.lineTo(6.4, 12.2); c.lineTo(11.8, 12.0);
      c.closePath();
    };
    const traceHand = () => {
      c.translate(-6, 0);
      c.beginPath();
      c.moveTo(4.5, 9.0); c.lineTo(4.5, 1.3); c.quadraticCurveTo(6.0, -.1, 7.5, 1.3);
      c.lineTo(7.5, 7.6); c.lineTo(10.5, 7.6); c.lineTo(10.5, 8.6);
      c.lineTo(13.5, 8.6); c.lineTo(13.5, 9.8); c.lineTo(16.2, 9.8);
      c.lineTo(16.2, 17.5); c.quadraticCurveTo(15.6, 21.2, 14.2, 21.5);
      c.lineTo(7.2, 21.5); c.quadraticCurveTo(5.6, 20.8, 4.5, 17.5);
      c.lineTo(1.5, 12.2); c.quadraticCurveTo(1.6, 10.6, 3.0, 11.0);
      c.lineTo(4.5, 12.8); c.closePath();
    };
    if (kind === 'arrow') {
      traceArrow();
      c.shadowColor = 'rgba(0,0,0,0.28)'; c.shadowBlur = 2.2; c.shadowOffsetX = 1.2; c.shadowOffsetY = 1.8;
      c.lineWidth = 2.0; c.strokeStyle = '#000000'; c.stroke();
      c.shadowColor = 'transparent'; c.shadowBlur = c.shadowOffsetX = c.shadowOffsetY = 0;
      c.fillStyle = '#ffffff'; c.fill();
    } else if (kind === 'hand') {
      traceHand();
      c.shadowColor = 'rgba(0,0,0,0.28)'; c.shadowBlur = 2.2; c.shadowOffsetX = 1.2; c.shadowOffsetY = 1.8;
      c.lineWidth = 2.0; c.strokeStyle = '#000000'; c.stroke();
      c.shadowColor = 'transparent'; c.shadowBlur = c.shadowOffsetX = c.shadowOffsetY = 0;
      c.fillStyle = '#ffffff'; c.fill();
      c.strokeStyle = '#000000'; c.lineWidth = 1.0;
      c.beginPath();
      c.moveTo(7.5, 7.6); c.lineTo(7.5, 11.4);
      c.moveTo(10.5, 8.6); c.lineTo(10.5, 12.0);
      c.moveTo(13.5, 9.8); c.lineTo(13.5, 12.6);
      c.stroke();
    } else {
      c.beginPath();
      c.moveTo(-3, -9); c.lineTo(-1, -8); c.lineTo(1, -8); c.lineTo(3, -9);
      c.moveTo(0, -8); c.lineTo(0, 8);
      c.moveTo(-3, 9); c.lineTo(-1, 8); c.lineTo(1, 8); c.lineTo(3, 9);
      c.lineWidth = 2.4; c.strokeStyle = '#000000'; c.stroke();
      c.lineWidth = 1.0; c.strokeStyle = '#ffffff'; c.stroke();
    }
    c.restore();
  }

  // Win10 桌面图标选中态：悬停浅蓝底，双击两次脉冲，窗口打开后淡出
  const AG_ICON = { box: { x: 34, y: 364, w: 60, h: 60 }, label: { x: 24, y: 424, w: 80, h: 19 } };
  function drawIconState(t) {
    if (t < T.iconHover || t > T.winOpen1 + .18) return;
    const out = 1 - sstep(T.winOpen1, T.winOpen1 + .18, t);
    const hov = sstep(T.iconHover, T.iconHover + .10, t) * out;
    const sel = (t >= T.iconClick1 ? 1 : 0) * out;
    let pulse = 0;
    for (const tc of [T.iconClick1, T.iconClick2]) if (t >= tc) pulse = Math.max(pulse, Math.exp(-(t - tc) / .05));
    const { box, label } = AG_ICON;
    c.save();
    c.fillStyle = `rgba(0,120,215,${clamp(.34 * sel + .10 * hov + .22 * pulse)})`;
    // 选中框染色桌面，不染色快捷方式本身的白色底板。
    c.beginPath();
    c.rect(box.x, box.y, box.w, box.h);
    c.roundRect(42, 372, 44, 44, 9);
    c.fill('evenodd');
    c.strokeStyle = `rgba(140,200,255,${clamp(.55 * sel + .22 * hov)})`; c.lineWidth = 1;
    c.strokeRect(box.x + .5, box.y + .5, box.w - 1, box.h - 1);
    c.fillStyle = sel > 0 ? `rgba(0,120,215,${clamp(.92 * sel + .25 * pulse)})` : `rgba(255,255,255,${.16 * hov})`;
    c.fillRect(label.x, label.y, label.w, label.h);
    c.font = '400 14.5px ' + G.FONT.UI; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#ffffff'; c.fillText('Antigoogle', 64, 433);
    c.restore();
  }

  // Win10 DWM 报错弹窗：「巨硬窗户」，纯正 32px #0078D7 标题栏 + 扁平纯红白叉 + 焦点虚线确定键
  function drawSystemError(ctx) {
    const seconds = G.warningSeconds;
    const partA = '错不起，亲爱的用户，您的电脑疑似被不小心删除了，系统将会尝试在';
    const secTxt = seconds + '秒';
    const partB = '后重启您的电脑。当然，届时可能连一点轩然小波都不会掀起，请不要在意。';
    const partC = '另外，我们发现，根本就没有您在运行的这样的程序！！！';

    const w = 760, titleH = 32, footH = 54, padX = 86, maxW = 636, lineH = 27;
    ctx.save();
    ctx.font = '16.5px ' + G.FONT.UI;

    // 「您的电脑」这类称谓词不允许被换行拆开
    const ATOMS = ['您的电脑'];
    const tokenize = (txt) => {
      const out = [];
      for (let i = 0; i < txt.length;) {
        const hit = ATOMS.find(a => txt.startsWith(a, i));
        if (hit) { out.push(hit); i += hit.length; } else { out.push(txt[i]); i++; }
      }
      return out;
    };

    const wrapRuns = (runs) => {
      const lines = [[]];
      const lineWidth = (arr) => {
        let sum = 0;
        for (const r of arr) {
          ctx.font = (r.bold ? '700 ' : '400 ') + '16.5px ' + G.FONT.UI;
          sum += ctx.measureText(r.txt).width;
        }
        return sum;
      };
      for (const run of runs) {
        ctx.font = (run.bold ? '700 ' : '400 ') + '16.5px ' + G.FONT.UI;
        for (const tok of tokenize(run.txt)) {
          const cur = lines[lines.length - 1];
          const wNow = lineWidth(cur) + ctx.measureText(tok).width;
          if (cur.length && wNow > maxW && !'，。！'.includes(tok[0])) {
            lines.push([{ txt: tok, bold: run.bold, col: run.col }]);
          } else {
            const tail = cur[cur.length - 1];
            if (tail && tail.bold === run.bold && tail.col === run.col) tail.txt += tok;
            else cur.push({ txt: tok, bold: run.bold, col: run.col });
          }
        }
      }
      return lines;
    };

    const lines1 = wrapRuns([
      { txt: partA, bold: false, col: '#161616' },
      { txt: secTxt, bold: true, col: '#c42b1c' },
      { txt: partB, bold: false, col: '#161616' },
    ]);
    const lines2 = wrapRuns([{ txt: partC, bold: false, col: '#161616' }]);

    const bodyH = 26 + lines1.length * lineH + 12 + lines2.length * lineH + 24;
    const h = titleH + bodyH + footH;
    const x = Math.round((G.LW - w) / 2), y = Math.round((G.LH - h) / 2) - 18;
    ctx.translate(x, y);

    // 双层 DWM 窗口阴影
    ctx.shadowColor = 'rgba(0,0,0,0.32)'; ctx.shadowBlur = 32; ctx.shadowOffsetY = 12;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
    ctx.shadowColor = 'rgba(0,0,0,0.20)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
    ctx.fillRect(0, 0, w, h);
    ctx.shadowColor = 'transparent'; ctx.shadowBlur = ctx.shadowOffsetY = 0;

    // 标题栏：纯正 Win10 32px 主题蓝 #0078D7
    ctx.fillStyle = '#0078D7';
    ctx.fillRect(1, 1, w - 2, titleH - 1);

    // 左上 4 格经典白窗徽标
    ctx.fillStyle = '#ffffff';
    for (const [wx, wy] of [[14, 10], [21, 10], [14, 17], [21, 17]]) ctx.fillRect(wx, wy, 5.5, 5.5);
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.font = '400 13.5px ' + G.FONT.UI;
    ctx.fillText('巨硬窗户', 34, 16.5);

    // 右上干净纯白关闭 ×
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.05; ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.moveTo(w - 27, 11); ctx.lineTo(w - 17, 21);
    ctx.moveTo(w - 17, 11); ctx.lineTo(w - 27, 21);
    ctx.stroke();

    // Win10 现代扁平纯红底白叉图标
    const ix = 44, iy = titleH + 46, ir = 18.5;
    ctx.save();
    const rg = ctx.createLinearGradient(ix, iy - ir, ix, iy + ir);
    rg.addColorStop(0, '#dc322c'); rg.addColorStop(1, '#b81d18');
    ctx.beginPath(); ctx.arc(ix, iy, ir, 0, Math.PI * 2);
    ctx.fillStyle = rg; ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.2; ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.moveTo(ix - 7, iy - 7); ctx.lineTo(ix + 7, iy + 7);
    ctx.moveTo(ix + 7, iy - 7); ctx.lineTo(ix - 7, iy + 7);
    ctx.stroke();
    ctx.restore();

    // 正文两段排版
    ctx.textBaseline = 'top'; ctx.textAlign = 'left';
    let yy = titleH + 26;
    const drawLines = (lines) => {
      for (const segs of lines) {
        let xx = padX;
        for (const s of segs) {
          ctx.font = (s.bold ? '700 ' : '400 ') + '16.5px ' + G.FONT.UI;
          ctx.fillStyle = s.col;
          ctx.fillText(s.txt, xx, yy);
          xx += ctx.measureText(s.txt).width;
        }
        yy += lineH;
      }
    };
    drawLines(lines1);
    yy += 12;
    drawLines(lines2);

    // 底栏：#F0F0F0 + 顶线 #DFDFDF + Win10 焦点确定按钮
    const fy = h - footH;
    ctx.fillStyle = '#F0F0F0'; ctx.fillRect(1, fy, w - 2, footH - 1);
    ctx.fillStyle = '#DFDFDF'; ctx.fillRect(1, fy, w - 2, 1);

    const bx = w - 114, by = fy + 12, bw = 96, bh = 30;
    ctx.fillStyle = '#E5F1FB'; ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = '#0078D7'; ctx.lineWidth = 2; ctx.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);
    ctx.save();
    ctx.strokeStyle = '#222222'; ctx.lineWidth = 1; ctx.setLineDash([1, 2]);
    ctx.strokeRect(bx + 4.5, by + 4.5, bw - 9, bh - 9);
    ctx.restore();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '400 14px ' + G.FONT.UI; ctx.fillStyle = '#111111';
    ctx.fillText('确定', bx + bw / 2, by + bh / 2 + .5);

    // 活动窗口 1px #0078D7 外边框
    ctx.strokeStyle = '#0078D7'; ctx.lineWidth = 1;
    ctx.strokeRect(.5, .5, w - 1, h - 1);
    ctx.restore();
  }

  G.Screen = {
    init(wallpaper) {
      cv = document.createElement('canvas');
      cv.width = G.SW; cv.height = G.SH;
      c = cv.getContext('2d', { alpha: false });
      shellPlate = shellKey = null;
      wall = G.Win10.desktop(wallpaper);
      this.cv = cv;
      return cv;
    },
    draw(t) {

      c.setTransform(1, 0, 0, 1, 0, 0);
      if (t < T.wake) {
        c.fillStyle = '#12171e'; c.fillRect(0, 0, G.SW, G.SH);
        return;
      }

      const plate = backdrop(t);
      c.drawImage(plate, 0, 0);
      c.setTransform(G.LS, 0, 0, G.LS, 0, 0);
      drawIconState(t);
      // 双击图标后才启动 Antigoogle：Win10 窗口淡入并由 0.90 轻微放大到位
      if (t >= T.winOpen0) {
        const k = inv(T.winOpen0, T.winOpen1, t);
        const s = lerp(.90, 1, E.o3(k));
        const w = G.UI.win, cx = w.x + w.w / 2, cy = w.y + w.h / 2;
        c.save();
        c.globalAlpha = E.o2(clamp(k / .65));
        if (k < 1) { c.translate(cx, cy); c.scale(s, s); c.translate(-cx, -cy); }
        G.Antigoogle.draw(c, t, plate !== wall);
        c.restore();
      }
      G.Win10.taskbar(c, t);

      if (t >= T.error) drawSystemError(c);
      const cur = G.cursorAt(t);
      if (t >= T.desk && t < T.stageIn) drawCursor(cur, cursorKind(t, cur));

      // 唤醒淡入
      if (t < T.desk + .25) {
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.fillStyle = `rgba(0,0,0,${1 - clamp((t - T.wake) / .45)})`;
        c.fillRect(0, 0, G.SW, G.SH);
      }

      c.setTransform(1, 0, 0, 1, 0, 0);
    },
  };
})();
