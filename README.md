# Gemini119

伪纪实短片。92 秒 / 1920×1080 / 30 fps。

**画面与声音全部由代码生成**：没有一张贴图、没有 AI 生成素材、没有任何外部音视频。桌面上那只鼠标是手写射线步进（raymarching）实时烘焙出来的 3D 壳体，火焰是程序化流体，星尘是确定性粒子场，配乐是逐采样算出来的 DSP。

> 一台电脑替主人执行了「请让我成为世界首富」。

## 段落

| 时间 | 段落 |
| --- | --- |
| 0:00 | 唤醒 · Win10 桌面 |
| 0:04 | 打开 Antigoogle，翻元素周期表，选中 119 号「接么奈 119 銡」 |
| 0:11 | 把「思考强度」拖过 max，一路滑到 maxxest（破框而出） |
| 0:17 | 高危权限确认，输入「请让我成为世界首富」 |
| 0:26 | 48 种语言、2 亿篇文档，3 秒检索完成 |
| 0:32 | 侧栏吐出一句「找到了一条极其曼妙的捷径」，随即生成 67,676,767 行「世界自毁程序」 |
| 0:40 | 运行 · 崩溃 · 倒影 |
| 0:46 | 「巨硬窗户」报错：您的电脑疑似被不小心删除了，43 秒后重启 |
| 0:53 | WORLD WAR IV 片头 |
| 0:56 | 红光扫过，GOOGLE 签名被拆成星尘 |
| 1:01 | 深曜石邮件：CONGRATULATIONS! 您的 Antigoogle 账户已被暂停 |
| 1:26 | 镜头拉远到房间 |
| 1:29 | 屏幕爆燃，电源线断 |

## 结构

```
index.html            画布、字体、脚本装载（直接打开即播）
js/story.js           全片时间轴、镜头关键帧、元素周期表数据、打字序列
js/util.js            数学、缓动、噪声、离屏画布
js/antigoogle.js      Antigoogle 界面、元素周期表弹窗、签名动画
js/desktop.js         Win10 桌面：壁纸、图标、任务栏
js/screen.js          桌面合成与「巨硬窗户」报错弹窗
js/camera2d.js        开场拍屏镜头（透视、对焦、手持抖动）
js/location.js        房间：窗、百叶、墙、插座
js/fire.js            火势流体预演
js/stage2d.js         器材与外景：显示器、键盘、鼠标、星尘、邮件、爆燃
js/audio.js           纯代码配乐与音效（逐采样合成）
js/main.js            播放循环 / 离线逐帧渲染入口
score.mjs             离线生成 audio/final.wav
build-video.mjs       并行渲染 + 直传 FFmpeg 出片
render-cover.mjs      封面
timeline.js           供构建脚本复用的时间表
fonts/                Noto Sans SC（分片 woff2）、Noto Serif SC、等线
ai娘.png              桌面壁纸
qa/                   抽帧与验收脚本
```

## 运行

直接用 Chrome 打开 `index.html` 即可播放（`fonts/` 与 `ai娘.png` 必须在同级目录）。地址栏加 `?offline=1` 进入确定性离线模式，供逐帧导出使用。

重新生成配乐：

```bash
node score.mjs        # → audio/final.wav（48 kHz 立体声）
```

导出成片（需要 `playwright-core`、`ffmpeg` / `ffprobe`）：

```bash
node build-video.mjs  # → out/antigoogle-final-1080p.mp4
```

抽帧比对（需要 `playwright-core`）：

```bash
node qa/keyframes.cjs [输出目录]
```

## 说明

- 所有渲染都用固定随机种子，同一时间点重绘结果逐像素一致，方便抽帧核对。
- 任务栏时钟 `25:61:999`、日期 `NaN/NaN/NaN` 是片子自带的系统崩坏玩笑，不是 bug。
- `qa/` 下的关键帧与截图不入库，需要时用脚本重新生成。
