# 璃月 R17 · 剑先触地与剑光

基于 R16 b4ad283，独立分支 feature/c03-touch-skill-polish，Web 0.4.0 演武场体验构建 f08bdbfb7216659c。入口目录 liyue-court-r17。保留 R16 供对照。

## 试玩与落地顺序

从场心点龙翼，按住「升」约两秒，松开后点剑。滑翔时直接轻点剑钮。普通跳跃、低空下劈和五击连段沿用原来的触地时机。

![演武场触屏。旋坠、剑尖入地、翻身、落脚、拔剑、站立](Court.jpg)

同一组约 31 米的滑翔攻击，60 Hz 物理计时。两版直到剑尖碰地前的竖向运动相同。R16 在第 119 步落地时结算，R17 把高空的单次结算提前到剑尖接触实体表面时。落地时只给轻微粒子反馈。

| R17 物理步 | 动作与测量 |
| ---: | --- |
| 117 | 剑尖触地并击中，角色仍倒置，两个靴尖标记距地 2.92、2.90 米 |
| 118–130 | 以握柄为支点翻身。保持整把剑的长度，剑尖在地面内约 10 厘米 |
| 131 | 碰撞胶囊接地，较剑尖触地晚 14 步，约 0.23 秒。随后下压缓冲，最深约 30 厘米 |
| 145 | 剑尖拔出地面，移向侧方收剑 |
| 169 | 回到站立 |

![上排 R16，下排 R17，同帧对照](Blade.jpg)

## 挥剑与冲击

![上排 R16，下排 R17，四段挥剑同帧对照](Arc.jpg)

相同输入下，135 个物理步的动作名、角色高度、竖直速度、剑尖与握柄采样等前 12 列一致。

![四段普攻实景](Swing.jpg)

- src/effects.ts 复用同一条剑轨网格，记录最多 12 个真实剑身采样，每对采样之间使用四段三次插值。src/animation/swordLight.ts 控制青蓝弧面、细金线、亮刃和渐隐。横斩从正后方看会更窄，部分剑路受身体遮挡。
- 高空旋坠沿剑尖产生双螺旋，插地时收掉旋带。落点冲击使用一个可复用平面绘制波纹、金色弧线及放射光，沿命中面法线铺开。冲击碎光和落脚微粒使用原有实例池。
- src/game.ts 结合 src/physics.ts 的支撑面射线和实际胶囊位移校验最后一段出剑。剑尖偏移按当前握剑骨架标定，未新增刚体。插地深度由角色表现层控制，不改变地形。静态地表法线 Y 必须大于 0.77，与脚下高度差不超过 17 厘米。悬空边缘、陡壁和移动物体不锁剑，沿用原来的接触与交通保护逻辑。入水取消攻击。
- src/animation/spiral.ts 与 src/character.ts 让肩肘配合躯干转动，维持握剑手与剑柄的绑定。落脚恢复原有足部求解。未添加控制器、存档字段或第三方素材。

## 复验

Linux，Chromium 156，SwiftShader。Web 触屏模拟演武场 844×390，普通探索 880×495。[剑术和碰撞 86 项](logs/final.txt)、[触屏演武场](logs/court.txt)、[普通探索](logs/live.txt)、[逐项落地与入水记录](logs/observations.json)、[同帧测量](logs/compare.txt)、[构建日志](logs/build.txt)。包含 10、15、60 Hz 动画采样、斜坡、台边和连续输入。保留原有构建大包提示。未测 Android 真机帧率、手柄及全地图交通，未签发 APK。

~~~sh
VITE_C03_COURT=1 npm run build
node tests/c06.mjs
node tests/c03-court-spiral.mjs
node tests/c06-flight-plunge-live.mjs v03-shots/flight
OUT=v03-shots/drop node tests/c03-spiral.mjs
CUTS=1 OUT=v03-shots/cuts node tests/c03-spiral.mjs
node tests/c03-compare-spiral.mjs checks/c03-liyue-r16/logs/r16.json v03-shots/drop/drop.json
~~~

落击数组前 12 列与 R16 相同，后续依次为插剑状态、累计冲击次数、离地状态、两侧靴尖距地、剑尖世界 X 与 Z、持剑手局部转角和模型局部 Y 与 Z。对照普攻时将同一份 tests/c03-spiral.mjs 放入 R16 独立检出目录，使用 CUTS=1。每三个物理步绘制一帧。
