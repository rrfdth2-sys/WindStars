# P4 · B22 真实副本局部共享岩层接驳预检

[源码 36b31d6](https://github.com/rrfdth2-sys/WindStars/commit/36b31d64e73aff6890ccddde6944f7a8a2bd916a) · [原始回执](../checks/g07-west/forge-weld-stock-hold-36b31d6.json)。

现状 **HOLD**。没有原位开口预留、没有可访问的实际双面缝环，也没有两端实体连接证明。只读复核 [真实壁面归属](https://github.com/rrfdth2-sys/WindStars/blob/a214d1e9a85746a7a7d53c95d69a20241ae3db33/checks/g07-west/plus-z-wall-provenance.json) 与 [真实绕路探针](https://github.com/rrfdth2-sys/WindStars/blob/ed45670012b97cc3ed1d5efcd1a191e6d1828d11/checks/g07-west/bypass-probe-3be35a8.json) 原始字节：撞中的是 35,789 顶点／32,046 三角的共享地质网格，50 个勘测点中 33 个不能站，中心线 z=-78 / -74 / -70 无对应窗内可用的底或顶，另读取了 60 个绕路样点。不是“可以抽删墙体”的小部件。

- 工坊开发端输入 `windstars.lab.b22-shared-geology-weld.1`，仅 `read-only-descriptor` / `disposable-stock-copy`。固定源测区 x=[−137,−131]、z=[−88,−70] 米为预检最大范围，不是天然可用容积或批准开工范围。范围不涵盖旧锚点。禁止改原生出生、默认岩壁、旧路、旧存档或正式工程。
- 明示源渲染及碰撞几何哈希，切域外面的原件/候选三角哈希验前验后，并保持四个实际稳定锚点与 `network.ore-line`、`selenite`、`site.silver` 三个测得旧区完整 ID。工具不提供这些原生哈希或锚点伪记录，必须由实际宿主独立抽取。与既有 P3 共有的是稳定 ID 思路、连续共享边和边界案例；P3 平面作者数据坐标盒未扩大，不把过去局部样片平移当证明。
- 接口两边按一毫米量化为闭环，边界是固定 z 截面；相同点列允许循环起点变化但必须反向，拒绝未配对、有交叉或不共面的边，拒绝 1mm 缝。材料、地形和碰撞尚需在真实副本复验。剖面的审查数值不能低于净岩 6.50m，步行坡度不超过 22%，新旧底接缝误差不超过 50mm，且沿采样轴连续每段 <=0.5m；本数据预检不代表底、顶和岩层真实连续。
- 即使合法语法也只到 `REVIEW_ONLY`，固定 `compileAllowed:false`，没有写网格／删除三角／注册区域入口。真正下一关由 P4 在真实副本提交局部预留、旧/新环网格及原生 ID 证据，再用渲染/Rapier 双向试走、撤回、净宽/沙盒存档和默认岩墙拒绝作为独立验收。任何暂缺保持 HOLD。

将上述两个原始 JSON 保存到临时目录，原样执行：

    node studio/forge/m01-weld/m01-weld-preflight.test.mjs /tmp/plus-z-wall-provenance.json /tmp/bypass-probe-3be35a8.json

实际 Node **14/14**；真实样本只有只读 HOLD。通过结构样例及 12 类拒绝用例均不构成切割、焊合、正式矿区或 Android 验收。
