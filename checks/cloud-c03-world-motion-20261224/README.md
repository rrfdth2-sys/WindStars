# C03 全世界动作回归

本分支用于独立审计，不可直接替换完整世界。分支源自 develop@f5043d1。基准为 R8 的 95 文件候选，角色来源为 R20@6514f04。各回执包含完整指纹。只公开测试、最小差分和汇总指标，不附资产、地图、存档或构建产物。

## 阶段一　基线 HOLD

2026-12-24。原始 R8 共 42 项，34 项通过，8 项失败。[原始回执](baseline.json)保留每项观测。首次把下落出招限定在 fall 动画出现后，遗漏了空中下降时已允许出招的时间窗。修正测试时保留早按案例，并增加晚按案例。两种都只结算一次落击。

|范围|实际入口和结果|未覆盖|
|---|---|---|
|触摸摇杆|加载 main.ts 的原始处理函数。12 个半径取样，检查死区、微调、封顶、松开、丢失捕获、失焦及 180° 转向。平面满推松开第 9 步水平指令速度归零，制动约 10.8 cm。|微调速度约 0.145 m/s 时姿态仍为 idle。出生点地表停稳后两秒实测位移 2.75 mm，保留实测值。|
|战斗|Adventure.press 和 tick、原 Rapier 移动、Character.update。四连击、连点去重、三档边界、上挑追斩、突进直刺、展翼下落、受击、闪避、探索切换。|记录的是结算调用。尚未把每次挥击都判为敌人受伤。|
|输入归属|触摸和键盘起身边界。落座时普通铁路没有活跃服务，键盘 Q、E、R、Z、空格会进入步行队列。起身中按 Q、长按 Z 分别会在站立后突进和重击。按 W 或手柄前推后，恢复步行 36 步均走出 2.464 m。|隔离座椅的支撑数据为测试夹具。没有据此认定实车运行。|
|多点触摸|第二指松开导致原奔跑失效。重复跳跃触碰意外开启滑翔。失焦前旧指针的延迟捕获丢失会取消新按住的跳跃或奔跑。|真实浏览器手势、系统事件时序和触感待测。|
|相机|原 follow 在平面与近墙下右拖方向一致，近墙隐藏角色、离墙恢复。|未发现手动第一人称切换入口。近墙自动隐藏、摄影和第一人称切换是三项不同能力。|
|旧档|prepareV2Copy 使用合成内存存储，6 个保护键原字节不变，副本可重开，损坏输入拒绝。|未读取用户设备存档，未测 Android。|

## 复跑

需要可信 R8 工程副本、已安装的锁定依赖和未经修改的基准 Web 目录。测试从工程读取原始实现，固定检查完整清单、模型指纹、65 骨与 28 个动画片段。没有这些文件会中止，测试不会下载资源。

```sh
node tests/c03-world-motion/run.mjs "$R8_SOURCE" "$R8_WEB" > native-result.json
```

基线预期退出码 1，详情看 JSON 中的失败项。Node 24.24、Three.js 0.180、Rapier 0.17.3、esbuild 0.25.12。测试在内存中提取输入、相机、客座路由函数，以合成 DOM 事件调用原始函数。R20 几何、骨骼和动画由工程的 Meshopt 与 GLTFLoader 解析，跳过纹理解码和绘制。物理按原有每秒 60 步执行。除出生点地形外使用独立碰撞平面，座椅回调使用项目原函数和测试座面。没有浏览器、GPU 或 Android 成绩。

## 阶段二　输入补丁

[最小差分](input-ownership.patch)只修改 R8 副本中的 src/main.ts。先交给驾驶控制处理，再过滤乘坐过渡中的步行按键。交还步行时要求手柄回中。跳跃、奔跑各自记住首个指针，只有对应指针松开、取消、丢失捕获或统一释放时才结束。摄影移动和驾驶操作保留。未改模型、骨架、速度、冷却、物理、铁路、地图、存档或默认技能模式。

[同一套 42 项的修复回执](input-fixed.json)全部通过，原先 34 项成功记录逐项一致。起身时 Q 和 Z 不再在站立后出招，W 和手柄轴测得的 36 步位移均从 2.463974 m 降为 0.000003 m，回中后可重新移动。额外手指松开不再打断奔跑或触发滑翔。工程 tsc --noEmit 与原有 c03-math 19+2+2 项通过。

[私有编译校验](build.json)使用原 R8 参数和锁定输入。独立编译目录第一轮缺布局校验文件，第二轮已生成 Web 但缺回执要读取的既有测试，补齐后第三轮通过。最终 95 个文件，静态资产与基线逐字节一致。未上传构建文件。Web 编译成功尚不代表真实游戏、性能或手机验收。

在全新 R8 源码副本中应用并复跑。从本审计分支根目录执行，R8_SOURCE 与 R8_WEB 均使用绝对路径，保留原 Web 作资产和指纹基准。

```sh
PATCH="$PWD/checks/cloud-c03-world-motion-20261224/input-ownership.patch"
git -C "$R8_SOURCE" apply --check "$PATCH"
git -C "$R8_SOURCE" apply "$PATCH"
git -C "$R8_SOURCE" apply -R --check "$PATCH"
node tests/c03-world-motion/run.mjs "$R8_SOURCE" "$R8_WEB" > input-fixed.json
(cd "$R8_SOURCE" && node node_modules/typescript/bin/tsc --noEmit && node tests/c03-math.mjs)
```

