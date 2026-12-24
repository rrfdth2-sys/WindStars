# 开发进度
更新日期：2026-12-12
## 已完成
- 私有 GitHub 仓库创建；本次建立协作规范、路线与进度记录，并创建 develop 与四个专项分支。
- 已导入并读回验证 docs/V03_MASTER_TASK.md（完整交接文档）。
## 待导入（此时尚未入库）
- WindStars-0.2-Review.zip：基线工程，先核对源码与许可证、构建命令。
- wind-stars-modules.zip：动作/物理/风场/更新候选模块；此前会话记录核心 15 项测试通过，仍需复验及引擎联调。
- TA_WindAndStars_Module.zip：技术美术候选模块；HLSL 参考需移植。
- 神里绫华 Blender 工程仅作为技术研究参考，不导入或重新分发授权未明确的角色资产。
## 下一步
Codex 额度恢复后，从 develop 导入基线，记录原始版本与哈希；优先完成更新架构和 V0.3.1 示范包。逐项审查候选模块，避免覆盖现有工程；运行测试并记录实际结果。
## 交接规则
每次独立提交记录 commit、已完成、测试证据、未完成、阻塞和恢复位置。

## 2026-12-24 · M02 云端独立测绘

[工程与复核入口](checks/m02/cloud-rail-cartography-20261224/README.md) · 分支 `feature/cloud-m02-rail-cartography-20261224`，基于 develop@f5043d1。只核算隔离 R8 ON，原地图与主干未改。第一阶段甲完成 95 文件清单、122 个节点、104 条测量边及 13 个接触关系核验。原源码复算及 7 项独立校验通过，封闭井车接收口保挡、0–5.8 m NO-GO。全图通车、真机、性能和签发未验。

