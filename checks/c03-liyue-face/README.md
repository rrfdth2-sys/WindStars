# 灵角 · 璃月 R3 面部和侧面头型

接续 95ad7f2，以本轮用户提供的正面、侧面、背面头部近景为造型依据。眼睛、脸部和贴脸发束均在主角原网格中生成，未复用外部角色或商业贴图。未更改游戏输入、技能、地图、存档、NPC 或 APK。

## 同一正交镜头

| R2 | 本轮首次脸型调整后 | 收短头型、打开眼尾后 |
| --- | --- | --- |
| ![原侧面](model/R2-profile.jpg) | ![中间侧面](model/mid-profile.jpg) | ![新版侧面](model/profile.jpg) |
| ![原正脸](model/R2-portrait.jpg) | ![新版正脸](model/portrait.jpg) | ![斜侧](model/faceTurn.jpg) |
| ![另一侧](model/opposite.jpg) | ![眉眼](model/eyes.jpg) | ![颊](model/cheek.jpg) |

新旧镜头都通过同一查看页视角导出，纯角色使用中立姿势。首行使用相同倍率和中心。取样以角色原绑定坐标为准，用眼高附近 ±10 mm 内发片顶点的 Z 跨度衡量侧面的蓬松程度，另从下巴到头顶量垂直距离。角和饰品不计入。数据描述模型几何，不能作为二维设定图的还原评分。

| 模型测量 | 本轮中间稿 | 收短后的版本 |
|---|---:|---:|
| 眼高处发片前后跨度 | 313.2 mm | 276.8 mm |
| 发顶至下巴 | 293.2 mm | 282.2 mm |
| 虹膜中心距面部中线 | 约 46.5 mm | 约 46.5 mm |

- 正面按原图中心线左右约 56 像素定位虹膜。用前后两套参考点约束下颌、唇和鼻尖。建模时遇到一次嘴周顶点向外凸出的问题，已更正截面深度的计算，并在导出网格上回归检查下半脸相对鼻尖的位置。
- 眼窝和眼角曲面来自同一面部截面。加深眼窝、细化眼尾，改变太阳穴发束的转折，留出侧面眼白。双眼沿用 eyes 关节，两行图集让主高光保持相同光源方向。面部浅色线条不再使用与外轮廓相同的描边厚度。
- 收拢发顶、后脑与上段编发。调整角在深度方向的弯曲、耳廓、鬓发及耳饰朝向，保留正面脸宽和眼距。侧脸按两张平面投影视图折中，发际线、角根、睫毛和耳后仍有造型简化。极端仰角或动态遮挡未穷举。

## 复现和记录

```sh
npm run build
npm run audit:models
node tests/c03-face.mjs
node tools/liyue/export.mjs
node tools/liyue/viewer.mjs
VIEWS='profile portrait faceTurn opposite cheek eyes front' node tests/c03-sculpt.mjs
FACE=1 WS_NAV_TIMEOUT=240000 node tests/c03-review.mjs
```

眼睛矢量源位于 tools/liyue/eyes.svg，提交的 eyes.png 可直接构建。需要更新时在仓库根目录执行 `inkscape tools/liyue/eyes.svg -o "$PWD/tools/liyue/eyes.png"`。展示页使用游戏的 Character 材质，第三方 GLB 查看器的光照会有差别。下载的查看页需通过本地 HTTP 服务打开。

[构建](logs/build.txt) · [网格审计](logs/audit.txt) · [头部尺寸及眼角](logs/face.txt) · [导出与窄屏查看](logs/viewer.txt)

## 游戏内镜头

Web 0.4.0，构建 9b6c0171243542ae。模型含翼剑 88,362 顶点、162,072 三角面，一个材质，游戏另绘制描边。保留 62 关节与 28 个片段。纯角色检查版为 148,784 三角面。游戏打包文件与测试时的 public/liora.glb 校验一致。

| 侧面 | 正面 | 斜侧 |
|---|---|---|
| ![侧脸](game/side.jpg) | ![正面](game/portrait.jpg) | ![斜侧](game/turn.jpg) |
| ![另一侧](game/opposite.jpg) | ![眨眼过程](game/blink.jpg) | ![重新睁开](game/open.jpg) |

[运行日志](logs/game.txt) · [逐镜头状态](game/samples.json) · [窄屏查看页](model/mobile.png)。使用 Linux Chromium、SwiftShader、Playwright 手机视口模拟。游戏视口 1050 × 900，真实游戏渲染，测试入口固定镜头和时刻。眨眼采样来自正常待机，记录眼部关节的纵向缩放，未设置关节值。现阶段仍沿用原有眨眼缩放，接近闭合时会残留细亮线。未测 Android 真机、全地图及整套战斗回归。