只在未叠加其他改动的副本上回退，可执行 `git -C "$R8_SOURCE" apply -R "$PATCH"`。对照 [build.json](build.json) 中的 before 和 after 校验 src/main.ts。

## 阶段三　目标实扣与遮挡

[25 项伤害对照](contact.json)在原始 R8 和输入修复副本上逐项一致。攻击指令通过原触摸处理函数进入 Adventure，每次调用原 impact 前后分别读目标 HP。角色姿态由原 R20 骨架更新，结果没有替代画面审查。首轮把实战敌人放在高处测试平面，因敌人每步按地形重算高度而失去目标。两项实战测试转到原始出生地形，其余 23 项使用原有练习靶行为和独立平面。

|场景|正向结果|对照|
|---|---|---|
|四段普通攻击|第 14、37、64、101 步，分别扣 19、24、29、34，共 106|目标在身后、过高、超距或被实体墙遮挡时均扣 0|
|蓄力 1、2、3 档|分别扣 57、82、126|背后仅第三档生效，超距或隔墙均扣 0|
|突进接直刺、落击|分别扣 32+46 和 45|隔墙扣 0，角色胶囊未穿墙|
|上挑、追斩、反挑、回旋、落地|同一靶累计扣 241，靶升高约 3.12 m|未穷举体型、距离、坡面或全部角色|
|实战受击、取消、目标消散|角色受 11 伤害打断首刀，后续新一刀扣 19。取消蓄力也只结算新一刀。|低血量敌人消散后，后续三段均未继续扣血|

运行器可选 `contact`，默认仍跑原 42 项。运行器指纹随命令扩展变化，核心 cases.ts 未改。对照执行时只替换 R8_SOURCE，不覆盖旧档或场景。

```sh
node tests/c03-world-motion/run.mjs "$R8_SOURCE" "$R8_WEB" contact > contact.json
```

原场站另有一组未完成的原生长链。前两轮分别发现坐标系和原生碰撞体初始化顺序错误，第 3 轮通过入座及起身，在离车后未收起踏板，暂记 HOLD。此项不计入以上通过数。

## 阶段四　同场站实测，长链 HOLD

对照[未修复版](yard-before.json)与[输入补丁版](yard-input.json)。两次使用相同脚本、相同 95 文件基准和同一份合成副本。原 WorldCore、三套铁路宿主、站台、车内脚面、坐板、固定踏板、封闭接收端和 66,100 个挂载时碰撞体在 Node 中运行。使用真实 Rapier、模拟 DOM 与干燥条件。未打开浏览器，未测行驶载客。未开启任何新线路。

- 第 714 步召车结束，行程约 16.887 m。第 963 步用摇杆从踏板走到车内，离站立目标约 14.6 cm。蓄力中落座后，两个版本都清空蓄力并找到安全站台存档锚点。
- 原版落座后收到 E、Q、普通攻击、R 和跳跃。起身阶段按 W 和 Q，恢复步行 40 步内突进一次，移动 0.957942 m。补丁版对应队列为空，未出招，水平位移为 0.000000 m（取六位小数）。
- 原版在第 1,092 步按预期报错，输入补丁版继续步行离车，第 1,272 步收踏板检查失败。未记录该次关板的完整接触信息，不能据此判定铁路缺陷。未执行脚本末尾的新攻击或重开存档断言，保留非零退出码。先前两轮的坐标系转换和场景装配顺序问题已修正，未绕过旧脚点保护。三个尝试后转向步态检查。
- 运行前须有项目自带 Vite、esbuild、Three、Rapier 及可由工程解析的 @napi-rs/canvas。Vite 仅以中间件模式读取本地模块。测试拒收未知合成档和网络资源，不接触玩家档。仅在受信任独立副本内执行。

```sh
node tests/c03-world-motion/yard.mjs "$R8_SOURCE" "$R8_WEB" "$DISTRICTS_JSON" "$FLORA_JSON" "$SYNTHETIC_YARD_SAVE"
```

## 阶段五　低速转向和抬脚

[低速差分](short-walk.patch)只涉及 game.ts 和 animation 下的 motion.ts、ground.ts。原摇杆曲线已允许角色以 0.0355 m/s 移动，面向、步幅和落脚逻辑却分别按不同门槛工作。双脚长期固定会在超出 18 cm 后跳到新锚点。修复使用已完成的支撑面相对位移确认主动缓走，让步幅与步频使用相同的距离。抬脚从上一接触点起步，中途松开时沿用最新脚位。保留原速度、死区、重力、物理限值、装备、动作文件和铁路接口。

[输入补丁后的对照](gait-before.json)和[再叠加低速修复](gait-after.json)使用同一脚本。**7/20 提升至 19/20，整组仍为 HOLD**。17 段定向行走的逐步位置、速度、空中和支撑标记散列完全一致。下面的峰值为左右脚骨在相邻 60 Hz 帧之间的最大水平位移，包含正常摆腿。起步前 48 步、持续运动、松手后 40 步分别测量，不等于鞋底滑动距离。

