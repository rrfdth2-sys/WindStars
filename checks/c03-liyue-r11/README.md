# C03 璃月 R11 · 起跳、落地与左右尾摆

接续 1f7f268，独立分支 feature/c03-touch-skill-polish。[Web 0.4.0 构建 af146439e1d02269](logs/build.txt)。调整游戏运行中的骨骼姿势，沿用 R10 的角色模型、控制器、碰撞和动画循环。不涉及技能、存档、地图、交通代码、B25 或 APK。

## 手感和实现

- 在 src/animation/ground.ts 中，按跳跃仍立即施加原有冲量。离地前几帧从上一步过渡到压身屈膝，约 0.107 秒内展开蹬伸。相对控制器的骨盆高度降低，世界坐标中的角色已经开始上升。没有添加按键等待或提前预测输入。
- 下落时按速度和距地面高度预备接触。物理确认落地后按冲击速度调节屈髋、屈膝和胸部前倾，双臂向外平衡。普通和重落地的下压曲线分别在 0.105 和 0.155 秒达峰，恢复时间分别到 0.34 和 0.54 秒。骨盆高度先平滑，随后对地面解算双腿。着地后不再把已解算的腿混回空中姿势。
- src/animation/tail.ts 让原本单侧卷曲的尾巴在行进时逐渐向身后展开。尾根跟随步相，逐段推迟到尾鳍，尾鳍额外侧倾。离地期间使用垂直速度延续弧线，落地时跟随压身，停稳后恢复卷曲。保留原有尾节长度、阻尼、腿部避让和环境扫掠。

## 同路线对照

Linux Chromium、Playwright、SwiftShader，使用游戏的 Adventure、Physics、Character 和实际 GLB。固定平地路线以 60 Hz 更新，每 3 步取 1 帧，共 84 帧。前 44 帧从背后看走跑，后 40 帧用斜侧机位看跳跃。旧版在 1f7f268 上只替换采样脚本，斜侧画面沿用 R10 同路线录制。

| 测量项 | R10 | R11 |
| --- | ---: | ---: |
| 起跳阶段骨盆最低高度，相对角色原点 | 86.8 cm | 77.0 cm |
| 落地状态内骨盆最高和最低点之差 | 14.9 cm | 26.0 cm |
| 落地时两膝中最大的局部屈曲角 | 64.1° | 87.6° |
| 落地期间最低靴尖标记相对地面 | −9.3 mm | −1.8 mm |
| 步行尾尖横向位置，相对角色原点 | +32.9 至 +56.6 cm | −36.8 至 +55.3 cm |
| 跑步尾尖横向位置，相对角色原点 | +30.5 至 +49.3 cm | −33.8 至 +41.5 cm |

[逐步对照](logs/compare.txt) · [R10 数据](before.json) · [R11 数据](after.json) · [走跑与前倾](logs/gait.txt) · [录制](logs/record.txt)

252 个物理步的角色位置、垂直速度和动作状态逐项相同。本次步行中尾尖横向正峰比第一活动节晚 8 步，约 0.13 秒。靴尖取踝关节局部坐标 (0, −0.164, −0.158) 米，只检测两个标记。这里的角度为小腿局部 X 旋转绝对值。

![上排 R10，下排 R11。起跳、接地前、屈膝缓冲、回正](Jump.jpg)

[背面步行](Walk.jpg) · [背面跑步](Run.jpg) · [地图跑步](game/back.jpg) · [地图腾空](game/jump.jpg) · [地图着地](game/land.jpg)

## 复现

在同一环境中安装依赖和 Playwright Chromium，保留仓库所需的本地模型资源。快速复核已记录的 252 步数据只需第一条命令。重新录制时，在 1f7f268 的独立目录使用本版 tests/c03-liyue.mjs 和相同 GLB 运行 GAIT=follow，将输出目录改成 old，再与 new 对照。

```sh
node tests/c03-recoil.mjs checks/c03-liyue-r11/{before,after}.json
npm run build
node tests/c03-math.mjs
WS_NAV_TIMEOUT=240000 node tests/c03.mjs
NO_IMAGES=1 node tests/c03-tail.mjs
GAIT=1 OUT=v03-shots/r11/game node tests/c03-review.mjs
GAIT=follow OUT=v03-shots/r11/new node tests/c03-liyue.mjs
node tests/c03-gait.mjs v03-shots/r11/{old,new}/gait.json
node tests/c03-recoil.mjs v03-shots/r11/{old,new}/ticks.json
```

## 回归范围

- [27 项 Node 用例](logs/math.txt)和 [32 项运动检查](logs/regression.txt)通过，包括高处重落地、低帧率、游泳、潜水、飞行、升降梯、缆车和云舟上的支撑及跳跃。
- [尾部独立测试](logs/tail.txt)检查 7,678 个蒙皮顶点，受测后墙、侧墙和地面均有余量，每帧最多 9 次扫掠。该测试的步行时长、步相和对照视频不同。
- Web 运行环境启用移动视口和触控模拟。固定路线脚本直接驱动角色，实景使用键盘。未复测实体触屏、Android 设备、全部地图及所有衣物与尾鳍的交叠情况。未签发 APK，技能留待下一阶段。

[坡道跑步、冲刺、腾空与接地检查](logs/game.txt)通过。实景截图在物理接地后再推进 4 步采集。
