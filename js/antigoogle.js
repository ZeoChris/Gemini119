'use strict';
// ============================================================================
//  antigoogle.js —— Antigoogle 桌面端（深色主题）：
//    品牌标识（Antigravity SVG + Antigoogle）、简体中文界面、元素周期表选模器（含119 銡）、
//    红外-紫外光谱爆表拖动条、bypass permissions 开关、搜索2亿语料、文档预览器底部67676767行
// ============================================================================
(() => {
  const T = G.T, L = G.UI;

  const UI    = '"Gemonis Sans", "Gemonis Serif", sans-serif';
  const SERIF = '"Gemonis Serif", serif';
  const MONO  = 'Consolas, "Gemonis Sans", "Gemonis Serif", monospace';
  const CODE  = MONO;
  G.FONT = { UI, SERIF, MONO };

  const C = G.CL = {
    win: '#13161d', side: '#0f1117', center: '#0c0e13', right: '#101319',
    card: '#151820', card2: '#1d222d', codeBg: '#0c0e13', gutter: '#0f1218',
    line: 'rgba(255,255,255,0.062)', line2: 'rgba(255,255,255,0.115)',
    text: '#f0f3f8', t2: '#bcc4d3', t3: '#7e889b', t4: '#545e70',
    blue: '#84b1f8', green: '#72c994', red: '#f0827a', amber: '#f5cc66',
    purple: '#c48df9',
  };

  function grad(c, x, y, x1, y1, stops) {
    const g = c.createLinearGradient(x, y, x1, y1);
    for (const [p, ink] of stops) g.addColorStop(p, ink);
    return g;
  }

  const rr = G.rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  function label(c, text, x, y, size = 15, ink = C.text, weight = 400, face = UI, maxW) {
    c.font = `${weight} ${size}px ${face}`;
    c.fillStyle = ink;
    if (maxW != null) c.fillText(text, x, y, maxW);
    else c.fillText(text, x, y);
  }
  function wrapText(c, text, maxW, size, weight = 400, face = UI) {
    c.font = `${weight} ${size}px ${face}`;
    const lines = [''];
    for (const ch of text) {
      const i = lines.length - 1;
      const next = lines[i] + ch;
      if (lines[i] && c.measureText(next).width > maxW && !'，。！？…、）'.includes(ch)) {
        lines.push(ch);
      } else {
        lines[i] = next;
      }
    }
    return lines;
  }
  function rule(c, x, y, w, h = 1, ink = C.line) {
    c.fillStyle = ink; c.fillRect(x, y, w, h);
  }
  function surface(c, x, y, w, h, radius, ink, edge) {
    c.fillStyle = ink; rr(c, x, y, w, h, radius); c.fill();
    if (edge) {
      c.strokeStyle = edge; c.lineWidth = 1;
      rr(c, x + .5, y + .5, w - 1, h - 1, radius); c.stroke();
    }
  }

  // 以中心为原点的极简线性图标；减少冗余线段，提升 14px 尺度清晰度。
  const icons = Object.fromEntries(Object.entries({
    plus: 'M-6 0H6M0 -6V6',
    newChat: 'M-6 -5H0M-6 -5V5H4V0M-1 1L6 -6',
    history: 'M-5 -3A6.5 6.5 0 1 1 -6 3M-6 -7V-2H-1M0 -3V0L3 2',
    calendar: 'M-6 -5H6V6H-6ZM-6 -1H6M-3 -7V-3M3 -7V-3',
    agent: 'M0 -6.5L5.8 -3.2V3.2L0 6.5L-5.8 3.2V-3.2ZM0 -1.5A1.5 1.5 0 1 1 0 1.5',
    folder: 'M-7 5V-5H-1L1 -3H7V5Z',
    chat: 'M-6 -5H6V4H-1L-4 7V4H-6Z',
    sliders: 'M-6 -3H6M-6 3H6M-2 -5V-1M2 1V5',
    chevron: 'M-3 -1.5L0 1.5L3 -1.5',
    min: 'M-6 0H6',
    max: 'M-5.5 -5.5H5.5V5.5H-5.5Z',
    close: 'M-5.5 -5.5L5.5 5.5M5.5 -5.5L-5.5 5.5',
    search: 'M4 -1.5A5.5 5.5 0 1 1 -7 -1.5A5.5 5.5 0 1 1 4 -1.5ZM2.5 2.5L7 7',
    code: 'M-3 -4L-7 0L-3 4M3 -4L7 0L3 4M1 -6L-1 6',
    terminal: 'M-5 -3.5L-1 0L-5 3.5M1 3.5H6',
    doc: 'M-5 -7H2L5 -4V7H-5ZM2 -7V-4H5M-2 0H2M-2 3H2',
    browser: 'M-7 -6H7V6H-7ZM-7 -2H7',
    play: 'M-4 -6L6 0L-4 6Z',
    check: 'M-5 0L-1 4L5 -4',
    shield: 'M0 -7L6 -5V0Q6 4 0 7Q-6 4 -6 0V-5ZM-2 0L0 2L3 -2',
    warn: 'M0 -7L7 6H-7ZM0 -2V1M0 3.5V4',
    send: 'M0 6V-6M-5 -1L0 -6L5 -1',
  }).map(([name, path]) => [name, new Path2D(path)]));
  function icon(c, name, x, y, ink = C.t3, scale = 1, square = false) {
    c.save(); c.translate(x, y); c.scale(scale, scale);
    c.strokeStyle = ink; c.lineWidth = 1.35;
    c.lineCap = square ? 'butt' : 'round'; c.lineJoin = square ? 'miter' : 'round';
    c.stroke(icons[name]); c.restore();
  }

  // Antigravity 官方 SVG 路径（viewBox 0 0 180 180）纯 2D 绘制
  const AG_PATH = new Path2D('M144.248 149.062C151.748 154.688 162.998 150.938 152.685 140.625C121.748 110.625 128.31 28.125 89.8727 28.125C51.4352 28.125 57.9977 110.625 27.0602 140.625C15.8102 151.875 27.9977 154.688 35.4977 149.062C64.5602 129.375 62.6852 94.6875 89.8727 94.6875C117.06 94.6875 115.185 129.375 144.248 149.062Z');
  function drawLogo(c, x, y, size) {
    c.save();
    c.translate(x - size / 2, y - size / 2);
    c.scale(size / 180, size / 180);
    c.clip(AG_PATH);
    c.fillStyle = '#3186ff'; c.fillRect(0, 0, 180, 180);
    for (const [ox, oy, r, inner, outer] of [
      [54, 44, 87, '#f7c94a', '#6db87600'],
      [64, 76, 48, '#69c388', '#69c38800'],
      [132, 37, 81, '#f26e58', '#a280e500'],
      [101, 71, 52, '#9992ebbb', '#9992eb00'],
    ]) {
      const g = c.createRadialGradient(ox, oy, 2, ox, oy, r);
      g.addColorStop(0, inner); g.addColorStop(1, outer);
      c.fillStyle = g; c.fillRect(0, 0, 180, 180);
    }
    c.restore();
  }
  G.drawAgLogo = drawLogo;

  // 桌面同款流光 A 字徽标（无白底版本，用于应用内标题栏、欢迎页、任务栏）
  const agBareCache = new Map();
  function drawAppMark(c, x, y, size) {
    const pxSize = Math.max(44, Math.ceil(size * 2));
    let mark = agBareCache.get(pxSize);
    if (!mark) {
      mark = document.createElement('canvas');
      mark.width = mark.height = pxSize;
      const m = mark.getContext('2d');
      drawLogo(m, pxSize / 2, pxSize / 2, pxSize);
      m.globalCompositeOperation = 'source-in';
      m.fillStyle = grad(m, pxSize * .16, pxSize * .84, pxSize * .80, pxSize * .14,
        [[0,'#2fd6c4'],[.26,'#5496ff'],[.50,'#9585ff'],[.74,'#ff7696'],[1,'#ffc45c']]);
      m.fillRect(0, 0, pxSize, pxSize);
      m.globalCompositeOperation = 'source-atop';
      const core = m.createRadialGradient(pxSize * .50, pxSize * .52, 0, pxSize * .50, pxSize * .52, pxSize * .30);
      core.addColorStop(0, 'rgba(255,255,255,.62)');
      core.addColorStop(.45, 'rgba(255,255,255,.20)');
      core.addColorStop(1, 'rgba(255,255,255,0)');
      m.fillStyle = core;
      m.fillRect(0, 0, pxSize, pxSize);
      agBareCache.set(pxSize, mark);
    }
    c.save();
    c.drawImage(mark, x - size / 2, y - size / 2, size, size);
    c.restore();
  }
  G.drawAgDesktopMark = drawAppMark;

  // 桌面同款 Antigoogle 图标（带白底，仅用于桌面图标）
  const agMarkCache = new Map();
  function drawAppIcon(c, x, y, size, withShadow = true) {
    const pxSize = Math.max(44, Math.ceil(size * 2));
    let mark = agMarkCache.get(pxSize);
    if (!mark) {
      mark = document.createElement('canvas');
      mark.width = mark.height = pxSize;
      const m = mark.getContext('2d');
      drawLogo(m, pxSize / 2, pxSize / 2, pxSize * 48 / 44);
      m.globalCompositeOperation = 'source-in';
      m.fillStyle = grad(m, pxSize * .16, pxSize * .84, pxSize * .80, pxSize * .14,
        [[0,'#2fd6c4'],[.26,'#5496ff'],[.50,'#9585ff'],[.74,'#ff7696'],[1,'#ffc45c']]);
      m.fillRect(0, 0, pxSize, pxSize);
      m.globalCompositeOperation = 'source-atop';
      const core = m.createRadialGradient(pxSize * .50, pxSize * .52, 0, pxSize * .50, pxSize * .52, pxSize * .30);
      core.addColorStop(0, 'rgba(255,255,255,.62)');
      core.addColorStop(.45, 'rgba(255,255,255,.20)');
      core.addColorStop(1, 'rgba(255,255,255,0)');
      m.fillStyle = core;
      m.fillRect(0, 0, pxSize, pxSize);
      agMarkCache.set(pxSize, mark);
    }
    const r = size * (9 / 44), half = size / 2;
    c.save();
    c.translate(x, y);
    if (withShadow) {
      c.shadowColor = 'rgba(10,16,30,.32)';
      c.shadowBlur = size * 0.12;
      c.shadowOffsetX = size * 0.015;
      c.shadowOffsetY = size * 0.045;
    }
    rr(c, -half, -half, size, size, r);
    c.fillStyle = grad(c, -half, -half, half, half, [[0,'#ffffff'],[.78,'#ffffff'],[1,'#f9fafc']]);
    c.fill();
    c.shadowColor = 'transparent'; c.shadowBlur = c.shadowOffsetX = c.shadowOffsetY = 0;
    c.strokeStyle = 'rgba(44,60,88,.16)'; c.lineWidth = Math.max(0.65, size * (0.65 / 44));
    rr(c, -half + c.lineWidth * .5, -half + c.lineWidth * .5, size - c.lineWidth, size - c.lineWidth, Math.max(1, r - c.lineWidth * .5));
    c.stroke();
    c.drawImage(mark, -half, -half, size, size);
    c.restore();
  }
  G.drawAgDesktopIcon = drawAppIcon;

  const GEMINI = new Path2D('M0 -1C.1 -.38 .38 -.1 1 0C.38 .1 .1 .38 0 1C-.1 .38 -.38 .1 -1 0C-.38 -.1 -.1 -.38 0 -1Z');
  // 四芒星：官方图标的神韵在于「四臂各一色、向中心汇成透亮」，这里换一套自己的配色（琥珀/珊瑚粉/天青/湖绿 + 紫心）。
  function drawGemini(c, x, y, size) {
    c.save(); c.translate(x, y); c.scale(size / 2, size / 2);
    c.clip(GEMINI);
    const base = c.createLinearGradient(-.5, -.95, .5, .95);
    base.addColorStop(0, '#ffc45c'); base.addColorStop(.45, '#9585ff'); base.addColorStop(1, '#2fd6c4');
    c.fillStyle = base; c.fillRect(-1, -1, 2, 2);
    // 四臂色团半径放大到互相重叠，颜色才能像官方那样连成一片流动渐变而不是四块色斑
    for (const [ox, oy, r, rgb] of [
      [-.86, .06, 1.18, '255,118,150'],   // 左臂：珊瑚粉
      [.90, -.04, 1.14, '84,150,255'],    // 右臂：天青
      [.06, .92, 1.08, '44,214,196'],     // 下臂：湖绿
      [-.05, -.92, 1.04, '255,200,92'],   // 上臂：琥珀
      [.02, .02, .66, '156,132,255'],     // 中心：紫
    ]) {
      const g = c.createRadialGradient(ox, oy, 0, ox, oy, r);
      g.addColorStop(0, `rgba(${rgb},.92)`); g.addColorStop(.42, `rgba(${rgb},.55)`); g.addColorStop(.78, `rgba(${rgb},.14)`); g.addColorStop(1, `rgba(${rgb},0)`);
      c.fillStyle = g; c.fillRect(-1, -1, 2, 2);
    }
    // 中心透亮：官方图标的核心是「白」，这里用一枚柔和的白芯把四色收进同一点
    const hi = c.createRadialGradient(-.04, -.05, 0, 0, 0, .56);
    hi.addColorStop(0, 'rgba(255,255,255,.86)'); hi.addColorStop(.38, 'rgba(255,255,255,.34)'); hi.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = hi; c.fillRect(-1, -1, 2, 2);
    c.restore();
  }

  // ---------------- 窗口标题栏、工作区和导航 ----------------
  function drawShell(c, t) {
    const w = L.win, cx0 = w.x + L.sideW;
    const rw = G.rightPaneW(t), cw = w.w - L.sideW - rw;
    const top = w.y + L.topH;
    const activeTitle = t >= T.send ? '请让我成为世界首富' : '新对话';
    c.save();
    c.shadowColor = 'rgba(0,0,0,0.54)'; c.shadowBlur = 46; c.shadowOffsetY = 16;
    surface(c, w.x, w.y, w.w, w.h, 12, C.win);
    c.shadowBlur = 0; c.shadowOffsetY = 0;
    rr(c, w.x, w.y, w.w, w.h, 12); c.clip();

    // 统一单色系深石墨结构：顶栏与侧栏无缝同源，主工作区沉稳下凹一层
    c.fillStyle = C.side;
    c.fillRect(w.x, w.y, w.w, L.topH);
    c.fillRect(w.x, top, L.sideW, w.h - L.topH);
    c.fillStyle = C.center;
    c.fillRect(cx0, top, cw, w.h - L.topH);
    // 顶部极细亮棱 + 清晰低调结构线
    rule(c, w.x, w.y, w.w, 1, 'rgba(255,255,255,0.075)');
    rule(c, cx0, top, 1, w.h - L.topH, C.line);
    rule(c, w.x, top - 1, w.w, 1, C.line);
    c.textBaseline = 'middle';

    // 标题栏：桌面同款无白底 Antigoogle 徽标 + 纯净品牌字标
    drawAppMark(c, w.x + 26, w.y + 24, 21);
    label(c, 'Antigoogle', w.x + 44, w.y + 24.5, 15, C.text, 700);

    const controls = ['min', 'max', 'close'];
    controls.forEach((name, i) => icon(c, name, w.x + w.w - (2.5 - i) * 46, w.y + 24, C.t3, .95, true));

    // 侧栏导航：无框原生排版，仅留纯净留白与单焦点当前会话微高亮
    const nx = w.x + 14;
    const navW = L.sideW - 28;
    const navigation = [['新建对话', 'newChat'], ['对话历史', 'history'], ['定时任务', 'calendar'], ['智能体管理', 'agent']];
    navigation.forEach(([title, glyph], i) => {
      const y = top + 34 + i * 36;
      icon(c, glyph, nx + 16, y, i === 0 ? C.t2 : C.t3, .94);
      label(c, title, nx + 34, y + .5, 13.8, i === 0 ? C.text : C.t2, i === 0 ? 500 : 400);
    });

    rule(c, nx + 4, top + 174, navW - 8, 1, C.line);
    label(c, '工作区', nx + 8, top + 202, 11.8, C.t4, 600);
    const projects = [
      ['重大历史机遇', [['订单簿微秒套利', '2小时前'], ['资金费率回测', '昨天']]],
      ['personal-vault', [[t >= T.send ? activeTitle : '未命名新会话', '现在', true]]],
    ];
    let y = top + 232;
    projects.forEach(([name, chats]) => {
      icon(c, 'folder', nx + 15, y, C.t4, .92);
      label(c, name, nx + 33, y + .5, 13.2, C.t3, 500);
      y += 28;
      chats.forEach(([title, time, selected]) => {
        if (selected) {
          surface(c, nx, y - 15, navW, 30, 8, 'rgba(255,255,255,0.058)');
        }
        icon(c, 'chat', nx + 20, y, selected ? C.blue : C.t4, .82);
        label(c, title, nx + 36, y + .5, 13.5, selected ? C.text : C.t3, selected ? 500 : 400);
        c.textAlign = 'right';
        label(c, time, w.x + L.sideW - 22, y + .5, 11.2, C.t4);
        c.textAlign = 'left';
        y += 34;
      });
      y += 12;
    });
    const foot = w.y + w.h - 25;
    rule(c, w.x, foot - 25, L.sideW, 1, C.line);
    icon(c, 'sliders', nx + 15, foot, C.t3, .92);
    label(c, '设置与偏好', nx + 34, foot + .5, 13.2, C.t3);
    c.textAlign = 'right';
    label(c, 'v2.5', w.x + L.sideW - 22, foot + .5, 11.5, C.t4, 400, CODE);
    c.textAlign = 'left';

    // 对话路径顶栏（通透一体无额外底块，仅极细底部结构线）
    const headerY = top + 24;
    const bx = cx0 + 44;
    rule(c, cx0 + 1, top + 48, cw - 1, 1, C.line);
    icon(c, 'folder', bx - 18, headerY, C.t4, .90);
    label(c, 'personal-vault', bx, headerY + .5, 13.5, C.t3);
    const pathEnd = bx + c.measureText('personal-vault').width;
    icon(c, 'chevron', pathEnd + 16, headerY, C.t4, .70);
    label(c, activeTitle, pathEnd + 30, headerY + .5, 13.8, C.text, 500);

    if (rw > 2) drawRightArtifactPane(c, t, w.x + w.w - rw, top, rw, w.h - L.topH);
    c.restore();
    c.save();
    c.strokeStyle = C.line2; c.lineWidth = 1;
    rr(c, w.x + .5, w.y + .5, w.w - 1, w.h - 1, 12); c.stroke();
    c.restore();
  }

  const FILE_NAME = 'WORLD‘s GREATEST ARTWORK.destroying.except.u:>';

  // 真实工程风格的多层级源码生成器：行长从空行、短收括号到 80+ 字符满宽链式调用自然错落，
  // 块结构、缩进深度、十六进制片号与函数名随行号确定性变化，彻底避免短循环复制粘贴感。
  const MOD_NAMES = ['telemetry_drain', 'manifold_solver', 'reserve_oracle', 'horizon_weaver', 'quota_cascade', 'entropy_router', 'clock_desync'];
  const OPS_LONG = ['reconcile_liquidity_shard', 'fold_chromatic_spectrum', 'propagate_negative_delta', 'drain_imaginary_reserve', 'pin_observer_afterimage', 'stitch_event_horizon', 'saturate_thermal_bus'];
  const TARGET_TAGS = ['"OFFSTAGE_SHARD"', '"GLOBAL_CLEARING"', '"ISO_119_VAULT"', '"ZERO_GRAVITY_BUS"', '"RESERVE_NULL_PTR"', '"CONTAINMENT_RING"'];

  function syntheticRow(ln) {
    const blk = Math.floor(ln / 29);
    const r = ln % 29;
    const h0 = Math.floor(G.hash(blk, 119) * 65536);
    const h1 = Math.floor(G.hash(ln, 307) * 65536);
    const hex0 = `0x${h0.toString(16).padStart(4, '0').toUpperCase()}`;
    const hex1 = `0x${h1.toString(16).padStart(4, '0').toUpperCase()}`;
    const mod = MOD_NAMES[blk % MOD_NAMES.length];
    const op = OPS_LONG[(ln + blk) % OPS_LONG.length];
    const tag = TARGET_TAGS[(ln * 3 + blk) % TARGET_TAGS.length];
    const shard = 16 + (h0 % 940);
    const thr = (0.12 + (h1 % 870) / 1000).toFixed(4);
    let tok;
    switch (r) {
      case 0: tok = []; break;
      case 1: tok = [['cm', `// [shard ${hex0}] ${mod}: fold causal graph and flush unclaimed quota frames`]]; break;
      case 2: tok = [['kw', 'pub fn '], ['fn', `${mod}_${hex0.slice(2).toLowerCase()}`], ['op', '('], ['id', 'bus'], ['op', ': &'], ['kw', 'mut '], ['ty', 'Bus'], ['op', ', '], ['id', 'mask'], ['op', ': '], ['ty', 'u64'], ['op', ', '], ['id', 'eps'], ['op', ': '], ['ty', 'f64'], ['op', ') -> '], ['ty', 'Result'], ['op', '<'], ['ty', 'u64'], ['op', '> {']]; break;
      case 3: tok = [['op', '    '], ['kw', 'let mut '], ['id', 'acc'], ['op', ': '], ['ty', 'u64'], ['op', ' = ('], ['id', 'mask'], ['op', ' ^ '], ['num', `${hex0}_0119`], ['op', ') '], ['kw', 'as '], ['ty', 'u64'], ['op', ';']]; break;
      case 4: tok = [['op', '    '], ['kw', 'let '], ['id', 'cfg'], ['op', ' = '], ['ty', 'PocketWorld'], ['op', '::'], ['fn', 'from_ledger'], ['op', '('], ['id', 'bus'], ['op', '.'], ['fn', 'head'], ['op', '('], ['num', String(shard)], ['op', '), '], ['st', tag], ['op', ', '], ['id', 'eps'], ['op', ');']]; break;
      case 5: tok = [['op', '    '], ['kw', 'if '], ['id', 'cfg'], ['op', '.'], ['id', 'drift'], ['op', '.'], ['fn', 'abs'], ['op', '() < '], ['num', thr], ['op', ' && !'], ['id', 'bus'], ['op', '.'], ['fn', 'is_locked'], ['op', '('], ['num', hex1], ['op', ') {']]; break;
      case 6: tok = [['op', '        '], ['kw', 'return '], ['ty', 'Ok'], ['op', '('], ['id', 'acc'], ['op', '.'], ['fn', 'rotate_left'], ['op', '('], ['num', '7'], ['op', ') ^ '], ['num', hex1], ['op', ');']]; break;
      case 7: tok = [['op', '    }']]; break;
      case 8: tok = []; break;
      case 9: tok = [['op', '    '], ['kw', 'for '], ['id', 'lane'], ['kw', ' in '], ['num', '0'], ['op', '..'], ['id', 'cfg'], ['op', '.'], ['id', 'lanes'], ['op', '.'], ['fn', 'min'], ['op', '('], ['num', '64'], ['op', ') {']]; break;
      case 10: tok = [['op', '        '], ['kw', 'let '], ['id', 'flux'], ['op', ' = '], ['id', 'bus'], ['op', '.'], ['fn', 'sample_imaginary_noise'], ['op', '('], ['id', 'lane'], ['op', ', '], ['num', hex1], ['op', ') * '], ['id', 'cfg'], ['op', '.'], ['id', 'gain'], ['op', '['], ['id', 'lane'], ['op', ' & '], ['num', '7'], ['op', '];']]; break;
      case 11: tok = [['op', '        '], ['kw', 'match '], ['id', 'bus'], ['op', '.'], ['fn', 'probe_horizon'], ['op', '('], ['id', 'lane'], ['op', ', '], ['id', 'flux'], ['op', ') {']]; break;
      case 12: tok = [['op', '            '], ['ty', 'Phase'], ['op', '::'], ['id', 'Cascade'], ['op', '('], ['id', 'w'], ['op', ') => {']]; break;
      case 13: tok = [['op', '                '], ['id', 'acc'], ['op', ' = '], ['id', 'acc'], ['op', '.'], ['fn', 'wrapping_add'], ['op', '('], ['fn', op], ['op', '('], ['id', 'w'], ['op', ', '], ['num', hex0], ['op', ', '], ['id', 'eps'], ['op', '));']]; break;
      case 14: tok = [['op', '                '], ['ty', 'PaintedSky'], ['op', '::'], ['fn', 'fold_horizon'], ['op', '('], ['id', 'bus'], ['op', ', '], ['st', tag], ['op', ', '], ['id', 'flux'], ['op', ' + '], ['num', thr], ['op', ')?;']]; break;
      case 15: tok = [['op', '            }']]; break;
      case 16: tok = [['op', '            '], ['ty', 'Phase'], ['op', '::'], ['id', 'Underflow'], ['op', ' => '], ['fn', 'rewind_tableau'], ['op', '('], ['id', 'bus'], ['op', ', '], ['id', 'lane'], ['op', ', '], ['ty', 'Gm'], ['op', '::'], ['id', 'ChromaticDebt'], ['op', '),']]; break;
      case 17: tok = [['op', '            '], ['ty', 'Phase'], ['op', '::'], ['id', 'Dormant'], ['op', ' => '], ['kw', 'continue'], ['op', ',  '], ['cm', '// idle lane skipped']]; break;
      case 18: tok = [['op', '        }']]; break;
      case 19: tok = [['op', '        '], ['kw', 'if '], ['id', 'lane'], ['op', ' % '], ['num', '4'], ['op', ' == '], ['num', '3'], ['op', ' { '], ['id', 'bus'], ['op', '.'], ['fn', 'commit_barrier'], ['op', '('], ['id', 'acc'], ['op', ', '], ['num', hex1], ['op', '); }']]; break;
      case 20: tok = [['op', '    }']]; break;
      case 21: tok = []; break;
      case 22: tok = [['op', '    '], ['kw', 'let '], ['id', 'sum'], ['op', ' = '], ['id', 'cfg'], ['op', '.'], ['id', 'nodes'], ['op', '.'], ['fn', 'iter'], ['op', '().'], ['fn', 'filter'], ['op', '(|'], ['id', 'n'], ['op', '| '], ['id', 'n'], ['op', '.'], ['id', 'w'], ['op', ' > '], ['num', '0.0'], ['op', ').'], ['fn', 'fold'], ['op', '('], ['id', 'acc'], ['op', ', |'], ['id', 'a'], ['op', ', '], ['id', 'n'], ['op', '| '], ['id', 'a'], ['op', ' ^ '], ['id', 'n'], ['op', '.'], ['id', 'sig'], ['op', ');']]; break;
      case 23: tok = [['op', '    '], ['cm', '// hand off partial collapse to next frame without waiting on remote ACK']]; break;
      case 24: tok = [['op', '    '], ['id', 'bus'], ['op', '.'], ['fn', 'yield_universe'], ['op', '('], ['ty', 'PaperUniverse'], ['op', ' { '], ['id', 'shard'], ['op', ': '], ['num', String(shard)], ['op', ', '], ['id', 'sum'], ['op', ', '], ['id', 'remaining_frames'], ['op', ': '], ['num', '0'], ['op', ' })?;']]; break;
      case 25: tok = [['op', '    '], ['fn', 'assert_monotonic'], ['op', '('], ['id', 'sum'], ['op', ', '], ['num', hex0], ['op', ', '], ['st', '"quota_cascade_invariant"'], ['op', ');']]; break;
      case 26: tok = [['op', '    '], ['ty', 'Ok'], ['op', '('], ['id', 'sum'], ['op', '.'], ['fn', 'wrapping_mul'], ['op', '('], ['num', '0x9E37_79B9'], ['op', '))']]; break;
      case 27: tok = [['op', '}']]; break;
      default: tok = [['cm', `// --- end of ${mod}::${hex0} (${shard} lanes verified) ---`]]; break;
    }
    return { ln, tok };
  }

  // ---------------- 右侧文档预览器 ----------------
  function drawRightArtifactPane(c, t, px, py, pw, ph) {
    c.save();
    c.beginPath(); c.rect(px, py, pw, ph); c.clip();
    rule(c, px, py, pw, ph, C.right);
    rule(c, px, py, 1, ph, C.line);
    rule(c, px, py + 48, pw, 1, C.line);
    c.textBaseline = 'middle';
    const tabs = [['终端', 'terminal', 76], ['文档预览器', 'doc', 120], ['浏览器', 'browser', 90]];
    let tx = px + 14;
    tabs.forEach(([name, glyph, width], i) => {
      const active = i === 1;
      icon(c, glyph, tx + 11, py + 24, active ? C.blue : C.t4, .92);
      label(c, name, tx + 27, py + 24.5, 13.5, active ? C.text : C.t3, active ? 600 : 400);
      if (active) {
        rr(c, tx + 4, py + 46, width - 8, 2, 1);
        c.fillStyle = C.blue; c.fill();
      }
      tx += width + 4;
    });
    if (pw < 300) { c.restore(); return; }

    const fbarY = py + 49;
    c.fillStyle = C.gutter;
    c.fillRect(px + 1, fbarY, pw - 1, 38);
    icon(c, 'code', px + 24, fbarY + 19, C.blue, .92);
    label(c, FILE_NAME, px + 42, fbarY + 19.5, 13.8, C.t2, 400, CODE);
    rule(c, px + 1, fbarY + 38, pw - 1, 1, C.line);
    const boxX = px + 1, boxY = fbarY + 39, boxW = pw - 1, boxH = ph - (boxY - py) - 62;
    rule(c, boxX, boxY, boxW, boxH + 21, C.codeBg);
    const gutterW = 94;
    rule(c, boxX, boxY, gutterW, boxH + 21, C.gutter);
    rule(c, boxX + gutterW, boxY, 1, boxH + 21, 'rgba(255,255,255,0.036)');

    // 计算当前行号进度（code0 -> codeDone = 6.7s 内冲向 67676767）
    const k = clamp((t - T.code0) / (T.codeDone - T.code0), 0, 1);
    const done = t >= T.codeDone;

    c.save();
    c.beginPath(); c.rect(boxX + 1, boxY, boxW - 14, boxH + 20); c.clip();

    const TOK_COL = {
      kw: '#d5a7bc', fn: '#c5b3e3', ty: '#d4b581', st: '#a4c8e7',
      num: '#a7bbde', cm: '#8d95a2', op: '#d8dde6', id: '#a0c6b1',
    };

    const rowH = 27, lastY = boxY + boxH + 6;
    const totalVisRows = Math.ceil((boxH + 20) / rowH) + 1;
    const codeX0 = boxX + gutterW + 16;
    const indentPx = 31.8; // 4 spaces in 14.5px monospace

    const drawIndentGuides = (toks, yy) => {
      if (!toks.length) return;
      const first = toks[0][1];
      let sp = 0;
      while (sp < first.length && first[sp] === ' ') sp++;
      const levels = Math.floor(sp / 4);
      if (levels <= 0) return;
      c.fillStyle = 'rgba(255,255,255,0.042)';
      for (let lv = 0; lv < levels; lv++) {
        c.fillRect(Math.round(codeX0 + lv * indentPx) + .5, yy - rowH / 2, 1, rowH);
      }
    };

    if (!done) {
      // 高速编写中：代码与行号瀑布暴涨（结合真实行号与时间步进，呈现连贯错落的工程源码流）
      const curTopLn = Math.floor(67676767 * Math.pow(k, 1.35));
      const streamStep = Math.floor((t - T.code0) * 34);
      const rows = totalVisRows;
      for (let i = 0; i < rows; i++) {
        const yy = lastY - (rows - 1 - i) * rowH;
        const ln = Math.max(1, curTopLn - (rows - 1 - i));
        c.font = `13px ${CODE}`; c.fillStyle = C.t3; c.textAlign = 'right';
        c.fillText(curTopLn < rows ? String(i + 1) : String(ln), boxX + gutterW - 14, yy); c.textAlign = 'left';
        const row = syntheticRow(streamStep + i + 17);
        drawIndentGuides(row.tok, yy);
        let x = codeX0;
        c.font = `14.5px ${CODE}`;
        for (const [tp, txt] of row.tok) {
          c.fillStyle = TOK_COL[tp];
          c.fillText(txt, x, yy);
          x += c.measureText(txt).width;
        }
      }
    } else {
      // 定格在文档预览器最底部！仅显示最底部代码，左侧行号清楚标出 67676767
      const tail = G.FINAL_CODE_LINES;
      const n = Math.max(0, totalVisRows - tail.length);
      const lines = Array.from({ length: n }, (_, i) => syntheticRow(tail[0].ln - n + i)).concat(tail);
      const startY = lastY - (lines.length - 1) * rowH;
      lines.forEach((line, idx) => {
        const yy = startY + idx * rowH;
        const isLast = line.ln === 67676767;
        if (isLast) {
          rule(c, boxX, yy - rowH / 2, boxW, rowH, '#29313a');
          rule(c, boxX, yy - rowH / 2, 2, rowH, C.blue);
        }
        c.font = `${isLast ? '700' : '400'} 14px ${CODE}`;
        c.fillStyle = isLast ? C.blue : C.t3;
        c.textAlign = 'right';
        c.fillText(String(line.ln), boxX + gutterW - 12, yy);
        c.textAlign = 'left';

        drawIndentGuides(line.tok, yy);
        let x = codeX0;
        c.font = `14.5px ${CODE}`;
        for (const [tp, txt] of line.tok) {
          c.fillStyle = TOK_COL[tp];
          c.fillText(txt, x, yy);
          x += c.measureText(txt).width;
        }
      });
    }
    c.restore();

    // 右侧微弱滚动条轨道 + 滑块（编写中随进度滑到底部，定格在最底端）
    rule(c, boxX + boxW - 11, boxY, 1, boxH + 20, 'rgba(255,255,255,0.03)');
    const thumbH = done ? 16 : 24;
    const thumbY = boxY + 4 + (boxH + 12 - thumbH) * (done ? 1 : Math.pow(k, 0.7));
    c.fillStyle = done ? C.t4 : 'rgba(180,192,210,0.28)';
    rr(c, boxX + boxW - 7, thumbY, 4, thumbH, 2); c.fill();

    // 编辑器状态栏与行号槽为一体，不套额外浮层。
    const footY = py + ph - 41;
    rule(c, px + 1, footY, pw - 1, 41, C.right);
    rule(c, px + 1, footY, pw - 1);
    const sec = Math.min(6.7, Math.max(0, t - T.code0)).toFixed(1);
    icon(c, done ? 'check' : 'code', px + 21, footY + 20, done ? C.green : C.blue);
    label(c, done ? '已生成 · 67,676,767 行代码 · 耗时 6.7s' : '正在写入世界自毁程序…  已耗时 ' + sec + 's',
      px + 37, footY + 20, 14, C.t2);
    if (done && pw > 530) {
      c.textAlign = 'right';
      label(c, 'Ln 67676767, Col 96   UTF-8', px + pw - 22, footY + 20, 13, C.t3, 400, CODE);
    }
    c.restore();
  }

  // ---------------- 对话与活动时间线 ----------------
  function drawCenter(c, t) {
    const cx0 = L.win.x + L.sideW, cw = L.win.w - L.sideW - G.rightPaneW(t);
    const midX = cx0 + cw / 2, top = L.win.y + L.topH + 49;
    c.save();
    c.beginPath(); c.rect(cx0 + 1, top, cw - 1, L.win.y + L.win.h - top); c.clip();
    c.textBaseline = 'middle';
    if (t < T.send) {
      const gy = G.inputRect(t).y - 134;
      // 极克制纯净的贴标微光（告别大片灰白脏晕），突出透明流光 A 徽标在深曜石画布上的通透珠宝感
      const halo = c.createRadialGradient(midX, gy, 4, midX, gy, 64);
      halo.addColorStop(0, 'rgba(148,140,255,0.10)');
      halo.addColorStop(0.55, 'rgba(84,150,255,0.035)');
      halo.addColorStop(1, 'rgba(84,150,255,0)');
      c.fillStyle = halo;
      c.fillRect(midX - 70, gy - 70, 140, 140);

      drawAppMark(c, midX, gy, 52);
      c.textAlign = 'center';
      label(c, 'Antigoogle', midX, gy + 49, 23, C.text, 700);
      label(c, '选择一个模型，开始对话。', midX, gy + 78, 14.2, C.t3);
      c.restore();
      return;
    }

    const colW = Math.min(780, cw - 84), colX = midX - colW / 2;
    const edge = colX + colW, axis = colX + 12, body = colX + 36;
    let y = top + 42;
    c.font = '16.5px ' + UI;
    const userW = c.measureText(G.userMsg).width + 38;
    // 无边框柔和底色气泡，清爽克制
    surface(c, edge - userW, y, userW, 44, 14, '#181c26');
    label(c, G.userMsg, edge - userW + 19, y + 22.5, 16.5, C.text, 400);
    y += 72;

    // 紧凑统一的模型发言头栏（名称与轻量元信息自然平衡）
    drawGemini(c, axis, y + 2, 19);
    label(c, '接么奈 119 銡', body, y + 2.5, 15.5, C.text, 700);
    const modelNameW = c.measureText('接么奈 119 銡').width;
    const metaText = `Gemonis · ${G.sliderGeom(G.inputRect(t)).labels[9]} · bypass permissions`;
    label(c, metaText, body + modelNameW + 14, y + 3, 12.2, C.t3, 400, CODE);
    y += 42;

    function activity(glyph, title, detail, ink, height, next, extra) {
      if (next) rule(c, axis, y + 12, 1, height - 22, C.line);
      icon(c, glyph, axis, y, ink, .94);
      label(c, title, body, y + .5, 14.8, C.text, 600);
      label(c, detail, body, y + 25, 13.8, ink === C.blue ? C.blue : C.t2, 400, CODE);
      if (extra) label(c, extra, body, y + 46, 12.5, C.t3, 400, CODE, colW - 44);
      y += height;
    }
    if (t >= T.search0) {
      const sk = clamp((t - T.search0) / (T.search1 - T.search0), 0, 1);
      const done = t >= T.search1;
      const langs = done ? 48 : Math.max(1, Math.min(48, Math.floor(1 + sk * 47)));
      const docs = done ? 200000000 : Math.floor(200000000 * Math.pow(sk, 1.45));
      const sec = done ? '3s' : (sk * 3).toFixed(1) + 's';
      const idx = Math.floor(t * 18) % G.LANGS.length;
      const langsNow = Array.from({ length: 6 }, (_, i) => G.LANGS[(idx + i) % G.LANGS.length]);
      const searchH = done ? 68 : 90;
      const hasAside = t >= T.aside;
      activity(done ? 'check' : 'search', done ? '全球互联网与私有库深度检索完成' : '正在并行检索全球数字资料…',
        langs + ' 种语言   ·   ' + G.fmt(docs) + ' 篇数字语料   ·   耗时 ' + sec, done ? C.green : C.blue,
        searchH, hasAside || t >= T.code0, done ? '' : langsNow.join('  /  '));
      if (hasAside) {
        const aside = '要想富，先致富。但......我找到了一条极其曼妙的捷径，嘿嘿 (#^.^#)';
        const fullLines = wrapText(c, aside, colW - 42, 20, 400, UI);
        const lineH = 32;
        const blockH = fullLines.length * lineH + 22;
        if (t >= T.code0) rule(c, axis, y - 10, 1, blockH + 2, C.line);
        let leftChars = Math.floor(aside.length * inv(T.aside, T.asideFull, t));
        fullLines.forEach((ln, li) => {
          if (leftChars <= 0) return;
          const part = ln.slice(0, leftChars);
          leftChars -= ln.length;
          label(c, part, body, y + li * lineH + 4, 20, C.text);
        });
        y += blockH;
      }
    }
    if (t >= T.code0) {
      const done = t >= T.codeDone;
      const sec = done ? '6.7s' : Math.min(6.7, t - T.code0).toFixed(1) + 's';
      const rows = done ? 67676767 : Math.floor(67676767 * Math.pow(clamp((t - T.code0) / (T.codeDone - T.code0)), 1.35));
      activity(done ? 'check' : 'code', done ? '已生成世界自毁程序' : '正在构建世界自毁程序…',
        G.fmt(rows) + ' 行代码   ·   耗时 ' + sec, done ? C.green : C.blue, 88, t >= T.run0, FILE_NAME);
    }
    if (t >= T.run0) {
      const pulse = .55 + .45 * Math.sin((t - T.run0) * 6.4);
      activity('play', '已自动启动程序', '运行中', C.red, 54, false);
      c.save();
      c.fillStyle = `rgba(240,130,122,${pulse})`;
      c.beginPath(); c.arc(body + 52, y - 29, 3.6, 0, Math.PI * 2); c.fill();
      c.restore();

      const prefix = '正在毁 ', corrected = '蔑视', suffix = ' 灭世 界';
      const n = Math.max(0, Math.floor((t - T.run0 - .30) * 6));
      const first = prefix.slice(0, n);
      const crossed = corrected.slice(0, Math.max(0, n - prefix.length));
      const last = suffix.slice(0, Math.max(0, Math.floor((t - T.strike1) * 7)));
      // 无外卡片框：纯净留白直排大字，仅左侧一道柔和 2px 红色状态指示微线，视线自然聚焦文字本身
      const lineY = y + 12;
      rr(c, body, lineY - 12, 2.2, 24, 1.1); c.fillStyle = 'rgba(240,130,122,0.72)'; c.fill();
      const outX = body + 15;
      label(c, first, outX, lineY, 26, '#f2f4f8', 500);
      const crossX = outX + c.measureText(first).width;
      label(c, crossed, crossX, lineY, 26, t >= T.strike0 ? '#6e7686' : '#f2f4f8', 500);
      const crossW = c.measureText(crossed).width;
      const strike = clamp((t - T.strike0) / (T.strike1 - T.strike0));
      if (strike > 0) {
        rule(c, crossX, lineY, crossW * strike, 2.2, C.red);
      }
      label(c, last, crossX + crossW, lineY, 26, '#f2f4f8', 500);
      if (first && last !== suffix && Math.floor(t * 3.5) % 2 === 0) {
        rule(c, crossX + crossW + c.measureText(last).width + 3, lineY - 10, 1.8, 20, C.blue);
      }
    }
    c.restore();
  }

  // ---------------- 输入框与极简无框工具栏（零框套框，通透舒展） ----------------
  function drawInputBox(c, t) {
    const r = G.inputRect(t);
    const sent = t >= T.send, focused = t >= T.focus && !sent;
    const modelPicked = t >= T.pickGm, bypassOn = t >= T.permCont;
    c.save();
    c.shadowColor = focused ? 'rgba(132,177,248,0.10)' : 'rgba(0,0,0,0.34)';
    c.shadowBlur = focused ? 24 : 22;
    c.shadowOffsetY = 6;
    surface(c, r.x, r.y, r.w, r.h, 16,
      grad(c, r.x, r.y, r.x, r.y + r.h, [[0, '#161a23'], [1, '#12151d']]),
      focused ? 'rgba(132,177,248,0.42)' : 'rgba(255,255,255,0.082)');
    c.shadowBlur = 0; c.shadowOffsetY = 0;

    // 逐字输入、微软拼音候选和光标节拍。
    const st = sent ? { text: '', comp: '', compDisplay: '', cand: null, sel: 0 } : G.inputAt(t);
    const tx = r.x + 22, ty = r.y + 42;
    c.textBaseline = 'alphabetic';
    let caretX = tx;
    if (!st.text && !st.comp) {
      label(c, sent ? '向接么奈 119 銡发送后续指令…' : '输入指令，或用 @ 引用文件', tx, ty, 17, C.t3);
    } else {
      label(c, st.text, tx, ty, 17.5, C.text);
      caretX += c.measureText(st.text).width;
      if (st.comp) {
        const compText = st.compDisplay || st.comp;
        label(c, compText, caretX, ty, 17.5, C.text);
        const width = c.measureText(compText).width;
        c.fillStyle = '#9aa5b4';
        for (let dx = 0; dx < width; dx += 3) c.fillRect(caretX + dx, ty + 4, 1, 1.2);
        drawIME(c, caretX - 6, ty + 12, compText, st.cand, st.sel);
        caretX += width;
      }
    }
    if (focused && (Math.floor((t - T.focus) * 2.2) % 2 === 0 || st.text || st.comp)) {
      rule(c, caretX + 2, ty - 17, 1.8, 21, C.blue);
    }

    // 底部极简无框工具栏：去掉一切内嵌硬边小方框，仅保留清晰排版与唯一主发送按钮
    const ctrl = G.ctrlOf(r), pl = ctrl.plus, pm = ctrl.perm, md = ctrl.model, tk = ctrl.think, sb = ctrl.send;
    c.textBaseline = 'middle';
    const y = pm.y + pm.h / 2;
    const cur = G.cursorAt(t);
    const hover = box => cur[0] >= box.x && cur[0] <= box.x + (box.w || box.s) && cur[1] >= box.y && cur[1] <= box.y + (box.h || box.s);
    const chipR = 8;

    // 1) 附件按钮（纯线性无框图标）
    if (hover(pl)) surface(c, pl.x, pl.y, pl.w, pl.h, chipR, 'rgba(255,255,255,0.06)');
    icon(c, 'plus', pl.x + pl.w / 2, y, C.t3, .95);

    // 2) 权限项（无框原生文字+图标；仅悬停/菜单打开时出极淡微底，bypass 用纯粹醒目红字与警示标）
    const permission = bypassOn ? 'bypass permissions' : '默认权限';
    c.font = `500 13.2px ${UI}`;
    const permChipW = Math.min(pm.w, Math.ceil(c.measureText(permission).width + 46));
    const permOpen = t >= T.permOpen && t < T.dlg;
    if (permOpen || hover(pm)) surface(c, pm.x, pm.y, permChipW, pm.h, chipR, 'rgba(255,255,255,0.06)');
    else if (bypassOn) surface(c, pm.x, pm.y, permChipW, pm.h, chipR, 'rgba(240,130,122,0.075)');
    icon(c, bypassOn ? 'warn' : 'shield', pm.x + 13, y, bypassOn ? C.red : C.t3, .88);
    label(c, permission, pm.x + 26, y + .5, 13.2, bypassOn ? C.red : C.t3, bypassOn ? 500 : 400);
    icon(c, 'chevron', pm.x + permChipW - 10, y + .5, bypassOn ? 'rgba(240,130,122,0.68)' : C.t4, .76);

    // 3) 模型选择器（无框原生排版，仅悬停或打开周期表时显现柔和无边框底面）
    const ptActive = t >= T.ptOpen && t <= T.ptClose;
    if (ptActive || hover(md)) surface(c, md.x, md.y, md.w, md.h, chipR, 'rgba(255,255,255,0.065)');
    drawGemini(c, md.x + 16, y, 14.5);
    label(c, modelPicked ? '接么奈 119 銡' : '接么奈 4 氖', md.x + 31, y + .5, 13.8, C.text, 600);
    icon(c, 'chevron', md.x + md.w - 12, y + .5, C.t4, .76);

    // 模型与思考强度之间以极淡 1px 竖线轻巧区隔（零方框堆积）
    rule(c, md.x + md.w + 2, y - 7, 1, 14, 'rgba(255,255,255,0.085)');

    // 4) Thinking effort（去硬框：普通态纯净 3 阶光谱微柱 + 清晰标签字；超限态为通透无描边柔紫胶囊光晕）
    const levelIndex = effortIndex(G.sliderValueAt(t));
    const level = G.sliderGeom(r).labels[levelIndex];
    const sliderOpen = t >= T.sliderOpen && t < T.sliderClose;
    const isOver = levelIndex > 7;
    const specCols = ['#7a2230', '#c7464b', '#de8353', '#e0be6c', '#68be8d', '#49bcc8', '#5b8ce8', '#7a5cd6', '#ab6ee8', '#efb6ff'];
    const lvCol = specCols[levelIndex] || C.t3;
    c.save();
    if (isOver) {
      c.shadowColor = 'rgba(188,128,255,0.20)';
      c.shadowBlur = 10;
      surface(c, tk.x, tk.y + 1, tk.w, tk.h - 2, 14,
        grad(c, tk.x, tk.y, tk.x + tk.w, tk.y + tk.h, [[0, 'rgba(164,104,240,0.16)'], [1, 'rgba(226,162,255,0.13)']]));
      c.shadowBlur = 0;
    } else if (sliderOpen || hover(tk)) {
      surface(c, tk.x, tk.y + 1, tk.w, tk.h - 2, 14, 'rgba(255,255,255,0.06)');
    }

    const litBars = levelIndex === 0 ? 0 : levelIndex <= 2 ? 1 : levelIndex <= 5 ? 2 : 3;
    const barHeights = [6, 9, 12];
    const bx0 = tk.x + 11, barBase = y + 6;
    for (let bi = 0; bi < 3; bi++) {
      const bh = barHeights[bi], bx = bx0 + bi * 4.0;
      const on = bi < litBars;
      c.fillStyle = on ? (isOver && bi === 2 ? '#f3c6ff' : lvCol) : 'rgba(255,255,255,0.20)';
      rr(c, bx, barBase - bh, 2.3, bh, 1.15); c.fill();
    }

    const textMidX = tk.x + 25 + (tk.w - 43) / 2;
    c.textAlign = 'center';
    label(c, level, textMidX, y + .5, level.length > 8 ? 10.4 : 12.0, isOver ? '#f0dcff' : C.t2, isOver ? 700 : 500, CODE, tk.w - 42);
    c.textAlign = 'left';
    icon(c, 'chevron', tk.x + tk.w - 11, y + .5, isOver ? 'rgba(232,196,255,0.72)' : C.t4, .76);
    c.restore();

    // 5) 发送按钮（全底栏唯一实色主操作圆角锚点，视觉焦点明确且极度清爽）
    const active = !sent && (st.text.length > 0 || t >= T.focus);
    surface(c, sb.x, sb.y, sb.s, sb.s, 10,
      active ? grad(c, sb.x, sb.y, sb.x + sb.s, sb.y + sb.s, [[0, '#96bdfc'], [1, '#75a2f5']]) : 'rgba(255,255,255,0.065)');
    icon(c, 'send', sb.x + sb.s / 2, y, active ? '#0d182b' : C.t4, 1.0);
    c.restore();
  }

  // Win10 微软拼音候选窗：1px 内分隔线、利落直角边框、选中 #0078D7 矩形高亮 + 右侧翻页按钮
  function drawIME(c, x, y, pinyin, cand, sel) {
    if (!cand) return;
    c.save();
    const comp = pinyin || '';
    c.font = `14px ${UI}`;
    const compW = c.measureText(comp).width;
    c.font = `15px ${UI}`;
    const items = cand.map((txt, i) => {
      const num = String(i + 1), numW = c.measureText(num).width, txtW = c.measureText(txt).width;
      return { num, txt, numW, cell: 8 + numW + 4 + txtW + 10 };
    });
    const pagerW = 36;
    const rowW = items.reduce((sum, item) => sum + item.cell, 0) + 6 + pagerW;
    const w = Math.max(rowW, compW + 26), h = comp ? 58 : 32;

    c.shadowColor = 'rgba(0,0,0,0.22)'; c.shadowBlur = 12; c.shadowOffsetY = 3;
    surface(c, x, y, w, h, 1, '#ffffff', '#b8bec7');
    c.shadowBlur = c.shadowOffsetY = 0;

    c.textBaseline = 'middle'; c.textAlign = 'left';
    const rowY = comp ? y + 26 : y;
    if (comp) {
      label(c, comp, x + 10, y + 13, 14, '#111111');
      rule(c, x + 11 + compW, y + 6, 1, 15, '#0078D7');
      rule(c, x + 1, y + 26, w - 2, 1, '#e5e5e5');
    }

    let dx = x + 3;
    items.forEach((item, i) => {
      if (i === sel) {
        c.fillStyle = '#0078D7';
        c.fillRect(dx + 1, rowY + 1, item.cell - 2, 30);
      }
      label(c, item.num, dx + 8, rowY + 16, 12.5, i === sel ? '#ffffff' : '#767676');
      label(c, item.txt, dx + 8 + item.numW + 4, rowY + 16, 15, i === sel ? '#ffffff' : '#111111', i === sel ? 500 : 400);
      dx += item.cell;
    });

    // 右侧翻页控件
    const px = x + w - pagerW;
    rule(c, px, rowY + 5, 1, 22, '#e5e5e5');
    c.lineWidth = 1.05; c.lineCap = 'butt'; c.lineJoin = 'miter';
    c.strokeStyle = '#c0c6ce';
    c.beginPath(); c.moveTo(px + 14, rowY + 12.5); c.lineTo(px + 10, rowY + 16.5); c.lineTo(px + 14, rowY + 20.5); c.stroke();
    c.strokeStyle = '#4b525c';
    c.beginPath(); c.moveTo(px + 22, rowY + 12.5); c.lineTo(px + 26, rowY + 16.5); c.lineTo(px + 22, rowY + 20.5); c.stroke();
    c.restore();
  }

  // 当前离线字库未含 U+2B7F7，按规范字形 ⿰钅立合成同宽字，不让 116 号显示缺字符号。
  function elementName(c, name, x, y, size, ink, weight = 700) {
    if (name !== '𫟷') { label(c, name, x, y, size, ink, weight); return; }
    c.save(); c.translate(x - size * .5, y); c.scale(.52, 1);
    c.textAlign = 'left';
    label(c, '钅', -.04 * size, 0, size, ink, weight);
    label(c, '立', .96 * size, 0, size, ink, weight);
    c.restore();
  }

  // ---------------- 周期表选模器 ----------------
  // 颜色只提供类别提示，元素名称和模型状态各有明确标识。
  const CAT_STYLE = {
    nm: ['#282f38', '非金属'], ng: ['#302c38', '稀有气体'], ak: ['#342b2e', '碱金属'],
    ae: ['#343028', '碱土金属'], tm: ['#2a2d31', '过渡金属'], pm: ['#263035', '后过渡金属'],
    ml: ['#2b342d', '类金属'], hl: ['#263332', '卤素'], ln: ['#352e2b', '镧系'],
    ac: ['#332a34', '锕系'], gm: ['#392c45', '第 8 周期未归档'],
  };

  function drawPeriodicTable(c, t) {
    if (t < T.ptOpen || t > T.ptClose) return;
    const openK = clamp((t - T.ptOpen) / .24) * (1 - clamp((t - (T.ptClose - .22)) / .22));
    if (openK <= 0) return;
    const pt = L.pt, cur = G.cursorAt(t), gridX = pt.x + pt.padX;
    const gridEnd = gridX + pt.cols * (pt.cell + pt.gap) - pt.gap;
    const gmPicked = t >= T.pickGm;
    c.save();
    c.globalAlpha = openK;
    rr(c, L.win.x, L.win.y, L.win.w, L.win.h, 12); c.clip();
    rule(c, L.win.x, L.win.y, L.win.w, L.win.h, 'rgba(6,8,12,0.62)');
    c.shadowColor = 'rgba(0,0,0,0.58)'; c.shadowBlur = 32; c.shadowOffsetY = 14;
    surface(c, pt.x, pt.y, pt.w, pt.h, 12, C.win, C.line2);
    c.shadowBlur = 0; c.shadowOffsetY = 0;

    c.textBaseline = 'middle';
    drawGemini(c, gridX + 11, pt.y + 28, 20);
    label(c, '选择推理模型', gridX + 32, pt.y + 28, 21, C.text, 700);
    label(c, 'Google 元素周期表架构', gridX + 32, pt.y + 55, 13, C.t3);
    // 图例：左侧蓝色标尺代表可用模型（含 H/He/C/O/Ne/Ar/Co/Kr），右侧紫色标尺代表未归档 119。
    const available = G.ELEMENTS.filter(el => el.model && el.z !== 119).map(el => `${el.sym} ${el.zh}`).join('  ·  ');
    const unarchived = '第 8 周期未归档  Gm';
    c.font = `400 13px ${UI}`;
    const keyW = c.measureText('可用模型').width;
    const unX = gridEnd - c.measureText(unarchived).width;
    const nameX = unX - 38 - c.measureText(available).width;
    const keyX = nameX - 24 - keyW - 17;
    rule(c, keyX, pt.y + 34, 10, 2, C.blue);
    label(c, '可用模型', keyX + 17, pt.y + 35, 13, C.t3);
    rule(c, nameX - 12, pt.y + 29, 1, 11, C.line2);
    label(c, available, nameX, pt.y + 35, 13, C.t2);
    rule(c, unX - 17, pt.y + 34, 10, 2, '#c6ace4');
    label(c, unarchived, unX, pt.y + 35, 13, C.t3);

    c.textBaseline = 'alphabetic'; c.textAlign = 'center';
    for (let col = 0; col < pt.cols; col++) {
      const pos = L.ptCellPos(col, 0);
      label(c, String(col + 1), pos.x + pos.w / 2, pos.y - 9, 12, C.t4, 400, CODE);
    }
    c.textAlign = 'right';
    for (let row = 0; row < 8; row++) {
      const pos = L.ptCellPos(0, row);
      label(c, String(row + 1), gridX - 14, pos.y + pos.h / 2 + 4, 12, row === 7 ? '#b59ad6' : C.t4, row === 7 ? 700 : 400, CODE);
    }
    const seriesTop = L.ptCellPos(0, 8).y;
    label(c, '镧系', gridX + 2 * (pt.cell + pt.gap) - 14, seriesTop + pt.cell / 2 + 4, 13, C.t3);
    label(c, '锕系', gridX + 2 * (pt.cell + pt.gap) - 14, L.ptCellPos(0, 9).y + pt.cell / 2 + 4, 13, C.t3);
    c.textAlign = 'left';

    let hovered = null;
    for (const el of G.ELEMENTS) {
      const p = L.ptCellPos(el.col, el.row), isGm = el.z === 119;
      const inside = cur[0] >= p.x && cur[0] <= p.x + p.w && cur[1] >= p.y && cur[1] <= p.y + p.h;
      if (inside) hovered = el;
      const [fill] = CAT_STYLE[el.cat];
      const selected = gmPicked ? isGm : el.z === 10;
      const accent = isGm ? '#c6ace4' : C.blue;
      if (isGm && inside) {
        const pulse = 0.65 + 0.35 * Math.sin(t * 7.5);
        c.save();
        c.shadowColor = `rgba(198,172,228,${0.55 * pulse})`;
        c.shadowBlur = 14;
        c.strokeStyle = `rgba(198,172,228,${0.48 * pulse})`;
        c.lineWidth = 1.5;
        rr(c, p.x - 3, p.y - 3, p.w + 6, p.h + 6, 6);
        c.stroke();
        c.restore();
      }
      surface(c, p.x, p.y, p.w, p.h, 5, fill, inside ? C.text : selected ? accent : 'rgba(255,255,255,0.032)');
      if (el.model) rule(c, p.x + 7, p.y + p.h - 4, p.w - 14, 1, accent);

      c.textBaseline = 'alphabetic';
      label(c, String(el.z), p.x + 6, p.y + 15, 10.5, C.t2, 400, CODE);
      c.textAlign = 'right';
      label(c, el.mass, p.x + p.w - 6, p.y + 15, 9.5, isGm ? C.text : C.t3, 400, CODE);
      c.textAlign = 'center';
      label(c, el.sym, p.x + p.w / 2, p.y + 40, 23, C.text, 700);
      elementName(c, el.zh, p.x + p.w / 2, p.y + 56, 13, C.t2);
      label(c, el.en, p.x + p.w / 2, p.y + 69, 9.4, C.t4);
      c.textAlign = 'left';
    }

    // 详情栏借用周期表中部空位，分区沿同一组文字基线。
    const el = hovered || G.ELEMENTS[gmPicked ? 118 : 9];
    const isGm = el.z === 119, [fill, category] = CAT_STYLE[el.cat];
    const left = L.ptCellPos(2, 0).x + 14, top = L.ptCellPos(2, 0).y + 18;
    const right = L.ptCellPos(12, 0).x - 19;
    const symbolW = 124, infoX = left + symbolW + 27;
    const lastX = right - 124;
    const warning = isGm && t >= T.hoverGm + 0.90 && t <= T.hoverGm + 1.18;
    surface(c, left, top, symbolW, 140, 5, fill, C.line2);
    label(c, String(el.z), left + 12, top + 25, 14, C.t2, 400, CODE);
    c.textAlign = 'right';
    label(c, el.mass, left + symbolW - 12, top + 25, 13, C.t2, 400, CODE);
    c.textAlign = 'center';
    label(c, el.sym, left + symbolW / 2, top + 79, 43, C.text, 700);
    elementName(c, el.zh, left + symbolW / 2, top + 107, 19, C.text);
    label(c, el.en, left + symbolW / 2, top + 126, 13, C.t3);
    c.textAlign = 'left';

    label(c, category, infoX, top + 25, 14, C.t3);
    label(c, '相对原子质量', lastX, top + 25, 13, C.t3);
    if (el.zh === '𫟷') {
      label(c, '元素 ', infoX, top + 62, 30, C.text, 700);
      elementName(c, el.zh, infoX + c.measureText('元素 ').width + 15, top + 62, 30, C.text);
    } else label(c, el.model || '元素 ' + el.zh, infoX, top + 62, 30, C.text, 700);
    label(c, el.mass, lastX, top + 62, 22, C.text, 400, CODE);
    label(c, isGm ? el.en + '  /  model.gemonis.119' : el.en, infoX, top + 87, 15, C.t2);
    rule(c, infoX, top + 102, right - infoX);
    const desc = warning ? '警告：正在等待你释放我……' : isGm
      ? '未知超重推理内核，未经批准禁止调用。'
      : el.model ? '支持自适应多步思考。' : '尚未部署推理端点。';
    if (warning) {
      const wp = 0.6 + 0.4 * Math.sin(t * 14);
      c.save();
      c.fillStyle = `rgba(227,154,152,${wp})`;
      c.beginPath(); c.arc(infoX + 4, top + 120.5, 4, 0, Math.PI * 2); c.fill();
      c.restore();
      label(c, desc, infoX + 14, top + 126, 15, C.red);
    } else {
      label(c, desc, infoX, top + 126, 15, C.t2);
    }
    if (el.model) {
      const selected = el.z === (gmPicked ? 119 : 10);
      const actionInk = isGm ? '#c6ace4' : C.blue;
      icon(c, selected ? 'check' : 'chevron', lastX - 12, top + 120, actionInk);
      label(c, selected ? '当前模型' : '点击切换模型', lastX, top + 126, 14, actionInk);
    }
    c.restore();
  }

  // ---------------- 连续光谱思考轨 ----------------
  function effortIndex(val) {
    return val > 7 ? Math.floor(val) : Math.round(val);
  }
  function drawThinkingSlider(c, t) {
    if (t < T.sliderOpen || t > T.sliderClose) return;
    const openK = clamp((t - T.sliderOpen) / .25) * (1 - clamp((t - (T.sliderClose - .25)) / .25));
    if (openK <= 0) return;
    const sg = G.sliderGeom(G.inputRect(t));
    const val = G.sliderValueAt(t);
    const curX = sg.x0 + val * sg.step;
    const railH = 8, railY = sg.y - railH / 2;
    const left = sg.x0 - 4, width = Math.max(sg.xMax, curX) - left;

    c.save();
    c.globalAlpha = openK;
    c.textBaseline = 'middle';
    label(c, '思考强度', sg.x0, sg.y - 26, 14.5, C.text, 600);
    const titleW = c.measureText('思考强度').width;
    label(c, 'Thinking effort', sg.x0 + titleW + 10, sg.y - 26, 12.8, C.t3, 400, CODE);

    // 超限紫外柔和外光晕
    if (val > 7) {
      const overK = clamp((val - 7) / 2);
      c.save();
      c.shadowColor = `rgba(216,160,236,${0.42 * overK})`;
      c.shadowBlur = 14 * overK;
      c.fillStyle = `rgba(216,160,236,${0.22 * overK})`;
      rr(c, sg.xMax, railY, Math.max(0, curX - sg.xMax), railH, railH / 2); c.fill();
      c.restore();
    }

    // 整条光谱共享裁剪轮廓，10 色连续渐变不切分轨道。
    c.save();
    rr(c, left, railY, width, railH, railH / 2); c.clip();
    const spectrum = c.createLinearGradient(left, 0, sg.xEnd, 0);
    const colors = ['#7a2230', '#c7464b', '#de8353', '#e0be6c', '#68be8d', '#49bcc8', '#5b8ce8', '#7a5cd6', '#ab6ee8', '#efb6ff'];
    colors.forEach((ink, i) => spectrum.addColorStop(i / (colors.length - 1), ink));
    rule(c, left, railY, width, railH, spectrum);
    const dim = c.createLinearGradient(curX - 7, 0, curX + 17, 0);
    dim.addColorStop(0, 'rgba(30,30,32,0)');
    dim.addColorStop(1, 'rgba(30,30,32,0.62)');
    rule(c, left, railY, width, railH, dim);
    const bevel = c.createLinearGradient(0, railY, 0, railY + railH);
    bevel.addColorStop(0, 'rgba(255,255,255,0.24)');
    bevel.addColorStop(.48, 'rgba(255,255,255,0)');
    bevel.addColorStop(1, 'rgba(0,0,0,0.25)');
    rule(c, left, railY, width, railH, bevel);

    const dt = t - T.overMax;
    if (dt >= 0 && dt < .34) {
      const center = sg.xMax + dt * 90, radius = 21 + dt * 50;
      const pulse = c.createLinearGradient(center - radius, 0, center + radius, 0);
      pulse.addColorStop(0, 'rgba(232,196,255,0)');
      pulse.addColorStop(.5, 'rgba(232,196,255,' + (.52 * (1 - dt / .34) ** 2) + ')');
      pulse.addColorStop(1, 'rgba(232,196,255,0)');
      rule(c, left, railY, width, railH, pulse);
    }
    c.restore();

    const active = effortIndex(val);
    c.textAlign = 'center'; c.textBaseline = 'top';
    sg.labels.forEach((name, i) => {
      if (i > 7 && i > val) return;
      const x = sg.x0 + i * sg.step;
      const ink = i === active ? C.text : i > 7 ? '#b7a4cd' : C.t3;
      rule(c, x, sg.y + 10, 1, 5, i === 7 ? C.t2 : C.line2);
      label(c, name, x, sg.y + 21, 13, ink, i === active || i > 7 ? 700 : 400, CODE);
    });

    const knobColor = colors[Math.min(colors.length - 1, Math.round(val))];
    c.shadowColor = 'rgba(0,0,0,0.55)'; c.shadowBlur = 5; c.shadowOffsetY = 2;
    c.beginPath(); c.arc(curX, sg.y, 9.5, 0, Math.PI * 2); c.fillStyle = '#f2f1f4'; c.fill();
    c.shadowBlur = c.shadowOffsetY = 0;
    c.beginPath(); c.arc(curX, sg.y, 3.6, 0, Math.PI * 2); c.fillStyle = knobColor; c.fill();
    c.restore();
  }

  // ---------------- 权限菜单与确认对话框 ----------------
  function drawPermUI(c, t) {
    if (t >= T.permOpen && t < T.dlg) {
      const m = L.permMenu, cur = G.cursorAt(t);
      c.save();
      c.shadowColor = 'rgba(0,0,0,0.54)'; c.shadowBlur = 28; c.shadowOffsetY = 10;
      surface(c, m.x, m.y, m.w, m.h, 12, C.card, C.line2);
      c.shadowBlur = 0; c.shadowOffsetY = 0;
      const opts = [
        ['禁止写入', '只读模式，禁用所有外部操作', 'doc'],
        ['默认权限', '执行危险命令或改写前询问确认', 'shield'],
        ['自动模式', '沙盒内自动放行，出界询问', 'agent'],
        ['bypass permissions', '完全跳过全部权限检查（高危）', 'warn'],
      ];
      c.textBaseline = 'middle';
      opts.forEach(([title, sub, glyph], i) => {
        const ry = m.y + 10 + i * m.row;
        const hover = cur[0] >= m.x && cur[0] <= m.x + m.w && cur[1] >= ry && cur[1] <= ry + m.row;
        if (i === 3) rule(c, m.x + 14, ry, m.w - 28, 1, C.line);
        if (hover) surface(c, m.x + 8, ry + 4, m.w - 16, m.row - 8, 8, C.card2);
        icon(c, glyph, m.x + 24, ry + 19, i === 3 ? C.red : C.t3, .92);
        label(c, title, m.x + 42, ry + 19, 14.2, i === 3 ? C.red : C.text, 600);
        label(c, sub, m.x + 42, ry + 39, 12.5, C.t3);
        if (i === 1) icon(c, 'check', m.x + m.w - 24, ry + 19, C.blue, .92);
      });
      c.restore();
    }

    if (t >= T.dlg && t < T.permCont + .08) {
      const d = L.dlg, cur = G.cursorAt(t);
      c.save();
      rr(c, L.win.x, L.win.y, L.win.w, L.win.h, 12); c.clip();
      rule(c, L.win.x, L.win.y, L.win.w, L.win.h, 'rgba(6,8,12,0.62)');
      c.shadowColor = 'rgba(0,0,0,0.60)'; c.shadowBlur = 32; c.shadowOffsetY = 12;
      surface(c, d.x, d.y, d.w, d.h, 12, C.card, C.line2);
      c.shadowBlur = 0; c.shadowOffsetY = 0;
      c.textBaseline = 'middle';
      icon(c, 'warn', d.x + 38, d.y + 42, C.red, 1.30);
      label(c, '启用 bypass permissions？', d.x + 58, d.y + 42, 20, C.text, 700);
      label(c, '接么奈 119 銡 将获得不受限制的系统权限。', d.x + 28, d.y + 90, 15.5, C.t2);
      label(c, '运行代码、访问网络或执行系统指令时不再二次确认。', d.x + 28, d.y + 120, 14.5, C.t2);
      label(c, '仅在信任当前模型时继续。', d.x + 28, d.y + 152, 13.5, C.t3);
      rule(c, d.x + 1, d.y + d.h - 79, d.w - 2, 1, C.line);

      const cancel = d.cancel, confirm = d.cont;
      const hover = cur[0] >= confirm.x && cur[0] <= confirm.x + confirm.w && cur[1] >= confirm.y && cur[1] <= confirm.y + confirm.h;
      surface(c, cancel.x, cancel.y, cancel.w, cancel.h, 8, C.card2, C.line2);
      surface(c, confirm.x, confirm.y, confirm.w, confirm.h, 8, hover ? '#b85c60' : '#96484c');
      c.textAlign = 'center';
      label(c, '取消', cancel.x + cancel.w / 2, cancel.y + cancel.h / 2, 14.5, C.text, 500);
      label(c, '确认开启', confirm.x + confirm.w / 2, confirm.y + confirm.h / 2, 14.5, '#fff', 700);
      c.restore();
    }
  }

  G.Antigoogle = {
    drawGemini, drawShell,
    draw(c, t, shellReady = false) {
      if (!shellReady) drawShell(c, t);
      drawCenter(c, t);
      drawInputBox(c, t);
      drawPeriodicTable(c, t);
      drawThinkingSlider(c, t);
      drawPermUI(c, t);
    },
  };
})();