|输入场景|对照|低速修复|
|---|---|---|
|半径 0.18 向右，持续移动|面向误差 90°，idle，脚骨峰值 180.303 mm|第 49 步误差 0.007233°，walk，峰值 19.297 mm|
|半径 0.18 反推|第 3 步速度反向，90 步内仍未转到 5° 以内，峰值 179.764 mm|速度反向时刻不变，第 27 步进入 5°，峰值 22.714 mm|
|半径 0.20 斜推后松手|停步峰值 178.586 mm|停步峰值 0.219 mm|
|半径 0.25 向前后松手|停步峰值 12.270 mm|停步峰值 0.300 mm|
|满推冲刺|第 65、151–153 步短暂失去接地|相同四步。合成平面上最高相对抬升约 6.6 cm，保留失败|

慢步检查包含方向、步态、双脚交替、膝角、动画权重和松手停稳。0.5 m/s 以下持续缓走的单步水平位移检查线设为 6 cm，触地均值沿用项目 c03 的 2.6 cm 检查线。冲刺的接地异常已独立标记，未用延迟、强制接地或隐藏空中动作来绕过。尚无实机画面与操控评价。

干净副本依次应用 input-ownership.patch 和 short-walk.patch，先检查再应用。命令中的 R8_WEB 仍指向原 95 文件基准。回退按相反顺序执行。

```sh
PATCH="$PWD/checks/cloud-c03-world-motion-20261224/short-walk.patch"
git -C "$R8_SOURCE" apply --check "$PATCH"
git -C "$R8_SOURCE" apply "$PATCH"
git -C "$R8_SOURCE" apply -R --check "$PATCH"
node tests/c03-world-motion/run.mjs "$R8_SOURCE" "$R8_WEB" gait > gait-after.json
```

[复核回执](walk-proof.json)记录两份差分的独立应用、tsc、既有 23 项、核心 42 项与伤害对照 25 项。核心仅两处半径观测从 idle 变为 walk，其他观测相同。

## 阶段六　角色姿态更新开销

[差分](pose-cost.patch)接在低速修复之后。脚部解算复用本角色的临时向量。尾部避让从同帧更新过的脚骨祖先矩阵读取膝和髋，非直接父级关系保留旧读法。握柄在查询旋转后直接用该次更新的手掌和骨盆矩阵转换挂点。没有跨帧复用骨骼、跳帧、少算碰撞或缓存世界查询结果。

[优化前](pose-before.json)、[优化后](pose-after.json)和[逐项比较](pose-comparison.json)。地面起停转向与跳跃、剑术、空连和飞行下落、客座、游泳五条输入序列，每条使用 60、20、10 Hz 三种姿态采样频率，模拟始终为 60 Hz。累计 7,092 个模拟步，3,546 帧，230,490 份骨骼世界矩阵。各组按顺序对全部 65 根骨骼的 16 个双精度矩阵分量计算摘要，前后一致。每步位移、速度、姿态、朝向、步态相位、拔剑进度和结算动作也一致。

|Character.update 内的调用|优化前|优化后|减少|
|---|---:|---:|---:|
|Object3D.updateWorldMatrix|261,080|148,545|43.10%|
|Matrix4.multiplyMatrices|216,138|122,938|43.12%|
|Vector3.clone|10,246|182|98.22%|
|射线 / 地面 / 尾部扫掠|12,630 / 10,177 / 17,050|12,630 / 10,177 / 17,050|0|

这是调用数。各行有嵌套，不能相加为总耗时，亦不能推算整机帧率。计数只在隔离测试进程内安装，逐场景还原。比较器验证 15 组的名称、顺序、动作和计数，另有 7 个缺项或不一致的反例。独立副本重新应用三份补丁后，姿态结果文件逐字节复现。类型检查、原 23 项、42 项操控、25 项伤害和 15 组姿态复核通过。此前步态冲刺和场站关板两项 HOLD 保留。

[私有 Web 对照](pose-web.json)核对同一 R8 输入、95 个文件、原模型、70 个静态文件、5 个控件以及入口可达的 23 个 JS 模块。两个参数均为完整目录，并需同级构建回执。无浏览器、GPU、Android 或发布验收。

```sh
node tests/c03-world-motion/run.mjs "$R8_SOURCE" "$R8_WEB" pose > pose-before.json
PATCH="$PWD/checks/cloud-c03-world-motion-20261224/pose-cost.patch"
git -C "$R8_SOURCE" apply --check "$PATCH"
git -C "$R8_SOURCE" apply "$PATCH"
git -C "$R8_SOURCE" apply -R --check "$PATCH"
node tests/c03-world-motion/run.mjs "$R8_SOURCE" "$R8_WEB" pose > pose-after.json
node tests/c03-world-motion/compare-pose.mjs pose-before.json pose-after.json
node tests/c03-world-motion/check-web.mjs "$R8_WEB" "$PRIVATE_BUILD"
```

## 原项目动作测试在 R8 上的复核

使用本地源码中固定摘要的四份旧脚本。[原版记录](legacy-base.json)和[三补丁记录](legacy-candidate.json)均为 **HOLD，4/5 组**。只在 Node 中编译原测试的逻辑段，未启动浏览器。载具使用原 connections、WorldCore.interact 和移动平台，场景仅加载所需支撑和原生地形。水下指针由测试驱动，原脚本在每次显式推进后还调用一次画面更新，这里固定为 1 个 60 Hz 时步。零时间松手不产生新的 holdY，首次中立输入采样才建立目标深度。

