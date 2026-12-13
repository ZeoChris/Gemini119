'use strict';
// ============================================================================
//  audio.js —— 全片纯代码电影级原创配乐与物理声音设计（48 kHz 双声道，零外部素材）
//
//  全片统一主题动机（D 调四音核心：D–A–F–E）与情绪弧线（精确 92.000s，时间轴零偏移）：
//   00.0–04.4s  开场桌面：深夜静谧空气 + 温暖电钢与毡槌钢琴，勾起优雅的好奇感
//   04.4–10.7s  周期表选模：晶莹灵动的探索拨弦 → 7.90s 悬停 119 銡无缝转入弗里吉亚禁忌深渊
//   11.3–16.8s  思考强度：紧凑有序的加速弦乐脉冲 → 14.20s 破框绽放澄澈惊艳的紫外和声光海
//   17.4–25.7s  绕过权限与打字：深沉保险门落锁 → 极柔和暗色底垫衬托清脆 75% 机械键盘
//   26.0–29.0s  3 秒吞噬 2 亿语料：丝滑悦耳的赛博旋律琶音流（Dm9→Bbmaj7→C6/9→Asus4）
//   29.4–32.6s  「要想富，先致富……嘿嘿」：三全音低渊上的甜美微失谐八音盒，极致细思极恐
//   32.6–39.3s  67,676,767 行自毁程序：节拍工整、层层递进的悬疑交响电子加速洪流 → 39.30s 定格
//   40.8–45.72s 运行与倒影：沉重心跳 + 四声部丝绒弓弦半音滑升窒息压迫 → 45.72s 硬切 0.28s 真空
//   46.0–53.5s  原版 Windows 10 报错音（原封保留）→ 孤寂荒诞冷钢琴 → 丝滑聚能升腾
//   53.5–61.4s  【全片高潮】WORLD WAR IV 宏大清透电影铜管与酷炫节拍 → 奇点推近 → 0.16s 屏息
//               → 猩红光刃横扫 Bbmaj7(#11) → C(add9) 火箭抬升 → GOOGLE 万丈辉煌 Dmaj9 神迹绽放
//               → 失重银河竖琴星尘优雅旋收归中，丝滑交棒邮件
//   61.4–86.2s  深曜石邮件：精致黑色幽默室内乐（钢琴 + 拨弦 + 抒情大提琴）→ 后段暗流悬疑渐起
//   86.2–88.72s 镜头拉远：余韵融化进真实室内空间与机身过热细微噼啪 → 88.72s 硬切 0.28s 真空
//   89.0–92.0s  【3.00s 烈焰爆燃结尾，零断弦】高压电弧 + 贴脸热气浪 + 钢化玻璃裂响 + 三层熊熊烈焰
// ============================================================================
(() => {
  const SR = 48000, TAU = 2 * Math.PI;
  const { sin, cos, exp, log, abs, min, max, round, sqrt, tanh } = Math;
  const sat = x => min(1, max(0, x));
  const ease = x => { x = sat(x); return x * x * (3 - 2 * x); };
  const hz = midi => 440 * 2 ** ((midi - 69) / 12);
  const db = value => 10 ** (value / 20);
  const windowed = (t, len, attack, release) => ease(t / attack) * ease((len - t) / release);

  // PolyBLEP 抗混叠锯齿修正（纯正模拟合成器谐波密度，零数码混叠毛刺）
  const blep = (p, dt) => {
    if (p < dt) { const x = p / dt; return x + x - x * x - 1; }
    if (p > 1 - dt) { const x = (p - 1) / dt; return x * x + x + x + 1; }
    return 0;
  };

  // 24 dB/oct 级联状态变量滤波器（SVF），支持平滑扫频、共振峰与低通/带通输出
  function makeSVF24() {
    let l1 = 0, b1 = 0, l2 = 0, b2 = 0;
    return (x, cutHz, q = 0.72, mode = 0) => {
      const f = min(0.72, 2 * sin(Math.PI * min(max(cutHz, 35), 16500) / SR));
      const damp = 1 / max(0.50, q);
      l1 += f * b1;
      const h1 = x - l1 - damp * b1;
      b1 += f * h1;
      l2 += f * b2;
      const h2 = l1 - l2 - damp * b2;
      b2 += f * h2;
      return mode === 1 ? b2 : l2;
    };
  }

  function random(seed) {
    let x = seed | 1;
    return () => {
      x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
      return (x >>> 0) / 2147483648 - 1;
    };
  }

  function band(seed, low, high) {
    const rand = random(seed);
    const a = 1 - exp(-TAU * low / SR), b = 1 - exp(-TAU * high / SR);
    let lo = 0, hi = 0;
    return () => {
      const white = rand();
      lo += a * (white - lo);
      hi += b * (white - hi);
      return hi - lo;
    };
  }

  function render() {
    const { DUR, T, typing, clicks, iconClicks } = G;
    const frames = round(DUR * SR);
    const left = new Float32Array(frames), right = new Float32Array(frames);
    // 双独立混响发送母线：室内厅堂短混响 + IMAX 宽银幕大厅混响
    const revL = new Float32Array(frames), revR = new Float32Array(frames);
    const hallL = new Float32Array(frames), hallR = new Float32Array(frames);

    const human = random(11967031);
    let seed = 1903;
    const noiseStep = 9001;
    const noise = (low, high) => band(seed += noiseStep, low, high);
    function softNoise(low, high, localSeed) {
      const source = localSeed === undefined ? noise(low, high) : band(localSeed, low, high);
      const a = 1 - exp(-TAU * high / SR);
      let z = 0;
      return () => (z += a * (source() - z));
    }

    function voice(at, len, gain, pan, sample, endPan = pan, send = 0, hallSend = 0) {
      if (!Number.isFinite(at) || !(len > 0)) return;
      const start = round(at * SR);
      const n = min(round(len * SR), frames - start);
      const gl = sqrt((1 - pan) * .5) * gain, gr = sqrt((1 + pan) * .5) * gain;
      const dl = (sqrt((1 - endPan) * .5) * gain - gl) / (len * SR);
      const dr = (sqrt((1 + endPan) * .5) * gain - gr) / (len * SR);
      for (let j = max(0, -start); j < n; j++) {
        const s = sample(j / SR, j);
        const sl = s * (gl + j * dl), sr = s * (gr + j * dr);
        left[start + j] += sl;
        right[start + j] += sr;
        if (send > 0) { revL[start + j] += sl * send; revR[start + j] += sr * send; }
        if (hallSend > 0) { hallL[start + j] += sl * hallSend; hallR[start + j] += sr * hallSend; }
      }
    }

    // ========================================================================
    //  一、原封保留的用户确认音效：欧姆龙微动鼠标点击 + 物理机械键盘/微触
    // ========================================================================

    function mouseClick(at, amp, pan, heavy) {
      const clickDown = softNoise(1600, 6500), thudDown = softNoise(250, 700);
      const clickUp = softNoise(1900, 6800), thudUp = softNoise(280, 740);
      const shell = softNoise(700, 3200);
      voice(at, .024, amp, pan, t => {
        const shellImpulse = t < .0038 ? (1 - t / .0038) * (1 - t / .0038) * (.55 + .85 * shell()) : 0;
        const snap = 1.65 * clickDown() * exp(-t * 520);
        const body = .95 * thudDown() * exp(-t * 180);
        return windowed(t, .024, .0002, .007) * (shellImpulse + snap + body);
      });
      const releaseDelay = (heavy ? .086 : .076) + human() * .005;
      voice(at + releaseDelay, .018, amp * .52, pan, t => {
        const shellImpulse = t < .0030 ? (1 - t / .0030) * (1 - t / .0030) * (.45 + .75 * shell()) : 0;
        const snap = 1.45 * clickUp() * exp(-t * 580);
        const body = .72 * thudUp() * exp(-t * 210);
        return windowed(t, .018, .0002, .006) * (shellImpulse + snap + body);
      });
    }

    function keyTap(at, amp, pan, heavy) {
      const len = heavy ? .082 : .052;
      const click = softNoise(1600, 5600), thock = softNoise(heavy ? 140 : 210, heavy ? 480 : 720);
      const upN = softNoise(1300, 4800), plate = softNoise(680, 2100);
      voice(at, len, amp, pan, t => {
        const bottom = t < .0028 ? (1 - t / .0028) * (1 - t / .0028) * (.50 + .90 * plate()) : 0;
        const up = t - (heavy ? .042 : .022);
        const lift = up > 0 ? .26 * ease(up / .0010) * exp(-185 * up) * upN() : 0;
        return windowed(t, len, .0004, .010) * (bottom + lift +
          1.22 * click() * exp(-t * 210) +
          (heavy ? 1.15 : .88) * thock() * exp(-t * (heavy ? 72 : 98)));
      });
    }

    function microTap(at, amp, pan, loHz, hiHz, sd) {
      const hi = softNoise(loHz, hiHz, sd), body = softNoise(180, 580, sd + 19);
      voice(at, .024, amp, pan, t => windowed(t, .024, .0004, .007) * (
        hi() * exp(-t * 260) + .45 * body() * exp(-t * 150)));
    }

    function slideRub(at, len, gain, fast, from, to, sd) {
      const rub = softNoise(320, 1750, sd), grain = softNoise(16, 60, sd + 23);
      voice(at, len, gain, from, t => {
        const u = t / len, speed = fast ? 1 - u : 1 - abs(2 * u - 1);
        return windowed(t, len, .04, .06) * rub() * (.22 + .78 * speed) * (.85 + 1.5 * grain());
      }, to);
    }

    function roomAir(at, len, gain, rise, tail, sd) {
      for (const [k, pan] of [[0, -.56], [1, .52]]) {
        const air = softNoise(170, 1300, sd + k * 71), lowAir = softNoise(65, 200, sd + 131 + k * 71);
        voice(at, len, gain, pan, t => {
          const wobble = .92 + .05 * sin(TAU * .19 * t + 2 * pan) + .03 * sin(TAU * .71 * t);
          return wobble * windowed(t, len, rise, tail) * (.82 * air() + .30 * lowAir());
        });
      }
    }

    // ========================================================================
    //  二、悦耳清透的电影乐器引擎（原声质感 + 高级电子融合）
    // ========================================================================

    // 1) 现代温暖毡槌钢琴（清透槌头 + 双弦微拍 + 温暖木质共鸣）
    function feltPiano(at, midi, len, level, pan, hall = .06) {
      const w = TAU * hz(midi), thump = softNoise(120, 620, 110001 + round(at * 1000) + midi);
      voice(at, len, level, pan, t => {
        const hammer = .18 * exp(-10 * t) * sin(2.998 * w * t) +
          .06 * exp(-22 * t) * sin(5.005 * w * t) + .10 * exp(-110 * t) * thump();
        const strings = .58 * sin(w * t) + .24 * sin(1.0010 * w * t) + .18 * sin(2.0006 * w * t) * exp(-1.7 * t);
        return windowed(t, len, .007, min(.30, len * .38)) * exp(-1.95 * t / len) * (strings + hammer);
      }, pan, .32, hall);
    }

    // 2) 丝绒温暖电钢 Rhodes（轻盈晶莹簧片声，专用于好奇、科技优雅序幕与柔和间奏）
    function warmRhodes(at, midi, len, level, pan, hall = .10) {
      const w = TAU * hz(midi);
      voice(at, len, level, pan, t => {
        const trem = .90 + .10 * sin(TAU * 3.8 * t + pan * 2);
        const tine = .22 * exp(-12 * t) * sin(4.002 * w * t) + .08 * exp(-24 * t) * sin(7.01 * w * t);
        const body = (.68 * sin(w * t) + .24 * sin(2.0004 * w * t) * exp(-2.2 * t) + .08 * sin(3 * w * t) * exp(-4.5 * t)) * exp(-1.6 * t / len);
        return windowed(t, len, .005, min(.34, len * .42)) * trem * (body + tine);
      }, pan * .82, .34, hall);
    }

    // 3) 室内乐拨弦 / 柔竖琴 Pizzicato（干净悦耳、富有弹性，极适合好奇探索与优雅黑色幽默）
    function pizzPluck(at, midi, len, level, pan, hall = .10) {
      const w = TAU * hz(midi);
      const finger = softNoise(500, 2600, 140001 + round(at * 1000) + midi);
      voice(at, len, level, pan, t => {
        const body = .62 * sin(w * t) * exp(-t * 4.4) +
          .28 * sin(2.001 * w * t) * exp(-t * 8.2) +
          .14 * sin(3.002 * w * t) * exp(-t * 14.5) +
          .06 * sin(4.004 * w * t) * exp(-t * 22);
        const pick = .14 * finger() * exp(-t * 160);
        return windowed(t, len, .0016, min(.14, len * .38)) * (body + pick);
      }, pan, .28, hall);
    }

    // 4) 晶莹冷玻璃 / 钢片琴（高空微光点缀，通透零浑浊）
    function crystal(at, midi, len, level, pan, hall = .14) {
      const w = TAU * hz(midi);
      voice(at, len, level, pan, t => windowed(t, len, .003, len * .36) * (
        .74 * sin(w * t) * exp(-t * 2.2) +
        .20 * sin(2.000 * w * t) * exp(-t * 5.8) +
        .11 * sin(3.994 * w * t) * exp(-t * 11.0) +
        .04 * sin(5.41 * w * t) * exp(-t * 17)), pan, .32, hall);
    }

    // 5) 幽灵微失谐八音盒（甜美中透出寒意，用于「要想富，先致富……嘿嘿」细思极恐段）
    function hauntedBox(at, midi, len, level, pan, detune = 1.0038) {
      const w = TAU * hz(midi);
      voice(at, len, level, pan, t => windowed(t, len, .0014, len * .38) * (
        (.54 * sin(w * t) + .26 * sin(detune * w * t)) * exp(-t * 2.6) +
        .22 * sin(2.756 * w * t) * exp(-t * 7.2) +
        .09 * sin(5.408 * w * t) * exp(-t * 14)), pan, .40, .26);
    }

    // 6) 丝绒温暖铺底弦乐 Pad（极度柔和顺滑，用于各幕之间无缝承接与氛围托底）
    function velvetPad(at, notes, len, level, attack = .75, tail = .85, cut0 = 420, cut1 = 1350, hall = .20) {
      notes.forEach((midi, i) => {
        const f0 = hz(midi);
        const dt1 = f0 / SR, dt2 = (f0 * 1.0024) / SR, dt3 = (f0 * .9976) / SR;
        const pan = [-.52, .52, -.24, .24, -.72, .72][i % 6];
        const flt = makeSVF24();
        let p1 = i * .19, p2 = i * .37 + .3, p3 = i * .61 + .5;
        voice(at, len, level / sqrt(notes.length), pan, t => {
          const u = t / len;
          const vib = 1 + .0018 * sin(TAU * (4.1 + .22 * i) * t) * ease(t / .6);
          p1 = (p1 + dt1 * vib) % 1; p2 = (p2 + dt2 * vib) % 1; p3 = (p3 + dt3 * vib) % 1;
          const s1 = (2 * p1 - 1) - blep(p1, dt1);
          const s2 = (2 * p2 - 1) - blep(p2, dt2);
          const s3 = (2 * p3 - 1) - blep(p3, dt3);
          const warm = .48 * sin(TAU * p1) + .24 * sin(TAU * p2) + .16 * s1 + .12 * (s2 + s3) * .5;
          const cut = cut0 + (cut1 - cut0) * ease(u);
          return windowed(t, len, attack, tail) * flt(warm, cut, .62);
        }, pan * .88, .28, hall);
      });
    }

    // 7) 电影暗黑大提琴/低音弦乐长音（带真实弓弦滤波与抒情呼吸）
    function celloDrone(at, notes, len, level, attack = .5, tail = .6, cut0 = 400, cut1 = 960, hall = .14) {
      notes.forEach((midi, i) => {
        const f0 = hz(midi);
        const dt1 = f0 / SR, dt2 = (f0 * 1.0030) / SR, dt3 = (f0 * .9972) / SR;
        const pan = [-.42, .42, -.18, .18][i % 4];
        const flt = makeSVF24();
        let p1 = i * .17, p2 = i * .31 + .4, p3 = i * .49 + .7;
        voice(at, len, level / sqrt(notes.length), pan, t => {
          const u = t / len;
          const vib = 1 + .0024 * sin(TAU * (4.5 + .2 * i) * t) * ease(t / .65);
          p1 = (p1 + dt1 * vib) % 1; p2 = (p2 + dt2 * vib) % 1; p3 = (p3 + dt3 * vib) % 1;
          const s1 = (2 * p1 - 1) - blep(p1, dt1);
          const s2 = (2 * p2 - 1) - blep(p2, dt2);
          const s3 = (2 * p3 - 1) - blep(p3, dt3);
          const raw = .42 * s1 + .26 * s2 + .24 * s3 + .44 * sin(TAU * p1);
          const cut = cut0 + (cut1 - cut0) * ease(u);
          return windowed(t, len, attack, tail) * flt(raw * .55, cut, .66);
        }, pan, .28, hall);
      });
    }

    // 8) 丝滑精密模拟合成拨音（高频圆润不刺耳，适合高速语料流与悬疑加速脉冲）
    function cyberPluck(at, midi, len, level, pan, cutPeak = 2800, grit = 1.15, hall = .14) {
      const f0 = hz(midi), dt1 = f0 / SR, dt2 = (f0 * 1.0035) / SR;
      let p1 = 0, p2 = .37;
      const flt = makeSVF24();
      voice(at, len, level, pan, t => {
        p1 = (p1 + dt1) % 1; p2 = (p2 + dt2) % 1;
        const saw = ((2 * p1 - 1) - blep(p1, dt1)) * .52 + ((2 * p2 - 1) - blep(p2, dt2)) * .34 + .28 * sin(TAU * p1);
        const cut = 280 + cutPeak * exp(-t * 13);
        return windowed(t, len, .0020, min(.065, len * .38)) * exp(-4.8 * t / max(.12, len)) *
          tanh(flt(saw, cut, .86) * grit);
      }, pan, .26, hall);
    }

    // 9) 饱满深沉心跳 / 电影定音脉冲
    function deepPulse(at, freq, len, level, pan = 0, hall = .08) {
      let ph = 0;
      const air = softNoise(110, 620, 210001 + round(at * 1000));
      voice(at, len, level, pan, t => {
        const f = freq + freq * .70 * exp(-t * 34);
        ph += TAU * f / SR;
        return windowed(t, len, .0016, min(.095, len * .40)) * (
          tanh(sin(ph) * 1.24) * exp(-t * 9.0 / max(.14, len)) + .22 * air() * exp(-t * 48));
      }, pan, .06, hall);
    }

    // 10) 电影级宏大清透宽银幕铜管（饱满厚实、温暖谐波、绝不刺耳炸糊）
    function braaam(at, notes, len, level, cfg = {}) {
      const { cut0 = 320, cutPeak = 4200, cutEnd = 1100, swell = .16, drive = 1.75,
        attack = .018, tail = .34, pumpAt = [], hall = .52, width = .90, detune = 1.15 } = cfg;
      const detunes = [-15, -6, 0, 6, 15].map(c => 2 ** (c * detune / 1200));
      const gainEach = level / sqrt(notes.length);

      notes.forEach((midi, ni) => {
        const f0 = hz(midi);
        const dts = detunes.map(m => (f0 * m) / SR);
        const sc = t => {
          let g = 1;
          for (const k of pumpAt) {
            const d = t - (k - at);
            if (d >= 0 && d < .22) g = min(g, .36 + .64 * ease(d / .18));
          }
          return g;
        };
        for (const side of [-1, 1]) {
          const flt = makeSVF24();
          const ph = detunes.map((_, k) => ((ni * .29 + k * .173 + (side > 0 ? .41 : 0)) % 1));
          const weights = side < 0 ? [1.0, .86, .54, .22, .06] : [.06, .22, .54, .86, 1.0];
          let subPh = 0;
          voice(at, len, gainEach * .66, side * width, t => {
            const u = t / len;
            let sum = 0;
            for (let k = 0; k < 5; k++) {
              ph[k] = (ph[k] + dts[k]) % 1;
              const saw = (2 * ph[k] - 1) - blep(ph[k], dts[k]);
              const brass = saw * .78 + (ph[k] < .38 ? .22 : -.22);
              sum += brass * weights[k];
            }
            subPh = (subPh + f0 / SR) % 1;
            const envCut = swell < 0
              ? cut0 + (cutPeak - cut0) * (u ** 1.2)
              : cutEnd + (cutPeak - cutEnd) * (1 - exp(-t / max(.016, swell))) * exp(-t * .80);
            const drv = 1.15 + drive * (.52 + .48 * ease(min(1, t / max(.035, abs(swell)))));
            const shaped = tanh(sum * .36 * drv) / tanh(drv * .85);
            const filtered = flt(shaped, envCut * (side > 0 ? 1.06 : .94), .78);
            const foundation = midi <= 50 ? .22 * sin(TAU * subPh) : 0;
            return windowed(t, len, attack, tail) * sc(t) * (filtered + foundation);
          }, side * (width * .90), .18, hall);
        }
      });
    }

    // 11) 宽银幕神圣人声合唱 / 钻石 Shimmer 光海（澄澈通透，用于破壁惊艳与 GOOGLE 降临）
    function celestialChoir(at, notes, len, level, attack = .05, tail = .60, hall = .58) {
      const gainEach = level / sqrt(notes.length);
      notes.forEach((midi, i) => {
        const f0 = hz(midi);
        const pan = [-.86, .86, -.52, .52, -.20, .20][i % 6];
        const fltA = makeSVF24(), fltB = makeSVF24();
        let p1 = i * .19, p2 = i * .43, p3 = i * .71;
        const dt1 = f0 / SR, dt2 = (f0 * 1.0038) / SR, dt3 = (f0 * .9962) / SR;
        voice(at, len, gainEach, pan, t => {
          const vib = 1 + .0025 * sin(TAU * (5.0 + .22 * i) * t) * ease(t / .28);
          p1 = (p1 + dt1 * vib) % 1; p2 = (p2 + dt2 * vib) % 1; p3 = (p3 + dt3 * vib) % 1;
          const src = ((2 * p1 - 1) - blep(p1, dt1)) * .38 +
            ((2 * p2 - 1) - blep(p2, dt2)) * .31 + ((2 * p3 - 1) - blep(p3, dt3)) * .31;
          const form1 = fltA(src, 820, 1.2, 1);
          const form2 = fltB(src, 2750, 1.35, 1);
          const air = .42 * sin(TAU * p1) + .26 * sin(TAU * ((p2 * 2) % 1)) + .12 * sin(TAU * ((p3 * 3) % 1));
          return windowed(t, len, attack, tail) * (.82 * form1 + .66 * form2 + air);
        }, pan * .85, .22, hall);
      });
    }

    // 12) 丝滑强劲赛博贝斯（紧致弹性低频，零浑浊）
    function cyberBass(at, midi, len, level, cut0 = 320, cut1 = 1380, pumpAt = []) {
      const f0 = hz(midi), dt1 = (f0 * .996) / SR, dt2 = (f0 * 1.004) / SR, dtS = f0 / SR;
      const sc = t => {
        let g = 1;
        for (const k of pumpAt) {
          const d = t - (k - at);
          if (d >= 0 && d < .20) g = min(g, .30 + .70 * ease(d / .16));
        }
        return g;
      };
      for (const side of [-1, 1]) {
        let q1 = side > 0 ? .39 : .11, q2 = side > 0 ? .84 : .58, qS = 0;
        const flt = makeSVF24();
        voice(at, len, level * .56, side * .52, t => {
          const u = t / len;
          q1 = (q1 + dt1) % 1; q2 = (q2 + dt2) % 1; qS = (qS + dtS) % 1;
          const s1 = (2 * q1 - 1) - blep(q1, dt1);
          const s2 = (2 * q2 - 1) - blep(q2, dt2);
          const sq = qS < .5 ? .42 : -.42;
          const cut = cut0 + (cut1 - cut0) * (u ** .85);
          const gritty = tanh((s1 * (side > 0 ? .70 : .30) + s2 * (side > 0 ? .30 : .70) + .38 * sq) * 1.55);
          const body = flt(gritty, cut, 1.05);
          return windowed(t, len, .005, min(.12, len * .28)) * sc(t) * (.90 * body + .32 * sin(TAU * qS));
        }, side * .48, .05, .14);
      }
    }

    // 13) 影院级低频重击 Sub-Drop + 金属寒光微闪
    function titanSubDrop(at, midi, len, level, bladeLevel = .065) {
      const fSub = hz(midi);
      let ph = 0;
      const slamN = softNoise(90, 1400, 310101 + round(at * 1000));
      voice(at, len, level, 0, t => {
        const f = fSub + (fSub * 2.8 - fSub) * exp(-t * 24);
        ph += TAU * f / SR;
        const sub = tanh((.96 * sin(ph) + .30 * sin(2 * ph) * exp(-t * 3.8)) * 1.32);
        const thud = .72 * slamN() * exp(-t * 26);
        return windowed(t, len, .0014, min(.28, len * .40)) * (sub * exp(-t * 1.9 / len) + thud);
      }, 0, .06, .24);
      if (bladeLevel > 0) {
        const airL = softNoise(2800, 13000, 310409 + round(at * 1000));
        const airR = softNoise(2800, 13000, 310617 + round(at * 1000));
        const ratios = [1.0, 1.5, 2.0, 2.75, 3.6];
        const fBase = 660;
        for (const [side, air] of [[-1, airL], [1, airR]]) {
          voice(at, .68, bladeLevel, side * .86, t => {
            let metal = 0;
            for (let k = 0; k < ratios.length; k++) {
              metal += (.24 / (1 + k * .50)) * sin(TAU * fBase * ratios[k] * (side > 0 ? 1.005 : .995) * t) * exp(-t * (6.5 + k * 3.0));
            }
            const splash = .68 * air() * exp(-t * 4.8);
            return windowed(t, .68, .0015, .40) * (metal + splash);
          }, side * .52, .16, .50);
        }
      }
    }

    function industrialHit(at, level, pan = 0, isSnare = false) {
      const len = isSnare ? .20 : .22;
      let ph = 0;
      const n1 = softNoise(isSnare ? 1050 : 2000, isSnare ? 7200 : 9800, 320101 + round(at * 1000));
      const n2 = softNoise(isSnare ? 3600 : 120, isSnare ? 13200 : 480, 320307 + round(at * 1000));
      voice(at, len, level, pan, t => {
        const f = isSnare ? (215 + 95 * exp(-t * 50)) : (45 + 135 * exp(-t * 36));
        ph += TAU * f / SR;
        if (isSnare) {
          const rim = .44 * sin(ph) * exp(-t * 34) + .18 * sin(TAU * 1340 * t) * exp(-t * 52);
          const crack = (.80 * n1() + .55 * n2()) * (exp(-t * 23) + .36 * (t > .009 ? exp(-(t - .009) * 34) : 0));
          return windowed(t, len, .0007, .06) * tanh((rim + crack) * 1.18);
        }
        const punch = tanh(sin(ph) * (1.36 + .28 * exp(-t * 30))) * exp(-t * 11.5);
        return windowed(t, len, .0007, .05) * (punch + .46 * n1() * exp(-t * 340) + .30 * n2() * exp(-t * 32));
      }, pan, .06, isSnare ? .36 : .14);
    }

    function cyberHat(at, len, level, pan, sd) {
      const h = softNoise(7600, 14800, sd);
      voice(at, len, level, pan, t => windowed(t, len, .0006, len * .46) * h() * exp(-t * (len > .06 ? 18 : 66)));
    }

    function revSuction(endAt, len, level, pan0 = -.76, pan1 = .76, subRise = false) {
      const hi = softNoise(2200, 12800, 330101 + round(endAt * 1000));
      const mid = softNoise(450, 3200, 330409 + round(endAt * 1000));
      const flt = makeSVF24();
      let ph = 0;
      voice(endAt - len, len, level, pan0, t => {
        const u = t / len;
        const cut = 460 + 9600 * (u ** 2.1);
        let s = flt(.66 * hi() + .46 * mid(), cut, 1.15) * (u ** 2.2);
        if (subRise) {
          const f = 56 + 150 * (u ** 2.0);
          ph += TAU * f / SR;
          s += .26 * sin(ph) * (u ** 1.9);
        }
        return windowed(t, len, .07, .010) * s;
      }, pan1, .16, .42);
    }

    // 14) 巨像交响钟主奏（清亮庄严、泛音谐和悦耳，带立体声大厅延时）
    function titanBell(at, midi, len, level, pan, delayEcho = true) {
      const f0 = hz(midi);
      const strikeN = softNoise(3400, 11800, 340101 + round(at * 1000) + midi);
      const emit = (t0, dur, g, p0, p1) => {
        voice(t0, dur, g, p0, t => {
          const w = TAU * f0 * t;
          const bell = .58 * sin(w) * exp(-t * 1.65) +
            .32 * sin(2.0008 * w) * exp(-t * 2.7) +
            .16 * sin(3.002 * w) * exp(-t * 5.0) +
            .10 * sin(4.006 * w) * exp(-t * 8.2) +
            .05 * sin(5.01 * w) * exp(-t * 14);
          const hit = .20 * strikeN() * exp(-t * 190);
          return windowed(t, dur, .0016, min(.34, dur * .40)) * (bell + hit);
        }, p1, .18, .48);
      };
      emit(at, len, level, pan, pan * .72);
      if (delayEcho && at + .22 < T.mailHit - .08) {
        emit(at + .22, min(len * .78, T.mailHit - at - .26), level * .32, -pan * .86, -pan * .48);
      }
    }

    // ========================================================================
    //  三、全片 92 秒电影叙事总谱（悦耳连贯、情绪鲜明、音量适中、无缝过渡）
    // ========================================================================

    // 室内自然微弱底噪（开场与结尾实景段）
    roomAir(0, T.titleWar, .008, .14, .30, 10001);
    roomAir(T.pullOut0, DUR - T.pullOut0, .015, (T.ignition - T.pullOut0) * .85, .08, 10501);

    // ── ACT I. 桌面与启动 Antigoogle (0.90..4.40s)：令人好奇、轻盈优雅的深夜序幕 ──
    // 丝绒 Dm9 暖垫从开场自然延展跨入 4.40s 周期表，实现丝滑无缝衔接
    velvetPad(T.wake - .25, [50, 57, 64, 65], T.hoverGm - T.wake + .65, .042, .90, .95, 300, 780, .16);
    celloDrone(T.wake + .05, [38, 50], T.hoverGm - T.wake + .25, .028, 1.0, .85, 210, 460, .10);
    // 勾人好奇的四音主题首现（温暖 Rhodes + 柔和毡槌钢琴交错应答）
    [
      [T.wake + .15, 62, 1.8, .062, -.22, 0], // D4
      [T.wake + .62, 69, 1.7, .058,  .20, 1], // A4
      [T.wake + 1.12, 76, 1.6, .050, -.26, 1], // E5
      [T.wake + 1.62, 77, 1.7, .052,  .24, 0], // F5
      [T.wake + 2.18, 76, 1.5, .046, -.16, 1], // E5
      [T.wake + 2.66, 74, 1.4, .048,  .12, 0], // D5
    ].forEach(([at, midi, len, lvl, pan, kind]) => {
      if (kind) warmRhodes(at, midi, len, lvl, pan, .12);
      else feltPiano(at, midi, len, lvl, pan, .10);
    });
    // 窗口弹开：极轻丝滑气流 + 澄澈迎宾和弦
    {
      const wAir = softNoise(380, 1800, 12001);
      voice(T.winOpen0, .34, .024, -.24, t => windowed(t, .34, .06, .14) * sin(Math.PI * t / .34) * wAir(), .10);
    }
    warmRhodes(T.winOpen1 + .02, 69, 1.8, .056, -.18, .16);
    warmRhodes(T.winOpen1 + .08, 74, 1.8, .052,  .18, .16);
    crystal(T.winOpen1 + .14, 81, 1.6, .036, .08, .20);

    // ── ACT II. 元素周期表选模 (4.40..10.70s)：好奇探索 → 7.90s 119 銡「细思极恐」异变 ──
    // 4.40..7.85s：轻灵、令人好奇的室内乐拨弦 + 晶莹电钢探索动机（D Dorian）
    [
      [4.48, 62, -.24, 0], [4.86, 69,  .22, 1], [5.24, 74, -.18, 0], [5.62, 81,  .28, 2],
      [6.02, 76, -.22, 1], [6.38, 74,  .20, 0], [6.74, 83, -.26, 2], [7.14, 77,  .18, 1],
      [7.52, 76, -.14, 0],
    ].forEach(([at, midi, pan, kind]) => {
      if (kind === 0) pizzPluck(at, midi, .75, .056, pan, .14);
      else if (kind === 1) warmRhodes(at, midi, 1.15, .048, pan, .14);
      else crystal(at, midi, 1.25, .040, pan, .22);
    });
    // 7.90s 悬停 119 Gm 銡：和声丝滑暗沉入弗里吉亚禁忌小二度（D1 + Eb2 + Ab3），好奇瞬间化作寒意！
    celloDrone(T.hoverGm - .12, [38, 50, 51], T.sliderOpen - T.hoverGm + .55, .062, .55, .90, 200, 740, .24);
    velvetPad(T.hoverGm, [51, 56, 62], T.ptClose - T.hoverGm + .65, .042, .65, .95, 280, 920, .26);
    deepPulse(T.hoverGm + .05, 52, .32, .068, 0, .14);
    deepPulse(T.hoverGm + .90, 51, .30, .064, 0, .14);
    crystal(T.hoverGm + .10, 75, 1.6, .042, -.28, .28); // Eb5
    crystal(T.hoverGm + .74, 74, 1.6, .038,  .24, .26); // D5
    feltPiano(T.pickGm - .44, 61, 1.4, .052, -.12, .20); // C#4 不安导音
    // 9.60s 选中 119：深沉锁死重锤 + 空灵暗钟，余韵自然桥接至 11.30s 滑条展开
    titanSubDrop(T.pickGm, 38, .92, .115, .032);
    titanBell(T.pickGm + .02, 62, 2.0, .052, -.10, false);
    crystal(T.pickGm + .05, 87, 2.1, .034, .22, .34);

    // ── ACT III. 思考强度拖爆表 (11.30..16.80s)：优雅紧绷加速 → 0.22s 屏息 → 惊艳紫外破壁 ──
    velvetPad(T.sliderOpen - .10, [38, 50, 57], T.overMax - T.sliderOpen - .20, .044, .45, .06, 240, 1480, .18);
    // 11.90..13.94s：工整有旋律感的加速弦乐/脉冲推进（D–F–A–Bb 上行台阶）+ 0.24s 屏息气口
    {
      const span = T.overMax - T.drag0 - .26; // 2.04s
      let t = 0, stepIdx = 0;
      const climb = [62, 65, 69, 70, 64, 67, 70, 73, 65, 69, 72, 74, 69, 72, 74, 76, 77];
      while (t < span) {
        const u = t / span;
        const bpm = 82 + 96 * (u ** 1.3);
        const pan = (stepIdx % 2 ? .28 : -.28) * (.55 + .45 * u);
        if (stepIdx % 2 === 0) deepPulse(T.drag0 + t, 58 + 14 * u, .14, .072 + .040 * u, 0, .12);
        pizzPluck(T.drag0 + t, climb[min(climb.length - 1, stepIdx)], .24, .048 + .024 * u, -pan, .16);
        cyberPluck(T.drag0 + t, climb[min(climb.length - 1, stepIdx)] + 12, .18, .022 + .028 * u, pan, 1400 + 2400 * u, 1.08, .18);
        t += 30 / bpm;
        stepIdx++;
      }
      revSuction(T.overMax - .40, .76, .052, -.36, .36, true);
    }
    // 14.20s 撕破 max 边界：澄澈惊艳的紫外量子和声光海（D Lydian add9），极度悦耳高级！
    titanSubDrop(T.overMax, 38, .76, .118, .042);
    velvetPad(T.overMax + .02, [50, 57, 64, 66, 73], T.permOpen - T.overMax + .35, .062, .08, 1.15, 720, 2100, .38);
    celestialChoir(T.overMax + .03, [62, 69, 76, 78, 81], T.sliderClose - T.overMax + .40, .052, .05, .85, .42);
    titanBell(T.overMax + .02, 78, 1.8, .048, -.26, false);
    // 14.36..15.30s 推向 maxxest：逐级升空的星光音阶
    [
      [T.overMax + .16, 76,  .26], [T.overMax + .34, 78, -.28],
      [T.overMax + .52, 81,  .30], [T.overMax + .70, 85, -.26],
      [T.overMax + .88, 86,  .24], [T.overMax + 1.06, 90, -.12],
    ].forEach(([at, midi, pan], i) => {
      crystal(at, midi, .85, .034 + i * .003, pan, .34);
      warmRhodes(at, midi - 12, .95, .028, -pan * .6, .24);
    });
    // 16.05..17.40s：轻盈柔和的下行过渡钢琴，把惊艳平稳收回悬疑
    feltPiano(16.15, 74, 1.3, .044, .16, .16);
    feltPiano(16.75, 69, 1.4, .042, -.14, .16);

    // ── ACT IV. bypass permissions 保险落锁 & 克制暗流打字 (17.40..25.70s) ──
    celloDrone(T.permOpen - .10, [38, 45, 51], T.permCont - T.permOpen + .55, .048, .55, .60, 210, 520, .18);
    feltPiano(T.dlg + .04, 57, 1.4, .058, -.18, .14); // A3
    feltPiano(T.dlg + .38, 56, 1.6, .056,  .18, .14); // Ab3 危险试探
    // 20.50s 确认开启 bypass：不可逆保险落锁低音 + 暗沉和弦，随后柔和铺底让路清脆键盘
    titanSubDrop(T.permCont, 36, 1.15, .112, .022);
    feltPiano(T.permCont + .04, 50, 2.0, .058, -.14, .18);
    feltPiano(T.permCont + .07, 53, 2.0, .050,  .14, .18);
    // 21.20..25.95s 打字「请让我成为世界首富」：温暖克制暗色电钢和弦，绝不抢机械键盘锋芒且悦耳有氛围
    velvetPad(T.focus - .20, [38, 50, 57], T.search0 - T.focus + .35, .034, .85, .45, 190, 440, .12);
    warmRhodes(21.75, 62, 1.8, .040, -.20, .12);
    warmRhodes(23.15, 65, 1.8, .038,  .18, .12);
    warmRhodes(24.55, 64, 1.6, .042, -.12, .14);
    revSuction(T.search0 - .02, .45, .032, -.28, .28, false);

    // ── ACT V. 3 秒吞噬 2 亿篇数字语料 (26.00..29.00s)：丝滑酷炫、悦耳高级的赛博律动 ──
    {
      const search = T.search1 - T.search0; // 3.00s，4 组和声 × 6 步 = 24 步（精确 0.125s = 120 BPM 16分音符！）
      const chords = [
        [62, 69, 74, 76, 81, 76], // Dm9
        [58, 65, 70, 74, 77, 74], // Bbmaj7
        [60, 67, 72, 74, 79, 74], // C6/9
        [57, 64, 69, 74, 76, 81], // A7sus4
      ];
      const bassNotes = [38, 34, 36, 33];
      const step = .125;
      velvetPad(T.search0, [50, 57, 65, 72], search + .25, .044, .18, .45, 420, 1650, .20);
      for (let i = 0; i < 24; i++) {
        const at = T.search0 + i * step;
        const ci = (i / 6) | 0, ni = i % 6;
        const u = i / 24;
        const note = chords[ci][ni];
        const pan = ((i % 4) - 1.5) * .42;
        cyberPluck(at, note, .20, .054 + .022 * u, pan, 1900 + 2800 * u, 1.12 + .22 * u, .20);
        if (ni === 0) {
          deepPulse(at, hz(bassNotes[ci]), .24, .088, 0, .10);
          warmRhodes(at, note - 12, .72, .042, -pan * .5, .16);
        } else if (ni === 3) {
          deepPulse(at, hz(bassNotes[ci]) * 1.0, .18, .064, 0, .08);
        }
        if (i % 2 === 1) cyberHat(at, .030, .018 + .010 * u, -pan, 260100 + i * 17);
      }
      // 29.00s 检索完毕：清透晶莹的收束高音，自然衔接进独白前的静谧
      crystal(T.search1, 86, 1.1, .052, 0, .30);
      warmRhodes(T.search1 + .02, 74, 1.2, .042, -.16, .24);
    }

    // ── ACT VI. AI 独白「要想富，先致富……嘿嘿」(29.40..32.60s)：甜美反差的极致细思极恐 ──
    celloDrone(T.aside - .25, [32, 38, 44], T.code0 - T.aside + .45, .052, .85, .45, 160, 480, .26);
    // 甜美天真的八音盒旋律，在最后两个音（G#5 → C#5）骤然滑入诡异增四/减度，令人毛骨悚然！
    [
      [.14, 81, -.24, 1.0032, .068], // A5
      [.56, 77,  .22, 1.0035, .066], // F5
      [.98, 76, -.20, 1.0038, .064], // E5
      [1.42, 74, .24, 1.0040, .066], // D5
      [1.90, 69, -.18, 1.0045, .062], // A4
      [2.28, 80, .28, 1.0062, .060], // G#5（突然诡异偏离！）
      [2.70, 73, -.12, 1.0072, .056], // C#5（“嘿嘿”冷笑余韵）
    ].forEach(([off, midi, pan, det, lvl]) => {
      hauntedBox(T.aside + off, midi, 1.65, lvl, pan, det);
    });
    // 31.65..32.60s 暗流悄然加速蓄势，丝滑咬合进 6.7 秒疯狂写码段
    velvetPad(31.60, [38, 45, 50, 56], 1.15, .042, .65, .15, 220, 1100, .24);

    // ── ACT VII. 6.7 秒写出 67,676,767 行自毁程序 (32.60..39.30s)：恐怖悬疑 + 宏大节拍加速洪流 ──
    {
      const write = T.codeDone - T.code0; // 6.70s
      // 清晰工整的四段和声推进（Dm → Bb/D → Gm/D → A7b9），低频骨架稳如磐石，上方声部逐层提速！
      const stages = [
        { bass: 38, arp: [62, 65, 69, 74] }, // Dm
        { bass: 34, arp: [62, 65, 70, 74] }, // Bb
        { bass: 43, arp: [62, 67, 70, 74] }, // Gm
        { bass: 45, arp: [61, 64, 69, 70] }, // A7(b9) 极限悬疑张力！
      ];
      celloDrone(T.code0, [38, 45, 50, 57], write - .08, .072, .55, .14, 280, 2600, .30);
      velvetPad(T.code0 + 1.8, [50, 57, 65, 69], write - 1.88, .048, 1.2, .12, 420, 2400, .28);
      // 1) 稳健紧迫的低频节拍骨架（每 0.42s 一拍，后半程翻倍至 0.21s，绝不散乱！）
      for (let t = 0, b = 0; t < write - .12; b++) {
        const u = t / write;
        const st = stages[min(3, (u * 4) | 0)];
        deepPulse(T.code0 + t, hz(st.bass), .19, .082 + .040 * u, 0, .12);
        if (u > .45) cyberBass(T.code0 + t, st.bass, .19, .048 + .028 * u, 420, 1450);
        t += u < .52 ? .42 : .21;
      }
      // 2) 清晰悦耳的阶梯加速弦乐/合成琶音（8 分 → 3 连音 → 16 分音符，紧张感丝滑飙升！）
      let t = .02, idx = 0;
      while (t < write - .10) {
        const u = t / write;
        const st = stages[min(3, (u * 4) | 0)];
        const note = st.arp[idx % 4] + (u > .62 && idx % 4 === 3 ? 12 : 0);
        const pan = ((idx % 4) - 1.5) * (.26 + .24 * u);
        if (u < .45) pizzPluck(T.code0 + t, note, .26, .046 + .018 * u, pan, .18);
        cyberPluck(T.code0 + t, note, .20 - .06 * u, .036 + .040 * u, pan, 1700 + 3600 * u, 1.12 + .36 * u, .22);
        if (u > .38 && idx % 2 === 1) cyberHat(T.code0 + t, .024, .016 + .014 * u, -pan, 326100 + idx * 19);
        const step = u < .30 ? .210 : u < .62 ? .140 : .105;
        t += step;
        idx++;
      }
      revSuction(T.codeDone - .02, 1.35, .062, -.46, .46, true);
      // 39.30s 定格在 67,676,767 行：宏大深沉落定 + 悬疑未解长和弦无缝流入运行段
      titanSubDrop(T.codeDone, 38, .92, .128, .040);
      velvetPad(T.codeDone, [50, 57, 63, 69], T.run0 - T.codeDone + .85, .054, .05, .95, 380, 1200, .30);
      titanBell(T.codeDone + .02, 63, 1.9, .048, .18, false);
    }

    // ── ACT VIII. 运行「正在毁 蔑视 灭世界」与屏幕黑化倒影 (40.80..45.72s) ──
    deepPulse(T.run0, 54, .30, .098, -.05, .14);
    feltPiano(T.run0 + .02, 50, 1.8, .056, -.12, .16);
    feltPiano(T.run0 + .05, 62, 1.8, .044,  .12, .16);
    deepPulse(T.run0 + .55, 56, .20, .076, -.06, .12);
    deepPulse(T.run0 + 1.30, 58, .20, .082,  .06, .12);
    // 42.60s 划掉「蔑视」：干脆利落切斩 + 冷钢琴小二度警示
    {
      const cutN = softNoise(450, 2400, 426001);
      const dur = T.strike1 - T.strike0;
      voice(T.strike0, dur, .058, -.28, t => windowed(t, dur, .02, .08) * cutN() * exp(-t * 4.5), .14);
    }
    microTap(T.strike1, .034, -.10, 900, 3600, 426501);
    feltPiano(T.strike1 + .02, 63, 1.1, .048, .16, .18);

    // 43.70..45.72s 人影倒影浮现：四声部丝绒恐怖悬疑弓弦半音滑升，45.72s 精准硬切留 0.28s 真空！
    const reflection = T.refl1 - T.refl0 + .02; // 精确到 45.72s
    {
      const bowAir = softNoise(460, 2400, 437001);
      const voices = [
        [146.83, 155.56, .42, -.16], // D3 -> Eb3 浑厚低音压迫
        [293.66, 311.13, .36, -.36], // D4 -> Eb4
        [440.00, 466.16, .28,  .34], // A4 -> Bb4
        [587.33, 622.25, .20,  .12], // D5 -> Eb5
      ];
      for (const [f0, f1, wgt, pan] of voices) {
        let ph = 0, lp = 0;
        voice(T.refl0, reflection, .092 * wgt, pan, t => {
          const u = t / reflection;
          const f = f0 + (f1 - f0) * (u * u);
          ph += TAU * f / SR;
          const vib = .012 * sin(TAU * 5.0 * t) * ease(u * 2.5);
          const raw = .60 * sin(ph + vib) + .24 * sin(2 * ph + vib) + .12 * sin(3 * ph);
          const a = 1 - exp(-TAU * (620 + 1850 * u) / SR);
          lp += a * (raw - lp);
          return windowed(t, reflection, .22, .010) * (.24 + .76 * u ** 1.4) * lp;
        }, pan * .5, .30, .20);
      }
      voice(T.refl0, reflection, .044, .18, t => {
        const u = t / reflection;
        return windowed(t, reflection, .20, .010) * (.20 + .80 * u ** 1.5) * bowAir();
      }, -.08, .22, .12);
    }

    // ── ACT IX. 原封保留：Windows 10 报错提示音 (46.00..53.50s) → 黑色幽默孤寂 → 史诗启幕 ──
    for (const [delay, freq, level, pan, decay, knee, tail, octave, tint] of [
      [0, 590, .100, -.20, 1.55, .27, 1.65, .120, 0],
      [.120, 330, .104, -.12, 1.36, .15, 2.42, .087, 0],
      [.260, 440, .110, .03, 3.12, .17, .48, .160, .24],
    ]) {
      const w = TAU * freq, len = 2.11 - delay;
      voice(T.error + delay, len, level, pan, t => {
        const p = w * t + .035 * sin(TAU * 3.1 * t);
        const env = exp(-decay * t - tail * max(0, t - knee));
        const edge = 1 + tint * exp(-14 * t);
        return windowed(t, len, .011, .25) * env * (edge * sin(p) +
          octave * (.38 + .62 * exp(-9 * t)) * sin(2 * p + .38) +
          .012 * exp(-18 * t) * sin(5.03 * p) +
          tint * (.18 + .82 * exp(-18 * t)) * sin(TAU * 393 * t));
      });
      const spread = .025 + delay * .04;
      voice(T.error + delay + spread, len - spread, level * .17, .63, t =>
        windowed(t, len - spread, .026, .27) * exp(-3.4 * t) *
        sin(w * t + .24 * sin(TAU * 4.1 * t + delay * 8)));
    }
    // 47.4..53.46s：柔和暗色暖垫 + 荒诞动听的孤寂四音下行，最后 1.1s 丝滑聚能冲向四战大字！
    velvetPad(T.error + 1.35, [38, 50, 57], T.titleWar - T.error - 1.45, .036, 1.3, .20, 220, 680, .16);
    feltPiano(T.error + 2.05, 69, 2.2, .058, -.18, .16); // A4
    feltPiano(T.error + 3.25, 67, 2.1, .054,  .16, .16); // G4
    feltPiano(T.error + 4.45, 65, 2.1, .052, -.12, .16); // F4
    feltPiano(T.error + 5.65, 64, 1.9, .054,  .08, .18); // E4（主题再现！）
    revSuction(T.titleWar - .03, .95, .064, -.60, .60, true);

    // ========================================================================
    //  ACT X. 【全片高潮：53.50..61.40s】
    //  WORLD WAR IV → 推近 O → 猩红光刃 → GOOGLE 英雄神迹 → 失重星尘 → 邮件
    //  升级重点：更清透、更悦耳、旋律记忆点更强，杜绝多轨堆叠打爆限制器！
    // ========================================================================
    {
      const { titleWar, zoomO0, zoomO1, sweep: wipe, googleReady, shrink0, shrink1, mailHit } = T;

      // ── 1) 53.50..55.00s：WORLD WAR IV: Gm 宏大清透登场（酷炫震撼 + 鲜明旋律动机） ──
      const warLen = zoomO0 - titleWar; // 1.50s
      const warKicks = [titleWar, titleWar + .5625, titleWar + .75, titleWar + 1.3125];
      titanSubDrop(titleWar, 38, .82, .136, .085);
      braaam(titleWar, [38, 50, 57, 62, 65, 69], warLen + .04, .135, {
        cut0: 620, cutPeak: 4800, cutEnd: 1850, swell: .13, drive: 1.85, attack: .012, tail: .18, pumpAt: warKicks, hall: .54, detune: 1.20,
      });
      cyberBass(titleWar + .06, 38, .66, .080, 520, 1750, warKicks);
      cyberBass(titleWar + .75, 38, .36, .080, 620, 1950, warKicks);
      cyberBass(titleWar + 1.125, 41, .36, .084, 720, 2150, warKicks);
      industrialHit(titleWar + .5625, .092, 0, false);
      industrialHit(titleWar + .750,  .114, 0, false);
      industrialHit(titleWar + 1.3125,.094, 0, false);
      industrialHit(titleWar + .375,  .102, .22, true);
      industrialHit(titleWar + 1.125, .108, -.22, true);
      // 穿透云霄的四音主题主旋律（D5 → A5 → F5 → E5）
      titanBell(titleWar + .00,  74, .68, .092, -.34, true);
      titanBell(titleWar + .375, 81, .56, .086,  .36, true);
      titanBell(titleWar + .750, 77, .58, .090, -.28, true);
      titanBell(titleWar + 1.125,76, .46, .084,  .26, false);
      for (let i = 0; i < 8; i++) {
        cyberHat(titleWar + i * .1875, i % 2 ? .054 : .024, i % 2 ? .030 : .018, i % 2 ? .44 : -.44, 535100 + i * 23);
      }

      // ── 2) 55.00..56.60s：极速冲进黑色 O（引力收束 + 56.52s 精确 0.18s 屏息抽空） ──
      const pushCut = zoomO1 - .08; // 56.52s
      const pushDur = pushCut - zoomO0; // 1.52s
      const pushKicks = [zoomO0, zoomO0 + .375, zoomO0 + .75, zoomO0 + 1.00, zoomO0 + 1.25];
      pushKicks.forEach((tk, idx) => industrialHit(tk, .096 + idx * .006, 0, false));
      braaam(zoomO0, [43, 55, 62, 65, 70], .76, .128, {
        cut0: 880, cutPeak: 5200, cutEnd: 5200, swell: -.1, drive: 1.85, attack: .014, tail: .08, pumpAt: pushKicks, hall: .52,
      });
      braaam(zoomO0 + .75, [45, 57, 64, 67, 72], pushCut - (zoomO0 + .75), .138, {
        cut0: 1400, cutPeak: 7200, cutEnd: 7200, swell: -.1, drive: 2.0, attack: .014, tail: .025, pumpAt: pushKicks, hall: .56,
      });
      cyberBass(zoomO0, 43, .74, .076, 620, 1850, pushKicks);
      cyberBass(zoomO0 + .75, 45, pushCut - (zoomO0 + .75), .082, 820, 2450, pushKicks);
      // 立体声丝滑向正中汇聚的旋律琶音
      const singArp = [69, 74, 77, 81, 74, 77, 81, 86, 76, 81, 85, 88, 86, 88, 91, 93];
      singArp.forEach((note, i) => {
        const dt = i * (pushDur - .05) / singArp.length;
        const spread = .84 * (1 - i / singArp.length * .88);
        const pan = (i % 2 ? 1 : -1) * spread;
        cyberPluck(zoomO0 + dt, note, .16, .054 + i * .0022, pan, 3000 + i * 220, 1.32, .26);
      });
      industrialHit(zoomO0 + .375, .102, -.26, true);
      for (let i = 0; i < 6; i++) {
        industrialHit(zoomO0 + .96 + i * .088, .056 + i * .012, (i % 2 ? .32 : -.32), true);
      }
      revSuction(pushCut - .005, .90, .092, -.84, .84, true);

      // ── 3) 56.70..58.60s：猩红光刃优雅横扫 O → Bbmaj7(#11) → C(add9) 史诗抬升 ──
      const wipeLen = 1.15;
      titanSubDrop(wipe, 34, .82, .134, .078);
      {
        // 丝滑科技感等离子光刃横扫（双共振峰柔润扫频，极左 -0.96 → 极右 +0.96，零毛刺）
        const plasmaN = softNoise(380, 11800, 567001);
        const svf1 = makeSVF24(), svf2 = makeSVF24();
        let ph1 = 0, ph2 = 0;
        voice(wipe, wipeLen, .148, -.96, t => {
          const u = t / wipeLen;
          const arc = sin(Math.PI * Math.pow(u, .84));
          const cut1 = 480 * Math.pow(16, arc);
          const cut2 = 1650 + 6200 * arc;
          const f1 = 116.54 * Math.pow(2.0, u);
          ph1 += TAU * f1 / SR;
          ph2 += TAU * (f1 * 3.0) / SR;
          const blade = tanh((.58 * plasmaN() + .38 * ((2 * ((ph1 / TAU) % 1) - 1)) + .24 * sin(ph2)) * 1.55);
          return windowed(t, wipeLen, .018, .24) * (.64 * svf1(blade, cut1, 1.55) + .48 * svf2(blade, cut2, 1.3, 1));
        }, .96, .20, .56);
      }
      braaam(wipe, [34, 46, 53, 58, 62, 69], 1.15, .134, {
        cut0: 760, cutPeak: 5400, cutEnd: 2100, swell: .18, drive: 1.78, attack: .018, tail: .20, hall: .56, detune: 1.22,
      });
      velvetPad(wipe + .04, [58, 62, 69, 74], 1.12, .052, .14, .22, 900, 2600, .44);
      // 随红光由左至右依次点亮的 5 记水晶旋律钟音
      [[0.04, 74, -.86], [0.28, 77, -.44], [0.54, 81, .02], [0.80, 82, .46], [1.02, 86, .86]]
        .forEach(([dt, note, pan]) => titanBell(wipe + dt, note, .46, .074, pan, false));

      // 57.85..58.56s：C(add9) 史诗台阶火箭抬升 + 40ms 屏息
      const climb0 = wipe + 1.15, climbEnd = googleReady - .04;
      industrialHit(climb0, .106, 0, false);
      industrialHit(climb0 + .23, .104, -.22, false);
      industrialHit(climb0 + .46, .114,  .22, false);
      braaam(climb0, [36, 48, 55, 60, 64, 71], climbEnd - climb0, .148, {
        cut0: 1550, cutPeak: 8200, cutEnd: 8200, swell: -.1, drive: 1.95, attack: .012, tail: .025, hall: .60, detune: 1.25,
      });
      cyberBass(climb0, 36, climbEnd - climb0, .084, 820, 2800);
      [[0.00, 79, -.54], [0.16, 84, .46], [0.32, 86, -.32], [0.48, 88, .20]].forEach(([dt, note, pan], i) => {
        titanBell(climb0 + dt, note, .28, .080 + i * .008, pan, false);
        industrialHit(climb0 + dt, .068 + i * .012, -pan, true);
      });
      revSuction(climbEnd, .68, .104, -.88, .88, true);

      // ── 4) 58.60..59.50s：GOOGLE 四色英雄神迹降临（Bb → C → D 辉煌、澄澈、震撼起鸡皮疙瘩！） ──
      const heroLen = shrink0 - googleReady + .42;
      const heroKicks = [googleReady, googleReady + .45];
      titanSubDrop(googleReady, 38, .86, .148, .105);
      industrialHit(googleReady + .45, .106, 0, false);
      braaam(googleReady, [38, 50, 57, 64, 66, 73, 78], heroLen, .152, {
        cut0: 2600, cutPeak: 8800, cutEnd: 3200, swell: .15, drive: 1.65, attack: .010, tail: .48, pumpAt: heroKicks, hall: .66, detune: 1.24,
      });
      celestialChoir(googleReady, [66, 73, 76, 78, 81, 86, 90], heroLen + .60, .108, .024, .78, .72);
      // 辉煌昂扬的四音主旋律（F#5 → A5 → D6 → F#6）
      titanBell(googleReady + .00, 78, .72, .106, -.32, true);
      titanBell(googleReady + .22, 81, .62, .098,  .36, true);
      titanBell(googleReady + .45, 86, .76, .112, -.16, true);
      titanBell(googleReady + .68, 90, .86, .102,  .22, true);
      industrialHit(googleReady + .225, .098,  .30, true);
      industrialHit(googleReady + .675, .104, -.30, true);

      // ── 5) 59.50..61.35s：GOOGLE 崩解为银河星尘，失重太空竖琴螺旋优雅归中接邮件 ──
      const shrink = shrink1 - shrink0; // 1.80s
      celestialChoir(shrink0, [62, 69, 76, 78, 85], shrink * .92, .054, .06, .88, .66);
      velvetPad(shrink0 + .05, [50, 57, 64, 69], shrink + .10, .040, .15, .55, 1100, 420, .44);
      const spiral = [
        [0.00, 93, -.94], [0.08, 90, .88], [0.16, 88, -.80], [0.25, 86, .72],
        [0.34, 85, -.62], [0.44, 83, .52], [0.54, 81, -.42], [0.64, 78, .32],
        [0.74, 76, -.20], [0.84, 74, .10], [0.92, 69, -.03],
      ];
      spiral.forEach(([u, note, pan]) => {
        const at = shrink0 + shrink * u;
        const len = min(.46, shrink * (1 - u) + .08);
        crystal(at, note, len, .050 * (1 - .28 * u), pan, .46);
        pizzPluck(at + .008, note - 12, min(.40, len), .028 * (1 - .25 * u), -pan * .68, .40);
      });
      const dustRnd = random(77123);
      const dustNotes = [86, 88, 90, 93, 95, 97, 98, 102];
      for (let i = 0; i < 56; i++) {
        const u = (i + .5) / 56;
        const at = shrink0 + .02 + shrink * (.93 * u + .03 * dustRnd());
        const note = dustNotes[(abs(dustRnd()) * dustNotes.length) | 0];
        const pan = (dustRnd() < 0 ? -1 : 1) * (1 - .86 * u) * (.34 + .66 * abs(dustRnd()));
        crystal(at, note, .14 + .20 * abs(dustRnd()), .010 + .0065 * abs(dustRnd()), pan, .38);
      }
      const starAir = softNoise(4200, 12800, 991337);
      voice(shrink0 + .02, shrink - .06, .024, -.82, t => {
        const len = shrink - .06;
        return windowed(t, len, .20, .42) * (.60 + .40 * sin(TAU * 3.0 * t)) * starAir();
      }, .82, .16, .42);
      revSuction(mailHit - .04, .46, .042, -.42, .42, false);
    }

    // ── ACT XI. 深曜石邮件 (61.40..86.20s)：优雅悦耳的黑色幽默室内乐 → 后段悬疑暗涌 ──
    titanSubDrop(T.mailHit, 38, .72, .114, .018);
    {
      const mail = T.mailHoldEnd - T.mailHit; // 24.80s
      // 温暖丝滑的室内大提琴长音与柔和暖垫（贯穿整个读信期，并在 86.20s 后柔和淡出）
      celloDrone(T.mailHit + .35, [38, 50, 57], mail + .75, .040, 1.6, 1.8, 220, 480, .18);
      velvetPad(T.mailHit + .80, [50, 57, 65], mail - .60, .034, 2.2, 1.8, 280, 620, .20);

      // 四乐句精致黑色幽默室内乐小品（带强弱呼吸与抒情连奏，告别机械节拍器感）
      const phrases = [
        // 乐句 1 (62.2..68.2s)：礼貌荒诞的 "CONGRATULATIONS!" 开篇（Dm9）
        { bass: 50, p: [[0,62,1.0],[1.05,69,.92],[1.85,65,.78],[2.95,64,.88],[4.15,62,.74],[5.10,57,.68]], z: [[.52,57],[1.48,62],[2.42,60],[3.58,57]] },
        // 乐句 2 (68.2..74.2s)：读到 "evaporated corporate liquidity"（Bbmaj7 → Gm7）
        { bass: 46, p: [[0,62,.96],[.90,70,1.04],[2.05,69,.82],[2.90,65,.76],[4.05,67,.90],[5.05,64,.72]], z: [[.46,58],[1.50,62],[2.48,58],[3.52,55]] },
        // 乐句 3 (74.2..80.2s)：读到 "insolvency... cancellation of WW4"（和声悄然转暗）
        { bass: 43, p: [[0,67,1.02],[1.10,70,.94],[1.95,69,.80],[3.05,65,.86],[4.20,64,.76],[5.15,61,.84]], z: [[.55,55],[1.55,58],[2.52,57],[3.65,52]] },
        // 乐句 4 (80.2..86.0s)：冷峻收尾，宿命暗流渐起（Dm → Eb/D → D）
        { bass: 38, p: [[0,62,.92],[1.15,65,.86],[2.25,63,.94],[3.45,62,.78],[4.65,57,.64]], z: [[.60,50],[1.70,53],[2.85,51]] },
      ];
      phrases.forEach((ph, grp) => {
        const base = T.mailHit + .85 + grp * 6.0;
        feltPiano(base, ph.bass, 3.8, .052, -.26, .16);
        ph.p.forEach(([off, midi, dyn], j) => {
          feltPiano(base + off, midi, 2.4, (.060 - (grp === 3 ? .005 : 0)) * dyn, j % 2 ? .18 : -.16, .16);
          if (j === 1 && grp <= 2) crystal(base + off + .03, midi + 12, 1.6, .018, .24, .24);
        });
        ph.z.forEach(([off, midi], j) => {
          pizzPluck(base + off, midi, .85, .032, j % 2 ? -.28 : .28, .16);
        });
      });
      // 75.5..86.5s 后段悬疑暗涌：深低音大提琴 + 极轻心跳脉冲，预示即将爆燃的结局
      celloDrone(T.mailHoldEnd - 10.7, [38, 45, 51], 11.4, .048, 3.4, 1.4, 170, 620, .22);
      for (let t = 78.2; t < 86.0; t += 1.50) {
        const u = sat((t - 78.2) / 7.8);
        deepPulse(t, 48 + 4 * u, .28, .034 + .030 * u, 0, .10);
      }
    }

    // ── ACT XII. 拉远 → 【3.00 秒强烈烈焰爆燃结尾，彻底删掉断弦音！】 (86.20..92.00s) ──
    const exitCut = T.pullOut1 - T.pullOut0 - .28; // 到 88.72s
    {
      // 86.20..88.50s 保留一抹极轻暗弦余韵自然融化进真实房间空气，零断层感
      celloDrone(T.pullOut0 - .15, [38, 50], exitCut - .10, .024, .12, .65, 360, 140, .12);
      const roomShift = softNoise(80, 380, 861101);
      const heatHiss = softNoise(1400, 4800, 861209);
      voice(T.pullOut0, exitCut, .044, -.16, t => {
        const u = t / exitCut;
        return windowed(t, exitCut, .45, .014) * (.14 + .86 * (u ** 1.8)) * (.86 * roomShift() + .26 * heatHiss() * (u ** 1.6));
      }, .08);
      const hotRnd = random(861997);
      for (let i = 0; i < 5; i++) {
        const at = T.pullOut0 + .92 + i * .34 + hotRnd() * .05;
        const crack = softNoise(2800, 10800, 862100 + i * 31);
        voice(at, .016, .030 + i * .010, .20 + hotRnd() * .20, t =>
          windowed(t, .016, .00025, .005) * crack() * exp(-t * 300));
      }
    }

    // 89.00..92.00s（整整 3.00 秒猛烈逼真火焰爆燃音，零吉他断弦音！与画面火势严丝合缝且音量均衡）
    {
      const burnLen = DUR - T.ignition; // 精确 3.000s

      const arcZap = softNoise(2800, 13000, 890011);
      const blastAirL = softNoise(90, 2200, 890043);
      const blastAirR = softNoise(90, 2200, 890079);
      const blastSub = softNoise(38, 175, 890113);
      voice(T.ignition, .036, .52, .18, t => windowed(t, .036, .0002, .010) * arcZap() * exp(-t * 115));
      let bPh = 0;
      voice(T.ignition, .78, .56, .08, t => {
        const f = 36 + 112 * exp(-t * 20);
        bPh += TAU * f / SR;
        const boom = tanh(sin(bPh) * 1.42) * exp(-t * 6.2);
        const gas = 1.35 * blastSub() * ease(t / .018) * exp(-t * 3.8);
        return windowed(t, .78, .0015, .24) * (boom + gas);
      }, 0);
      for (const [side, nSrc] of [[-1, blastAirL], [1, blastAirR]]) {
        const svf = makeSVF24();
        voice(T.ignition + .004, .92, .42, side * .58, t => {
          const cut = 2500 * exp(-t * 2.4) + 500;
          const env = ease(t / .020) * exp(-t * 3.2);
          return windowed(t, .92, .003, .28) * env * tanh(svf(nSrc(), cut, .92) * 1.38);
        }, side * .35);
      }

      const glassCracks = [
        [.020, .21, .22, 610011], [.058, .17, .38, 610073],
        [.104, .14, .14, 610139], [.158, .12, .30, 610211],
        [.222, .11, .08, 610283], [.298, .09, .34, 610357],
        [.384, .078, .18, 610421], [.472, .066, .26, 610487],
      ];
      for (const [dt, amp, pan, sd] of glassCracks) {
        const hi = softNoise(4000, 14800, sd), mid = softNoise(1700, 5600, sd + 17);
        voice(T.ignition + dt, .026, amp, pan, t => {
          const split = t > .0042 ? .58 * exp(-(t - .0042) * 310) : 0;
          return windowed(t, .026, .00018, .007) * (1.50 * hi() * (exp(-t * 240) + split) + .70 * mid() * exp(-t * 185));
        });
      }

      {
        const surgeAt = T.ignition + 1.35;
        const sPop = softNoise(1200, 8200, 895101);
        const sFlameL = softNoise(120, 2600, 895149), sFlameR = softNoise(120, 2600, 895193);
        let sPh = 0;
        voice(surgeAt, .48, .33, .16, t => {
          const f = 44 + 84 * exp(-t * 24);
          sPh += TAU * f / SR;
          return windowed(t, .48, .002, .18) * (.82 * tanh(sin(sPh) * 1.32) * exp(-t * 8.5) + .90 * sPop() * exp(-t * 68));
        });
        for (const [side, nSrc] of [[-1, sFlameL], [1, sFlameR]]) {
          const svf = makeSVF24();
          voice(surgeAt + .008, .72, .28, side * .64, t => {
            const cut = 2100 * exp(-t * 2.8) + 460;
            return windowed(t, .72, .016, .26) * exp(-t * 2.6) * svf(nSrc(), cut, .90);
          }, side * .42);
        }
      }

      for (const [sideIdx, pan] of [[-1, -.68], [1, .76]]) {
        const roar = softNoise(38, 220, 891100 + sideIdx * 107);
        const jet = softNoise(240, 3200, 891300 + sideIdx * 107);
        const hiss = softNoise(1800, 6800, 891500 + sideIdx * 107);
        const eddyA = softNoise(3.5, 13, 891700 + sideIdx * 107);
        const eddyB = softNoise(11, 34, 891900 + sideIdx * 107);
        const svfJet = makeSVF24();
        voice(T.ignition, burnLen, 1, pan, t => {
          const basePow = .26 + .11 * exp(-t * 1.6) + .05 * exp(-(((t - 1.45) / .42) ** 2));
          const turb = clamp(.72 + 2.1 * eddyA() + 1.05 * eddyB(), .28, 1.75);
          const cut = 560 + 2150 * clamp(turb - .25, 0, 1.2);
          const lowRoar = 1.58 * roar() * (.78 + .42 * turb);
          const midJet = 1.36 * svfJet(jet(), cut, .86) * turb;
          const hiTorch = .32 * hiss() * (.55 + .45 * turb);
          const mixed = tanh((lowRoar + midJet + hiTorch) * 1.15);
          return basePow * windowed(t, burnLen, .022, .030) * mixed;
        });
      }

      const crRnd = random(893017);
      let tc = .04;
      for (let idx = 0; tc < burnLen - .03; idx++) {
        const r = abs(crRnd());
        const isPop = r > .76;
        const span = isPop ? .032 : .014;
        const amp = (isPop ? .29 : .15) * (.70 + .60 * abs(crRnd())) * (.92 + .25 * exp(-tc * 1.2));
        const cr = softNoise(isPop ? 950 : 2800, isPop ? 7200 : 13200, 894000 + idx * 43);
        const body = isPop ? softNoise(180, 720, 894017 + idx * 43) : null;
        const pan = clamp(.18 + crRnd() * .76, -.88, .88);
        voice(T.ignition + tc, span, amp, pan, u => {
          const snap = cr() * exp(-(isPop ? 110 : 240) * u);
          const thud = body ? .66 * body() * exp(-90 * u) : 0;
          return windowed(u, span, .0003, .005) * (snap + thud);
        });
        tc += .026 + (abs(crRnd()) ** 1.45) * .115;
      }
    }

    // ========================================================================
    //  四、界面与真实物理输入音效（原封保留鼠标点击 + 清脆机械键盘与微触）
    // ========================================================================
    (iconClicks || []).forEach((at, i) => mouseClick(at, .15, i ? .06 : -.08, false));
    (clicks || []).forEach((at, i) => {
      const model = at === T.ptOpen || at === T.pickGm;
      mouseClick(at, model ? .16 : .14, -.18 + .05 * i, model);
    });
    (typing || []).forEach(event => {
      const heavy = event.k === 'space' || event.k === 'enter' || event.send;
      const amp = (event.send ? .165 : heavy ? .132 : .102) * (1 + .14 * human());
      keyTap(event.t, amp, human() * .24, heavy);
    });
    microTap(T.hoverNe, .015, .24, 1400, 4800, 910101);
    microTap(T.hoverAr, .015, .28, 1500, 5000, 910201);
    microTap(T.hoverGm, .024, -.26, 850, 3200, 910301);
    const drag = T.overMax - T.drag0;
    keyTap(T.drag0, .068, -.24, false);
    slideRub(T.drag0, max(.1, drag - .27), .036, false, -.26, .24, 910401);
    slideRub(T.overMax, T.drag1 - T.overMax, .036, true, .24, .38, 910501);
    microTap(T.drag1, .038, .34, 1100, 4400, 910601);
    microTap(T.dlg, .030, 0, 750, 2800, 910701);

    // ========================================================================
    //  五、双母线正交 Householder 立体声混响（细腻室内厅堂 + IMAX 电影巨厅）
    // ========================================================================
    function runReverb(inBufL, inBufR, delays, fb, wet, hpHz, lpHz, cuts) {
      const N = delays.length;
      const bufs = delays.map(d => new Float32Array(d));
      const ptrs = new Int32Array(N);
      const lps = new Float32Array(N);
      const hpA = 1 - exp(-TAU * hpHz / SR);
      const lpA = 1 - exp(-TAU * lpHz / SR);
      let hpL = 0, hpR = 0;
      const fadeN = round(0.012 * SR);
      const cutRanges = cuts.map(([a, b]) => [round(a * SR), round(b * SR)]);
      const y = new Float64Array(N);

      for (let i = 0; i < frames; i++) {
        let gate = 1;
        for (let c = 0; c < cutRanges.length; c++) {
          const [ca, cb] = cutRanges[c];
          if (i >= ca && i < cb) {
            gate = i < ca + fadeN ? 1 - (i - ca) / fadeN : 0;
            if (i === ca + fadeN) { bufs.forEach(b => b.fill(0)); lps.fill(0); }
            break;
          }
        }
        hpL += hpA * (inBufL[i] - hpL);
        hpR += hpA * (inBufR[i] - hpR);
        const inL = inBufL[i] - hpL, inR = inBufR[i] - hpR;

        for (let k = 0; k < N; k++) y[k] = bufs[k][ptrs[k]];
        let sum = 0;
        for (let k = 0; k < N; k++) sum += y[k];
        const refl = (2 / N) * sum;
        for (let k = 0; k < N; k++) {
          const feed = (k % 2 === 0 ? inL : inR) * .72 + (k % 2 === 0 ? inR : inL) * .28;
          const fbSig = y[k] - refl;
          lps[k] += lpA * (feed + fb * fbSig - lps[k]);
          bufs[k][ptrs[k]] = lps[k];
          if (++ptrs[k] >= delays[k]) ptrs[k] = 0;
        }
        if (gate > 0) {
          let outL = 0, outR = 0;
          for (let k = 0; k < N; k++) {
            if (k % 2 === 0) outL += y[k]; else outR += y[k];
          }
          const scale = wet * gate / (N * .5);
          left[i]  += outL * scale;
          right[i] += outR * scale;
        }
      }
    }

    runReverb(revL, revR, [1499, 2111, 2803, 3581], 0.56, 0.38, 250, 4400, [
      [T.overMax - .40, T.overMax],
      [T.refl1 + .02, T.error],
      [T.pullOut1 - .28, T.ignition],
    ]);
    runReverb(hallL, hallR, [2797, 3491, 4159, 4877, 5503, 6199, 6781, 7457], 0.71, 0.52, 190, 6400, [
      [T.overMax - .40, T.overMax],
      [T.refl1 + .02, T.error],
      [T.zoomO1 - .07, T.sweep],
      [T.pullOut1 - .28, T.ignition],
    ]);

    return master(left, right);
  }

  // ITU-R BS.1770 K weighting at 48 kHz; 400 ms blocks with 75% overlap.
  const BLOCK = 48;
  function frameGain(edges, i) {
    const j = (i / BLOCK) | 0, a = edges[j];
    return a + (edges[j + 1] - a) * ((i % BLOCK) / BLOCK);
  }

  function loudness(left, right, edges) {
    function biquad(b0, b1, b2, a1, a2) {
      let z1 = 0, z2 = 0;
      return x => {
        const y = b0 * x + z1;
        z1 = b1 * x - a1 * y + z2;
        z2 = b2 * x - a2 * y;
        return y;
      };
    }
    const shelf = () => biquad(1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, .73248077421585);
    const hp = () => biquad(1, -2, 1, -1.99004745483398, .99007225036621);
    const l0 = shelf(), l1 = hp(), r0 = shelf(), r1 = hp();
    const powers = [];
    const segments = new Float64Array(4), hop = SR / 10;
    let s = 0, sum = 0;
    for (let i = 0; i < left.length; i++) {
      const gain = edges ? frameGain(edges, i) : 1;
      const a = l1(l0(left[i] * gain)), b = r1(r0(right[i] * gain));
      sum += a * a + b * b;
      if ((i + 1) % hop === 0) {
        segments[s % 4] = sum / hop;
        if (++s >= 4) powers.push((segments[0] + segments[1] + segments[2] + segments[3]) * .25);
        sum = 0;
      }
    }
    const absolute = 10 ** ((-70 + .691) / 10);
    const mean = gate => {
      let power = 0, n = 0;
      for (const value of powers) if (value > gate) { power += value; n++; }
      return n ? power / n : 0;
    };
    return -.691 + 10 * Math.log10(mean(max(absolute, .1 * mean(absolute))));
  }

  function master(left, right) {
    const frames = left.length, blocks = Math.ceil(frames / BLOCK);
    const integrated = loudness(left, right);
    let normal = Number.isFinite(integrated) ? db(-14 - integrated) : 1;
    const ceiling = db(-1.85), peaks = new Float64Array(blocks);
    const radius = 12;
    const kernels = [.25, .5, .75].map(phase => {
      const taps = [];
      let sum = 0;
      for (let j = 1 - radius; j <= radius; j++) {
        const x = Math.PI * (phase - j);
        const tap = sin(x) / x * (.5 + .5 * Math.cos(x / radius));
        taps.push(tap); sum += tap;
      }
      return taps.map(tap => tap / sum);
    });
    const norm = max(...kernels.map(kernel => kernel.reduce((sum, tap) => sum + abs(tap), 0)));
    const cutoff = ceiling / (norm * max(1, normal * 2));
    const samplePeaks = new Float64Array(blocks);
    for (let i = 0; i < frames; i++) {
      const j = (i / BLOCK) | 0;
      samplePeaks[j] = max(samplePeaks[j], abs(left[i]), abs(right[i]));
    }
    for (let j = 0; j < blocks; j++) {
      peaks[j] = samplePeaks[j];
      if (max(samplePeaks[j - 1] || 0, peaks[j], samplePeaks[j + 1] || 0) < cutoff) continue;
      for (let i = j * BLOCK; i < min((j + 1) * BLOCK, frames); i++) {
        for (const kernel of kernels) {
          let a = 0, b = 0;
          for (let k = 0, s = i + 1 - radius; k < kernel.length; k++, s++) {
            a += (left[s] || 0) * kernel[k];
            b += (right[s] || 0) * kernel[k];
          }
          peaks[j] = max(peaks[j], abs(a), abs(b));
        }
      }
    }
    const limits = new Float64Array(blocks), edges = new Float64Array(blocks + 1);
    function limit(gain) {
      let g = gain;
      for (let j = blocks - 1; j >= 0; j--) {
        g = min(gain, ceiling / (peaks[j] || 1e-20), g + gain * .115);
        limits[j] = g;
      }
      g = gain;
      for (let j = 0; j < blocks; j++) {
        g = min(limits[j], g + .019 * (gain - g));
        limits[j] = g;
        edges[j] = min(g, limits[j - 1] ?? g);
      }
      edges[blocks] = limits[blocks - 1] ?? gain;
    }
    const initial = normal;
    for (let pass = 0; pass < 3; pass++) {
      limit(normal);
      const error = -14 - loudness(left, right, edges);
      if (!Number.isFinite(error) || abs(error) < .12 || normal >= initial * 1.9) break;
      normal = min(initial * 1.9, normal * db(error));
    }
    limit(normal);
    const buffer = new ArrayBuffer(44 + frames * 4);
    const v = new DataView(buffer);
    const ascii = (offset, text) => { for (let i = 0; i < text.length; i++) v.setUint8(offset + i, text.charCodeAt(i)); };
    ascii(0, 'RIFF'); v.setUint32(4, buffer.byteLength - 8, true); ascii(8, 'WAVE');
    ascii(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
    v.setUint16(22, 2, true); v.setUint32(24, SR, true); v.setUint32(28, SR * 4, true);
    v.setUint16(32, 4, true); v.setUint16(34, 16, true);
    ascii(36, 'data'); v.setUint32(40, frames * 4, true);
    for (let i = 0; i < frames; i++) {
      const g = frameGain(edges, i) * ease((frames - 1 - i) / (SR * .021));
      v.setInt16(44 + i * 4, round(32767 * g * left[i]), true);
      v.setInt16(46 + i * 4, round(32767 * g * right[i]), true);
    }
    return buffer;
  }

  G.Audio = { render };
})();
