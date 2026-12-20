# C03 · 璃月 R4 刘海和眨眼

接续 53a2857，Web 0.4.0 构建 efff552bda75a70d。角色造型和眼睛图集沿用项目原创资产和本次用户提供的头部设定。主角 91,398 顶点、167,862 三角面，62 关节、28 个基础片段，保持同一材质和原描边通道。纯角色网格 154,574 三角面。

| 正脸 | 斜侧 | 侧面 |
|---|---|---|
|![正](model/portrait.jpg)|![斜](model/faceTurn.jpg)|![侧](model/profile.jpg)|
|![睁眼](model/eyes.jpg)|![半闭](model/half.jpg)|![闭眼](model/shut.jpg)|
|![编发](model/braid.jpg)|![侧闭](model/profileShut.jpg)|![远景](model/front.jpg)|

- 发根在三维空间贴合头顶曲面。重新分束并降低细丝描边宽度，冷色发梢和分段高光跟随刘海高度。短发固定在头骨，两颊长发的下端混入少量原有 mane 权重，不新增发丝动力学。
- 旧眨眼把整块眼睛压扁。现在上睑与睫毛依曲线下落，下睑小幅上提，露出的虹膜使用原 UV。第一轮闭合约 94 ms、保持 52 ms、睁开 169 ms。时间来自已有 Character.update，24 秒内安排六次不同间隔的眨眼。查看页可拖动进度和切换闭眼，无额外动画循环。GLB 查看器不执行游戏着色器。
- [前后对比短片](Liyue-R4-blink.mp4) 来自 R3 和 R4 相同的 Adventure、Character.update 运行测试场。每次连续取 23 帧，间隔 1/60 秒，比较正常速度和 1/6 速，头尾停留帧用于观察。不同于整场景截图。两眼在 3 帧完全闭合时，指定区域青蓝像素均为 0。此检查只适用于固定镜头和光照。
- [构建](logs/build.txt) · [模型](logs/audit.txt) · [轮廓](logs/face.txt) · [查看页](logs/viewer.txt) · [24 个 Node 用例](logs/math.txt) · [逐帧测试](logs/frames.txt) · [两眼像素统计](logs/blink.json) · [游戏镜头](logs/game.txt)。Linux Chromium、SwiftShader、Playwright 触屏模拟，未测试 Android 真机或所有运动下的遮挡，未改 APK。

| 游戏正面 | 眨眼 | 睁开 |
|---|---|---|
|![正](game/portrait.jpg)|![闭](game/blink.jpg)|![开](game/open.jpg)|

复现时依次运行下列命令。

```sh
npm run build
npm run audit:models
node tests/c03-math.mjs
node tests/c03-face.mjs
node tools/liyue/export.mjs
node tools/liyue/viewer.mjs
VIEWS='portrait profile faceTurn eyes braid front' node tests/c03-sculpt.mjs
BLINK=1 node tests/c03-liyue.mjs
FACE=1 WS_NAV_TIMEOUT=240000 node tests/c03-review.mjs
```