|复核内容|原版和候选|
|---|---|
|步态、起停、落地、水面、水下、飞行、三种移动平台|29 项通过|
|0.27 m 自动跨越、0.79 m 攀爬翻越|2 项通过|
|真实水场定深、双键中立、上浮和水流|7 项通过，松手上下定深偏差均低于 0.01 mm，水平随流 0.442 m|
|C06 前 15 项|通过，包含拔收剑、剑弧、握点、24 次输入四次结算、短跳下落|
|C06 第 16 项|HOLD，旧断言只计 plungeLand，14 m 飞行坠剑的结算时机为已植剑的 plunge|
|C06 其余门限和恢复|从相同初始代码和干净通道独立复跑 10 项，均通过|

原断言未重写。第 1 轮缺标牌画布且未模拟额外的一帧，第 2 轮复原两者，第 3 轮对照结果保留上述失败。两组结果只有步行和跑步的支撑期采样数据不同。跑步每步平均滑移由 12.688 mm 升至 12.714 mm，冲刺仍为 23.419 mm，均在旧测试 26 mm 上限内。旧测试只量均值，不能消除此前冲刺支撑缺口。

本组需要 @napi-rs/canvas 0.1.100。命令有意以状态 1 返回已知旧断言，原始输出是完整 JSON。各阶段的 tests 摘要含当次启动脚本，精确复现请按所在提交取脚本。

```sh
node tests/c03-world-motion/run.mjs "$R8_SOURCE" "$R8_WEB" legacy > legacy.json
```

## 飞行下落与植剑

[原版](spiral-base.json)和[三补丁候选](spiral-candidate.json)各 16/16，逐案记录完全相同。新组独立记录真实 Adventure.impact 调用前后目标生命值、Rapier 接地标记、落地提示事件和 R20 剑尖位置。保留原本只统计 plungeLand 的旧脚本 HOLD。此组使用新套件名 spiral，不会改变旧脚本的判断。

|按下攻击前的场景|接触与恢复|
|---|---|
|6 m 平台起飞，近靶|第 23 步脚落地结算一次 45|
|14 m 平台起飞，近靶|第 43 步剑尖入地结算一次 45，脚离地约 0.99 m，第 57 步脚着地无二次扣血|
|14 m 平台滑翔、墙后、垂直错层、超距及连续按键对照|滑翔近靶一次 45，遮挡及超距为零，追加跳跃或攻击未重启滑翔|
|距离不足、上升气流、10 m 和 24 m 湖面上方、96 m 真实地形上方|贴地保留飞行，上升气流不夺回动作，两次入水切游泳且零攻击判定，96 m 样本第 205 步植剑、第 219 步落地|

平台高度取传送起点，飞行或滑翔后按键的实际高度另记在各条 startHeight 中。11 个有靶场景每项观察 162 步，再独立验证恢复第一段普攻。练习目标沿用游戏命中、伤害和遮挡逻辑，使用练习模式关闭 AI。landingCues 是回调计数，无硬件振动结果。剑尖位置只在已植剑而脚仍离地的帧检查，未对画面穿模或设备帧率给出结论。

```sh
node tests/c03-world-motion/run.mjs "$R8_SOURCE" "$R8_WEB" spiral > spiral.json
```

## 视角方向和变焦时序

[原始相机](camera-before.json)取前三份补丁的独立副本。[第四份补丁](camera-elapsed.patch)只把普通跟随相机的硬编码帧时长改为入口收到的实际 dt，沿用原有阻尼系数和 53°、64°、68° 三个目标。地下镜头已按 dt 处理，保持原样。[修复后](camera-after.json)从 33/38 到 **37/38，HOLD**。

|同一动作固定 200 ms|原 10 Hz|原 120 Hz|修复后 10、20、30、40、60、90、120 Hz|
|---|---:|---:|---:|
|地面|55.222455°|53.081971°|53.903583°|
|飞行|59.110181°|67.672115°|64.385669°|
|闪避|58.073454°|63.781410°|61.590446°|
|地下乘坐|53.903583°|53.903583°|53.903583°|

从入口的 56° 初始投影开始，零时间更新保持原值。三种操作方式均读回真实 Three 相机方向向量，触摸左右各 36 px 对应 ±0.18 rad。在开阔、贴墙自动隐藏、绕肩、座位、模拟地下层和拍照视角下保持方向。含旋转跨越 ±π、夹角限制、双指缩放、丢失捕获与重新握持、手柄断连。此 R8 入口没有找到独立手动第一、第三人称选择，不能用自动隐藏代替其验收。地下层和移动中服务状态由夹具提供，障碍来自 Rapier，未启动真实列车或浏览器。

退出拍照后重新推杆与直接转身的角度、速度和位移一致。90° 转向后沿 X 前行 25 步，X 位移 1.601057 m，Z 位移 0.015955 m，终态 Z 速度为零。两种入口均不满足附加的 2 mm 横移诊断，保留 HOLD，未触碰物理。旧有支撑、场站关板、C06 计数问题也保留。

