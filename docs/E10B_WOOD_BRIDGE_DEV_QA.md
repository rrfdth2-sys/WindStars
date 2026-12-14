# E10-B | Bridging 木桥走面和可见承托的隔离验收

不重开已验木阶样机，不重复导入。选择已适配的 FacadeGaikan 木桥（`bridging-woodbridge.glb`，SHA-256 `321827b850b65401397b98594eaf196c8495df224cb471e93c8c5335aa246203`）。既有[真实源件扫描](../checks/e10b/bridging/actual-game-survey.json) 只命中 136/165（中心可见缺口，但命中处的显示和真网格碰撞一致）；比套用 Castle 仅有 0.20 m 横向余量、错开 20 mm 丢承托的旧件更适合核清结构差异。石桥已知渲染/碰撞高差，不作为本次替代。

仅在隔离宿主的草坡相邻试架读实际 L0 地形与原桥碰撞，不写地图。原件模式使用五条纵线，并要求两端有明确、横向连续的座位；若原桥走面确有结构缺口，原样扣留。第二模式是一个有界的真结构改造对照：原件保留作外形，另加 **可见的**坡道、木板、两根纵梁、可测土层基底的三处石墩和坡道支座；不以隐形碰撞盖洞，不当成原件放行。扶边是可见实体固定碰撞，才用已有的静态结构不误攀语义。设计控制含两端各五条座位线、12 mm 搭接/30 cm 物理断缝，结构、世界、原地面分别计数；双向步行和外压斜走要求抵达、零离地、零误攀，斜走必须实际碰到扶边且不离开通行带。坡道上限 21%、原地表横坡差上限 125 mm。找不到真实落脚时先写 HOLD，不摆不存在的支撑。

## 复跑
按[素材归档里的复现方法](E10B_BRIDGING_STRUCTURAL_INTAKE.md)只恢复既定 SHA 的木桥并暂放 `public/__e10b_bridging/bridging-woodbridge.glb`，不要运行入库。准备原游戏资源和已有 Chromium，使用独立目录：

```sh
CHROMIUM=<binary> node tests/e10b-bridging-wood-deck.mjs <raw-dir> source
# 只有原件结构证据不适用时，才单独运行此可见结构对照：
CHROMIUM=<binary> node tests/e10b-bridging-wood-deck.mjs <visible-dir> visible-deck
```

先保存 `wood-bridge-dev-evidence.json`；HOLD 返回 2，明确区分缺走面、坡度/座位、地脚、正负接缝或真实走测问题。任何 PASS 仅是独立试验，不代表正式场景采用、美术评审或正式 registry 准入。本提交源在只读子执行器 **NOT RUN**；未改库、正式山体或 APK。