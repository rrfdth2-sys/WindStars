# V01-B10 · 双户门洞前后连续视距 (DEV，局部通过)

运行件仍为 F02，双屋及 S4 静态参数水场，沿用 [B09](smooth.md) 的明确开关。没有改世界坐标、地形、门、角色、物理、通用 follow 或存档协议。未含 G 柜体、F03 桥与磨坊。

## 原因和改动

原生 follow 在进入 world.inside 的瞬间把当前视距 6.25 m 限到 2.82 m。原地定向测试不能覆盖这个问题。[B09 实走](passage-hold.json) 里行走本身通过，但四次过门都出现单帧镜位跳动 3.575746–3.580639 m，另有 6/100 帧在室内靠近敞开门时人物层被距离阈值关闭。镜头判 **HOLD**，不把原走路回执的 PASS 挪作镜位通过。

- 只在两户已挂接、双重门卫且另行开启 rusticView 时，取真实地面层前沿、门洞横向边界与交互半径。向外 3 个交互半径 (3.6 m) 做光滑距离插值，侧方在 1 个半径内退出，高差 0.4–0.7 m 渐退。目标为 B24 2.82 + 0.22 m，绝不超过先前宿主射线允许距离。室内软限距不单独触发 1.18 m 隐藏阈值，真实遮挡、硬扫掠、原有过肩和近墙隐藏优先。
- [实走对照](passage-check.json)：同一 F02 旧区 X240 出发，走入新界、两栋开关门、原路回。用游戏输入 W 正向进、S 倒退离开，触摸开门，Open 阶段后测试；另采关门状态从门前 3.55 m 靠近和离开。每次调用真实 animate、物理和渲染，固定输入 30 Hz，两次固定 60 Hz 物理步对应一帧。未用墙钟估算 FPS；步行到交互的制动校正、门旋转及停留不计进直行连续帧。
- [逐帧](passage-after.json)：195 帧，四次室内外切换的相机位移 0.159/0.162/0.152/0.147 m；包括接近和退出全程最大 0.493 m/帧（阁楼屋门内，接近 0.50 上限），最大臂长变化 0.340 m/帧（限 0.35），直行实测相机旋转峰值 0.000073°/s 以下（不转镜，帧角限 1°）。逐帧对活动门体检查镜心、11×7 近裁切面采样和中央射线，均零贯穿/中心遮挡，镜心最小间距 0.404 m。全程人物层开启。四张内外标识切换首帧已另存私有原图并目检，画面清楚，原始 SHA 在四条 picture 字段；不代表边缘任意物件、转身奔跑或全部机型均已验收。
- 这一路 5,486 步/284.14 m，冷启两次误差 0.099/0.093 mm，普通地面最大误差 27.86 mm，台阶实际支承最大误差 20.31 mm。回执 firstIssue 是对**普通地面**阈值的首个原始超出（在台阶边），按原 B05 实际承托接触门禁另判，未放宽。原任意角台阶 HOLD 不解除。
- [独立定角复测](passage-heading.json) 6,030 步、两次冷启，[18 视角与隔离负例](portal-heading.json) 近门命中全零，相邻 0.05 rad 位移最大单层 0.1693 m、阁楼屋 0.1527 m，近障、门背面、侧向及高度越界、卸载等负例通过。[3 冷启及构建](portal-guards.json) 20 件/18,435,611 B 与 F02 完全一致。Android、APK、正式图 NOT RUN。资产授权及美术准入 HOLD。G 家具下单次脚高异常由 G 另查，此轮无家具，不作覆盖。

## 复现和回退

按照 [B05](joint.md)、[B09](smooth.md) 准备私有资产与独立目录。用本版测试脚本在 B09 c704ba4e94519ef272ba1cf3425a099f60b300de 上先生成 before，回到当前运行时执行 after 与 heading。分别跑，不向旧分支写入。before 偏航与 interim 偏航另沿用 B07/B08。

```sh
export V01_GUARD=1
d=.studio-build/b-proofs/portal10
V01_PASSAGE=1 V01_OUT="$d/before" node tests/v01b-joint.mjs
V01_PASSAGE=1 V01_LEAD=1 V01_OUT="$d/after" node tests/v01b-joint.mjs
node tests/v01b-passage-check.mjs "$d/before" "$d/after"
V01_CAMERA=1 V01_OUT="$d/heading" node tests/v01b-joint.mjs
node tests/v01b-camera-check.mjs "$B07_HEADING" "$d/heading" "$B08_HEADING"
node_modules/.bin/tsc --noEmit
node_modules/.bin/vite build --base=./ --outDir .studio-build/new10
node tests/v01b-guards.mjs "$F02_OUTPUT" .studio-build/new10
```

只需替换 B09 的 studio/forge/rustic-camera.ts 以取用/回退；去掉 rusticView 则关闭全部试验镜头限定。