独立副本四份差分顺序应用和逐份反向检查通过。类型检查、原项目 23 项、42 项操控和 25 项伤害通过。两组操控与伤害记录和前三份差分时逐项一致。[私有编译](camera-web.json)共 95 文件、原 70 个静态文件和模型一致，23 个 JS 模块入口可达。采样频率是测试输入，无硬件帧率数据。

```sh
node tests/c03-world-motion/run.mjs "$R8_SOURCE" "$R8_WEB" camera > before.json
PATCH="$PWD/checks/cloud-c03-world-motion-20261224/camera-elapsed.patch"
git -C "$R8_SOURCE" apply --check "$PATCH"
git -C "$R8_SOURCE" apply "$PATCH"
git -C "$R8_SOURCE" apply -R --check "$PATCH"
node tests/c03-world-motion/run.mjs "$R8_SOURCE" "$R8_WEB" camera > after.json
```

两次相机测试均因明确列出的 HOLD 返回 1，须核对各项。

## 起步、制动与鞋底滑移

[第五份差分](foot-transfer.patch)只改 GroundPose。跨过慢步速度分界时保留起脚时的参考点，制动中已经落地的脚不再因相位窗口变化重复起步。待机不外推步幅，超过原支撑距离的部分随现有步态响应逐步收回。角色位置、碰撞、转向、技能和站台逻辑不变。

[修复前](transfer-before.json)、[修复后](transfer-after.json)与[逐项比较](transfer-comparison.json)包含 4 个传送方向、7 种输入、4 个松手时机。通过数依次是 18、30、30、32，共 32 项。第二轮仍有两个其他相位突跳，第三轮才通过。28 个起停场景每一步的位置、速度、朝向、步态时钟、接地和动作摘要一致。原先 4 个方向的传送后站姿均正常。

|60 Hz 每步脚踝水平位移最大值|修复前|修复后|
|---|---:|---:|
|起步且速度低于 1.3 m/s|174.91 mm|53.61 mm|
|松手后且速度低于 1.3 m/s|211.94 mm|113.56 mm|
|制动时连续两个支撑样本|285.39 mm|65.99 mm|

并非所有单项都下降。4 个松手时机的峰值上升 2.2–10.7 mm，仍满足同一组诊断门槛。停稳后的脚踝最大每步位移为 0.221 mm。此处是鞋骨随动作移动的距离，不能直接当作脚底打滑。

鞋底另按 R20 原始蒙皮选择左右脚各 142 个低位顶点。取前一帧最低的点，比较同一顶点在下一帧的真实世界位置，计算连续两个支撑时步的水平位移。11 条轨迹共有 1,433 对支撑样本。使用足骨权重至少 0.9、绑定姿态最低 8 mm 作为可复查的采样方法，未改模型。新场景的隔离平面高 160 m，与早先 100 m 满速支撑 HOLD 是不同场景。

- [无补丁基线](sole-original.json)到[前四份差分](sole-before.json)，微推半径 0.18 / 0.25 的均值分别由 2.407 / 4.071 mm 降到 0.020 / 0.065 mm。
- [本轮结果](sole-after.json)与[比较](sole-comparison.json)显示 11 条物理摘要全部一致。所有组中最大的鞋底平均位移由 0.502 mm 增至 0.514 mm，单步最大值维持 7.966 mm。满速直线冲刺脚踝每步平均 21.285 mm，同一鞋底接触点平均 0.465 mm。
- 独立副本重建五份差分，32 项起停、11 项鞋底结果逐字节复现。类型检查、旧项目 23 项、42 项操控、25 项伤害、16 项飞行、15 组姿态均通过。因足部动作本身改变，不能直接拿上一阶段的角色矩阵作为本阶段的逐骨等值基准。

```sh
node tests/c03-world-motion/run.mjs "$R8_SOURCE" "$R8_WEB" transfer > transfer-before.json
node tests/c03-world-motion/run.mjs "$R8_SOURCE" "$R8_WEB" sole > sole-before.json
PATCH="$PWD/checks/cloud-c03-world-motion-20261224/foot-transfer.patch"
git -C "$R8_SOURCE" apply --check "$PATCH"
git -C "$R8_SOURCE" apply "$PATCH"
git -C "$R8_SOURCE" apply -R --check "$PATCH"
node tests/c03-world-motion/run.mjs "$R8_SOURCE" "$R8_WEB" transfer > transfer-after.json
node tests/c03-world-motion/run.mjs "$R8_SOURCE" "$R8_WEB" sole > sole-after.json
node tests/c03-world-motion/compare-foot.mjs transfer-before.json transfer-after.json
node tests/c03-world-motion/compare-foot.mjs sole-before.json sole-after.json
```

首条原版起停测试因已有失败返回 1，结果应保留作对照。

## 多频率复核及五份差分的私有编译

另用 12 条不同方向、切换速度、反向与松手时机的输入，分别以 60、30、20、10 Hz 更新姿态。物理仍为 60 Hz。[四份](transitions-before.json)与[五份](transitions-after.json)各 48/48，所有物理摘要一致，包含骨骼有限性、膝角、恢复待机和停稳后晃动的检查。下表为松手后速度低于 1.3 m/s 时脚踝最大水平位移，单位是每次姿态采样的毫米数，须在同一行比较。

