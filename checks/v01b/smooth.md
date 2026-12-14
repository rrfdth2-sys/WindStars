# V01-B 09 · 近镜户门平滑验收 / DEV 局部候选

从 [B08](https://github.com/rrfdth2-sys/WindStars/commit/69169dcde98b8654da407fde891c80092a0a35ba) 继续。该版球扫掠避免了右转镜头被门挡住，却导致单层屋相邻两个采样角的镜位差增至 1.054 m。原失败值保留，不用于验收。宿主只在 B08 已有带参数挂载时启用，默认关闭。

**规则**　[隔离限距器](../../studio/forge/rustic-camera.ts)：只对已挂载、当前所在双屋的真实 Rapier 活动户门。在原树冠/碰撞体探测给出的上界内，球扫掠为硬上限；附加的软上限用角色眼点在当前门形状上的最近投影点，中心与两个备选肩位共用，不直接移动角色或相机。以现有胶囊半径 r = 0.3 m 为单位，门体偏离视轴 r 至 4r 时渐退，人物与门的距离 2r 至 5r 时渐入，视向余弦 0 至 0.5 渐入。仅此处校准，非其它室内通用验收阈值。前驱更近时不放宽，离开室内不补扫掠，不覆盖后装钩子。本次回归未接入 G 家具。

**实测**　[本轮宿主](smooth-after.json) 与 [B07 原样](camera-before.json)、[B08 跳变候选](camera-after.json) 按 [同一控制路线](camera.md) 复验，当前角色停位与原样相差 ≤13 mm。两户各九个偏航角（0 至 0.40 rad，每隔 0.05），每帧 943 条近镜投影。单层屋 +0.20 rad 从 395 条遮挡归零；候选共 18 帧均 0，人物均可见。相邻样本最大镜位差：

|地块|B07 无避让|B08 仅球扫|B09 共用软上限|
|---|---:|---:|---:|
|cw-home|0.305 m|1.054 m|0.170 m|
|cw-loft|0.155 m|0.261 m|0.153 m|

[成对比较](smooth-check.json) 要求小于 0.25 m 且优于 B08，不超过 B07 +0.01 m；它衡量本地离散采样的邻位移，不代表全部俯仰角、任意站位或真机帧时间。独立 Rapier 夹具另证中心和过肩同限 2.220 m，反向保持原 3.04 m，撤销/后装所有权、移动后原位置、既有更近阻挡和非法半径通过。原始 PNG 已按 SHA 核对，无遮挡指定角度未见此前大面积棕色遮板。未声称所有墙和家具镜头可用。
- F02 原路连续行走 6,039 物理步/282.489 m，两次跨界，空中与攀爬均零，双户开关门、关门防夹和冷启再离屋通过，冷启误差 0.000/0.118 mm（回执精度）。[默认入口与生产守卫](smooth-guards.json) 未泄露私有模型，20 文件与 F02 一致。
- **门禁**：仅这两个站位定角测试通过；G 柜架、F03 大场景另测。任意踏步角度恢复、权属与磨坊仍 HOLD。Android、APK、正式接入 NOT RUN。未改通用相机、角色控制、存档及碰撞。

沿 [B08](camera.md) 准备 B07 对照和 B08 的独立目录 before、interim 各自用原运行时。当前树用同一主机、参数和私有资产，依次执行：

```sh
export V01_CAMERA=1
d=.studio-build/b-proofs/view09
V01_GUARD=1 V01_OUT="$d/after" node tests/v01b-joint.mjs
node tests/v01b-camera-check.mjs "$d/before" "$d/after" "$d/interim"
node_modules/.bin/tsc --noEmit
node_modules/.bin/vite build --base=./ --outDir .studio-build/new09
node tests/v01b-guards.mjs "$F02_OUTPUT" .studio-build/new09
```

回退只需去掉 rusticView 或关闭试验，未新增任何数据项。采用方以 B07 为基线，仅额外接入 B08 的限定调用、三项 rustic-{lots,probe,camera} 和本次 camera 覆盖；勿覆盖其他专项的挂载入口。
