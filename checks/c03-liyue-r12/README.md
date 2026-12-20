# C03 璃月 R12 · 四段普攻与下肢发力

Web 0.4.0 预览构建 dbca2aa51b506d2b。接续 R11 的 29e5a6f，独立分支 feature/c03-touch-skill-polish。继续使用原版 GLB、骨骼、持剑挂点和主循环。四段的攻击距离判定、伤害、输入缓冲、闪避取消、蓄力和下落攻击逻辑不变。没有自动突进或动画位移写回碰撞体。

## 四段设计

- 起手横斩。右脚跨出，左脚提踵，右肩随髋前送。左臂向反方向打开，剑过中线后继续收向左侧。
- 反手上挑。右腿回收，压低剑尖，换左脚迈出，蹬起后剑从低位斜向上挑。
- 过顶下劈。沿上一剑高位接入，提右膝，落脚后腰背前压，剑沿身体前方劈下。
- 转身横扫。左脚移向转轴，右腿抬起外摆。转身后右脚落地，后腿蹬伸，压低重心扫过并收回。

src/animation/actions.ts 负责躯干和肩肘腕关键帧。src/animation/swordSteps.ts 从已有 beats 的判定时间与段长计算前后脚位置、离地高度和脚跟滚动，衔接时继承当前脚位。src/animation/ground.ts 在实际地面上解算双腿。跨步时髋部朝向踝关节，靴底抵消腿部侧倾。踝背屈达到上限时绕脚尖抬起脚跟，最多补算两次，无新增地面查询。贴墙时复用原有武器探测缩小前迈幅度。

## 记录

![上排 R11，下排 R12，按出剑顺序排列](Legs.jpg)

[全身同帧对照](Contact.jpg) · [每剑三个姿态](Sequence.jpg) · [触屏实景](Game.jpg)

测试场实际运行 Adventure、Physics、Character 和持剑模型。60 Hz 模拟，间隔 3 步取一帧，共 52 帧。表中间距为触发判定时两个踝关节沿前进方向的间距。骨盆前送相对角色原点计算。抬脚高度取该段迈出脚的靴尖标记相对地面的最大值。截图为邻近的录制帧。

| 普攻 | 判定时间 | R11 踝间距 | R12 踝间距 | R12 骨盆前送 | R12 抬脚高度 |
|---|---:|---:|---:|---:|---:|
| 横斩 | 217 ms | 30.7 cm | 69.5 cm | 18.7 cm | 16.4 cm |
| 上挑 | 217 ms | 30.2 cm | 61.4 cm | 16.8 cm | 17.3 cm |
| 下劈 | 250 ms | 30.6 cm | 75.0 cm | 21.2 cm | 20.0 cm |
| 转身斩 | 417 ms | 28.4 cm | 80.9 cm | 22.3 cm | 22.2 cm |

[逐步比较](logs/compare.txt) · [R11](before.json) · [R12](after.json) · [录制](logs/record.txt) · [打包](logs/build.txt)

- [剑术及场地回归](logs/terrain-final.txt)共 39 项，包括 24 次连续输入、四次有序判定、手腕限制、乘车攻击保护、蓄力、下落、墙后目标保护、10 Hz 采样。末三项新增约 11.5° 斜坡、11 cm 台阶边、临墙连续四剑。[修正前](logs/terrain-before.txt)第四剑收势时坡道左靴尖最低约低于地面 24.9 mm。修正后全程最低约低于地面 0.9 mm。该检查为靴尖标记采样，不能保证整个靴面或衣物无穿插。
- [Node 用例](logs/math.txt)共 27 项。[走跑跳复测](logs/gait.txt)与 R11 的 252 个样本逐字节一致。平地普攻 156 步的控制器位置、状态与判定时序与 R11 一致。
- Linux Chromium、Playwright、SwiftShader。实景测试通过 Web 移动视口点击攻击按钮，15 Hz 录制。初版[全场景实测](logs/initial-touch.txt)后加大步幅，再用[固定机位实测](logs/wide-touch.txt)。后者每个机位缓存场景背景，实时绘制角色、武器及特效。视频采集在最终脚踝限位补算前，补算后[重放](logs/verified.txt)平地 156 步，各数值最大差异小于 2.3 × 10⁻¹⁶。最终坡道修正另用物理测试验证。未测 Android 真机帧率、实体手柄、全地图和所有移动中连招。未签发 APK。

## 复现

安装仓库依赖，确保已具备授权的游戏资源和 Chromium。旧版对照在 29e5a6f 的独立目录使用本版 tests/c03-liyue.mjs 和相同的 GLB，输出至 before。

```sh
npm run build
node tests/c03-math.mjs
node tests/c06.mjs
GAIT=sample OUT=v03-shots/r12/gait node tests/c03-liyue.mjs
cmp v03-shots/r12/gait/ticks.json checks/c03-liyue-r11/after.json
COMBO=1 OUT=v03-shots/r12/after node tests/c03-liyue.mjs
node tests/c03-combo.mjs checks/c03-liyue-r12/before.json v03-shots/r12/after/combo.json
TOUCH_CHAIN=1 SHOTS=v03-shots/r12/live node tests/c06-capture.mjs
```

只采样不拍照可用 COMBO=sample。需要动态背景时加 FULL=1。保留现有版本、地图、存档和内容包。后续如要让连击主动向目标位移，需要单独设计受碰撞和边缘约束的前进逻辑。
