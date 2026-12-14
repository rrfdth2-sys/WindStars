# 前置验证 P3：有柱木栈道转盘山路

隔离 B17 工坊试片。沿用 `5c6a6da` 干沟，只新增一个 L0 有地撑栈道与上坡道路衔接的验证工程。3.2 m 是工坊路带名义宽，不能代替实际边缘净空。栈道顺洞沟东岸转弯，再接真实地形上的盘山坡道；未改正式地图、公共导航、物理、软件构建与资产门禁，也没有接入 C06、六元素或 Android。

- 同一实际 WebGL 游戏沿步行输入完成上坡和回程 **2,496** 个固定物理步，无游泳、飞行或瞬移。五个定位恢复偏差不超过 **0.0398 m**；隔离冷重启 **0.0000 m**，旧槽保护标记不动。50 个可采地表格都对齐；1 个非线路采样受遮挡、30 个未测，不做外推。
- 转接前后 **55/55** 个真实 Rapier 胶囊站立通过。中心线编译高差 **0.006 m**，五条横向采样线跨接缝观察的最大实测高差 **0.03127 m**（比较接缝前后 0.12 m），路面采样最大偏差 **0.06308 m**。
- 木栈道最大实测编译坡度 **0.03593**，上坡山路 **0.12447**，分别低于 G06 规划参考 0.15 和 0.22；将栈道一节点抬高 3 m 的负试片被原 Forge 坡度门禁拒绝，不靠隐形斜板。
- G06 的 L0 洞口 4.4 m 禁散布半径（`studio/forge/scatter.ts` 基于所选洞口点，另加单件半径）和 4.4 m 洞口断面宽度是两回事；此试片无洞口，不给贯山洞或洞口净宽盖章。L+1 悬挑、室外石阶、受力岩锚不在本次能力证明内。L0 的配方不能照搬到 L+1，现有地撑桥墩生成分支限 L0。

## 复现

```sh
node tools/forge.mjs generate studio/examples/mountain-junction-lab.json .studio-build/junction
CHROMIUM=/path/to/chromium node tools/forge.mjs trial studio/examples/mountain-junction-lab.json studio/examples/mountain-junction-lab-tour.json .studio-build/junction
CHROMIUM=/path/to/chromium node tests/mountain-junction-lab.mjs
```

证据：`checks/mountain-junction-lab/keyboard-receipt.json`、`checks/mountain-junction-lab/rapier-probes.json`。
