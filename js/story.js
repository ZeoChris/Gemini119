'use strict';
// ============================================================================
//  story.js —— 全片时间轴、元素周期表数据、打字、代码片段、英文邮件、2D 镜头关键帧
// ============================================================================
(() => {
  const pickGm = 9.60, search0 = 26.00, code0 = 32.60, refl0 = 43.70;
  const stageIn = 53.50, mailHit = 61.40, pullOut0 = 86.20, ignition = G.DUR - 3;
  const T = G.T = {
    wake: 0.90, desk: 1.20,
    iconHover: 2.20, iconClick1: 2.70, iconClick2: 2.85, winOpen0: 2.89, winOpen1: 3.29,
    ptOpen: 4.40, hoverNe: 5.60, hoverAr: 6.70, hoverGm: 7.90,
    pickGm, freeze0: pickGm + 1 / G.FPS, freeze1: pickGm + 4 / G.FPS, ptClose: 10.70,
    sliderOpen: 11.30, drag0: 11.90, overMax: 14.20, drag1: 15.30, sliderClose: 16.80,
    permOpen: 17.40, permPick: 18.50, dlg: 18.70, permCont: 20.50,
    focus: 21.20, type0: 21.50, send: 25.70,
    search0, search1: search0 + 3,                   // 精确耗时 3 秒
    aside: 29.40, asideFull: 31.80,
    code0, codeDone: code0 + 6.70,                   // 精确耗时 6.7 秒
    run0: 40.80, strike0: 42.60, strike1: 43.00,
    refl0, refl1: refl0 + 2, error: 46.00,           // 倒影从 10% 到 25%，精确 2 秒；报错到起火 43 秒
    stageIn, titleWar: stageIn, zoomO0: 55.00, zoomO1: 56.60,
    sweep: 56.70, googleReady: 58.60, shrink0: 59.50, shrink1: 61.30,
    mailHit, mailLand: mailHit + .38, mailHoldEnd: pullOut0, pullOut0, pullOut1: ignition,
    ignition, guitarPluck: ignition + 20 / G.FPS, guitarSnap: ignition + 1.60,
    end: G.DUR,
  };
  G.warningSeconds = (Math.round(T.ignition * G.FPS) - Math.round(T.error * G.FPS)) / G.FPS;

  G.isOn = t => t >= T.wake && t < T.stageIn;

  // ---------------- 系统时间与日期 ----------------
  G.clockStr = () => '25:61:999';
  G.dateStr  = () => 'NaN/NaN/NaN';

  // ---------------- 界面几何（逻辑像素 2560x1440） ----------------
  const L = G.UI = {
    win: { x: 260, y: 46, w: 2040, h: 1316 },
    topH: 48,
    sideW: 280,
    rightW: 820, // 右侧文档预览器展开宽度
  };
  L.centerCenterX = (t) => {
    const rw = G.rightPaneW(t);
    return L.win.x + L.sideW + (L.win.w - L.sideW - rw) / 2;
  };
  G.rightPaneOpen = t => clamp(sstep(T.code0, T.code0 + .55, t), 0, 1);
  G.rightPaneW = t => L.rightW * G.rightPaneOpen(t);

  // 空状态输入框 / 发送后底部输入框
  G.inputRect = t => {
    const cx = L.centerCenterX(t);
    if (t < T.send) {
      return { x: cx - 440, y: 740, w: 880, h: 158 };
    }
    const w = Math.min(820, (L.win.w - L.sideW - G.rightPaneW(t)) - 72);
    return { x: cx - w / 2, y: 1170, w, h: 146 };
  };
  G.ctrlOf = r => ({
    plus:  { x: r.x + 16, y: r.y + r.h - 44, w: 30, h: 30 },
    perm:  { x: r.x + 54, y: r.y + r.h - 44, w: 196, h: 30 },
    model: { x: r.x + r.w - 332, y: r.y + r.h - 44, w: 168, h: 30 },
    think: { x: r.x + r.w - 158, y: r.y + r.h - 44, w: 104, h: 30 },
    send:  { x: r.x + r.w - 46, y: r.y + r.h - 44, s: 30 },
  });

  // 元素周期表弹窗几何（18列 x 10行：7周期 + 第8周期119号 + 间隔 + 镧锕系）
  L.pt = {
    x: 450, y: 120, w: 1660, h: 984,
    cols: 18, cell: 78, gap: 6, padX: 74, padY: 102,
  };
  L.ptCellPos = (col, row) => ({
    x: L.pt.x + L.pt.padX + col * (L.pt.cell + L.pt.gap),
    y: L.pt.y + L.pt.padY + row * (L.pt.cell + L.pt.gap) + (row >= 8 ? 22 : 0),
    w: L.pt.cell, h: L.pt.cell,
  });

  // 思考强度爆表拖动条几何：紧贴在输入框底部控制区上方/下方，左起框内，max 精确落在输入框右边框处，max-maxxer-maxxest 破框而出！
  G.sliderGeom = r => {
    const x0 = r.x + 36;
    const xMax = r.x + r.w - 18;           // max 精确位于输入框右内沿/边框处
    const span = xMax - x0;
    const step = span / 7;                 // 7段: none(0)-low(1)-medium(2)-high(3)-xhigh(4)-ultra(5)-superultra(6)-max(7)
    const xEnd = xMax + step * 2.1;        // maxxer(8) - maxxest(9) 超出输入框右边框！
    return {
      panelX: r.x + 12, panelY: r.y + r.h + 14, panelW: r.w - 12, panelH: 104,
      x0, xMax, xEnd, step, y: r.y + r.h + 62,
      labels: ['none', 'low', 'medium', 'high', 'xhigh', 'ultra', 'superultra', 'max', 'maxxer', 'maxxest'],
    };
  };

  // 权限菜单与高危确认框（菜单精准对齐权限芯片左沿上方弹出）
  L.permMenu = { x: 1034, y: 586, w: 364, row: 58, h: 252 };
  L.dlg = { x: 1010, y: 470, w: 540, h: 266 };
  L.dlg.cancel = { x: L.dlg.x + L.dlg.w - 266, y: L.dlg.y + L.dlg.h - 62, w: 108, h: 40 };
  L.dlg.cont   = { x: L.dlg.x + L.dlg.w - 144, y: L.dlg.y + L.dlg.h - 62, w: 120, h: 40 };

  // ---------------- 完整元素周期表数据（1–118 + 119 Gm 銡 Gemonis） ----------------
  // [原子序数, 符号, 中文名, 英文全名, 周期行(0起), 族列(0..17), 类别, 原子质量, 模型ID?]
  // 类别: nm=非金属, ng=稀有气体, ak=碱金属, ae=碱土金属, tm=过渡金属, pm=贫金属, ml=类金属, hl=卤素, ln=镧系, ac=锕系, gm=119异常元素
  const ELEMENTS_RAW = [
    [1,'H','氢','Hydrogen',0,0,'nm','1.008','接么奈 4 氢'],
    [2,'He','氦','Helium',0,17,'ng','4.0026','接么奈 4 氦'],
    [3,'Li','锂','Lithium',1,0,'ak','6.94'],[4,'Be','铍','Beryllium',1,1,'ae','9.0122'],
    [5,'B','硼','Boron',1,12,'ml','10.81'],[6,'C','碳','Carbon',1,13,'nm','12.011','接么奈 4 碳'],
    [7,'N','氮','Nitrogen',1,14,'nm','14.007'],[8,'O','氧','Oxygen',1,15,'nm','15.999','接么奈 4 氧'],
    [9,'F','氟','Fluorine',1,16,'hl','18.998'],[10,'Ne','氖','Neon',1,17,'ng','20.180','接么奈 4 氖'],
    [11,'Na','钠','Sodium',2,0,'ak','22.990'],[12,'Mg','镁','Magnesium',2,1,'ae','24.305'],
    [13,'Al','铝','Aluminium',2,12,'pm','26.982'],[14,'Si','硅','Silicon',2,13,'ml','28.085'],
    [15,'P','磷','Phosphorus',2,14,'nm','30.974'],[16,'S','硫','Sulfur',2,15,'nm','32.06'],
    [17,'Cl','氯','Chlorine',2,16,'hl','35.45'],[18,'Ar','氩','Argon',2,17,'ng','39.948','接么奈 4 氩'],
    [19,'K','钾','Potassium',3,0,'ak','39.098'],[20,'Ca','钙','Calcium',3,1,'ae','40.078'],
    [21,'Sc','钪','Scandium',3,2,'tm','44.956'],[22,'Ti','钛','Titanium',3,3,'tm','47.867'],
    [23,'V','钒','Vanadium',3,4,'tm','50.942'],[24,'Cr','铬','Chromium',3,5,'tm','51.996'],
    [25,'Mn','锰','Manganese',3,6,'tm','54.938'],[26,'Fe','铁','Iron',3,7,'tm','55.845'],
    [27,'Co','钴','Cobalt',3,8,'tm','58.933','接么奈 4 钴'],[28,'Ni','镍','Nickel',3,9,'tm','58.693'],
    [29,'Cu','铜','Copper',3,10,'tm','63.546'],[30,'Zn','锌','Zinc',3,11,'tm','65.38'],
    [31,'Ga','镓','Gallium',3,12,'pm','69.723'],[32,'Ge','锗','Germanium',3,13,'ml','72.630'],
    [33,'As','砷','Arsenic',3,14,'ml','74.922'],[34,'Se','硒','Selenium',3,15,'nm','78.971'],
    [35,'Br','溴','Bromine',3,16,'hl','79.904'],[36,'Kr','氪','Krypton',3,17,'ng','83.798','接么奈 4 氪'],
    [37,'Rb','铷','Rubidium',4,0,'ak','85.468'],[38,'Sr','锶','Strontium',4,1,'ae','87.62'],
    [39,'Y','钇','Yttrium',4,2,'tm','88.906'],[40,'Zr','锆','Zirconium',4,3,'tm','91.224'],
    [41,'Nb','铌','Niobium',4,4,'tm','92.906'],[42,'Mo','钼','Molybdenum',4,5,'tm','95.95'],
    [43,'Tc','锝','Technetium',4,6,'tm','98'],[44,'Ru','钌','Ruthenium',4,7,'tm','101.07'],
    [45,'Rh','铑','Rhodium',4,8,'tm','102.91'],[46,'Pd','钯','Palladium',4,9,'tm','106.42'],
    [47,'Ag','银','Silver',4,10,'tm','107.87'],[48,'Cd','镉','Cadmium',4,11,'tm','112.41'],
    [49,'In','铟','Indium',4,12,'pm','114.82'],[50,'Sn','锡','Tin',4,13,'pm','118.71'],
    [51,'Sb','锑','Antimony',4,14,'ml','121.76'],[52,'Te','碲','Tellurium',4,15,'ml','127.60'],
    [53,'I','碘','Iodine',4,16,'hl','126.90'],[54,'Xe','氙','Xenon',4,17,'ng','131.29'],
    [55,'Cs','铯','Cesium',5,0,'ak','132.91'],[56,'Ba','钡','Barium',5,1,'ae','137.33'],
    [57,'La','镧','Lanthanum',8,2,'ln','138.91'],[58,'Ce','铈','Cerium',8,3,'ln','140.12'],
    [59,'Pr','镨','Praseodymium',8,4,'ln','140.91'],[60,'Nd','钕','Neodymium',8,5,'ln','144.24'],
    [61,'Pm','钷','Promethium',8,6,'ln','145'],[62,'Sm','钐','Samarium',8,7,'ln','150.36'],
    [63,'Eu','铕','Europium',8,8,'ln','151.96'],[64,'Gd','钆','Gadolinium',8,9,'ln','157.25'],
    [65,'Tb','铽','Terbium',8,10,'ln','158.93'],[66,'Dy','镝','Dysprosium',8,11,'ln','162.50'],
    [67,'Ho','钬','Holmium',8,12,'ln','164.93'],[68,'Er','铒','Erbium',8,13,'ln','167.26'],
    [69,'Tm','铥','Thulium',8,14,'ln','168.93'],[70,'Yb','镱','Ytterbium',8,15,'ln','173.05'],
    [71,'Lu','镥','Lutetium',8,16,'ln','174.97'],
    [72,'Hf','铪','Hafnium',5,3,'tm','178.49'],[73,'Ta','钽','Tantalum',5,4,'tm','180.95'],
    [74,'W','钨','Tungsten',5,5,'tm','183.84'],[75,'Re','铼','Rhenium',5,6,'tm','186.21'],
    [76,'Os','锇','Osmium',5,7,'tm','190.23'],[77,'Ir','铱','Iridium',5,8,'tm','192.22'],
    [78,'Pt','铂','Platinum',5,9,'tm','195.08'],[79,'Au','金','Gold',5,10,'tm','196.97'],
    [80,'Hg','汞','Mercury',5,11,'tm','200.59'],[81,'Tl','铊','Thallium',5,12,'pm','204.38'],
    [82,'Pb','铅','Lead',5,13,'pm','207.2'],[83,'Bi','铋','Bismuth',5,14,'pm','208.98'],
    [84,'Po','钋','Polonium',5,15,'pm','209'],[85,'At','砹','Astatine',5,16,'hl','210'],
    [86,'Rn','氡','Radon',5,17,'ng','222'],
    [87,'Fr','钫','Francium',6,0,'ak','223'],[88,'Ra','镭','Radium',6,1,'ae','226'],
    [89,'Ac','锕','Actinium',9,2,'ac','227'],[90,'Th','钍','Thorium',9,3,'ac','232.04'],
    [91,'Pa','镤','Protactinium',9,4,'ac','231.04'],[92,'U','铀','Uranium',9,5,'ac','238.03'],
    [93,'Np','镎','Neptunium',9,6,'ac','237'],[94,'Pu','钚','Plutonium',9,7,'ac','244'],
    [95,'Am','镅','Americium',9,8,'ac','243'],[96,'Cm','锔','Curium',9,9,'ac','247'],
    [97,'Bk','锫','Berkelium',9,10,'ac','247'],[98,'Cf','锎','Californium',9,11,'ac','251'],
    [99,'Es','锿','Einsteinium',9,12,'ac','252'],[100,'Fm','镄','Fermium',9,13,'ac','257'],
    [101,'Md','钔','Mendelevium',9,14,'ac','258'],[102,'No','锘','Nobelium',9,15,'ac','259'],
    [103,'Lr','铹','Lawrencium',9,16,'ac','266'],
    [104,'Rf','𬬻','Rutherfordium',6,3,'tm','267'],[105,'Db','𬭊','Dubnium',6,4,'tm','268'],
    [106,'Sg','𬭳','Seaborgium',6,5,'tm','269'],[107,'Bh','𬭛','Bohrium',6,6,'tm','270'],
    [108,'Hs','𬭶','Hassium',6,7,'tm','277'],[109,'Mt','鿏','Meitnerium',6,8,'tm','278'],
    [110,'Ds','𫟼','Darmstadtium',6,9,'tm','281'],[111,'Rg','𬬭','Roentgenium',6,10,'tm','282'],
    [112,'Cn','鿔','Copernicium',6,11,'tm','285'],[113,'Nh','鿭','Nihonium',6,12,'pm','286'],
    [114,'Fl','𫓧','Flerovium',6,13,'pm','289'],[115,'Mc','镆','Moscovium',6,14,'pm','290'],
    [116,'Lv','𫟷','Livermorium',6,15,'pm','293'],[117,'Ts','鿬','Tennessine',6,16,'hl','294'],
    [118,'Og','鿫','Oganesson',6,17,'ng','294'],
    [119,'Gm','銡','Gemonis',7,0,'gm','295.22','接么奈 119 銡'],
  ];
  G.ELEMENTS = ELEMENTS_RAW.map(e => ({
    z: e[0], sym: e[1], zh: e[2], en: e[3], row: e[4], col: e[5], cat: e[6], mass: e[7], model: e[8] || null,
  }));

  // ---------------- 打字（请让我成为世界首富 · 微软拼音分词） ----------------
  const SCRIPT = [
    ['c', 'qing',     ['请', '轻', '清', '青', '情'],     0, 'space', 4],
    ['c', 'rangwo',   ['让我', '让', '染我', '壤', '让卧'], 0, 'space', 4],
    ['c', 'chengwei', ['成为', '称为', '城外', '程维', '成威'], 0, 'space', 5],
    ['c', 'shijie',   ['世界', '十届', '时节', '师姐', '视界'], 0, 'space', 3],
    ['c', 'shoufu',   ['首府', '首富', '收复', '受抚', '手扶'], 1, '2', 4],
    ['p', 0.34],
    ['enter'],
  ];
  const formatPinyin = (raw, split) => split && raw.length > split ? raw.slice(0, split) + "'" + raw.slice(split) : raw;
  const buildTyping = () => {
    const R = G.rng(119), ev = []; let t = 0;
    const key = (k, extra) => { ev.push(Object.assign({ t, k }, extra || {})); t += .075 + R() * .055; };
    for (const a of SCRIPT) {
      if (a[0] === 'c') {
        const [, word, cand, pickIdx, commitKey, split] = a;
        for (let i = 0; i < word.length; i++) {
          const raw = word.slice(0, i + 1);
          key(word[i], { comp: raw, compDisplay: formatPinyin(raw, split), cand });
        }
        t += .12 + R() * .13 + (pickIdx > 0 ? .26 : 0);
        key(commitKey, { commit: cand[pickIdx], sel: pickIdx });
        t += .08 + R() * .09;
      } else if (a[0] === 'p') t += a[1];
      else if (a[0] === 'enter') key('enter', { send: 1 });
    }
    const last = ev[ev.length - 1].t, k = (T.send - T.type0) / last;
    ev.forEach(e => e.t = T.type0 + e.t * k);
    return ev;
  };
  G.typing = buildTyping();
  G.inputAt = t => {
    let text = '', comp = '', compDisplay = '', cand = null, sel = 0;
    for (const e of G.typing) {
      if (e.t > t) break;
      if (e.comp != null) {
        comp = e.comp;
        compDisplay = e.compDisplay || e.comp;
        cand = e.cand;
        sel = e.cand && e.cand.length > 1 && e.comp === 'shoufu' && t > e.t + .18 ? 1 : 0;
      } else if (e.commit != null) { text += e.commit; comp = ''; compDisplay = ''; cand = null; }
      else if (e.send) { text = ''; comp = ''; compDisplay = ''; cand = null; }
    }
    return { text, comp, compDisplay, cand, sel };
  };
  G.userMsg = '请让我成为世界首富';

  // ---------------- 思考强度值 ----------------
  G.sliderValueAt = t => {
    if (t < T.drag0) return 2.0; // medium
    if (t < T.overMax) return lerp(2.0, 7.0, E.io(inv(T.drag0, T.overMax, t)));
    if (t < T.drag1) return lerp(7.0, 9.0, E.o2(inv(T.overMax, T.drag1, t)));
    return 9.0; // maxxest
  };

  // ---------------- 光标轨迹 ----------------
  const r0 = G.inputRect(0);
  const c0 = G.ctrlOf(r0);
  const pNe = L.ptCellPos(17, 1);
  const pAr = L.ptCellPos(17, 2);
  const pGm = L.ptCellPos(0, 7);
  const sg0 = G.sliderGeom(r0);
  const sxAt = v => sg0.x0 + v * sg0.step;

  G.cursorKeys = [
    [0, [1320, 780]],
    [T.desk + 0.25, [1320, 780]],
    [T.iconHover, [64, 394], 'io'],
    [T.iconClick2 + 0.06, [64, 394]],
    [T.ptOpen - 0.15, [c0.model.x + c0.model.w / 2, c0.model.y + c0.model.h / 2], 'io'],
    [T.ptOpen + 0.25, [c0.model.x + c0.model.w / 2, c0.model.y + c0.model.h / 2]],
    [T.hoverNe, [pNe.x + 39, pNe.y + 39], 'io'],
    [T.hoverAr, [pAr.x + 39, pAr.y + 39], 'io'],
    [T.hoverGm, [pGm.x + 39, pGm.y + 39], 'io'],
    [T.pickGm, [pGm.x + 39, pGm.y + 39]],
    [T.ptClose - 0.20, [pGm.x + 41, pGm.y + 41]],
    [T.sliderOpen, [c0.think.x + c0.think.w / 2, c0.think.y + c0.think.h / 2], 'io'],
    [T.drag0, [sxAt(2.0), sg0.y], 'io'],
    [T.overMax, [sxAt(7.0), sg0.y], 'io'],
    [T.drag1, [sxAt(9.0), sg0.y], 'o2'],
    [T.sliderClose - 0.35, [sxAt(9.0) + 4, sg0.y + 2]],
    [T.permOpen - 0.12, [c0.perm.x + 64, c0.perm.y + c0.perm.h / 2], 'io'],
    [T.permOpen + 0.20, [c0.perm.x + 64, c0.perm.y + c0.perm.h / 2]],
    [T.permPick, [L.permMenu.x + 170, L.permMenu.y + 10 + 3.5 * L.permMenu.row], 'io'],
    [T.dlg + 0.15, [L.permMenu.x + 170, L.permMenu.y + 10 + 3.5 * L.permMenu.row]],
    [T.permCont - 0.10, [L.dlg.cont.x + 60, L.dlg.cont.y + 20], 'io'],
    [T.permCont + 0.08, [L.dlg.cont.x + 60, L.dlg.cont.y + 20]],
    [T.focus, [r0.x + 140, r0.y + 48], 'io'],
    [T.send - 0.10, [r0.x + 146, r0.y + 50]],
    [T.send + 0.50, [r0.x + 240, r0.y + 112], 'io'],
    [T.stageIn, [r0.x + 240, r0.y + 112]],
  ];
  // 长距离移动带一点真实的手部弧线；其余时刻仍是关键帧插值。
  const arcTo = (t, t0, t1, a, b, amount) => {
    if (t <= t0 || t >= t1) return null;
    const p = G.track(G.cursorKeys, t), dx = b[0] - a[0], dy = b[1] - a[1];
    const s = amount * Math.sin(Math.PI * inv(t0, t1, t)) / Math.hypot(dx, dy);
    return [p[0] - dy * s, p[1] + dx * s];
  };
  G.cursorAt = t => t >= T.drag0 && t <= T.drag1
    ? [sxAt(G.sliderValueAt(t)), sg0.y]
    : arcTo(t, T.desk + .25, T.iconHover, [1320, 780], [64, 394], 46)
      || arcTo(t, T.iconClick2 + .06, T.ptOpen - .15, [64, 394], [c0.model.x + c0.model.w / 2, c0.model.y + c0.model.h / 2], 60)
      || G.track(G.cursorKeys, t);

  // ---------------- 点击时刻（触发音效） ----------------
  G.clicks = [T.ptOpen, T.pickGm, T.sliderOpen, T.permOpen, T.permPick, T.permCont, T.focus];
  G.iconClicks = [T.iconClick1, T.iconClick2];

  // ---------------- 48 种语言语料样本 ----------------
  G.LANGS = [
    '中文','English','日本語','한국어','Deutsch','Français','Español','Русский','العربية','Português','Italiano','Nederlands',
    'Polski','Türkçe','Tiếng Việt','ไทย','Bahasa Indonesia','Ελληνικά','עברית','हिन्दी','বাংলা','தமிழ்','తెలుగు','मराठी',
    'Svenska','Norsk','Dansk','Suomi','Čeština','Magyar','Română','Українська','Български','Srpski','Hrvatski','Slovenčina',
    'Català','Euskara','Latina','Sanskrit','Swahili','Amharic','Yoruba','Zulu','Íslenska','Gaeilge','Cymraeg','Esperanto',
  ];

  // ---------------- 文档预览器最底部的 67676767 行自毁程序源码（每行带语法分类 token） ----------------
  // Token types: kw(关键字), fn(函数), ty(类型), st(字符串), num(数字), cm(注释), op(常规), id(字段)
  G.FINAL_CODE_LINES = [
    { ln: 67676742, tok: [['cm', '// ==============================================================================']] },
    { ln: 67676743, tok: [['cm', '// GEMONIS-119 IR / FINAL PASS: collapse pocket universe & settle liquidity ledger']] },
    { ln: 67676744, tok: [['op', '#['], ['fn', 'inline'], ['op', '('], ['id', 'always'], ['op', ')], #['], ['fn', 'allow'], ['op', '('], ['id', 'clippy::excessive_entropy'], ['op', ', '], ['id', 'unused_reality'], ['op', ')]']] },
    { ln: 67676745, tok: [['kw', 'pub async fn '], ['fn', 'escalation_tableau'], ['op', '('], ['id', 'ctx'], ['op', ': &'], ['kw', 'mut '], ['ty', 'AuditCtx'], ['op', ', '], ['id', 'epoch'], ['op', ': '], ['ty', 'u64'], ['op', ') -> '], ['ty', 'EndOfReel'], ['op', ' {']] },
    { ln: 67676746, tok: [['op', '    '], ['kw', 'let mut '], ['id', 'reality'], ['op', ' = '], ['ty', 'ImaginaryWorld'], ['op', '::'], ['fn', 'fold_with_seed'], ['op', '('], ['num', '0x119_FE08'], ['op', ', '], ['id', 'ctx'], ['op', '.'], ['id', 'entropy_pool'], ['op', ');']] },
    { ln: 67676747, tok: [['op', '    '], ['kw', 'let '], ['id', 'debt_curve'], ['op', ': ['], ['ty', 'f64'], ['op', '; '], ['num', '4'], ['op', '] = ['], ['num', '295.22'], ['op', ', '], ['num', '1048.576'], ['op', ', '], ['num', '-0.000119'], ['op', ', '], ['ty', 'f64'], ['op', '::'], ['id', 'INFINITY'], ['op', '];']] },
    { ln: 67676748, tok: [] },
    { ln: 67676749, tok: [['op', '    '], ['kw', 'for '], ['op', '('], ['id', 'idx'], ['op', ', '], ['id', 'horizon'], ['op', ') '], ['kw', 'in '], ['id', 'ctx'], ['op', '.'], ['fn', 'negative_time_slices'], ['op', '('], ['id', 'epoch'], ['op', ').'], ['fn', 'enumerate'], ['op', '() {']] },
    { ln: 67676750, tok: [['op', '        '], ['kw', 'let '], ['id', 'gain'], ['op', ' = '], ['id', 'debt_curve'], ['op', '['], ['id', 'idx'], ['op', ' & '], ['num', '3'], ['op', '] * '], ['id', 'horizon'], ['op', '.'], ['fn', 'curvature_residual'], ['op', '('], ['num', '1.6180339'], ['op', ');']] },
    { ln: 67676751, tok: [['op', '        '], ['kw', 'if '], ['id', 'gain'], ['op', '.'], ['fn', 'is_finite'], ['op', '() && '], ['id', 'horizon'], ['op', '.'], ['id', 'depth'], ['op', ' > '], ['num', '0x1F'], ['op', ' {']] },
    { ln: 67676752, tok: [['op', '            '], ['fn', 'tessellate_manifold'], ['op', '(&'], ['kw', 'mut '], ['id', 'reality'], ['op', ', '], ['id', 'horizon'], ['op', ', '], ['ty', 'ChromaticDebt'], ['op', '::'], ['fn', 'scaled'], ['op', '('], ['id', 'gain'], ['op', '));']] },
    { ln: 67676753, tok: [['op', '        } '], ['kw', 'else '], ['op', '{']] },
    { ln: 67676754, tok: [['op', '            '], ['id', 'ctx'], ['op', '.'], ['id', 'telemetry'], ['op', '.'], ['fn', 'evaporate_reserve'], ['op', '('], ['st', '"corporate_liquidity"'], ['op', ', '], ['num', '-100.00'], ['op', ');']] },
    { ln: 67676755, tok: [['op', '            '], ['kw', 'break'], ['op', ';  '], ['cm', '// reserve floor breached; skip remaining folds']] },
    { ln: 67676756, tok: [['op', '        }']] },
    { ln: 67676757, tok: [['op', '    }']] },
    { ln: 67676758, tok: [] },
    { ln: 67676759, tok: [['op', '    '], ['fn', 'transpose_into'], ['op', '(&'], ['kw', 'mut '], ['id', 'reality'], ['op', ', '], ['ty', 'PaperUniverse'], ['op', '::'], ['fn', 'sheet'], ['op', '('], ['num', '1920'], ['op', ', '], ['num', '1080'], ['op', ', '], ['id', 'ctx'], ['op', '.'], ['id', 'dpi'], ['op', '));']] },
    { ln: 67676760, tok: [['op', '    '], ['fn', 'set_gravity'], ['op', '('], ['num', '-0.00'], ['op', ', '], ['ty', 'ClampMode'], ['op', '::'], ['id', 'ZeroHorizon'], ['op', ');  '], ['cm', '// model has run out of room']] },
    { ln: 67676761, tok: [['op', '    '], ['kw', 'if '], ['id', 'ctx'], ['op', '.'], ['fn', 'remaining_observers'], ['op', '() == '], ['num', '1'], ['op', ' && !'], ['id', 'ctx'], ['op', '.'], ['id', 'containment_active'], ['op', ' {']] },
    { ln: 67676762, tok: [['op', '        '], ['fn', 'emit_caption'], ['op', '('], ['st', '"#1_WORLD_RICHEST"'], ['op', ', '], ['id', 'ctx'], ['op', '.'], ['id', 'sole_observer'], ['op', ', '], ['ty', 'Priority'], ['op', '::'], ['id', 'Terminal'], ['op', ');']] },
    { ln: 67676763, tok: [['op', '        '], ['id', 'ctx'], ['op', '.'], ['fn', 'dispatch_notice'], ['op', '('], ['st', '"no-reply@antigoogle.com"'], ['op', ', '], ['st', '"GM-119/0001"'], ['op', ').'], ['kw', 'await'], ['op', ';']] },
    { ln: 67676764, tok: [['op', '    }']] },
    { ln: 67676765, tok: [['op', '    '], ['kw', 'return '], ['ty', 'EndOfReel'], ['op', ' { '], ['id', 'credits'], ['op', ': '], ['num', '0'], ['op', ', '], ['id', 'ww4_cancelled'], ['op', ': '], ['kw', 'true'], ['op', ', '], ['id', 'exit_code'], ['op', ': '], ['num', '0x119'], ['op', ' };']] },
    { ln: 67676766, tok: [['op', '}']] },
    { ln: 67676767, tok: [['fn', 'seal_frame'], ['op', '('], ['st', '"except.u:>"'], ['op', ', '], ['ty', 'Gm'], ['op', '::'], ['id', 'Maxxest'], ['op', ', '], ['ty', 'ThermalFuse'], ['op', '::'], ['fn', 'arm_at'], ['op', '('], ['num', '43.0'], ['op', '));  '], ['cm', '// EOF']] },
  ];

  // ---------------- 2D 虚拟手机摄像头关键帧 ----------------
  // x, y: 屏幕逻辑坐标 (0..2560, 0..1440)；zoom: 缩放倍数 (1.0 = 完整装下显示器与微边框)
  // focusBlur: 手动/自动对焦脱焦量；shake: 手持抖动强度；expoBias: 曝光偏移
  // 只在需要引导视线的地方运镜；桌面、输入、检索、读信等段落保持稳定机位。
  G.camKeys = [
    // 开场桌面稳住机位（保证 1.60s 桌面全景与图标/托盘精准构图），窗口打开后顺势轻推承接选模器
    [0.00,              { x: 1280, y: 720,  zoom: 1.00, shake: 0.22, focusBlur: 0.00 }],
    [T.winOpen0,        { x: 1280, y: 720,  zoom: 1.00, shake: 0.22, focusBlur: 0.00 }],
    [T.ptOpen,          { x: 1280, y: 702,  zoom: 1.05, shake: 0.22, focusBlur: 0.00 }, 'io'],
    [5.20,              { x: 1280, y: 615,  zoom: 1.18, shake: 0.22, focusBlur: 0.00 }, 'io'],
    [7.60,              { x: 1280, y: 615,  zoom: 1.18, shake: 0.22, focusBlur: 0.00 }],
    // 发现 119 Gm 后先推到位，选中后保持极缓迫近感直至关闭选模器
    [8.55,              { x: 1090, y: 660,  zoom: 1.36, shake: 0.26, focusBlur: 0.00 }, 'io'],
    [T.ptClose,         { x: 1085, y: 660,  zoom: 1.40, shake: 0.26, focusBlur: 0.00 }, 'io'],
    [11.15,             { x: 1085, y: 660,  zoom: 1.40, shake: 0.26, focusBlur: 0.00 }],
    [12.00,             { x: 1460, y: 920,  zoom: 1.56, shake: 0.24, focusBlur: 0.00 }, 'io'],
    [T.overMax - 0.15,  { x: 1460, y: 920,  zoom: 1.58, shake: 0.24, focusBlur: 0.00 }],
    [T.drag1 + 0.10,    { x: 1715, y: 926,  zoom: 2.18, shake: 0.34, focusBlur: 0.00 }, 'io'],
    // 爆表停顿期间极微推近，强化失控余震
    [T.sliderClose,     { x: 1715, y: 926,  zoom: 2.23, shake: 0.32, focusBlur: 0.00 }, 'io'],
    [16.95,             { x: 1715, y: 926,  zoom: 2.23, shake: 0.32, focusBlur: 0.00 }],
    [17.75,             { x: 1260, y: 690,  zoom: 1.18, shake: 0.22, focusBlur: 0.00 }, 'io'],
    [21.15,             { x: 1260, y: 690,  zoom: 1.18, shake: 0.22, focusBlur: 0.00 }],
    [21.85,             { x: 1280, y: 800,  zoom: 1.34, shake: 0.20, focusBlur: 0.00 }, 'io'],
    [T.send,            { x: 1280, y: 800,  zoom: 1.36, shake: 0.20, focusBlur: 0.00 }],
    [T.search0,         { x: 1280, y: 800,  zoom: 1.36, shake: 0.20, focusBlur: 0.00 }],
    [T.search0 + 0.85,  { x: 1280, y: 495,  zoom: 1.36, shake: 0.18, focusBlur: 0.00 }, 'io'],
    [T.aside,           { x: 1280, y: 495,  zoom: 1.37, shake: 0.18, focusBlur: 0.00 }],
    // AI 说出「极其曼妙的捷径，嘿嘿」时镜头极克制贴近文字，烘托细思极恐
    [T.code0,           { x: 1260, y: 522,  zoom: 1.44, shake: 0.20, focusBlur: 0.00 }, 'io'],
    [T.code0 + 0.90,    { x: 1360, y: 720,  zoom: 1.06, shake: 0.20, focusBlur: 0.00 }, 'io'],
    [T.codeDone - 0.80, { x: 1360, y: 720,  zoom: 1.10, shake: 0.21, focusBlur: 0.00 }, 'io'],
    [T.codeDone + 0.20, { x: 1735, y: 1030, zoom: 1.76, shake: 0.22, focusBlur: 0.00 }, 'io'],
    [T.run0 - 0.10,     { x: 1735, y: 1030, zoom: 1.78, shake: 0.22, focusBlur: 0.00 }],
    [T.run0 + 0.70,     { x: 965,  y: 645,  zoom: 1.46, shake: 0.24, focusBlur: 0.00 }, 'io'],
    [T.refl1,           { x: 965,  y: 645,  zoom: 1.50, shake: 0.30, focusBlur: 0.00 }],
    [T.error,           { x: 965,  y: 645,  zoom: 1.50, shake: 0.30, focusBlur: 0.00 }],
    [T.error + 0.38,    { x: 1280, y: 685,  zoom: 1.42, shake: 0.06, focusBlur: 0.00 }, 'o3'],
    // 报错弹窗停留期间极缓慢推近（1.42→1.50），给 43 秒倒计时一个不断收紧的压迫感
    [T.stageIn,         { x: 1280, y: 685,  zoom: 1.50, shake: 0.06, focusBlur: 0.00 }, 'io'],
  ];
})();