|采样|前|后|
|---|---:|---:|
|60 Hz|234.415|88.471|
|30 Hz|270.422|137.256|
|20 Hz|263.769|159.739|
|10 Hz|490.562|443.210|

10 Hz 一帧跨六个物理时步，反向跑仍有较大的跨帧距离。3 个单项的三维位移峰值分别增大 3.1、4.5、7.5 mm，垂直方向也有个别上升，[逐项差值](transitions-comparison.json)保留所有大于 1 mm 的增加。未对低频视觉流畅度给出通过结论。

在相同的五份差分副本中[单独撤下](cost-final-plain.json)与[原样保留](cost-final-reuse.json)姿态计算优化，消除动作改动对矩阵比较的影响。[比较结果](cost-final.json)覆盖 7,092 步、3,546 帧，230,490 份骨骼矩阵逐组等值，矩阵乘法 216,138 到 122,938，向量克隆 10,242 到 178。四种碰撞和矩阵求逆计数无变化。低资源构建的[私有候选回执](transfer-web.json)为 95 文件、27,964,289 字节、70 个静态文件一致，主入口依赖 23 个模块。仅编译及离线检查。

```sh
node tests/c03-world-motion/run.mjs "$FOUR_PATCH_SOURCE" "$R8_WEB" transitions > before.json
node tests/c03-world-motion/run.mjs "$FIVE_PATCH_SOURCE" "$R8_WEB" transitions > after.json
node tests/c03-world-motion/compare-foot.mjs before.json after.json
# NO_POSE 为另一个五份差分副本，只在该临时目录反向应用一次。
PATCH="$PWD/checks/cloud-c03-world-motion-20261224/pose-cost.patch"
git -C "$NO_POSE" apply -R --check "$PATCH"
git -C "$NO_POSE" apply -R "$PATCH"
node tests/c03-world-motion/run.mjs "$NO_POSE" "$R8_WEB" pose > no-pose.json
node tests/c03-world-motion/run.mjs "$FIVE_PATCH_SOURCE" "$R8_WEB" pose > final-pose.json
node tests/c03-world-motion/compare-pose.mjs no-pose.json final-pose.json
```

## 蓄力档位、取消与渲染时钟

用 [entry-loader](../../tests/c03-world-motion/entry-loader.mjs) 直接取 main.ts 的帧时钟、插值、跟随、角色更新及技能反馈代码。固定步长 60 Hz，按 10/20/30/60/120 Hz 和包含 145 ms 停顿的混合间隔采样。事件在指定物理步之前注入。模拟控件与绘图统计，读取真实骨骼、剑轨、发光实例数组和界面状态。未绘制 WebGL，未测真实屏幕触摸延迟。

[原观测 33/48](entry-measure.json)中，连续采样记录到 18 帧发光数量晚于控制器。物理第 60 步已进入二档，剑身仍是 12 个光点。第 99 步已进入三档，剑身还是 24 个光点。取消后尚未跨过下个物理步以及暂停时都会留光。

[第六份差分](charge-feedback.patch)使光点数量与控制器档位同步，取消时灭光，正常松开则沿用已入队的释放档位。不传档位的独立预览保留原行为。未改变伤害、窗口或时长。[修复后 48/48](entry-glow.json)，三档松手均只结算一次。36 组连续序列共 8,179 步、6,199 帧，覆盖四连、蓄力、取消后重按、空连、跳落和移动。[逐项对照](entry-feedback-comparison.json)确认路径、命中调用顺序、姿态状态、剑轨几何摘要、角色插值锚点检查及各项计数一致。命中调用和目标实际失血分开测量。重新从原版按顺序应用六份差分，类型检查通过，本套回执逐字节一致。

```sh
node tests/c03-world-motion/run.mjs "$FIVE_PATCH_SOURCE" "$R8_WEB" entry > entry-measure.json
# 上一条预期返回 1，保留 HOLD 结果。
PATCH="$PWD/checks/cloud-c03-world-motion-20261224/charge-feedback.patch"
git -C "$FIVE_PATCH_SOURCE" apply --check "$PATCH"
git -C "$FIVE_PATCH_SOURCE" apply "$PATCH"
git -C "$FIVE_PATCH_SOURCE" apply -R --check "$PATCH"
node tests/c03-world-motion/run.mjs "$FIVE_PATCH_SOURCE" "$R8_WEB" entry > entry-glow.json
node tests/c03-world-motion/compare-entry.mjs feedback entry-measure.json entry-glow.json
```

## 剑轨采样与交接范围

第七份 [blade-trace.patch](blade-trace.patch) 仅作用在 src/effects.ts。当前姿态下先更新一次剑骨，再用这一次的世界矩阵采两个端点。没有跨帧缓存，也没有增加技能。入口测试增加地面突进及直刺，覆盖两类端点。在第六份差分的[对照](entry-drive-before.json)与第七份的[候选](entry-drive-after.json)中均为 54/54。

[逐项比较](entry-drive-comparison.json)覆盖 42 组、9,136 个物理步、6,921 个呈现帧。路径、命中顺序、光点状态、剑轨顶点及描边摘要都一致。仅统计 traceBlade 调用内的矩阵乘法，由 21,688 降到 13,688 次，世界矩阵刷新由 24,399 降到 15,399 次，均减少 36.89%。没有 GPU 和设备帧率数据。

