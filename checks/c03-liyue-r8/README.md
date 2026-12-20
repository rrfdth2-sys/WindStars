# C03 · 璃月 R8 膝关节、踝关节与跑姿

基于 5a74cfd。Web 0.4.0，离线构建 7fa3ee1e60ffc482，保留原有角色、62 关节、28 个基础动画和物理控制器。主角含剑翼共 91,300 顶点和 168,698 三角面。未签发 APK，未修改 B25、地图、存档、NPC 或游戏输入。

| 原侧跑 | 本次侧跑 | 同帧另一侧 |
|---|---|---|
|![原版](game/before.jpg)|![侧跑](game/stride.jpg)|![对侧](game/reverse.jpg)|
|![正面](game/knees.jpg)|![前摆](game/pass.jpg)|![蹬地](game/push.jpg)|

[高抬腿时原有的裙片穿插](game/before-hem.jpg) · [手机竖屏](model/mobile.png) · [同一跑姿三视角](model/stride.jpg) · [空中](game/jump.jpg) · [接地](game/ground.jpg)

## 关节与网格

- 旧模型调整了腿宽，但髋、膝、踝仍沿用较宽的横向间距。按左右腿分别计算，膝轴到膝部截面中心的横向偏差为 35.33 毫米，踝轴到鞋底横向中心的偏差为 34 毫米。新膝轴使用与腿部轮廓相同的中心函数，两处横向残差都小于 0.01 毫米。该数值只描述绑定姿势下的横向对齐。
- 踝关节离地高度从 102 毫米调整为约 165 毫米，靴底随脚掌，踝扣随小腿，靴面分段混合。GroundPose 根据绑定姿势读取踝高与大腿、小腿的初始倾角，限制斜面贴地和摆腿时的脚掌角度。没有改动碰撞体、重力、移动速度或地面判定。
- 旧膝部按原画所在行分配权重，纵向变形后膝窝局部过度压缩。新权重依据实际高度以及到膝轴的前后距离计算。在膝关节弯曲 0、0.6、1.2、1.57、1.83、2.04 弧度时，分别把每条腿 44 条纵向网格线投影到夹角中线方向。相邻截面次序反转次数从每腿 163 次降到 0。该检查只覆盖指定弯曲方向、取样范围和角度。
- 前裙片的三层布料、侧片与金边在同一位置按相同规则跟随两侧大腿。腰线固定到骨盆，背面仍使用原裙摆关节。另按侧跑高抬腿时的角度检查大腿中心附近的裙片。这个局部检查不保证所有动作和布料都无穿插。

[旧模型复现](logs/old-geometry.txt) · [新模型测量](logs/geometry.txt) · [颈部和脸](logs/face.txt) · [模型审计](logs/audit.txt) · [构建](logs/build.txt)

## 复现与查看

在项目安装依赖后执行下列命令。用 TAILOR 采集固定坡道的游戏画面，镜头切换时冻结同一帧，比较双腿骨骼的世界坐标与角度。查看页读取 tools/liyue/viewer/stride.json，仅重放这一帧的局部旋转和骨盆位置，可从 ?view=strideLeft 进入。纯角色 GLB 保留站姿，查看页中的动作不写回模型。

```sh
npm run build
npm run audit:models
node tests/c03-tailoring.mjs
node tests/c03-face.mjs
node tests/c03-math.mjs
WS_NAV_TIMEOUT=240000 node tests/c03.mjs
OUT=v03-shots/r8 TAILOR=1 WS_NAV_TIMEOUT=240000 node tests/c03-review.mjs
cmp v03-shots/r8/stride.json tools/liyue/viewer/stride.json
node tools/liyue/export.mjs
node tools/liyue/viewer.mjs
STRIDE=1 DETAILS=1 VIEWS='strideLeft strideRight strideFront stride front portrait' node tests/c03-sculpt.mjs
```

测试环境为 Linux Chromium、SwiftShader、Playwright 触屏模拟。29 项 C03 游戏回归与 26 项 Node 测试在最终前裙片权重调整后复测通过，覆盖走跑、冲刺、跳跃、游泳、潜水、飞行与三类平台等。未在 Android 真机测量帧率，也未重跑全地图与存档矩阵。

[运动回归](logs/regression.txt) · [Node 测试](logs/math.txt) · [游戏记录](logs/game.txt) · [逐帧采样](game/samples.json) · [模型查看页](logs/viewer.txt)