第一阶段乙沿用 [966825b](https://github.com/rrfdth2-sys/WindStars/commit/966825befef4932a4d17be665a9051bdc239e65b) 的同一测绘数据。完成 [12 张矢量图](checks/m02/cloud-rail-cartography-20261224/drawings)及[带书签 PDF](checks/m02/cloud-rail-cartography-20261224/output/pdf/M02-R8-rail-atlas.pdf)。12 项离线校验通过，复算 2,082 对坡度与横滚值以及 31 个局部构件截面。每页文字与渲染一致，压缩版 PDF 为 609,102 B。R8 去重轴线 2,584.483318 m 含封闭 Forge，本次新增 0 m。历史首环和独立候选不提供 R8 通车证明。下一步审查原地图的真实显示与接驳边界。

第二阶段甲在 [a4179ea](https://github.com/rrfdth2-sys/WindStars/commit/a4179ea260c05bffbf6589f35a7320f2472813fe) 的 12 张图纸与测绘数据上完成[原地图审查](checks/m02/cloud-rail-cartography-20261224/MAP-AUDIT.md)。Node 隔离画布测试原五层全图、雷达、索引、步行导航视图和原定位控件。登记 3 个服务、10 条运行线、11 个站标，三种井下岔位共复投 3,135 点，最大平面残差 0.68427 mm。L−1 井轴在默认画幅外，原回中控件可恢复显示。17 项离线检查与源文件散列复验通过。下一步仅增加默认关闭的独立只读导航。原图和角色存档未动。

第二阶段乙以 [12a4ee8](https://github.com/rrfdth2-sys/WindStars/commit/12a4ee844e41263e2a8e554c8515c9e7013179a0) 的原图审查为前提，交付[离线分层图与可选只读接口](checks/m02/cloud-rail-cartography-20261224/navigation/README.md)。默认关闭，离线单文件 81,007 B，5 层、11 个原站标及 6 个可选工程站位。28 项独立测试通过，原源码 3 种井下状态复投 3,135 点，原全图与雷达各 5 层开关前后像素相等。单文件与模块 27 组画布一致。原始资源仅在本地核验。未碰正式地图、存档、物理和车场 s=5.44 m 接收口挡架。0–5.8 m NO-GO，新增轨道与公开通车均为 0 m。真实浏览器触控、在线宿主、Android 与全网实驾仍 HOLD。恢复与回退见上述接口说明，启用浏览器测试前先协调测试槽。

[历史分项复算](checks/m02/cloud-rail-cartography-20261224/HISTORICAL-LEDGER.md)补充核对 [e4aa1bf](https://github.com/rrfdth2-sys/WindStars/commit/e4aa1bfb75e55be5f02e0b7484f7bf4979f712b3) 后的计量问题。10 个固定 Git 对象的 107 个字段或行经回读验证。原 G 9 条运行线及 14 个站位可按 ID 和坐标对照。V8 旧账的 5.55 m 差额落在地表，试计玉谷台轨可复算四个累计值，正式归因仍 HOLD。Web 下限为历史独立记录，未验证逐段同版并集。30 项离线测试通过，未调整旧账、R8 里程或通行权限。恢复入口为上述分项说明和 `node tools/historical.mjs`。

在 [b9c51ae](https://github.com/rrfdth2-sys/WindStars/commit/b9c51ae44afc4fb4708c8ea5f612c0719ec76bfd) 后补充[单页工程证据总览](checks/m02/cloud-rail-cartography-20261224/evidence.svg)。主平面、井口与车场局部、断点放大逐点复核。原图登记、封闭工程、原井实测和独立空载召车分开标示，0–5.8 m 无虚构接线。新增 2 项离线校验，累计 32 项通过。独立阅读版导出器把该页放在 12 张原图之前，13 页文本和像素保持一致。复验见[测绘目录](checks/m02/cloud-rail-cartography-20261224/README.md)。没有新运行、地图挂载或新增里程。

### M02 给 P0 的只读分区样本 · 2026-12-24

只需 [p0-rail-probes.json](checks/m02/cloud-rail-cartography-20261224/data/p0-rail-probes.json) 作离线参数输入，无开关、无导入、无运行时改动。沿用 [R8 ON 测绘 071ea3a](https://github.com/rrfdth2-sys/WindStars/commit/071ea3a09202d287bf5649ebb00ffb9726763a29) 的 122 节点、104 边。按 [P0 第 2 阶段](https://github.com/rrfdth2-sys/WindStars/tree/8b019b5389eec305bc73e06275aa16210ddd1596/checks/p0-local-20261224/02-surface) 的 48 m 视觉键查候选格。前后各 24 m 或至本边端点即止。24 m 为本表采样距离，独立于 P0 第 8 阶段的物理格。坐标键按 XYZ，地表实例原键顺序为 X/Z/Y。格界不替代资产实际包围体。相机、首实例距离、包围球、原 LOD、视锥和各绘制通道均由宿主判断。保留原 10/16 m 植被空闲策略。

11 行覆盖西谷 R11 封闭观察点、溪风坡段 C04、联络曲线 I02、潮汐下引线 B02、银岭站场 P02 及原井。升井按原 m02-shaft-host 的低停 L−2、移动 L−1、高停 L0，取 g.center。折光大矿厅只列原 prism 标记，接轨 HOLD。速度为试验参数，按符号分向，next 只列未来 3 秒匀速越界的键与秒数。I02 桩 116 m 取 1 m/s 时无候选，3.1 m/s 时约 1.561、1.822 秒依次进两格。无行车授权。Forge 1,040.450733 m 封闭，Y 整线排除，0–5.8 m NO-GO 和 s=5.44 m 挡架不动。

PASS 在测绘目录执行 `node tools/p0-rail-probes.mjs --check`。追加只读恢复根路径可核对 R8 原构造器、井轴和原景观/Forge 源散列。11 行最大坐标误差 0.502 mm，9 次越界桩号最大误差 2.376 mm 以内，7 个拒绝用例通过。R8 与 P0 分属不同构建。实际加载、绘制、帧率、Web 和 Android 均 NOT RUN。移除表和复算脚本即回退。等待根协调后再做运行试验。