手工复跑时，先用下列入口比较两份副本。上节 48 项为 [32d977c](https://github.com/rrfdth2-sys/WindStars/tree/32d977c18d689b672efaa1adab480bd3ab38f9a0/tests/c03-world-motion) 的脚本。加入突进后使用本阶段的 54 项。

```sh
node tests/c03-world-motion/run.mjs "$SIX_PATCH_SOURCE" "$R8_WEB" entry > before.json
node tests/c03-world-motion/run.mjs "$SEVEN_PATCH_SOURCE" "$R8_WEB" entry > after.json
node tests/c03-world-motion/compare-entry.mjs trace before.json after.json
```

原版全新副本按序重建，类型检查、项目 23 项通过。操控 42、实际扣血 25、飞行 16、姿态 15、鞋底 11、起停 32、多频率 48 各项通过，逐案内容和五份差分副本相同。[七份差分的私有编译回执](effects-web.json)为 95 文件，27,964,525 字节，70 个静态文件一致，主入口依赖 23 个模块，保留原 R20 模型。[触摸预检](touch-effects-preflight.json)仅检查本地入口及合成数据指纹，未启动浏览器。

### 最小接入

- 只处理上下车后误走、误触发攻击，以及多指保持归属时，取 [input-ownership.patch](input-ownership.patch) 一份即可。只涉及 src/main.ts，沿用原入口和开关。该独立版本已有 42 项操控和 25 项扣血证据。
- 完整动作优化候选按下列顺序复现。每份补丁独立核对，作用域共七个源码文件。保留原角色和原开关。不要在已有差分的同一副本重复应用。
- 完整候选另包含步态、姿态运算、普通跟随镜头、支撑脚、蓄力显示与剑轨优化。没有修改正式地图、铁路、物理限值或存档格式。早前列出的 HOLD 仍有效。无手动视角切换或实机结论。

```sh
set -eu
D="$PWD/checks/cloud-c03-world-motion-20261224"
for name in input-ownership short-walk pose-cost camera-elapsed foot-transfer charge-feedback blade-trace
do
  git -C "$R8_CLEAN_PRIVATE_COPY" apply --check "$D/$name.patch"
  git -C "$R8_CLEAN_PRIVATE_COPY" apply "$D/$name.patch"
  git -C "$R8_CLEAN_PRIVATE_COPY" apply -R --check "$D/$name.patch"
done
```

## 完整世界原生动作检查

使用已通过前五份差分的副本，调用原生世界入口挂载原始区域、植被、三个铁路服务及 66,100 个碰撞体。保留角色 65 骨、28 动作。镜头使用原场景净空，点击事件由本地控件模拟，战斗目标是单独插入、逐案移除的练习对象。没有读取玩家存档或更改正式世界。

[首轮 8/9，HOLD](field-1.json)。1,878 个物理步，六个旧键字节保持一致，合成副本可重开。半径 0.18 微推移动 0.180514 m，松手先等待 30 步，再观察 90 步，残余 2.098 mm。反向第 2 步速度反转、第 10 步朝向误差在 5° 以内。跳跃升高 2.314108 m，落地一次。四连合计 106，取消后重新蓄力 126，跳落 45，地面突进加直刺 78。原方向的上挑追斩落击合计 196，低于平地 241。第 98 步调用了落击，目标未失血。保持原 241 断言和失败状态。

```sh
node tests/c03-world-motion/yard.mjs "$FIVE_PATCH_SOURCE" "$R8_WEB" "$DISTRICTS_JSON" "$FLORA_JSON" "$SYNTHETIC_FIXTURE" field
```

仅接受已核对指纹的合成夹具和 R8 输入。首轮按预期返回 1，标准输出中 C03_REPORT 后为结构化结果。原先不传 field 的候车流程保留。

## 七份差分的完整世界复核

[第二轮回执](field-2.json)为 **10/12 HOLD**。R8 原始世界、角色与三个铁路服务同时挂载，共 2,700 个物理步。沿用[首轮脚本](https://github.com/rrfdth2-sys/WindStars/tree/85fbba0d8889d08ae5c649fbd472b408ab04e434/tests/c03-world-motion)的五击伤害断言，增加三个方向并在落击前只读采集几何。摄像机通过原入口拖动设置方向。沿用上节命令，源码参数改为七份差分副本。两个失败使程序返回 1。

|相机方向|上挑、追斩、反挑、回旋、落击依次实扣|合计|落击时目标垂直差|结果|
|---|---|---:|---:|---|
|0°|34、54、54、54、0|196|4.779 m|HOLD|
|90°|34、54、54、54、45|241|2.006 m|PASS|
|180°|34、54、54、54、45|241|0.486 m|PASS|
|−90°|0、54、0、0、45|99|1.730 m|HOLD|

四个方向都完成原动作顺序并恢复待机。0° 时角色到练习目标的水平距离为 1.309 m，射线畅通，垂直差超过原剑击 2.2 m 限值。−90° 的末击符合范围并扣血，前三次未命中分别为上挑、反挑、回旋，未采集这些时刻的几何，原因未定。这里使用固定归位高度的练习目标，不能据此推断所有真实敌人在坡地的表现。未更改动作、目标高度、地图或判定规则。其余八项通过。受保护的六个键逐字节不变，内存副本可重开。浏览器、实机及签发未运行。

本阶段到此交接。若只处理探索与乘坐输入归属，使用上节的第一份差分即可。七份差分的完整候选保留两项失败，不能作为全量通过依据。

## 2026-12-26　后一次取消不应吞掉前一击

**单独接入 [release-ownership.patch](release-ownership.patch)**，仅改 `src/game.ts`。无需开关，不改 `main.ts`。R20 会把已松手的攻击保存到连击衔接点。此时下一次按下如果被系统取消、丢失捕获，或因鼠标拖动和手柄断开而取消，原逻辑会同时删除前一次已经提交的指令。

有正在按住的输入时，`attackCancel` 仅结束这次按住。未按住时沿用原有清队列语义。`cancelSwordInput()` 仍清除全部剑击输入，失焦、受击、闪避、乘坐交接与完整重置仍可阻止后续攻击。没有重新入队、延长时限、调整伤害、修改模型或增加技能。已核对差分可单独应用、逆向恢复，且可接在旧的 [short-walk.patch](short-walk.patch) 之后。只验证了这两份差分的应用顺序，未把它写成完整世界联测。

|相同输入中的干扰|原版实际扣血|修复后|无干扰对照|
|---|---:|---:|---:|
|第一击后，第二击已松手，下一次按住被取消|19|43|43|
|第 2 击后遭遇取消，继续按原顺序打四击|72|106|106|
|一、二、三档松手后，同一固定步间隙内的新按住被取消|0、0、0|57、82、126|57、82、126|

[原版 14/25](release-before.json) 到 [候选 24/25](release-after.json)，整体仍为 **HOLD**。[逐案比较](release-comparison.json)中 10 项丢招均修复。原指令对象、档位和到期时间保留。修复后的伤害、命中时步和目标移动与无干扰对照一致。四连按第 0、12、35、59 步的输入，分别在第 14、34、59、95 步命中。

- 其余 14 个已通过对照的记录完全一致。失焦和直接重置会清队列，受击后生命值 89，恢复后可重新出剑。座椅回调释放角色后 30 步位移 0.004 mm，再次前推移动 2.109 m。内存中 6 个旧键逐字节不变，副本可重开，损坏输入被拒绝。
- 唯一未通过的原地形诊断原封保留。半径 0.54 推动 38 步，前 26 步同时按住攻击，实际移动 0.420296 m，低于诊断设定的 0.5 m。松手待稳后一秒的残余位移为 1.377 mm，重新满推可移动 1.499054 m。两版数值一致。没有修改移动速度和诊断阈值。
- 本次云端快照没有原 R8 私有整包。使用 [R20 源码](https://github.com/rrfdth2-sys/WindStars/tree/6514f043d7d1e4bf97ab13f4f128903595fb80de)、[原测试包](https://github.com/rrfdth2-sys/WindStars/tree/5cb2fb35fe126d6a44573c311432afbe5d1cd5c7) 中的原角色、[已有车站回调和副本存档模块](https://github.com/rrfdth2-sys/WindStars/tree/5d143860c6f33340f9ab96c7189e4588de9b647f)。核对 94 份源码与声明文件，前后仅 `src/game.ts` 有差异。角色模块定向类型检查通过。载入原 65 骨、28 动作，使用原输入函数、Adventure、Rapier 和实际目标扣血。控件、手柄、座椅支撑及存档介质为模拟对象，纹理未渲染。
- NOT RUN 包括完整世界 Web、真实列车进出站、浏览器触摸、Windows、Android、签发和帧率。此前两向空连、支撑、视角及旧落击计数的 HOLD 不变。

### 复跑定向对照

在本审计分支根目录运行。准备上面固定的 R20 和车站源码目录，R20 安装匹配锁文件的依赖。三个变量 R20、YARD、MODEL 均为绝对路径。MODEL 指向原 R20 测试包解出的 liora.glb。脚本会校验其原始指纹。临时副本仅含源码和依赖链接。

```sh
set -eu
T="$(mktemp -d)"
cp -R "$R20/src" "$R20/tsconfig.json" "$R20/package.json" "$T/"
ln -s "$R20/node_modules" "$T/node_modules"
for file in cartography/m02-docked-passenger.local.ts cartography/m02-dual-entry.ts cartography/m02-jade-mirror-entry.ts cartography/m02-world-ride.ts core/u01-v2-copy.ts core/m02-save-scope.ts
do
  cp "$YARD/src/$file" "$T/src/$file"
done
P="$PWD/checks/cloud-c03-world-motion-20261224/release-ownership.patch"
S=tests/c03-world-motion
node "$S/release-input.mjs" "$T" "$MODEL" > "$T/before.json" || test "$?" -eq 1
git -C "$T" apply --check "$P"
git -C "$T" apply "$P"
git -C "$T" apply -R --check "$P"
node "$S/release-input.mjs" "$T" "$MODEL" > "$T/after.json" || test "$?" -eq 1
node "$S/compare-release.mjs" "$T/before.json" "$T/after.json"
```

两次定向运行保留 HOLD，退出码都是 1。比较工具核对全部 25 条记录及无干扰对照。它的成功只表示记录符合上述复核条件。
