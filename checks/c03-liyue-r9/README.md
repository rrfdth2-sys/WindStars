# C03 璃月 R9 · 弯膝时的膝窝与腿部厚度

接续 47c84a4。Web 0.4.0，离线构建 ae5986ce93b08eb9。复用原角色、动作控制和脚底定位。未调整跑速、重力、碰撞、输入、B25、地图、存档或 NPC。未制作 APK。

| R8 高抬腿 | R9 高抬腿 | R9 同帧正侧面 |
|---|---|---|
|![修正前](game/before.jpg)|![修正后](game/pass.jpg)|![侧面](game/flexion.jpg)|

![在查看页重放同一帧，侧面及后侧](knee.jpg)

[迈步](game/stride.jpg) · [正面](game/knees.jpg) · [另一侧](game/reverse.jpg) · [蹬地](game/push.jpg) · [跳跃](game/jump.jpg) · [实际接地](game/ground.jpg) · [游戏采样](game/samples.json)

## 原因和处理

R8 解决了关节轴偏移与截面反序，但两个骨骼各承担一半权重时，线性蒙皮会把膝部截面的前后厚度按半角余弦压缩。在高抬腿这一帧，小腿的局部 X 轴转角约为 −1.976 弧度，中心圈只剩约 55% 的厚度。大腿后侧和小腿上缘同时向膝轴收缩，留下很深的凹口。

- tools/rig.mjs 在原 62 个关节之后追加左右 flex 辅助关节。它们与小腿同级，各从大腿和小腿等量接手权重。旧关节的编号、层级、28 个动作、91,300 个顶点和 168,698 个三角面保持不变。
- src/animation/knee.mjs 保留沿腿方向的原混合分量，沿前后方向补偿厚度，向膝窝偏移，权重逐渐衰减至零。原地站直时没有补偿。Character.update 在动作混合和地面 IK 完成后按真实小腿转角求值。查看页重放真实姿势，导出的带动作 GLB 也写入辅助关节轨道。
- tests/c03-tailoring.mjs 读取导出网格、绑定矩阵和权重，按双腿各 44 条纵向线和 8 个角度检查形变。沿屈膝角平分线向后 90 毫米，取垂线与膝窝后缘两个交点的间距。此处测量平面轮廓，不代表两个碰撞体的距离。表中厚度是该姿势下膝轴所在环的前后轮廓长度，深弯时包含了靠拢的上下两部分。

| 局部弯曲角 | R8 中心环厚度 | R9 中心环厚度 | R8 后缘间隙 | R9 后缘间隙 |
|---|---:|---:|---:|---:|
| 0 | 96.9 mm | 96.9 mm | 无交点 | 无交点 |
| 1.57 rad | 68.5 mm | 123.0 mm | 100.9 mm | 58.4 mm |
| 1.976 rad | 53.3 mm | 137.0 mm | 59.6 mm | 22.1 mm |
| 2.04 rad | 50.7 mm | 139.4 mm | 53.5 mm | 16.1 mm |

[旧版触发新断言](logs/baseline.txt) · [新版几何测量](logs/geometry.txt) · [构建](logs/build.txt) · [模型审计](logs/audit.txt) · [GLB 导出](logs/export.txt) · [固定坡道实景](logs/game.txt)

## 复测

使用 Linux Chromium、SwiftShader、Playwright 触屏模拟。查看页可使用 ?view=flexion 和 ?view=flexionRear 查看高抬腿的侧面和后侧。后者与跑姿按钮对应不同时间点。未验证 Android 真机帧率、所有攻击极限姿势或全地图。

先把 47c84a4 生成的 public/liora.glb 保存在工作区以外作为 R8_GLB。以下在本版安装依赖后执行。

```sh
npm run build
npm run audit:models
node tests/c03-tailoring.mjs
node tests/c03-math.mjs
OUT=v03-shots/r9/game TAILOR=1 WS_NAV_TIMEOUT=240000 node tests/c03-review.mjs
cmp v03-shots/r9/game/flexion.json tools/liyue/viewer/flexion.json
node tools/liyue/export.mjs
node tools/liyue/viewer.mjs
STRIDE=1 DETAILS=1 VIEWS='flexion flexionRear strideLeft strideRight strideFront legs' node tests/c03-sculpt.mjs
OUT=v03-shots/r9/rig node tests/c03-liyue.mjs
WS_NAV_TIMEOUT=240000 node tests/c03.mjs
KNEES=1 BASELINE=1 R8_GLB="$R8_GLB" OUT=v03-shots/r9/old node tests/c03-liyue.mjs
KNEES=1 OUT=v03-shots/r9/new node tests/c03-liyue.mjs
cmp v03-shots/r9/{old,new}/poses.json
```

## 结果

- 29 项[游戏回归](logs/regression.txt)和 26 项 [Node 测试](logs/math.txt)通过。[手部、挥剑和模型](logs/rig.txt)及[竖屏触屏模拟](logs/viewer.txt)通过。[手机视图](mobile.png)。
- 游戏模型和[普通 GLB](logs/plain.txt)各比对 1,400 组辅助节点关键帧。首次核对直接比较浮点值，未处理压缩量化和四元数正负号。改为比较同一最短旋转下的分量，平移误差最大约 0.122 毫米。
- 使用同一套 Character.update 和实际导出的两版角色，平地测试场固定机位，60 Hz 每两帧采一帧。两边各 36 帧。[跑步对照](run.jpg) · [采样日志](logs/sequence.txt)。
