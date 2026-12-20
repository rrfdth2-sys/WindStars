# C03 · 璃月 R7 头身比例与下颌连接

Web 0.4.0，离线构建 e444f231ec05db2d。接续 2746a2e。沿用项目原创角色和用户提供的三视图及手机截图。下列查看页截图固定了投影、相机和灯光。第一行为 R5，第二行为 R7。R6 更新了腰腿。

| 左颈 | 仰视 | 右颈 |
|---|---|---|
|![原左](model/before-neckLeft.jpg)|![原仰](model/before-under.jpg)|![原右](model/before-neckRight.jpg)|
|![新左](model/final-neckLeft.jpg)|![新仰](model/final-under.jpg)|![新右](model/final-neckRight.jpg)|

| 全身 | 正脸 | 侧脸 |
|---|---|---|
|![原全身](model/before-front.jpg)|![原正面](model/before-portrait.jpg)|![原侧面](model/before-profile.jpg)|
|![新全身](model/final-front.jpg)|![新正面](model/final-portrait.jpg)|![新侧面](model/final-profile.jpg)|

发顶至鞋底的高度除以发顶至下巴的高度，约由 6.5 变为 7.19，龙角不计入。沿用眼角、鼻唇、虹膜、眉毛及表情坐标。以颈上方为缩放中心，头部、耳饰、角及发根按原尺寸的 89% 生成，向长发末端逐渐恢复原比例。此处是视觉比例调整，物理碰撞体没有缩小。

原来躯干末端的圆筒伸入下颌，仰视会显出圆形交界。现在沿下巴绕到喉部，再接到领口。96 点颈圈与 36 点衣领内圈通过同一网格的三角形相连，共享法线。胸骨和头骨之间用 11 档混合权重过渡，无新增关节或绘制通道。网格连接检查覆盖 1,536 个颈部顶点、4,740 条邻接边。四组头部旋转检查了边长变化。最大局部边长比约 1.85，极端转头仍有拉伸，未逐动作排查穿插。

[腰部三视图](model/waist.jpg) · [腿部三视图](model/legs.jpg)。裙下投影的最高点已限制在相邻顶点环之下。背面长发、尾巴和默认站姿的手臂会挡住部分腰带、垂片和靴筒，检查保留游戏模型的自然遮挡。

## 复现

在安装依赖后运行下列命令。代码入口为 tools/rig.mjs、tools/liyue/viewer/main.ts 和 src/animation/expression.ts。导出 GLB 供建模软件检查，独立 GLB 显示中性脸，实时表情需要游戏或配套查看页着色器。

```sh
npm run build
npm run audit:models
node tests/c03-face.mjs
node tests/c03-tailoring.mjs
node tools/liyue/export.mjs
node tools/liyue/viewer.mjs
VIEWS='under neckLeft neckRight front portrait profile waist legs waistSide legsSide waistBack legsBack' node tests/c03-sculpt.mjs
TAILOR=1 WS_NAV_TIMEOUT=240000 node tests/c03-review.mjs
```

[模型审计](logs/audit.txt) · [头身比例与颈部连接](logs/face.txt) · [腰腿测量](logs/shape.txt) · [编译](logs/build.txt)。包含翅膀和武器的主角共 90,772 个顶点、167,642 个三角面，62 关节、28 个基础动画。未修改控制、地图、存档、B25 或 APK。未测 Android 真机、GPU 帧耗或全图交通回归。

[查看页](logs/viewer.txt) · [游戏实测](logs/game.txt) · [采样](game/samples.json)。Linux Chromium，SwiftShader，Playwright 窄屏及触屏模拟。第一次在固定时刻采样落地时还在下落，保留了[当时的记录](logs/early-sample.txt)和[下落帧](game/fall.jpg)。改为等实际接地后再检查高度，复测通过。侧跑时膝和靴面有折痕，下一步校对关节中心及蒙皮。

| 侧颈 | 仰视 | 全身 |
|---|---|---|
|![侧颈](game/neck.jpg)|![仰视](game/chin.jpg)|![全身](game/body.jpg)|
|![侧跑](game/stride.jpg)|![跳](game/jump.jpg)|![接地](game/ground.jpg)|
