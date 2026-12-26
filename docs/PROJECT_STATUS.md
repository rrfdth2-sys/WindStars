# WindStars · 项目进度总账

## 2026-12-26 · 18:30 P0-68 同次规划网格键复用（HOLD/OFF）

- [0024035](https://github.com/rrfdth2-sys/WindStars/commit/0024035625864911d957d79ec567e05f07f0c7de) [最终报告](https://github.com/rrfdth2-sys/WindStars/blob/0024035625864911d957d79ec567e05f07f0c7de/checks/p0-local-20261224/68-r8/README.zh-CN.md) blob44a91e155abc1a666748c02fdc8308a32a1207f2，三阶段63项回读。单文件 cell-keys.patch 同一次规划复用已核验序列、六端点相同、32768键留存上限，失败/超额原逻辑，不跨时刻缓存。Reverse 848源/100Web逐字节原65。
- 三轮ABBA 5904步统计5184。草原整步P50 27.048→25.196ms三轮均降、P99 73.656→86.015；Q P95 64.978→72.773（2/3退化），步行六步P95 207.195→274.037（3/3退化），地下整步P50 20.292→20.509。故保持65、不合68。实际270步-1,503,645重复键，独立分项planFrame重算P50 4.694→2.815、摊每步2.019→1.269ms（−0.750），GC40→34、分配估算2532.03→2212.24MiB，非硬件FPS，尾延迟不闭合。
- 32边界、6真实场景配对、动态跨格及超额/未知形状/半径/道岔侵入原全量回退同；高档生产入口15帧90步对原65，活动/查询/动作/draw/tri同，8合成旧键同，未测真机。真实车辆和道岔已运动学路径、18真实动态物体27m外已有休眠，鱼群0.024ms不值得大改；原65求解11.835、交通6.340、外层5.880ms/步，固定60Hz欠步串行且单帧累计0.1s上限。
- 按18:08最新用户要求下一阶段P0-70尝试有可验证较大收益的分级游戏物理/可独立工作后台并行，真实世界时钟、操控、玩家接触、轨道联锁与画质不损，不能通过掉步或时间膨胀伪造提升。另69严格67合流继续。G/B25/正式地图/原档/签发/Android/main/develop/PR1–6/双挡架冻结，新轨0m，无APK，Android NOT RUN。

## 2026-12-26 · 18:28 P0-67 银岭客车开门局部物理保护（独立云端通过，发布 HOLD）

- [fd96766](https://github.com/rrfdth2-sys/WindStars/commit/fd96766c2486beccd369215e2cca68d988a8f69f) [原生ABBA、严格证明、复验](https://github.com/rrfdth2-sys/WindStars/blob/fd96766c2486beccd369215e2cca68d988a8f69f/checks/p0-local-20261224/67-r8/README.zh-CN.md) blob28f1b15c2d82729633ae4de52bc10d5fcc0c0e07，16/16文件回读。65原同站乘降4次各2444步，开门活动Forge7784→106；出站坡道2184–2280步1164、2281回106。开门首步507.60→32.55ms、其后模拟均27.57→15.39ms（−44.18%）、Rapier16.67→6.68ms、树重建1078→80；按钮回调增加15.57ms、开门前28.34→28.93ms。查询接口29552→61712，并非删必要查询。实际显示/硬件FPS未测。
- 乘降、落座干扰、起身40步漂移0.000008m、占板拒收、收板、离站和安全读回，原8旧键未变；开门步行562步零失地、8992接触无负距，最小约11.5mm；原坡道21步非接地、1步攀爬保留。原测负例未知身份/占区/错位/异常移动/封门新增门槛均原全量7784，矿车原1388步106不变。严格证明读取失败/道岔缺失两例重试全量，严格版独立2444步开门106、80重建、16.11ms/步与B1状态、事件、接触和查询同；非全部ABBA在严格层重跑。
- 推荐严格可逆单件24545B SHA256 bb78742aa9aa0ce8288de63d4ec8e1f19a8e977f411d57f71f2da787bc70cc8f，由proof.mjs --patch生成，四源项、原正反应用/TypeScript/30存档检查通过，默认OFF。原轮组与门板已有路径动画；开门保车厢地板八角、14内件+1踏板，17件各有独有内部点，新增刚体0，不能删除必要物理。另显示试验少691整树刷新及4665接口调用但17.93→18.83ms，HOLD/OFF。保持路径动画、接触代理与原联锁。
- 新R8-69只将严格67加入65独立私有候选，保62+63、66/64/60/旧warm/view OFF；生产入口短乘降验证和可逆构建后再真实Windows GPU/物理测试。68区域规划独立。不动G/B25/正式地图/原档/签发/Android/main/develop/PR1–6及0–5.8m NO-GO双挡架，新轨0m，无APK。

## 2026-12-26 · 18:06 P0-66 停靠冗余线路扫描（HOLD/OFF）

- [eb18252](https://github.com/rrfdth2-sys/WindStars/commit/eb18252fabf4cb65660e7e7a2318624511b30b24) [完整复验](https://github.com/rrfdth2-sys/WindStars/blob/eb18252fabf4cb65660e7e7a2318624511b30b24/checks/p0-local-20261224/66-r8/README.zh-CN.md) blob081905982a14b5ab7b6ee37fc10427aa4221e89c，三阶段56项回读。两文件隔离补丁 parked-desk.patch，双车停稳、无调度、无登乘且联锁完整时七区保守关授权，消除304/步净空查询（363→59）；实际请求/运动/复位/故障/公开读取走原全量判定，不缓存净空。OFF仍有39B包装差，reverse重建100Web逐字节原65、70固定资源同。
- 原生三轮ABBA24进程5904步，统计5184步。草原全段每步P50 23.854→23.289ms（仅1/3轮下降），交通5.305→3.504；地下20.084→18.384（3/3），P95 33.977→30.764，交通6.254→3.914；草原站定前两轮P95 27.101→34.619、34.028→37.157，飞行P99 94.084→149.675、六步P95 274.468→310.798，原生收益不稳，维持65。每侧2592步均少304查询，共787968，轨迹与关键状态同、无全量回退。真实软件高档入口15帧对65原记录每帧少1824查询、静2267→443，draw/tri、动作、活动量及计数一致。
- 道岔137步、侵入请求280次扫描并拒绝、公开读取304、故障改变半径立即7784全量且304查询、急停766步735步归零与8合成旧键、OFF300步回原均通过。未测Windows/Radeon/二次Q，未发包，保持HOLD/OFF。
- 后续明确实测定位：原65 270步164复用/106重算，外层保护P50 4.369，重算close 6.067，planFrame 4.242ms/P95 7.037；add验证/collect同范围重复键生成4558对序列逐项相同，两遍各1503645键，第二遍约173ms（摊0.64ms/步，未证实节省）。P0-68仅以65为基准优化同次规划重复生成，保原覆盖/顺序及故障守卫，不引66；P0-67继续客车开门全量保护。原G/B25/正式地图/原档/签发/Android/main/develop/PR1–6不变，双挡架保留，新轨0m，无APK。

## 2026-12-26 · 17:52 R8-65 组合候选 RX7700S 实证（发布 HOLD）

- [aa993e4](https://github.com/rrfdth2-sys/WindStars/commit/aa993e42a199af8f166b53e705e952569158e7f9) [原始验收报告](https://github.com/rrfdth2-sys/WindStars/blob/aa993e42a199af8f166b53e705e952569158e7f9/checks/p0-local-20261224/65-r8-rx7700s-20261226/README.zh-CN.md) blob10811c5479e6766d7de183d921f5c7bc6c092314，26项回读。实台RX7700S D3D11 Edge159 1280×720 DPR1，12会话串行；Q1稳态8会话16段1151帧6834步。62→65草原静6.240→6.225、走5.773→5.781、地下静9.148→8.973、走8.262→7.473 FPS。地下走P95 166.8→200.2ms、最大216.9→467.1ms；四场景反序后增减符号翻转，末轮主机忙碌率15.4→22.4%，长帧无对应同长提交，不能单独归因；不删异常。
- 65草原行走模拟95.12ms，其中Rapier38.08、读数25.46、提交66.25；地下行走模拟96.41，Rapier41.30、读数28.71、提交10.67，每步16.14ms。稳态Forge活动106、无全量，原受控数量未变（受控7784、刚体1414、扫描232/步、复用1182）。此为66针对剩余模拟定位的实际依据，64继续OFF。
- 实台真KHR首转四角28程序全部首读前完成，第三点提交3971→163.9ms、后续rAF4121→367ms；冷圈最大4121→517.4ms、若含首动前序767.4ms；游戏就绪38.346→34.444s，页面至冷完55.908→47.987s，就绪到冷完仍减4.019s，热圈9.615→7.773s、最大267.1→216.8ms，但12移动帧提交仅783.3→775.3ms，单对不外推。原133program及266shader日志保留，54轮询26次未完成、终态全28就绪。首次立即抢转、严格反射及可见桌面呈现未测。
- Q2首次第三帧提交677.6→104.4ms、随后间隔967.7→383.8ms、程序净增3→1；步行回位再Q净增0/0，随后300.3→367.0ms。两版70帧420步对齐状态、draw及tris相同，首三帧活动106/1181/2119，位移2.834m、回位偏差水平0.165m/高度−0.040m，单对不能判断因果。两包及展开Web前后校验完整；65清单d310977ee054925ca7608f2a5bbb91c2ad0ceac30c3ae60be991dc331221b406、回执7a82596750fbfcd1097ce47e5fc1360a995f8acae014651946865c554efd787e。保私有65与原62回退，发布不放行。
- 当前唯一云端P0-66已收到实际95–96ms模拟与读数数据，继续固定步剩余冗余计算；Windows已释放，待有效候选再单序测试。原G/B25/正式地图/原档/签发/Android/main/develop/PR1–6不变，NO-GO双挡架保留、新轨0m，无APK，Android NOT RUN。

## 2026-12-26 · 17:32 R8-64 RX7700S 真实硬件短测（HOLD/OFF）

- [056b5c14](https://github.com/rrfdth2-sys/WindStars/commit/056b5c14d322e31764092a3be83a5c6e33072fab) [实测原始报告](https://github.com/rrfdth2-sys/WindStars/blob/056b5c14d322e31764092a3be83a5c6e33072fab/checks/p0-local-20261224/64-r8-rx7700s-20261226/README.zh-CN.md) blob f106ba0558eb1bb879d7dbb542c67772b9a984b1。实际 ASUS Ryzen7 7735H、RX7700S/D3D11、Edge159、1280×720 Q1/Q2 同环境各ABBA，共8会话1352窗口帧。Q1站5.83→5.89 FPS、P95 216.9→200.3ms、最大700.7→867.5；轻转4.67→5.18、P95 450.5→367.1、最大751.1→834.2。Q2站5.71→5.69、P95 250.3→217.0、最大483.8→1034.4；首次转离2.30→2.12、P95 800.9→1084.4、最大5889.5→6022.9；回看站6.02→6.20、P95 200.3→200.3、最大200.4→267.0。
- Q2站draw 4663.4→3642.5，平均提交69.38→66.46ms，模拟91.58→88.98ms；两对FPS方向相反。后移一帧核算5.84→6.08，首帧边界可能含前序等待，结论仍不稳定。转离负对照draw/tri完全相同、帧率差+13.73%说明负载波动；输入对齐第3步起draw差≈0，两边同帧新增22程序且>5秒长提交，link API时间<1ms不能推出GPU完成。新增两个程序在启动已出现。Q1 36输入点两对平均-1022.00/-1022.08 draw，提交86.18→78.97/84.77→81.11ms；无法将全部收益归于合批。
- 两包和Web/回执/启动器准确核验：64 build/清单21ca3067338376477ff5ee986e548487e6e620011e3cdf1595ff860c894b91a2，3f8180af1f4f59982200e805f96a50e0cd34f16744e336b864b5b8a9e2a473c6 为Web回执摘要。14项回读，无地下/Android/独立GPU时间/移动升降可视验证，不修改物理或冻结基线。64独立 HOLD/OFF、不混65。
- 下一任务单一Windows真实62/65组合稳态、冷暖、Q2首Q/重复Q；云端P0-66只定位实际65固定步剩余CPU并尝试一处高收益改动。原G/B25/正式地图/双挡架保持，新轨0m，无APK，真机Android NOT RUN。

## 2026-12-26 · 17:19 R8-65 完整世界受控合流私有 Web（发布 HOLD）

- [3196df1](https://github.com/rrfdth2-sys/WindStars/commit/3196df181c9a7b7fb4c4e5f3a46300c5d47aafe6) [真实组合报告](https://github.com/rrfdth2-sys/WindStars/blob/3196df181c9a7b7fb4c4e5f3a46300c5d47aafe6/checks/p0-local-20261224/65-r8/README.zh-CN.md) blob 4379fc0556e8e54e2033e387ec558dc682870204。62+63 仅 8941B 净增量，848源项，原 62 846项不变、1改1增；实际四组构建双开100 Web 28055334B，单62/单63/双OFF分别逐字节原62/61-R/61；70固定资源原样。原 WARM59 变量名只指新 KHR 模块，无旧预热，60/64未纳入。KHR缺失不启用。
- 云端软件强制支持扩展固定四角：第三点CPU提交3406.6→229.4ms，冷圈最大3566.5→516.6ms，28程序全在首次读前完成，原133程序/266shader日志，无失败；热圈最大22665.8→35415.3ms，单次共享机器有并行负载，未证实整体验收。主/阴影像素0差，反射36/1638400最大1级差，旧重复12/491520，严格HOLD。真实无KHR诊断守原路径0提前队列、131程序/262shader日志。
- 原控制器两版各3309步同轨迹，原紧停735步0速度；Q2.831909m，无全量，乘降8旧键未改，开门106→7784仍HOLD。实际高档短走/飞/Q330步，未全量。随包真实Q2首次及步行返回再Q各2.834m，前3帧活动106/1181/2119、首Q第3帧3新程序、重复0；软件无KHR、位置差0.165m/高度−0.040m，未能归因。Q2和首转复验工具待同机RX7700S。
- 私有 ZIP 129项/17,810,113B，SHA256 9ec1893e20b83854b99eeed93ae65566f47597948afc0b1b3c88558c74a3a637，100 Web SHA 7a82596750fbfcd1097ce47e5fc1360a995f8acae014651946865c554efd787e，独立重建/文件库回读/启动清单一致。已发本人，保留62可回退。待当前64真机短测完毕顺序单机62/65，真实FPS/热冷转/首Q与重复Q。未动原G、B25、正式地图、原档、Android/签发/main/develop/PR1–6，双挡架保留，新轨0m，无APK，Android NOT RUN。

## 2026-12-26 · 17:13 P0-64 支架逐视锥批绘独立候选（北京时间，晋升 HOLD）

- [9a4745e](https://github.com/rrfdth2-sys/WindStars/commit/9a4745ef343bd4079bf71cbd74f24725e3195b7f) [实际对照](https://github.com/rrfdth2-sys/WindStars/blob/9a4745ef343bd4079bf71cbd74f24725e3195b7f/checks/p0-local-20261224/64-r8/README.zh-CN.md)，报告 blob ad44114e3984b4890228e6c7fa1ed527114f4fe0。62 上仅 7459B 可逆渲染补丁，520 原构件、9 独占材质，主/镜分别视锥选择并读取真实世界矩阵，保留活动平台及原状态、材质和物理。开关 OFF 后原 62 全 99 Web 逐字节匹配。
- 同机位软件 Q1 draw 4495→3473（−22.74%），Q2 4687→3665（−21.80%）；转离目标差为 0，面数不变。17 机位最终画面及阴影完全一致；反射 30/2457600 像素最大 1 级差，全在目标投影外，原 A/A 38、B/B 25。连续真实软件入口 30 对帧全部 −1022 draw，19 状态字段一致，位置差 0，Q 2.832m、飞 6.122m/升 5.560m。Q1 12 对定帧 CPU 74.756→70.357ms（8 对更快），提交墙钟 80.30→79.55ms；Q2 站定单轮最近秩提交 P50 69.6→103.2ms、新增 2 程序，真实 GPU FPS 尚未测，晋升及合流 HOLD。
- 私有可逆 Web 候选 122 项/17,792,300B，SHA256 d1c225f2dc20351428c3b88edf98f157bbdd995eb7206a00de788db476841f8f；99 Web 清单 3f8180af1f4f59982200e805f96a50e0cd34f16744e336b864b5b8a9e2a473c6。包与数值已核。62+63 合流 R8-65 不含 64；先用 Windows RX7700S 单机短对照 62/64，确认 Q2 退化与实际 FPS 再决定合流。未改物理、正式地图、原档、G/B25/Android/签发、双挡架，新轨 0m，无 APK。Android NOT RUN。

## 2026-12-26 · 16:38 P0-63 RX7700S 首次转镜真实 GPU 验证（北京时间）

- [ba15c41](https://github.com/rrfdth2-sys/WindStars/commit/ba15c41a8d888064f1c64823c00de80797bb844a) [实测报告](https://github.com/rrfdth2-sys/WindStars/blob/ba15c41a8d888064f1c64823c00de80797bb844a/checks/p0-local-20261224/63-r8-61r-rx7700s-20261226/README.zh-CN.md) blob `c5a77f155ef22e5649ca3db7f72a1417bb63ec96` 实读，21文件回读。原生Edge159 D3D11 RX7700S KHR_parallel_shader_compile真实可用；无实验强开，Q1 1280×720，独立新会话61→61-R→回退61，均Check-First-Turn.cmd。候选未含62。
- 游戏就绪35.181→35.1665→34.6545s，第三点提交4150.1→169.1→4177.5ms，冷圈最大间隔4271.0→350.3→4337.9ms，页面至冷圈结束56.682→48.854→53.329s。首动至主画面响应1706.4→424.1→946.3ms；就绪到真实拖动时刻有差，不能保证任何时刻都更快。热圈最大267.0→400.2→283.7ms，热圈均值193.20→198.12→194.11ms，仍卡顿，不晋升。
- 4角+65/+130/+195/-65分别2/6/18/2程序全部提前就绪，移动帧新链接28→0→28，首次真实程序日志6222.3→45.0→6237.5ms，三版最终133程序/266shader日志/原状态和uniform查询皆保留，无错误。14材质、12批7帧，单批最长10.4ms、批CPU合68.8ms，54次查询总0.1ms。独立GPU反序第三点4027.3→129.6ms；Q2第三点提交4073.0→197.2ms（独立口径）。真机未复核三缓冲逐像素或可见屏幕/Android，云端反射严格HOLD保留。
- 两包测试前后校验通过，原61回退真实跑通；保护基线、存档、正式地图、main/develop/PR、原G/B25/签发、NO-GO双挡架均未改，新轨0m，无APK。用户已收到真机冷转实证。下一R8-65受控合流62物理+63异步，小候选中明确默认/设备不支持回退，64独立继续地表剩余绘制。

## 2026-12-26 · 16:17 R8-62 RX7700S 真机同轮 ABBA（北京时间）

- [055bcc0](https://github.com/rrfdth2-sys/WindStars/commit/055bcc0744ae6dc21d107e67befa7ea87001453c) [原始报告](https://github.com/rrfdth2-sys/WindStars/blob/055bcc0744ae6dc21d107e67befa7ea87001453c/checks/p0-local-20261224/62-r8-rx7700s-20261226/README.zh-CN.md) blob `8d9f754601867641310a93623bc5561027d533cf` 实读；2提交16文件回读。同台7735H/RX7700S、Edge159无头WebGL2 ANGLE D3D11，1280×720 DPR1 1×，Q1同天气和时钟、ABBA 16窗1076帧6435步，当轮旧61对照而非混历史数。
- Q1 FPS 61→62：草原静5.32→6.19(+16.5%)、走5.11→5.48(+7.3%)、地下静7.40→8.76(+18.5%)、走7.29→8.63(+18.5%)；P95分别233.6→200.1、250.2→250.3、183.5→150.1、183.4→150.2ms。草原走首对P95 250.2→283.7，最慢383.8→433.7ms，仍卡顿/HOLD。Q2单次静止草原4.85→5.57、地下6.69→8.26；原入口首次Q间隔901ms、提交648.6ms、程序110→113。
- 草原/地下静止模拟109.03→85.69 /112.49→92.30ms，Rapier43.03→38.03 /45.47→41.15，渲染提交68.34→65.93 /10.72→10.57ms；草原draw4469不变、三角约558.7万。相同六步帧地下模拟112.61→93.25及走111.81→91.69。每步完整位姿1414→232；16窗活动106、无全量，真实旧八合成键保持。外层独立时长未暴露 NOT RUN；非显示器呈现/Android/客车门/未知编辑。两版文件完整验真；冻结范围/NO-GO双挡架未动，新轨0m，无APK。下一阶段单机61-R首转对照及非地形剩余绘制，不复跑旧全套。

## 2026-12-26 · 16:14 P0-63 首次转镜异步程序准备（北京时间）

- [28d64a9](https://github.com/rrfdth2-sys/WindStars/commit/28d64a9ec9acc41109662c53c182246453dd0d27) [README](https://github.com/rrfdth2-sys/WindStars/blob/28d64a9ec9acc41109662c53c182246453dd0d27/checks/p0-local-20261224/61-r8-first-turn/README.zh-CN.md) blob `ca1aa9f2bee887e39413e47d4f0967aef812c103` 实读，39文件回读。基于原61独立 Readiness.patch，默认OFF、私有R8-61-R显式开启（未合62）。Q1 Chromium158 ANGLE SwiftShader实验并行路径，四个角度28个程序首次读取前均确认就绪，保留真实编译/链接错误检查。
- 61→61-R首次可交互28.31→29.21s，第三点提交2322.4→196.2ms，冷圈最大间隔2499.9→600.0ms，页面启动至冷圈结束37.88→34.87s；热圈仍有约10.1s软件渲染停顿。默认后端KHR缺失时提前提交/轮询0且原26程序/52着色器日志保留，未宣布所有设备支持。
- 十组固定机位/准备期间主RGBA 0/9216000 和阴影0/10485760 差异；反射34/1638400、最大1级（未启用重复对照10/491520、1级）。严格三缓冲字节检查HOLD，非降低画质，未测Q2/Android/GPU。未晋升。
- 私有同机复测ZIP WindStars-R8-61-R-Web.zip 126项17802781B SHA256 42fd76cc8e526bfb884e56abdaf7fa373b0d6cb810df9df8d2babcbbf0079f29，99 Web build e80cf126f4fd41af935e9f488ead40f6c829f030dd77b74e895079ce259c251c；[package-proof](https://github.com/rrfdth2-sys/WindStars/blob/28d64a9ec9acc41109662c53c182246453dd0d27/checks/p0-local-20261224/61-r8-first-turn/package-proof.json) blobcc96ffa0057fc383ee796784e031161ffb356795。个人Library文件已核；待62同机任务结束后同一机器顺序复测61-R，不与62混比。原G/B25/正式地图存档/Android/签发/保护分支/NO-GO双挡架均不变，新轨0m、无APK。

## 2026-12-26 · 15:56 R8-62 停靠轨道重复位姿读取优化（北京时间）

- [83700d9](https://github.com/rrfdth2-sys/WindStars/commit/83700d9f3a1af627b199c41f20d4fcd76aae22c1) [README](https://github.com/rrfdth2-sys/WindStars/blob/83700d9f3a1af627b199c41f20d4fcd76aae22c1/checks/p0-local-20261224/62-r8/README.zh-CN.md) blob `61087167fd2da5d58c9593407e597ab6fc516b7b` 实读，31文件已回读；独立 feature/p0-62-r8-s43-20261226，基于61，仅3文件6372B s43-62.patch，预热/60 OFF，新增 VITE_WS_PRIVATE_P0_S43_62=1。3组330/426/426件已证停靠运动学轨道复用，实时速度与3秒保护范围保留，运动首写撤销全部组缓存，未知编辑全量。
- 每步完整位姿读取1414→232。原6193远件同步屏蔽/恢复中位0.116/0.119ms单次筛查，不屏蔽 solver9.268→14.156ms，故不盲删旧休眠。原生ABBA4260步，草原及坡道每步模拟P50下降17.14%/21.52%，外层8.51→4.48及9.96→5.72ms；逐步轨迹/健康/动作/查询与全索引次数一致。首对P95草原35.07→40.60ms保留HOLD。
- 真实高档软件离线Web 4轮216帧1296步，模拟均值260.17→214.22ms、原生查询40.59→36.57ms，逐帧draw/tri/程序/碰撞/查询次数一致；Q2.834m、飞15.982m水平/12.073m升高且无全量；首对Q查询P95 49.4→61.8，不能代替设备FPS。东端双向各50步，426件同一步撤销复用，三次101m射线同；异常叶片编辑恢复7784、Q实墙前余0.723m不穿、制动第735步归零及8合成键同。客车开门、坡道两步离地仍HOLD。
- 847源SHA a65aaf3c1a03b7e15e2e14ac7092f2194235ae903b382141e3f19d849bbed931；99生产Web 28050861B SHA6f2223615d19f01edcb743856b0f5e839c0a575d4c82ff1b991b9e7346570707；OFF原61 98文件逐个字节同。私有完整独立ZIP 122项17790863B SHA b837bc82998d3ac4a5c96cd6e734cd5f7e5908ec993e3af5926d6105c7a0de16，已检查文件登记并交付用户，同机RX7700S复测进行。原G/B25/正式地图/Android/签发/main/develop/PR、0–5.8m双挡架均不动，新轨0m、无APK、Android未测。未晋升为流畅版。

## 2026-12-26 · 15:10 R8-61 真机同画质 GPU 测试（北京时间）

- [e31aa010](https://github.com/rrfdth2-sys/WindStars/commit/e31aa010d58233e21ed461803ca4614e9080f89e) [原始实测](https://github.com/rrfdth2-sys/WindStars/blob/e31aa010d58233e21ed461803ca4614e9080f89e/checks/p0-local-20261224/61-r8-rx7700s-20261226/README.zh-CN.md) blob `3c465f3c0da71fa72775348f69634816df3604d8` 实读，三次提交10文件回读。Windows Ryzen7 7735H/RX7700S、Edge159无头WebGL2 ANGLE D3D11、1280×720 DPR1 1×同天气时钟、关闭自适应/晃动/模糊；14窗口684 rAF、4103固定步、264独立GPU区间，各一轮非屏幕呈现/Android/EXE。
- Q1 57.1→61 FPS：草原静止5.48→5.38、首转3.30→1.40（完整时间1.31）、预热转4.67→4.71、短走4.99→4.90；地下静止7.76→7.69、首转4.74→4.63、预热转6.31→6.00、短走6.75→7.45；Q突进3.38→4.66、飞行3.44→4.00，两者全量帧31/33及23/34→0/46及0/40，飞行水平距离不同25.08/30.28m，非严格动作轨迹等长。Q2地表静5.19、地下静7.37、首转1.91、预热3.71。地表静draw中位减640但平均提交仅约1ms改善；两处静止仍每帧6步、模拟109.0/106.6ms、Rapier43.3/43.1ms。
- 同12角独立探针第三角 57.1→61 首圈CPU提交4796.9→4253.6ms、下一rAF 5021.8→4854.8、draw12837→5009、首传buffer12316→983、仍18新程序，getProgramInfoLog4048.6ms；61二圈97.5ms。临时关闭检查仍4219.1ms，ACTIVE_UNIFORMS 18次累计4000.8ms，明确为首次同步程序就绪等待、不能分解为单独编译/链接/驱动。首圈28新程序，共6306ms日志等待；原检查恢复且生产包98文件原SHA不变。GPU计时含CPU供给等待不能相加。
- 真实客车开门停稳106→7784/总21793→21808，原dock55-owner回退保持、Rapier59.0→137.9ms，后续9快照全量；HOLD。旧八合成键同。未更改B25/G/正式地图、签发/Android、NO-GO双挡架、main/develop/PR，新轨0m，无APK。R8-61非流畅候选，高收益后续针对远区物理重复操作及真正异步程序准备。

## 2026-12-26 · 15:00 P0-60 非 Forge 静态区休眠（北京时间）

- [a056521](https://github.com/rrfdth2-sys/WindStars/commit/a056521da7190a31ea7d1eedea8d78b7b620e685) [验收](https://github.com/rrfdth2-sys/WindStars/blob/a056521da7190a31ea7d1eedea8d78b7b620e685/checks/p0-local-20261224/60-r8/README.zh-CN.md) blob `4aa1501cb07d0994557f9a48906921d2eaa10a73` 已实读。四提交19文件；独立分支 feature/p0-60-r8-static-20261226，8,346B四文件可逆补丁、开关 VITE_WS_PRIVATE_P0_STATIC_60=1，58.1叠加源码摘要 `261c1f459503b6d0f2c6de0b2bc728ffd596be69e01448fff96cbdc0b46b7f8d`。
- 出生世界21792：Forge7784、原求解区9580、区外独立2999、刚体附件1429。新增显式登记1133件395格，6m格、5cm外包、6m退出及1.5秒宽限；第24步求解启用7922→7110（-10.25%），Q40步11458→10855；远件同步求解后恢复原查询，未删除原几何。
- 原生6006步空档/Q/地下坡道/同车往返和重载最大位置差0m，407000次保护盒比较无相交；额外27步未知变形恢复全量，最终修正峰值并短程复验。原坡道599/600短离地、客车1379步dock55-owner全量不变。Q P95 37.677→42.309ms、坡道22.264→25.062ms，站定P50 20.585→19.503ms；整体性能 HOLD，非实际GPU，未默认推广至61。保留61为独立已交付候选，60仅对照可逆分支。B25、原G、正式地图/存档及0–5.8m NO-GO双挡架不改，新轨0m，无APK/Android实测。

## 2026-12-26 · 14:49 R8-61 区域渲染/物理联合完整试玩（北京时间）

- [0c3ab0e](https://github.com/rrfdth2-sys/WindStars/commit/0c3ab0e67c68deacfb36aff0034b7f17ab7cdd78) [README](https://github.com/rrfdth2-sys/WindStars/blob/0c3ab0e67c68deacfb36aff0034b7f17ab7cdd78/checks/p0-local-20261224/61-r8/README.zh-CN.md) blob `9ebbc7d8044ac1217a55f516b7ff11045a3bfa20` 实读，两提交20文件回读。完整 R8-57.1 + 58.1 + 59 主补丁，两个应用顺序、单独逆向同，847源SHA256 `7c966296ece92e10d10aa9848f03febe1f2df0dbaa57f54c7e8a9d9c3c777d21`，31开关含VITE_WS_PRIVATE_P0_FORGE_58和VITE_WS_PRIVATE_P0_TERRAIN59，暖预热OFF、不含60。生产Web 98项28,047,213B，70固定资源同，清单 `8f3adf48df6422f40712a63c67a6c534116b2094d343194d0ff261708391c78e`。
- 同包原生独立Q 99步位移2.831909m，36步7784→1181，40步4670非Forge求解休眠，12次索引更新；站外自然行走14.282928m后召车/紧停766步、活动106、八旧键不改；27步半径异常恢复全量7784，保原保护。软件Chromium真实高画质Web草原出生5324→4685draw，主相机Forge 328→14，实际Q 114步20次采样2.8334m、继而飞60步12.624m/升9.883m，零全量和求解绕过，飞后活动106。
- 61生产冻结1280×720Q1三机位，右转14647→4869、结构3372→2631、地下394→264draw；三主画面/阴影像素一致，水反射2像素差最大1级，496省略无样本/地下109有样本保留。真实Web非硬件FPS；客车开门全量保护、首次转镜慢仍HOLD。
- 独立私有 ZIP 121项17,788,888B SHA256 `8f8d080a34fe7556e3e644f89116e278ea5cd2f1bff10ceb8e8235e875a9e1f9` 回读一致，已向用户交付，独立R8-61资料目录。保持正式地图、原G/B25/main/develop/PR1–6、5.8m NO-GO双挡架，封闭Forge不新授权，新轨0m，无APK。RX7700S同机代表性新版本硬件实测已开始，额度39%，60非Forge继续，未混入此版。

## 2026-12-26 · 14:33 P0-59 区域绘制批次实现及40%重点模式（北京时间）

- [a696c134](https://github.com/rrfdth2-sys/WindStars/commit/a696c13482f9069cfb4bbad714652dc2635f2aa7)，[README](https://github.com/rrfdth2-sys/WindStars/blob/a696c13482f9069cfb4bbad714652dc2635f2aa7/checks/p0-local-20261224/59-r8-terrain/README.zh-CN.md) blob `2eff4e0dc9e2fa3d9e33a0a03957fed26c5c5a77`，[WARM](https://github.com/rrfdth2-sys/WindStars/blob/a696c13482f9069cfb4bbad714652dc2635f2aa7/checks/p0-local-20261224/59-r8-terrain/WARM.zh-CN.md) blob `0a4b0496f16d7468ce8c5e2b02b36942b809d505` 实读，三阶段19文件回读。原57.1同场景SwiftShader WebGL2 Q1同帧7机位：静止5160→4518(-12.44%)、右转14697→4892(-66.71%)、结构3385→2644(-21.89%)、左转1655→1360、岸边3833→3436、开口2126→1991、地下394→264(-32.99%) draw。右转固定回返结构主4857→111、反射4918→111；保原S43活动道岔和阴影163draw/519081三角面。
- 7主画面720p与7阴影1024²逐像素一致；5份水面反射15像素最大单通道1级差，不能说反射全字节一致。原1,108次省略批次均无深度通过样本，109次有样本全保留。沿用48m/438批次/52211实例；主/反射独立视锥，地表遮挡保64m最小视深、未知与洞口不裁、阴影不变。原56/57.1体积不变；额外内存数组9,841,504B，首次上传+1,743,904B，软件首次提交2144.4→2619.2ms未提速，复转99.4→74.5ms；硬件性能仍HOLD。
- 可逆主差分19306B SHA256 `ad10450d9d25bf86e4159594b98cff59d9b4ea4ac9729145eedfa306f4af1a83`，VITE_WS_PRIVATE_P0_TERRAIN59=1，独立选配warm 2739B SHA256 `f21a9bffe33ac21d274002768c4acc59f9e2a9e4508c7a065d76e7f0f106bcb0` 默认OFF。预热独立软件实验右转新增程序链接26→2，保全部日志读取/原报错路径，日志等待1876.1→469.7ms，但离线读回有数十秒额外等待、两进程哈希不同，不宣称真正冷转修复。
- 额度实查40%（61额外credits未动），用户规定转重点，已通知。当前仅P0-60非Forge静态休眠、P0-61综合58.1+59真实生产Web候选构建。暖预热选配不当默认；综合后使用用户 RX7700S同画质单机顺序复测。正式图、资源、存档、G/B25/main/develop/PR1–6/Android签发不改；5.8m NO-GO双挡架保留、新轨0m、未出APK。

## 2026-12-26 · 14:31 P0-58.1 正常动作区域碰撞预热修复（北京时间）

- [50eec44](https://github.com/rrfdth2-sys/WindStars/commit/50eec4443fdb20dc5e750f44ab891354a488a820) [README](https://github.com/rrfdth2-sys/WindStars/blob/50eec4443fdb20dc5e750f44ab891354a488a820/checks/p0-local-20261224/58-r8/README.zh-CN.md) blob `5f6a2cd78c822d15e9bea80d80e0fdb89699e507` 已实读。私有57.1叠加4文件、可逆8757B player58.1.patch，开关VITE_WS_PRIVATE_P0_FORGE_58=1，源码SHA256 `bc7a57f7d739273a75e8987e0f77e56352bf1e166947f25d6e364172efaad3c8`，无需重复套用两文件版。
- 正常飞行第45步Forge7784→106，Q第36步7784→1181，99步查询重建72→12，两次飞行及恢复2227→47，Q第40步非Forge solver选中328、4670远区继续休眠。完整预测盒不裁短，仅枚举登记非空格，8192与4096格上限保留。523盒/4096坐标、安全61负例、15正常回归；原生99步Q、7289步完整探索每步最大差0m，地表、地下、游泳、遇墙、矿车遇阻和紧停回放通过，原坡少量离地/误攀留档。
- 58.1 短Q串行P50步进32.27→25.14ms，求解24.11→13.86ms，完整模拟39.39→32.94ms但P95 55.24→67.21ms（尖峰HOLD）。客车开门第3667步仍独立全回退保护，未借矿车证书。仅原生，设备帧率与生产Web NOT RUN，不宣称真机改善。
- 用户14:21要求立即实装区域碰撞/渲染。P0-60接续非Forge静态重复细分和远区休眠，P0-59同期实现区域绘制优化；待两者可逆成果，受控合并同源生产包再真机对照。原G/B25/正式地图/Android/主干/PR1–6保持，双挡架保留、新轨0m、未出APK。

## 2026-12-26 · 14:26 RX 7700S 冷转镜和高画质实测收口（北京时间）

- [80c3859](https://github.com/rrfdth2-sys/WindStars/blob/80c3859943f4cb6718c011e088c966b19fa95d28/checks/p0-local-20261224/57.1-rx7700s-extra-20261226/README.zh-CN.md) blob `498f3aef681806e347e628e4210e61fa6f8f2286` 实读。三版首圈同角度18次 getProgramInfoLog 同步等待分别4575.8/4431.0/4369.5ms；二圈0次，57.1提交4796.9→147.1ms、绘制12837→12821/约463万面，GC9.55→0.79ms。独立GPU查询480有效区间（可能含CPU供给等待，不等于GPU纯工作时间，与CPU耗时不可相加），未强制finish。首次长帧另有12316次首传缓冲、29首传纹理、18新建/首用程序，不能只归因为shader编译。
- 高Q2 720p 1×单独8窗441间隔：地表静止5.49、首次转镜1.72、预热4.86、走5.39；地下静止8.46、首次转镜4.98、预热6.39、走7.42 FPS，单轮波动不证明高档优于中档。54有效窗3403帧间隔、480独立GPU区间（含额外首转跟踪）全部保留，报告及54图/原日志在本机，私有HTML已送用户。硬件整体HOLD，正式地图、资源、个人数据、AI应用、原G/B25/main/develop/PR1–6未改；Android未测。后续不重复本轮旧基线，优先实装区域渲染、物理分区和正常动作回退小补丁，再同源实测。

## 2026-12-26 · 14:20 RX 7700S 同源 P0-55/56/57.1 实测（北京时间）

- [55/56 35a9127](https://github.com/rrfdth2-sys/WindStars/blob/35a9127fc49d20e12a3ec0131fdf68fa113df111/checks/p0-local-20261224/56-r8-rx7700s-20261226/README.zh-CN.md) blob `2bcd0c5e2852028a4acfb4d073681fe328328ec1`， [57.1 8c25f74](https://github.com/rrfdth2-sys/WindStars/blob/8c25f749a6f036080ca6e9e70b6bd4a54c6aeebc/checks/p0-local-20261224/57.1-r8-rx7700s-20261226/README.zh-CN.md) blob `1c8e3cd08c5f2a3504e7fedbefb12e2dc2780b24`，实读。真实 Windows RX 7700S / Ryzen7 7735H / Edge159 ANGLE D3D11，1280×720固定1×Q1，同合成档规则/天气/时钟，各独立顺序无头上下文。测 rAF 及 CPU 提交，不是显示器呈现、GPU完成时间、EXE或Android。55/56 28窗1850间隔，57.1 18窗1112间隔。
- 55→56轨道同车召回576步（前96帧）：重建572→255，FPS4.80→5.84，模拟187.6→151.7ms；全程16.886921m，636步632→315重建、4.87→5.83FPS。地下静止56三轮7.39/7.58/8.35，55 7.60；走6.74→7.14。地表静止5.60→4.85、预热转4.29→4.45、走4.99→4.56。静止及召车等所有上述55/56窗口Forge活动106；常规场景未证明稳态提升。
- 57.1 地表静止5.48、冷转3.30（含尾帧全时长约2.34）、预热4.67、走4.99 FPS；地下静止7.76、冷转4.74、预热6.31、走6.75。地表静止5108 draw/5938841三角面，提交68.1ms、模拟103.3ms、Rapier41.1ms；地下164 draw/838880面，提交11.3ms、模拟107.3ms、Rapier43.3ms。活动106不代表非Forge物理已优化。
- 57.1 真机 Q 3.38FPS、飞行3.44FPS，正常动作触发 out-of-domain-or-motion 106→7784；客车停稳/开门9.77→5.31FPS，Rapier40.8→151.0ms、draw432相同、模拟82.2→166.8ms，空车收板仍全量；矿车开合活动106。硬件性能HOLD。
- 本机阶段预报的附加诊断：57.1同角度首次提交4796.9ms，18次 getProgramInfoLog 调用累计4369.5ms，主线程GC 9.55ms；再次同视角提交147.1ms。预报待独立诊断回执确认，不能断言全部是 shader 编译。P0-59同画质绘制提交/冷转镜诊断与P0-58正常动作物理回退并行，均独立小补丁。当前真机验证仍运行，合规源、原地图/存档、双挡架不变，新轨0m，无Android/APK。

## 2026-12-26 · 13:45 M03 双景步行往返（旧 R20 独立候选）

- [a96eea1](https://github.com/rrfdth2-sys/WindStars/commit/a96eea173bd7b4f1c1b8c0aa82c1ddb835e68b44)，[阶段报告](https://github.com/rrfdth2-sys/WindStars/blob/a96eea173bd7b4f1c1b8c0aa82c1ddb835e68b44/checks/m03-moon-walk/RESULT.md) blob `b1f2b29a2ee7c2f476429209d4efd6a38285639a`，[M02交接](https://github.com/rrfdth2-sys/WindStars/blob/a96eea173bd7b4f1c1b8c0aa82c1ddb835e68b44/checks/m03-moon-walk/M02.md) blob `86b2f55edea40372ffe0656fbb25ce2393a82cea` 实读，54文件回读一致。原银月南麓车站→银月林径牌→绕旧楼阁→镜月北岸月弦架→返回同车。三车原生219.081m / 4204步全程接地，景观ON/OFF轨迹字节同；R20统一网页真实触控累计283.172m（含触控反复修正，非路线长度），1580步行采样帧均接地，459触摸指针，回同车同座，原有星光013/014收集，七旧键同。
- 林径牌2draw/242面、月弦架2draw/568面，0物理/0点光新增。原211.132m遗漏旧楼阁撤回，北绕修正版保留。旧 R20 最低画质SwiftShader，非硬件帧率或R8-57.1整合验收。原严格跨宿主最大3.261mm、林径牌观察余量两帧0.927347/0.990681m、楼阁遮镜、车侧扫掠约0.45m与S12原坡接地五步异常继续HOLD，保留原生与Web中断证据；S12 Web 只到原坡头未完成。综合R8暂未合入。
- 云共享盘紧张，停止本阶段重复渲染、不新派M03，保留小型迁移补丁18,215字节（R20原图OFF 93文件逐字节一致）。正式图/原G/B25/Android/main/develop/PR1–6不改，挡架保留、新轨0m、不发APK。待P0性能、可玩综合版优先验证后再推进。

## 2026-12-26 · 13:41 R8-57.1 完整世界独立综合试玩（北京时间）

- [c7732ae](https://github.com/rrfdth2-sys/WindStars/commit/c7732ae0147cc84b1a3a935c0deabf012fc68991)：[验收](https://github.com/rrfdth2-sys/WindStars/blob/c7732ae0147cc84b1a3a935c0deabf012fc68991/checks/r8-unified-20261226/README.zh-CN.md) blob `8191d00b6353634b3c648fc6b1180b1d8c3d7f4a`，[PC交接](https://github.com/rrfdth2-sys/WindStars/blob/c7732ae0147cc84b1a3a935c0deabf012fc68991/checks/r8-unified-20261226/PC-HANDOFF.zh-CN.md) blob `41e87b42d06596043a379ce9e763701f67aa75e6`，实读。合流 P0-56 / M02-48 / C03 joint / M02-49 焦点；原70固定资源及世界来源一致，单一生产97文件，SHA256 `115666963551236a7ffcf549cc7da03f54802e892ca47fbf45fcd213817fca9a`。空档、站外V2、3服务5车2升降机2挡架、7,784 Forge 碰撞体，初始活动106。
- 同版原生模拟DOM：正常草地出生自驾至站、乘客车往返7,289步；站外续档/自然到站5,037步，载客37.47858m、空召18.73929m。原车、窗座、观景、东端拒离、车内拒收板、离板0.709m安全收板重登及离站续档 PASS。Q 2.831909m 同落点，矿车1,388步正常开关106活动；真实故障回退 PASS。
- 解压实际软件 Chromium 离线高画质正常出生/走1.195152m/关闭重载位置误差0.000458m。站台960×540/640×360各三状态，18次受信触控仅预期两点击，98控件、239,497采样点；实测到空车紧急停车，完整乘降与往返为同版原生而非完整Web。软件性能不推断硬件。
- 17,783,629字节独立私有 Web ZIP SHA256 `b02bca263fcd44fd023191e5b87bcbbf15ad9ff9498bdd2c5c2a056366116dfc`，用户已收到；Windows 双击 Start-WindStars.cmd，独立资料目录。实际 RX7700S 同源55/56与57.1 GPU测试在进行，Android NOT RUN。
- HOLD：正常飞行、Q和客车开门分别触发 out-of-domain-or-motion / dock55-owner 全量7,784回退，不能借矿车证书授权客车；坡道一误攀步及21离地步。P0-58聚焦合法移动回退，不降画质、不放宽未知/越界保护。B25、G、正式地图、5.8m NO-GO双挡架、封闭权限、main/develop、PR 1–6不改；新增轨道0m、不签发APK。M04与角色美术独立成果尚未合入此版。

## 2026-12-26 · 13:24 RX 7700S 真实硬件 P0-37/P0-49 对照（北京时间）

- [66a72f7](https://github.com/rrfdth2-sys/WindStars/commit/66a72f7554bc6ae1f01c19da995597f6f3260c33)，[本机报告](https://github.com/rrfdth2-sys/WindStars/blob/66a72f7554bc6ae1f01c19da995597f6f3260c33/checks/p0-local-20261224/49-rx7700s-20261226/README.zh-CN.md) blob `1bc0772f2f1114ddfe8ba7e9faa992c56d6e3876` 实际读回。Windows Ryzen 7 7735H、RX 7700S，Edge 159.0.4402.78 ANGLE D3D11真实GPU，离线游戏 WebGL2 headless 游戏rAF，不是显示器呈现或EXE。Q1中画质1280×720、倍率1、关自适应，合成8键，独立上下文10秒每场景。103个游戏文件、P0-49原SHA及882源码输入核验，1,263间隔、18原始截图。

| 场景 | 37 FPS | 49 FPS | 49 P50/P95 ms |
|---|---:|---:|---:|
| 地下静止 |9.77|9.72|100.1/133.5|
| 地下首次转镜 |5.75|5.82|116.8/517.1|
| 地下短步行 |10.01|10.11|100.0/133.5|
| 乘车停车 |4.41|6.19|150.2/200.3|
| 地表静止 |6.45|6.39|150.2/183.5|
| 地表预热转镜 |4.65|5.81|166.8/233.6|
| 地表短步行 |5.59|6.18|150.3/183.7|

- 旧停车每百步重建100→1.61，停车平均FPS约+40%。P0-49地下转镜最大1.15秒；地表首次转镜最大5.62秒（仅14间隔，只作卡顿诊断），地表静止4,268 draw/约514.9万三角面，帧内154.6ms，模拟81.9ms、Rapier50.6ms、CPU渲染提交67.8ms（非GPU完成）。地表步行接地样本缺失仍HOLD；不同背景负载及首次/预热视角不强归因。明显不足30FPS，实际用户机器仍卡。未关闭程序或修改真实存档。独立EXE、Android未测。
- P0-56/57是不同私有R8基线，52处本地工程未有确切原源，仍未实机。现安排从已验证P0-55/56生产 Web 私有产物做精确可核验传输，供同机同条件A/B，P0-57仍由唯一合流owner完成后再测。不可把P0-49结果视为最新。用户已收实机图文说明，不修改原地图/冻结/旧档/挡架、新轨0m、无APK、无私有资产GitHub上传。

## 2026-12-26 · 13:17 M02-49 焦点修复与坡道反例（北京时间）

- [5b7086f](https://github.com/rrfdth2-sys/WindStars/commit/5b7086fc695a6cd5f1036d8f3a252e0368b41948)，[回执](https://github.com/rrfdth2-sys/WindStars/blob/5b7086fc695a6cd5f1036d8f3a252e0368b41948/checks/m02/local-m02-train-ux-20261224/49-input/README.zh-CN.md) blob `f78482ff5907f1999f7e5986f833cce866a6d774`，十文件回读一致。唯一运行增量 [`49-focus.patch`](https://github.com/rrfdth2-sys/WindStars/blob/5b7086fc695a6cd5f1036d8f3a252e0368b41948/checks/m02/local-m02-train-ux-20261224/49-input/49-focus.patch) SHA-256 `17d8af58e15cf7badb1bbc7ebd64ca57caddebea5b19f576ae90f8546bf857fd`，C03 a6d9b67 导出后应用12行客车焦点逻辑，joint 285 src从46ab1a75至 `2916a025c5c7cb53cfabf2b1576ca0615b0232fece746523391bb5353248b5f2`。真实 Chromium 原样 DOM 长按Space误切视角1→0，Tab后Space/Enter各一次，触摸/键盘跳跃和模拟手柄输入通过；单次 Space 原异常未稳定复现，未整图重测，原48真实Web边界保留。两个源候选类型/可逆通过。
- 完整R8原生坡道真实同点，持续前推`m02.ridge-tide.exchange.exit.6`，第456步触壁（距脚底0.339107m），0.2s意图候选起攀457→468仅延迟，离地均21步，**不合入46**。无阈值、地形、碰撞、站牌或主控修改，坡道 HOLD。已交唯一 P0-57 合流owner，M02小修阶段停止。不改主干、正式图、B25/原G、原档、PR1–6、Android/签发，挡架与0新轨保留，无APK。
- 用户电脑新注册设备已在线，另启动一条 Windows RX7700S 真机测试；待具体帧数，云计算结果不替代真机。三项运行为 P0-57 综合候选、M03、本机性能验证。

## 2026-12-26 · 12:59 M02-48 完整 R8 正常大世界入口及原客车往返（北京时间）

- [3e5097f](https://github.com/rrfdth2-sys/WindStars/commit/3e5097fc8f43ddb9e1676ced600eff539823afa1)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/3e5097fc8f43ddb9e1676ced600eff539823afa1/checks/m02/local-m02-train-ux-20261224/48-r8/README.zh-CN.md) blob `fb2ede8a3e3e05a9395ef84b8e0dc8aee08e3983`，四提交32文件证据回读。完整R8原生正常草地空档7289步（真实飞行与原坡道14.378m）及站外普通V2 5037步（步行14.283m）分别到站，原两节编组载客18.73929m×2=37.47858m，含空车召回56.21787m，离站返回主世界。真实Web连续乘降采2550步，落座观景、起身40步漂移约8微米、踏板被占正确拒绝，再走开收板及重登同车；实际普通站外重载偏差0.000621m、八合成旧键四次值一致、数据未改原档。原R8正常入口、SW适配、空档出生/V2复制无需47演示localhost或试验场。C03联合960×540及640×360六面板状态18受信按下仅召车紧停2点击；默认角色9控件25,596/25,596可触，22条选择器隔离客车类；联合仅空车紧停，开门/落座未重跑。完整R8载客双向仅原生，Android/Windows/FPS NOT RUN。
- 保留 HOLD：合法首次飞行 `out-of-domain-or-motion`、客车开门 `dock55-owner` 分别使活动106→7784，未放宽保护；P0-57已接真实第二节车体/地板/墙/顶/座椅/踏板核验需求，与原矿车闭舱凭证区分。银岭坡道一次误攀（距中心约4.805m、1步、竖速3.28m/s）；S14 0.2s意图候选偏外40步离地→0，中心仍2步离地。浏览器 Space 松开产生无pointer vista点击，需区分真正键盘激活和角色控制。M02-49独立小范围收口这两点，交P0-57唯一合流owner，不重复48已有长流程。原 A/原 G/B25、主干、PR、正式地图、Android/签发、所有挡架、原档不变，新轨0m；封闭 Forge 无公共路权，无APK。

## 2026-12-26 · 12:57 C03 精简合流源码移交（北京时间）

- [a6d9b67](https://github.com/rrfdth2-sys/WindStars/commit/a6d9b67274b53a4d51b7aee5cf97edc41df17426)，[使用及回退](https://github.com/rrfdth2-sys/WindStars/blob/a6d9b67274b53a4d51b7aee5cf97edc41df17426/checks/cloud-c03-owner-20261226/README.md) blob `60bc63c455dc13041064bf33dd994454c26ec368`，7 文件远端逐字节回读。28,410B `overlay.patch` 及 `control.mjs`/manifest/receipt，M02-48 客车+56 query（或已有触控客车）去重 input-ownership，复用22条客车 CSS class 隔离；不覆盖原大世界 main.ts/轨道/存档/联锁和 Service Worker。六种起点正反、11 份差分顺序重放、10 冲突拒绝及严格 TypeScript 均通过；joint/jointTouch 285 src SHA-256 `46ab1a752fe39cc9586989b32becaa3acfaeeca94dd2f64ed07d2edc0c0bb907`，845全源码 `71dcc47395b65427456f9c203408846aba61cf77e35541b11c61294cb4a783d8`。真实源码合流，非生产Web/原生实玩/Android通过。已交唯一 P0-57 综合构建 owner，禁止重叠手动拼装，优先真实同版入口验证。保所有既有 HOLD、冻结范围、双挡架与0新轨。本 C03 精简阶段收工，P0/M02/M03仍运行；云盘空间不足，并非额度已耗完。

## 2026-12-26 · 12:55 P0-56 查询优化、M04 实景、C03-AR2 完整 R8 角色 D（北京时间）

- P0-56 [c6e61934](https://github.com/rrfdth2-sys/WindStars/commit/c6e61934069dfb3be57b28180effd37d9bfe5fb6)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/c6e61934069dfb3be57b28180effd37d9bfe5fb6/checks/p0-local-20261224/56-r8/README.zh-CN.md) blob `a136ed0f055ca2792c743d99eb4826e8e160b8d2`，[review](https://github.com/rrfdth2-sys/WindStars/blob/c6e61934069dfb3be57b28180effd37d9bfe5fb6/checks/p0-local-20261224/56-r8/review.json) blob `2b7aa017307ec6324fefc78cd63c996c690874ff`，46 文件读回。真实R8 原生到站692步重建683→366，其中intersection635→77，收舱每115步116→2，完整3542步2768→1047（−62.2%）；四轮同画质软件 Web 每移动段572→255，合并帧内416.7/845.2→369.4/696.1ms，但 rAF 1016.6/2333.3→1033.3/2799.9ms，净性能 HOLD。外层查询量不变、额外候选核查开销增加，30逐步守卫射线均保留。实车目标区障碍启用当步双车制动，收板真实胶囊占据拒绝，59故障保持全量，47等距钢轨不同实体94独立命中/94负例确认支撑等效。同一 M04 坡道活动278–344，与55一致，原两步短离地HOLD。误突进8192格上限未改、合法主动突进NOT RUN。M02-48 cc86dd39 5路径只读适配通过，未运行合包；已启动 P0-57 单一宿主owner做真正同源全R8性能+铁路合流及短验证，优先完整地图和原正常入口。原资产、OFF、双挡架保留。
- M04 [afffba2](https://github.com/rrfdth2-sys/WindStars/commit/afffba2cee553bdef78784d4b1882e34e3a827ba)，[README](https://github.com/rrfdth2-sys/WindStars/blob/afffba2cee553bdef78784d4b1882e34e3a827ba/checks/m04-ab/README.md) blob `a88fdbce75e9ad65359b523e3842079b9c2f8e1d`。实际 Chromium 完整地图游记，仰天误到访修复，切层及返回0/6、正确取景1/6，双岩高画质同机位约2cm；M04主相机6 draw、10,071三角面，零新增实时点光/碰撞，原全帧714/3,506,349→722/3,516,420。云软件高画质负载不同，不据此推断真实FPS。原生12,974步279.37m全程满血、原车升井后下车62.24m、回乘才记岩台到访；不加到此前2,089.66m总账。62文件583,680B补丁安装与回退通过。用户已收真实双岩前后图、游戏地图；其余五景及原车浏览器视图和最终单次贯通 HOLD。三轮资源受阻后收口，不重启多余视觉任务。
- C03-AR2 [5a8c65e3](https://github.com/rrfdth2-sys/WindStars/commit/5a8c65e3bb3f0176c917eca2e1eaad6a147a5b01)，[报告](https://github.com/rrfdth2-sys/WindStars/blob/5a8c65e3bb3f0176c917eca2e1eaad6a147a5b01/checks/c03-r8-20261226/README.md) blob `abbec0607ebe0cb3663abc97541eaceef5ec656b`，33摘要、5构建复核。真实R8角色D保65骨28动作169,202面和原材质，同GLB+1,616B；D的R8四击156姿态臂发61→0，2700步764→221，四击14/37/64/101共106伤害不变。实景地表/地下与原动作、原落座观察，两版绘制峰值一致，P0-54独立类型检查及构建通过但未与P0-56/C03最新时序组合。部分跑动/下落穿插、空连10/12、浏览器起身及原收板HOLD；短时间校准仅原版，D未跑。已送用户44.9秒实际实景对比视频及13页报告，保Forge可编辑配方及可回退原模型。云空间严重不足后收口，Android/Windows/FPS NOT RUN。
- 共享盘99%（约193–217MB可用），节省重复大构建、已保全部原成果及冻结范围。M04、AR2完成本阶段后暂不派新重负载线程，仍有P0/M02/M03/精简C03四线运行，周额度50%，40%重点切换未触发；非因额度耗尽。正式地图/原G/B25/主干/PR/Android签发/原档不动，挡架不撤、新轨0m、无APK。

## 2026-12-26 · 12:45 C03 连击预输入及蓄力时序（北京时间）

- [4930ce4](https://github.com/rrfdth2-sys/WindStars/commit/4930ce4f4e72a263efb2a665a0da37794b16519c) 与复现 [c95f4db](https://github.com/rrfdth2-sys/WindStars/commit/c95f4db57a33a660eac8f6a5e1847458aaa199aa)，[回执](https://github.com/rrfdth2-sys/WindStars/blob/4930ce4f4e72a263efb2a665a0da37794b16519c/checks/cloud-c03-timing-20261226/README.md) blob `95fa8fbed03a2cc401a64748f3ee8cc81a4aacb0`。55 文件回读、源候选 273 文件 SHA-256 `a8fc8ec213681ccb7744b88583fb909a6eb221a46f2219691141043785835332`。真实 R8 `game.ts`、`animation/motion.ts` 两处时序增量：预输入42/53→53/53，最早有效松手四连实扣43→106；蓄力姿态与底层减速第8步关联，8/24→24/24。旧美术 e74 仅缓冲数值联合53/53、tail15/15，未引入AR2。原入口54/54、111步法对照相同、65骨28动作、70静态文件不变，实际960×540 Web 受信触摸四连/取消/零残移，控制时间戳非帧率。
- 出生坡地空连仍10/12：0°末击高差4.779m>2.2m原限制、−90°首击固定方形障碍且后续高度/朝向未命中；原星庭平地四向241伤害。38步短移0.420296m，19步正常蓄力减速，原目标积分0.446114m，取消次步恢复正常，未发现吞杆；不改原物理/伤害门槛。满推四步短离地HOLD，真实敌人连追失败保留，E→Q→轻普攻第51步击败、角色满血，不替代失败记录。Android/真机FPS NOT RUN。下一短任务只制作精简可逆组合源码与实证对接，避免重复渲染和云盘资源耗尽；正式图/B25/主干/PR/旧档/挡架与0新轨不动，无APK。

## 2026-12-26 · 12:06 C03 小横屏触摸及换乘 UI（北京时间）

- [3ad40a2](https://github.com/rrfdth2-sys/WindStars/commit/3ad40a218a1bf1841aa4b461dd1887a3fc82de2e)，[README](https://github.com/rrfdth2-sys/WindStars/blob/3ad40a218a1bf1841aa4b461dd1887a3fc82de2e/checks/cloud-c03-touch-20261226/README.md) blob `f80de2e600f7b411316e8a2e8aebe0591087401f`，[差分](https://github.com/rrfdth2-sys/WindStars/blob/3ad40a218a1bf1841aa4b461dd1887a3fc82de2e/checks/cloud-c03-touch-20261226/touch-layout.patch) blob `738cc314c9f3a6cbe5b4c267119c87a6a33f134d` 回读。16 文件全量及干净克隆正反差分复核。真实完整 R8，原小横屏攻击中心被面板覆盖，Chromium 触摸交给禁用收板键。仅 `src/style.css` 最小调整，960×540 20 目标中心14→20，九角色控件内区19,315→25,596/25,596，攻击内区126→2,724/2,724，Q/E各0→1,517/1,517；1280×840同样20/20。回中Q右向点积1，三指攻击、摇杆、相机独立捕获，取消后漂移0m；真实触摸召车、开板、进车、落座起身、返回站台 PASS，坐/起各0m漂移。原技能54/54、65骨/28动作、70静态资源保持，95文件生产构建。额外七尺寸仅布局验证，320高度拥挤；软件启动/可选截图超时留原记录。未测收板、四向空连10/12及旧38步短移HOLD，Android/签发 NOT RUN。
- 新短上下文专修真实空连/短移，必要时同已验 AR e74cadf7 缓冲差分做输入释放联合验证，不重复角色美术或改 M02 收板。保持正式图、B25、主干、PR、原档、挡架及0新轨，未签APK。M02-48独立保持新HUD与客车面板共同验证，待焦点阶段统一清单。

## 2026-12-26 · 11:28 P0-55 开舱局部登记及实际上坡优化（北京时间）

- [f5d454bc](https://github.com/rrfdth2-sys/WindStars/commit/f5d454bc5481c2fcc1abbd7da3e1cc658c7d148d) 45 文件提交后回读；[完整回执](https://github.com/rrfdth2-sys/WindStars/blob/f5d454bc5481c2fcc1abbd7da3e1cc658c7d148d/checks/p0-local-20261224/55-r8/README.zh-CN.md) blob `f2a96dbd5825dc48218ec7cf5f13230a35716c91`，[review.json](https://github.com/rrfdth2-sys/WindStars/blob/f5d454bc5481c2fcc1abbd7da3e1cc658c7d148d/checks/p0-local-20261224/55-r8/review.json) blob `693240d12a033075e3e08324c0f685a3b3225f9d` 回读。完整 R8 实际 Web 开舱/收舱活动 7,784→106，两固定步等窗共288步重建288→5；真实原生3542步六次局部重新登记、一次正确拒收，零全量回退；52种异常仍全量保护。原生同段1818步累计重建53/54/55 =1645/1854/1270。保留原车辆流程、双挡架和52,211视觉实例/材质，70静态资源不变。Web 低画质 SwiftShader 收舱帧内 P50/P95 54→55 为403.7/907→262.9/481.6ms，rAF 间隔反而变长；未证明净帧率，硬件 NOT RUN，不能替代设备测试。
- 原 M04 指定地形返程短段原生真实行走 668 步、44.82m、上升16.30m；旧 R8 活动2→52,211，新278–344，步内索引670→131，XYZ/接地/生命摘要一致，两版坡顶2步暂失地后恢复。原始乘客输入仍 HOLD（起身残留突进0.957942m，引发预测超范围回退），1818/3542步验收使用临时 C03 input-ownership 补丁，未并入生产 Web。默认关闭实际走动通过，字节仍差14，以干净 R8 回滚。
- 召车692步仍683次重建（635次 intersectionWithShape/634 首先遇移动矿车；345调用来自 occupied），车旁收舱115步115次首先遇角色胶囊；每步剩30条安全射线。P0-56 独立下一阶段聚焦等价移动 owner 局部查询索引/有凭证缓存，保未知全量保护，禁止跳过占用检查。M02-48 已接收同 R8 集成注意：旧客车47临时 localhost/新档站台出生入口不得锁大世界，空档正常出生、非站台V2恢复及自然到站；56.218m 含召回，载客往返37.478m、单向18.739m。冻结范围、正式地图、主干、原 G/B25/Android/签发及 PR 保留，不撤挡架、新轨0m，无 APK。

## 2026-12-26 · 11:20 M02-47 客运同车召回及窗座观景 Web 往返（北京时间）

- [ca1dc46](https://github.com/rrfdth2-sys/WindStars/commit/ca1dc46122dccbbcc4221a5fa1ed4d6d6e7266b0)，[原报告](https://github.com/rrfdth2-sys/WindStars/blob/ca1dc46122dccbbcc4221a5fa1ed4d6d6e7266b0/checks/m02/local-m02-train-ux-20261224/47-RESULT.zh-CN.md) blob `1af5ec91f5962c422f055298e7ac44234826a9a6`，[独立核验](https://github.com/rrfdth2-sys/WindStars/blob/ca1dc46122dccbbcc4221a5fa1ed4d6d6e7266b0/checks/m02/local-m02-train-ux-20261224/47-verification.json) blob `7a85b1460e38f35af11691d06f980fb6d4cf76eb`。旧 R20 原资产隔离 Web，4536 固定步同一两节编组 `m02.ridge-tide.exchange.car.passenger`：空车召回 18.739m、载客东端及返回各 18.739m，共 56.218m，2875 位移步，原实体及句柄连续。实际步行上车 6.857m，靠窗落座、车外观景、禁止行车起身，车内收板拒绝，东端无站台下车拒绝，回站步行下车/收板，紧停 0.772→0m/s 及重新进站 PASS；28 受信触控，880×480 / 640×360 / 390×844 面板检查，不改 C03 控件。8 个合成旧键六次逐值相同，30 个存档内存回归通过，OFF93文件 27,941,502B 与前序候选字节相同，原 A 不动。
- 实测低 DPR0.35、SwiftShader 软件 WebGL、关闭 Chromium 音频输出，早期 DPR1 音频错误和截图超时保留，未测音频播放/硬件FPS。完整 R8/P0-49 联合仍 HOLD，旧 R20 不替代实际当前全图；岩台北站 `m02.silver-ridge.b` 距本次最近约50m，误攀/坡口未重测。封闭 Forge 1040.450733m 仍仅实体安装无公共路权，挡架保留、新轨0m，无原档/主干/正式地图/B25/Android/签发更改。下一 M02-48 短任务优先实质适配恢复的完整 R8，复用已验证 input-ownership 乘客联锁、同一真实候选乘降、收板负例；不重复旧 R20 开发。Windows / Android NOT RUN。

## 2026-12-26 · 10:09 M04 六区探索和真实原车往返（北京时间）

- [0b7123a](https://github.com/rrfdth2-sys/WindStars/commit/0b7123adf7fb54cbd0ef9dca9902ecaaae5c0ac5)，[README](https://github.com/rrfdth2-sys/WindStars/blob/0b7123adf7fb54cbd0ef9dca9902ecaaae5c0ac5/checks/m04-ab/README.md) blob `ad4d5e03317e5409770d307c22cb9dd9467f22b7`，[exploration.json](https://github.com/rrfdth2-sys/WindStars/blob/0b7123adf7fb54cbd0ef9dca9902ecaaae5c0ac5/checks/m04-ab/exploration.json) blob `623c5917cec5bb4198b9bd4c76a42d80ef806a7d` 回读。真实原生 R8 同一试游角色经两次普通 V2 存档接续，从出生处步行矿厅及潮汐廊站、原车升降至岩台晒染坡离车往返并回乘、反向制动原泊位、走回草原，经双岩、花湾、归燕隘和桥往返，共 2,089.66m（含升降及站台诊断等三维距离）、46,774 步、最低生命 100；桥面往返各 428 步未失地，4 线索 1 枚归燕星光。涉及旧 D 和新 D 两版本分段，非最终版本一次启动全程；游记重载按原设计清空。既有 V2 只读兼容、OFF 与干净 R8 字节一致、tour 96 文件 28,080,575B、70 原资源一致，54 文件 460,800B 补丁重复安装通过。独立 M04-D 683f1c6 已实际上载。
- 原站牌坡口 18 序列 9 异常保留 HOLD；原地表坡面有跑动离地帧，31 点站立检查通过。旧 R8 Forge 在返程 [-106.00518,-23.54629,-150.67496] 至 [-106.0062,-20.13007,-143.12981] 因 character-near-before-controller 活跃 2→52,211；前后原生逻辑 P50 46.319→156.039ms 非受控对照，不外推 FPS。已交 P0-55，避免重复开发。下一短任务只做最终候选实景、实际导航/观察及截图等缺失链路；真实浏览器画面、完整最新单版连续、Windows/Android 均 NOT RUN。未改正式地图/原碰撞、轨道、挡架、存档，冻结基线/PR/主干保留、新轨0m、未签发 APK。

## 2026-12-26 · 09:40 P0-54 完整 R8 区域退出及 C03-AR 角色精修（北京时间）

- P0-54 [4752f42](https://github.com/rrfdth2-sys/WindStars/commit/4752f42bb8f62f75a718b0fa79178b7c8d5fcd73) + [7d86e346](https://github.com/rrfdth2-sys/WindStars/commit/7d86e346ab0953e0c5cb0c9dd1a5775e5a52a736)（19 文件远端回读）；[原始 review.json](https://github.com/rrfdth2-sys/WindStars/blob/7d86e346ab0953e0c5cb0c9dd1a5775e5a52a736/checks/p0-local-20261224/54-r8/review.json) blob `340cbb2b50879ade3ccea0b9f9a1c387dc58aaf0`。完整私有 R8 而非 P0-49，实际生产 Web 342 步零回退；Forge 52,211→7,784，场景总 66,220→21,793，438 视觉分块、52,211 实例及材质摘要一致。原生两轮正反覆盖后 53 活动 7,622，54 为 203（−97.34%），700 轮轨射线、双挡架及冷复访 203→679→203；不是封闭线路载客或 FPS。已有 C03 ownership 原生对照 1,818 步乘降，踏板首次命中胶囊正确拒绝，再行走 0.5593m 后安全收起，旧键未变。原版输入依旧 HOLD，开舱形状修改永久全量回退 7,784，索引更新 941→1,150，净效益未判；OFF 产物相差 78 字节，以干净 R8 回滚。P0-55 新阶段查已知 owner 变形后恢复区域调度及全图同画质帧时，不改原联锁；Windows 离线，Android NOT RUN。
- C03-AR [1081d93e](https://github.com/rrfdth2-sys/WindStars/commit/1081d93ec13f7ba895f62d1ab255ecc760cc982a) 与 [e74cadf7](https://github.com/rrfdth2-sys/WindStars/commit/e74cadf7c0eb07731e58dd8d2f71408d78fbcd33)；[回执](https://github.com/rrfdth2-sys/WindStars/blob/e74cadf7c0eb07731e58dd8d2f71408d78fbcd33/checks/c03-character-art-motion-20261226/README.md) blob `240c876834446bd46cf5045bc9541c01c2fa0f11`。真实 R20 演武场：27 束背发、两条结带精修，156 姿态结带交叉 156→0、手臂 66→20（仍有残留）；四连击重心/握剑/剑光调整，维持原节奏 14/37/64/101 命中与 106 总伤，输入缓冲提前 33.3/50/33.3ms。65 骨、28 动作、169,202 三角面、原材质及绘制批次不变；GLB +1,616B，gzip +646B。真实 Chromium 在线/离线、原生/演武场多项回归；六页报告和 15 秒对比视频已送用户。完整 R8、Windows/Android/移动性能 NOT RUN；AR2 继续独立整图实景载入、残留穿插收口和 Forge 配方，不重复 C03 控制器。
- 两条新短上下文已启动，原任务完成并停止；其余四线继续。全程 B25/正式地图/main/develop/PR1–6/原挡架/旧档保留，新轨 0m；无 APK、无私有资产上传。

## 2026-12-26 · 09:05 M04-D 探索回路及站牌接触测绘（北京时间）

- [683f1c6](https://github.com/rrfdth2-sys/WindStars/commit/683f1c690c483c527c76e582a3dc45e1e5fa5dec) D协作阶段12文件回读：归燕隘原出生点往返575.088m全程无伤，摄影谜题4类误领奖励修复；岩台原车回乘12,735步/步行62.192m，轨迹与历史两组匹配，3正22负判定通过。旧测试定位文件缺失，以原S12真实站台坐标初始化一次，其后无重定位。12文件22,834B私有overlay，WS_M04_D=1 WS_M04_D_RIDGE=1 默认OFF，浏览器/Android NOT RUN。
- [station-contact.md](https://github.com/rrfdth2-sys/WindStars/blob/683f1c690c483c527c76e582a3dc45e1e5fa5dec/docs/m04-d/station-contact.md) blob183bf15c616ef66fb00123dd5440869b5c264207回读。原岩台北站坡口经过或减速1–2cm短失地；偏站牌0.14m造成约0.057m胶囊重叠，真实句柄 m02.silver-ridge.b.station-sign 触发误攀、连续40步离地。18段压力序列9异常（非独立概率），HOLD，未改原碰撞/站台/联锁；沿中线提示已补充。将实证交给 M02-47及主A+B+D综合候选，尽量复用46误攀修复，不改正式地图。D协作阶段停止，不另派第七条；冻结、挡架、主干/旧档/APK皆保留。

## 2026-12-26 · 08:55 C03 蓄力微步转向修复（北京时间）

- [c8c6189](https://github.com/rrfdth2-sys/WindStars/commit/c8c61898c7af9cd48c63b5fa64318d73b519f88a)，[原始回执](https://github.com/rrfdth2-sys/WindStars/blob/c8c61898c7af9cd48c63b5fa64318d73b519f88a/checks/cloud-c03-control-20261226/README.md) blob4b7746aed661406288219f98831b8a867d1be287 回读。确证完整 R8 私有源恢复（不是P0-49），现有原生三服务/66,100碰撞及生产入口 Web；仅 src/game.ts 差分，保原R20 65骨/28动作、摇杆曲线与伤害/速度/碰撞条件。
- 蓄力微步改进：反向误差180°→0.628525°、实际原敌扣血0→57（血95→38），7组共1,213步完整世界定向1/7→7/7、入口9/19→19/19、原技能54/54，位移/支撑/速度/接地哈希一致，贴墙保原朝向。独立座席起身残移0.000008m，重输入1.648760m；六旧合成键未变。
- Chromium SwiftShader 1280×840 DPR0.36 真实触屏代表场景回中Q右向点积0.000118→1，95文件/70原静态哈希一致、类型检查通过。960×540 DPR0.5 首次攻击按钮遮挡 HOLD；完整空连10/12、车站收板第1,272步仍HOLD，旧短移未复跑。Android、硬件FPS未测；不可用局部触控/软件渲染当真机。整体HOLD，原包保留。
- 新C03短上下文已续办小横屏真实触控遮挡，不重做本阶段；M02负责收板；C03-AR独立资产工作不改原控制器。P0-54已获完整R8源证据可做明确不同旧源的实际Web接入，仍待本机准确49且不抢占DeepSeek。无公式地图、主干、B25、冻结角色/挡架、旧存档或APK变更。

## 2026-12-26 · 08:49 M03 密殿东廊矿脉候选（北京时间）

- [ed6d0d6](https://github.com/rrfdth2-sys/WindStars/commit/ed6d0d64f1f836306b3d1416c8b87abd80264b10) 既有矿廊北壁、原暖灯和柱视觉叠加；[RESULT.md](https://github.com/rrfdth2-sys/WindStars/blob/ed6d0d64f1f836306b3d1416c8b87abd80264b10/checks/m03-rail-vein/RESULT.md) 回读。原R20和真实旧乘降处理器/Rapier原生，S12下车沿S11干地至密殿东廊再登原车，72.5972m、1,357步轨迹匹配、新几何距胶囊≥1.7736m。最终单线宿主，三服务合装尚未最终重跑；角色/初始位置/DOM为夹具。
- 794三角面、912顶点、近景增加1 draw、背向0增量，0新增碰撞/点光/材质；原局部真实场景同机位SwiftShader截图和像素差，默认OFF 93构建文件逐字一致。开关 VITE_WS_PRIVATE_M03_VAULT_VEIN=1，原岩壳/旧灯/统一封存前置，非Android轨道预览。
- HOLD 原S12坡头离地1帧，站台侧余量0.4496m低于既有标准；不把隔离往返当作正式乘降门放行。完整大世界Web/最终三服务合装/Windows帧率/触控/Android NOT RUN。新短上下文继续串联已验M03景观的独立可达路线，不改其他M04区域/P0核心/正式图、挡架、里程、冻结或APK。
- 用户08:47修正剩余额度阈值：从并行开发转重点开发为40%（取代50%），至阈值非重点工作线有界收尾/阶段提交，优先性能和完整可玩接入；不购买或自动使用额外 credits。

## 2026-12-26 · 08:23 M02 第46阶段误攀修复（北京时间）

- [4ed7aeb](https://github.com/rrfdth2-sys/WindStars/commit/4ed7aebecd5618dddd93edc4b10d0e943c699d12) 四文件远端回读；[46-native.json](https://github.com/rrfdth2-sys/WindStars/blob/4ed7aebecd5618dddd93edc4b10d0e943c699d12/checks/m02/local-m02-train-ux-20261224/46-native.json) 原生 Adventure.tick+Physics.move 真实旧场景，92 历史位置/接地样本匹配。D19触墙误攀离地40→0步，E21 30→0；持续顶墙0.2s才起攀、主动跳落稳、反向走3.006m、跨块支撑、输入重置、默认OFF逐步一致和回退通过。仅 src/game.ts 最小补丁，开关 VITE_WS_PRIVATE_M02_WALK_CLIMB=1。隔离 PASS，原 A 保留，完整联合 HOLD；物理源和后续 P0 不同，Windows/完整Web/同车实乘回乘/联锁/真实旧档/Android NOT RUN。下一独立短上下文 M02-47 续办既有正常召车、乘降或车厢体验，不重做46，不涉及C03/P0重叠核心。未改主干/地图/挡架/冻结/APK。

## 2026-12-26 · 08:21–08:24 P0-53 宿主接入及 C03 操控修复（北京时间）

- **P0-53** [89cf9467](https://github.com/rrfdth2-sys/WindStars/tree/89cf9467bb9e598e2a50f3d14b88fb2b853339e3/checks/p0-local-20261224/53-host)，7 个文件；原单一调度器、真实两份封闭施工包 1,040.450733 m、7,784 登记碰撞、52,211 渲染实例。隔离 480 60Hz 步正常全量回退 0/480，481 检查中 24 次规划、457 次覆盖复用；缺一辆车、越界、geometry epoch 更新均恢复 7,784。原控制器越过49.095m，制动50.413m、急停759.379m、实体障碍扫掠停47.226m，双挡架、40/40接地通过。局部宿主 PASS，真实玩家/车辆/升降输入为隔离注入；Windows 离线、准确私有 P0-49 主机/ZIP 未取得、真实乘降/升降/旧档、完整游戏同画质 FPS/P95/Android NOT RUN。新增开关默认 OFF。不改正式图/NO-GO/里程。原调度器仍单调唤醒，活动744→975→1018→4089→4296，已派 P0-54 独立新短上下文，针对远区退出与防反复激活的高收益热点；旧任务停止。
- **C03** [3b0f873](https://github.com/rrfdth2-sys/WindStars/commit/3b0f873dae953b5b2ff712698177d01ba66d476f)，[release-ownership.patch](https://github.com/rrfdth2-sys/WindStars/blob/3b0f873dae953b5b2ff712698177d01ba66d476f/checks/cloud-c03-world-motion-20261224/release-ownership.patch)只改 src/game.ts，修复后续取消误清已有有效攻击队列。原生对照 [release-comparison.json](https://github.com/rrfdth2-sys/WindStars/blob/3b0f873dae953b5b2ff712698177d01ba66d476f/checks/cloud-c03-world-motion-20261224/release-comparison.json)：10种丢招修复，定向 14/25→24/25，四连实际伤害72→106，三档57/82/126；14控制项一致，唯一旧版短移0.420296m HOLD。座椅状态交接、受击、旧档合成键保护、类型/补丁回退 PASS。真实R20角色与控制器原生，模拟DOM/pad，完整Web/真实进出站/Android NOT RUN。冻结角色分支和原骨架模型保留。新短上下文续办空连/移动手感，C03-AR独立资产与动作精修不重叠。
- 用户08:06恢复多线开发、08:08要求后续短上下文阶段接续、08:11追加角色建模技能表现；共6条并行，阶段实证/隔离/保同画质。余额按真实读数，不买额外credits；08:21实查96%。主干、PR、B25、正式地图及签发继续冻结。

## 2026-12-25 · 23:55 P0-52 端部常驻碰撞守卫与按需预热（北京时间）

- [55eb5fc](https://github.com/rrfdth2-sys/WindStars/commit/55eb5fc29bc2b92adea7ba9b65175c873420a90b) 隔离分支新增 [supplement.patch](https://github.com/rrfdth2-sys/WindStars/blob/55eb5fc29bc2b92adea7ba9b65175c873420a90b/checks/p0-local-20261224/52-guarded/supplement.patch)，blob aad4f216e412e103945d6e2c6339392d024223eb，37,661 字符回读；新增可移植 guarded planner、原生测试与原始 JSON。默认 legacy，P0-51 原注册器不改；新模块只返回预热计划/附加唤醒，不主动禁用其他实体。
- 7,784 碰撞体仍全量注册。已确认全部活动玩家/车辆/井/动态体、当前→预测轨迹、域与 owner geometry epoch 正确时，可将远端 16 m 保护域按需激活，真正双挡架2个持续保留；原 legacy 1,791 常驻。缺失/异常/未知/越界/epoch 变动等13种条件全量7,784回退，任一演员接近端部提前唤醒整保护域，双端活动时2,409激活不变。
- 同一7,784候选，32m 区域 legacy 2,036→guarded 247 激活（−87.87%）；已确认无活动轨迹的远端1,791→2。云端原生 ABBA 40测量步每组，平均求解1.352→0.134 ms（−90.12%），显式查询刷新约0.380→0.075 ms；四组各160/160轮查询命中。非整游戏/设备 FPS。
- 低端显式隔离反向权限从24m预热至13.49189m制动；高端从1016.45073m至1028.64381m制动；额外非Forge真障碍在1017.45060m扫掠拒绝。端部冷出生支撑先于求解预热，80/80步接地、0重叠，行走1.708/1.653m，双挡架始终在。结构dry-run、语法、strict TS、隔离原生PASS；精确P0-49实际宿主的完整actor/epoch/域和查询管线仍HOLD，完整游戏、真实存档/乘降/升降、Android/FPS NOT RUN。
- 继续优先取回本机 P0-49 准确源和既有调度器，不能将两份隔离补丁直接视为已运行整图；保留原包与默认关闭。无正式地图/主干/B25/挡架/NO-GO/里程/APK变化。

## 2026-12-25 · 23:50 P0-51 Forge 可移植接入与区块预热（北京时间）

- [490b3dc](https://github.com/rrfdth2-sys/WindStars/commit/490b3dc06b5c34a54373916cc4e31f8e9b970bd3) 单文件 [adapter.patch](https://github.com/rrfdth2-sys/WindStars/blob/490b3dc06b5c34a54373916cc4e31f8e9b970bd3/checks/p0-local-20261224/51-register/adapter.patch)，blob a95d48987eaf14e9482c22faf3d3ef37022a8be7，41,501 字符已回读。包含 3 个 TS 模块、原生可复测、原始 JSON 及接入 README；补丁解析、只新增文件 dry-run、结构化 Physics 接口严格类型核验无诊断，非整工程编译。远端原源适配，不是 P0-49 私有宿主，未直接改运行源码。
- 默认 OFF 原 52,211 碰撞与视觉 hash 原样；明确开启生成 7,784，319 shared mesh、52,211 渲染实例不变；932 个 6 m 单元、18,279 成员关系、4,260 跨格碰撞（最多 12 格）。59,720 实心角点、73,400 Float32 网格顶点实际 bounds 全包含；8 组区块/跨层/边界预热与全量 AABB 穷举一致，非法/远区越界请求全量安全回退。双挡架、非 Forge 碰撞不误注册，模拟创建故障回滚 PASS。
- 1,791 常驻端部起步，47 m 与 758 m 两处按真实路线预热新增 92/72，原控制器正常制动/急停至 50.41319/759.37907 m；额外真实非 Forge 障碍触发 sweep 并停于47.22579 m；三处胶囊步行各 40 步共 120 步接地，实际移动1.48–1.71 m。原生注册与隔离功能 PASS，P0-49 完整宿主/存档/乘降/实际升降/完整游戏/FPS/Android NOT RUN，集成 HOLD。
- 下一阶段需将补丁安装到准确私有基线，更新注册入口 roster 门槛和唯一调度器；严禁与旧 P0-29/30/44/46 发射器叠加，保回退原包。无正式地图、B25、主干、挡架、NO-GO、里程、APK 变动。

## 2026-12-25 · 23:20 P0-50 游戏性优先地下碰撞原生隔离候选（北京时间）

- [e5fac73](https://github.com/rrfdth2-sys/WindStars/commit/e5fac73b744b657006d90f0d767c4f1b5a99da53) 隔离分支 feature/local-p0-region-performance-20261224，新增唯一可复跑脚本 [p0-50-native.mjs](https://github.com/rrfdth2-sys/WindStars/blob/e5fac73b744b657006d90f0d767c4f1b5a99da53/checks/p0-local-20261224/50-playable/p0-50-native.mjs)，blob 1b23ccf9ad7c189a3837a89c63a2fa03ff9f7e2f，逐字回读。以旧源两份真实封闭施工包重建 1,040.450733 m、10 区、20 边，不是 P0-49 完整私有运行环境。
- 52,211→7,784 碰撞体（−85.09%）；保留 52,211 渲染实例与 15 材质组矩阵 SHA。18 普通边移除 18,920 装饰独立碰撞；普通轨头改连续约 6 m 代理，路基/枕木做局部分段代理，端边、P0-30 实心土建与双挡架保留。历史 P0-49 14,467→候选 7,784（仅数字比较，非同基线 A/B）。
- 云端 Rapier 0.17.3 原生隔离 ABBA，8 热身+40 测量固定步每组：全激活平均求解 58.32/57.38→5.40/5.37 ms（约 −90.7%），显式查询树 13.39/12.80→1.68/1.61 ms；454.186 m 中心 32 m 球窗激活 3,324→245，平均求解 2.47/2.97→0.095/0.100 ms。合成激活窗口不是正式分区策略，不是全图/真机 FPS。
- 原始 11,300 轮轨射线失败 742→0（诊断射线，历史反例 49.094978 m/241.694232 m 通过）；原 RailCart 五组隔离行车 PASS，六组 Rapier 胶囊步行 240 步接地验证 PASS。实际正式角色、正式上下车/换乘、完整升降机/道岔/存档、视觉截图/长时、Windows FPS/Android NOT RUN。隔离原生 PASS，完整集成 HOLD；下一步取得原 P0-49 私有源码后接入真实区块 bounds/预热和关键游戏操作，保同画质及回退，不将旧源候选当作新完整包。
- 内部 Agent 原生执行，无新增 Codex/Work 任务；未改正式地图/运行源码、未合主干、未撤挡架、新轨 0m、未签发 APK。

## 2026-12-25 · 23:11 P0 游戏性优先验收修订（用户明确指令，北京时间）

- **本轮方向：** 同等视觉质量下大幅精简非必要物理。铁路、区域加载与开放探索以可玩、流畅、稳定为目标，不再以物理实验级精度为验收目标。历史原始数据、PASS/HOLD/NOT RUN 不改写；新的候选必须按本轮功能标准重新核实，不能把历史 HOLD 自动改成 PASS。
- **允许简化：** 将仅供观赏的钢轨细件、螺栓、装饰与不可达模型改为纯渲染；对玩家可走的连续静态结构采用低复杂度分段/共享碰撞代理、必要时用轨迹约束和半物理驱动代替逐件精密轮轨求解；远区物理按区块激活，行进方向预加载。允许合理近似支撑高度、接触力和姿态，毫米级轨道/轮轨对比、接触流形与冲量完全一致不再作为单独否决条件。
- **功能验收（必要项）：** 角色可正常行走、奔跑、跳跃、上下坡和探索，不出现明显穿模、悬空、掉洞、卡死或不可达；车辆真实起停、前后行驶、限速/制动、道岔及换乘、上下车、升降机和联锁可用，不因碰撞代理出现无故停车、脱轨或越界。原有挡架和 0–5.8 m NO-GO 不撤、不重建，旧存档及回退路径保留。视觉材质、模型、景观及完整地图不可通过降质或强制区域锁定换性能。
- **验收证据：** 同一构建实际体验关键行驶、步行、上下车、跨区及升降；记录碰撞体总量/活跃量、物理与渲染耗时、P50/P95 和实际可测帧率，区分夹具/云端/Windows/Android。没测就是 NOT RUN；目标减量不是结果。既有 P0-44 49.095 m 无故停车仍属真实游戏功能失败；P0-46 的厘米级支撑变化从物理精度问题改为实际步行与观感复测问题。
- **版本限制：** 仅隔离候选分支开发，保 P0-49 原包可回退；不合 main/develop，不关闭 PR #1–#6，不动正式地图、冻结 B25/Android/签发，不发 APK。此次文档只是标准更新，不代表任何新碰撞数量或 FPS 已实测。

## 2026-12-25 · 04:31 P0-49 停车优化收口 / 本机独立私测包（北京时间）

- [e768c60](https://github.com/rrfdth2-sys/WindStars/blob/e768c60b7231301c9dfad9fbabfe53f363a9690c/checks/p0-local-20261224/49-verify/README.zh-CN.md) 已提交回读。上车前和停车后同帧 RGB 一致；动力起步、道岔、跨界、载车上升 58.435 m、驶出及制动通过；双挡架、8 合成旧键回退 PASS。独立本机 WindStars-P0-49.zip（16,517,546 B，SHA-256 3a4b9c8ce61540c6cdf8a7796695ac04f500b806d2389f83e5887dab17380cc9）112 文件校验，Windows 启动约 20 秒就绪；P0-37 原包保留。长期推广 HOLD：载车下降、长时稳定、启动器实测 FPS、Android NOT RUN；停车仍引用 P0-48 9.907 FPS，非本轮新测。未签发 APK，不上传私有包。共享额度实查 0%，停止新派发，不购买额外额度；冻结、正式地图、分支及 NO-GO 保留。

## 2026-12-25 · 04:21 P0-48 停车重复查询树优化（北京时间）

- [07bea07](https://github.com/rrfdth2-sys/WindStars/blob/07bea07265017ce2501215f91a1a10dff2aed8e2/checks/p0-local-20261224/48-park/README.zh-CN.md) 已提交脱敏报告及逐帧证据并回读。Windows RX 7700S Q1 1280×720 完整世界：停车 FPS 6.497→9.907（+52.5%），P95 166.9→116.9 ms，查询树重建 240→4；步行 22.908→25.058 FPS、P95 83.4→66.8 ms，但步行未触发候选，差值不归因。实际乘降、双挡架、8 合成旧键、碰撞失效 PASS；动力行驶、实际升降、同帧像素、长期稳定性、Android NOT RUN，稳定推广 HOLD。候选开关 VITE_WS_PRIVATE_P0_PARK48=1（默认 OFF），P0-35/37 保留，冻结和 NO-GO 不动，未发 APK。

## 2026-12-25 · 04:10 P0-47 主画面与反射实例缓存（北京时间）

- [39db5c0](https://github.com/rrfdth2-sys/WindStars/blob/39db5c01f804d2142341f759189996b72652934d/checks/p0-local-20261224/47-frame/README.zh-CN.md) 隔离报告已回读；草地步行每帧实例上传 6.83 MB→34.7 KB（−99.49%），两处主画面/反射零像素差。RX 7700S Q1 720p 实测草地静止 9.106→8.981、步行 9.150→9.232，地下步行 22.606→20.962，乘车停车 5.905→6.326 FPS；草地步行 P95 133.5→166.7 ms，连续接地 HOLD，乘降、挡架、输入和旧档 PASS。整体 HOLD，候选默认 OFF，P0-35/37 不变；停车模拟 139–151 ms/帧，含乘降窗口 328–331 次显式查询树重建为下一优先热点。Android NOT RUN，未发 APK，冻结保留。

## 2026-12-25 · 03:59 P0-46 地下普通枕木支撑审计（北京时间）

- [35066c5](https://github.com/rrfdth2-sys/WindStars/blob/35066c5714a2faceb5d10dce54ac20c431cf3387/checks/p0-local-20261224/46-ties/README.zh-CN.md) 隔离报告与脱敏汇总已回读。Windows 原生 1,488 根普通枕木均支撑角色；过滤单根后胶囊落点中位下降 11.18 cm，1,470 处相邻间隙均真实存在，实心连续代理会填实。HOLD，实际减量 0，Forge 保留 14,467；P0-35/37 不变。新增 FPS、车辆、乘降及 Android NOT RUN；冻结、正式地图、挡架和 NO-GO 保留，未发 APK。停止重复逐件筛查，下一轮查主要渲染及区域更新瓶颈。

## 2026-12-25 · 03:49 P0-45 平共面轨头筛查（北京时间）

- [9143db8](https://github.com/rrfdth2-sys/WindStars/blob/9143db8d9c514205b276843fd62e92fc4f83ea50/checks/p0-local-20261224/45-flat/README.zh-CN.md) 隔离提交并回读；4,996普通轨头、4,960相邻对无一满足平坦共面同向必要条件。减量0，Forge保14,467，未放宽轮轨判据，HOLD不实施。新车辆、行走、净空、挡架、FPS及Android测试NOT RUN。保P0-35及P0-37原预览、正式地图冻结及NO-GO未改，未发APK。

## 2026-12-25 · 03:30 P0-44 地下普通段实心轨头代理（北京时间）

- [d3b9c923](https://github.com/rrfdth2-sys/WindStars/blob/d3b9c9234fd8245135c1b378a36d8a5f0b147453/checks/p0-local-20261224/44-head/README.zh-CN.md) 26 新增文件回读。普通轨头试验修订使 Forge 登记14467→12460（−13.87%），但坡段代理端面法线产生315/748新增支撑拒绝，原矿车49.095m处6步均OBSTACLE/support（原六步RUN），HOLD禁止接入。四段制动、五段步行、净空、双挡架、合成存档与回退PASS，不抵消反例；完整入口、乘降、新FPS、内存及Android NOT RUN。保P0-35/37，原地图、冻结、挡架、封闭权及NO-GO不变，未签APK。组合本地归档审批阻断，单独RESULT.md追加通过，remote.json未生成。

## 2026-12-25 · 02:56 P0-43 非Forge场景件物理过滤（北京时间）

- [272b093](https://github.com/rrfdth2-sys/WindStars/blob/272b093f3a01ce580db2e11c11e3ebffed8cd374/checks/p0-local-20261224/43-nonforge/README.zh-CN.md) 13新增文件回读，原2151项不变。RX7700S完整地图原区域已遮罩6193非Forge，草地启用7810/地下7820；仅副本排除远区普通场景344/342个，两场景单步中位8.05→7.70/9.40→9.80ms，收益不稳定，HOLD，未接入运行版。真实入口短走、旧键、挡架检查PASS；新增完整游戏FPS及Android NOT RUN，保35与37 ZIP，正式地图/冻结/挡架/NO-GO不变，未发APK。

## 2026-12-25 · 02:45 P0-42 非关键世界更新审计（北京时间）

- [3ae2505](https://github.com/rrfdth2-sys/WindStars/blob/3ae2505119e3034fdb15ba9bcceb87fe4544e28d/checks/p0-local-20261224/42-world/README.zh-CN.md) 四新增文件回读，原2147项不变。P0-35草地实走每帧扣除Physics.move之后剩14.087–16.980ms（含铁路）；历史33独立计时再扣铁路后草地0.954/地下1.528ms，尚含必要交互。205草地位置均在鱼群范围外，已有远区跳过。未找到高收益且可安全跳过的世界更新，HOLD；未改运行代码、未复跑游戏，新FPS/Android NOT RUN。P0-35与P0-37保留，冻结红线不变，未签APK。

## 2026-12-25 · 02:38 P0-41 主画面固定支撑合批（北京时间）

- [6667753](https://github.com/rrfdth2-sys/WindStars/blob/66677537fbeac13019829c371d8dd7854f773078/checks/p0-local-20261224/41-main/README.zh-CN.md) 17新增文件回读，原2130项不变；基于P0-35，208固定支撑件合2批，草地/水边主帧与反射纹理零像素差、三角面不变。RX7700S Q1 1280×720主画面绘制1883→1677、整帧4299→4093，静止8.764→9.183、步行9.361→9.442FPS（+0.87%），P95均133.4ms；画面及合批PASS，稳定整图推广HOLD。乘降、挡架、跨界和8合成旧键PASS；草地连续接地仍HOLD，Android/长期/完整制动升降NOT RUN。默认OFF，保留P0-35与P0-37 ZIP，未改正式地图、冻结基线、挡架及NO-GO，未发APK。

## 2026-12-25 · 02:22 P0-40 分区预热审计（北京时间）

- [a933fe6](https://github.com/rrfdth2-sys/WindStars/blob/a933fe6d0988087a347fe6428bca293148238eb2/checks/p0-local-20261224/40-wake/README.zh-CN.md) 4新增文件已提交并回读。复算既有实测每步1414预热检查，其中1182已复用驻停结果，实际格索引草地约4次/步、潮汐0次；全部步前预热只占草地帧内4.58%–4.68%，可省比例更小，未找到明确高收益，HOLD。未更改运行代码、预热、碰撞、画质，P0-35基线/P0-37 ZIP不变；新FPS、乘降、Android NOT RUN。保留安全边界及冻结红线，未发APK。

## 2026-12-25 · 02:10 P0-39 停稳轨件运动标记（北京时间）

- [e97b280](https://github.com/rrfdth2-sys/WindStars/blob/e97b28052b7065f0409311e45b29ab16cedff62e/checks/p0-local-20261224/39-simulation/README.zh-CN.md) 6新增文件已提交并回读。银岭852个停稳轨件仍有Rapier运动标记，隔离零速模式归零；原生求解P50原1.716→候选1.287→原复核1.265 ms，原模式本身波动超过候选收益，HOLD，未改运行源码、未重跑完整世界。完整帧率/真实乘降/Android NOT RUN；P0-37 ZIP校验未变，保持P0-35基线。无正式地图、冻结基线、挡架、通车里程改动，未发APK。

## 2026-12-25 · 02:00 P0-38 反射轨件实例池（北京时间）

- [a12078d](https://github.com/rrfdth2-sys/WindStars/blob/a12078d24c8dcf4f10a212395bd40d7fbad86d9d/checks/p0-local-20261224/38-draw/README.zh-CN.md) 17新增文件回读。P0-35基线，镜面采样后复用原实例池；草地同帧4314→3722、水边4941→2638绘制，反射602→10及2313→10原轨件提交，两机位主画面/反射RGBA零变化，三角面不变。RX7700S Q1 1280×720实测草地行走7.599→8.616 FPS (+13.38%)、P95 170.3→150.1ms、提交55.312→46.871ms，静止7.891→6.903、P95 167.1→250.3ms回退HOLD。一次顺序样本不能外推持续帧率，连续接地仍波动，未达30FPS。三次跨界、潮汐乘降、两挡架/封闭端/8合成旧键PASS；Android/真实档/全线运营/长时NOT RUN。默认OFF，P0-37 ZIP校验不变，不改正式地图或冻结基线，未发APK。

## 2026-12-25 · 01:47 P0-37 完整地图 Windows 候选（北京时间）

- [dd776d9](https://github.com/rrfdth2-sys/WindStars/blob/dd776d95657be8033b9acfac072a08a8a876bcc7/checks/p0-local-20261224/37-preview/README.zh-CN.md) 六新增文件回读一致、原2,097文件不变。P0-35 完整构建，保30/32/34/35，关闭36，原画质/角色/世界；本机 WindStars-P0-37.zip 16,516,966 B，SHA256 9d23d63a3e8e2981263648aac849b7695aed84e60abb6b7476b7312f8fb40dae，112文件校验一致，RX7700S 23.4s进入游戏、退出码0，启动PASS。性能HOLD：同版历史草地行走7.957、潮汐行走12.334 FPS，本轮未复跑FPS；Android、真实档、全线运营、长时 NOT RUN。ZIP及私有素材仅本机，不上传仓库；不改正式地图/主干/冻结版本/挡架，未签APK。

## 2026-12-25 · 01:37 P0-36 世界矩阵复用（北京时间）

- [0b8c1d8](https://github.com/rrfdth2-sys/WindStars/tree/0b8c1d81592ff884386b715f4be40d4c425d81bb/checks/p0-local-20261224/36-matrices) 已提交、20文件回读一致；复用 e47e999 旧矩阵补丁，保留 P0-35 水面采样。同机 RX7700S 完整地图 Q1 1280×720，草地静止6.899→7.665、行走7.533→8.198 FPS (+8.83%)，行走P95 168.0→147.3ms；地下静止14.981→17.724、行走11.436→8.453 FPS（回退，HOLD），地下无反射且两侧均仅更新一次矩阵，未确定回退原因。草地两次更新减至一次；地表、地下同帧画面及地表反射纹理零差异，绘制和三角面一致。双侧三次跨界、实际乘降、8合成旧键、挡架PASS；连续地表接地及整体推广HOLD。末组短断线后四组回执齐全、锁释放，原终端退出码未取回；Android/完整运营/长时 NOT RUN。默认OFF，保留P0-35回退，不将地表收益外推至地下。
- 01:37 实查共享额度4%；按用户要求继续保画质及已有游戏性，不改冻结基线、正式地图、main/develop、PR、挡架及NO-GO，不发APK。

## 2026-12-25 · 01:25 P0-35 水面反射真实整图验证（北京时间）

- [f853b82](https://github.com/rrfdth2-sys/WindStars/tree/f853b82a3d76727992b400f8ae752fe51e89f0f7/checks/p0-local-20261224/35-water)已提交19文件全文回读，P0-34真实完整入口接入M03 5199ac4原修订版，仅远处反射采样无需贡献的静态盒体跳过，原512×320反射纹理、材料、完整画面和物理不改。草地同帧整图绘制6024→4303，反射站场2636→915，草地和代表水边主画面与反射纹理RGB/Alpha均零像素差；水边未产生减量，不外推所有机位。RX7700S Q1 1280×720草地静止7.063→7.175、移动7.512→7.957FPS (+5.9%)，行走渲染提交58.970→53.609ms、P95 161.0→162.0ms略退；正式接入HOLD，默认OFF，保留原候选。实际三次跨界、潮汐乘降、8合成旧键和挡架通过；草地全程接地仍HOLD，Android/真实档/全线运营/急停及升降NOT RUN。
- 01:25实查共享额度5%，用户明确继续且保画质；原P0-36复用尚未在35启用的M03 FRAME_MATRICES旧验证成果，保持同帧像素与真实同机对照。未改正式地图、B25、main/develop、PR、G、挡架和NO-GO，未签APK。

## 2026-12-25 · 01:07 P0-34 固定井架原材质合批（北京时间）

- [a0a1e53](https://github.com/rrfdth2-sys/WindStars/tree/a0a1e53f11c4d7c0f957f4695aab86628f2c017c/checks/p0-local-20261224/34-render)已提交19文件全文回读。基于P0-32（不带31/33），远处274原静态井架盒件按5个原材质实例合批、近处仍原件，保模型、三角面、阴影、材质和所有物理。实际第672步同机位整帧921,600像素 RGB差0，绘制6572→6034，三角面均5,172,876；不等同于所有机位证实。草地同Q1 1280×720 RX7700S静止6.687→7.442，移动6.668→7.346FPS（+10.17%）；移动P95 218.2→180.7ms，静止214.6→223.4ms退，地表连续接地HOLD。双侧各3次跨界及潮汐站实际乘降、双挡架、8合成旧键通过，Android/完整升降/全线行车/急停NOT RUN。正式接入HOLD、默认OFF，P0-30/32原候选保留。
- 实查反射4261/6559绘制，反射站场2636调用，是下一优先项。01:07共享额度5%，明确继续且不降画质；既有P0-35复用既有M03水面反射成果，必须同机位画面和反射纹理、实际水边及整图测试；不降低分辨率、关反射或删可见物。所有冻结红线不变，未签APK。

## 2026-12-25 · 00:51 P0-33 道岔重复检查候选（北京时间）

- [1ba9560](https://github.com/rrfdth2-sys/WindStars/tree/1ba95608f8da33a9bd0b21a94faf88b70f021a24/checks/p0-local-20261224/33-fixed) 已提交回读20个新增文件、10份关键回执。重复到位检查减少1175次，道岔每步1.482→1.171ms(−20.99%)，但同机RX7700S、Q1、1280×720地下行走13.055→12.391FPS（−5.09%）、P95 103.2→109.4ms，静止17.003→15.806；HOLD默认OFF，保留P0-32/30回退。不将局部减时写成帧率收益。地下接地、实际乘降、8合成键、挡架、道岔失效保护与三次跨界PASS；草地连续接地63/80采样，原有问题HOLD。Android、真实存档、全线行车、完整急停及升降循环NOT RUN。
- 00:41用户重申画质不能降低；00:51实查共享额度5%，此前允许继续用完。现有P0-34优先地表约8FPS高绘制瓶颈，同可见外观/画质/分辨率/完整地图，单项区域可见性或批次优化并真实回归，不改正式地图/冻结版本/主干/原挡架/NO-GO，未签发APK。

## 2026-12-25 · 00:35 P0-32 实际移动查询去重（北京时间）

- [03fa168](https://github.com/rrfdth2-sys/WindStars/tree/03fa168916f17b85591e6793bd8ef707d90e25c1/checks/p0-local-20261224/32-query)已提交且回读。从P0-30较优回退出发，不带P0-31；只传递既有排除玩家自己的站台查询条件，移动中全树重建43→4，帧均建树8.484→0.646ms，保留外来障碍、站台失效检测、预热、60Hz固定步。RX7700S Q1 1280×720 同机本轮地下移动10.865→16.799FPS（+54.62%），P95 127.4→84.9ms；静止17.531→16.410（−6.39%）仍HOLD，默认关闭可回退。实际乘降、八个合成旧键、双挡架联锁、三次地面跨界、外来障碍、站台失效检查通过，同第25步首帧摘要一致；既有短暂离地、30FPS目标未闭合，完整载客线路、急停/升降循环/Android NOT RUN。
- 00:35真实共享额度6%，用户允许继续，既有P0-33围绕剩余真实热点，不重复做已闭合的查询重建问题；原地图、B25、G、main/develop、PR、Android签发、挡架及0–5.8m NO-GO保持，未发APK，新轨0m。

## 2026-12-25 · 00:15 P0-31 银岭站场候选与性能回退（北京时间）

- [eb0043f](https://github.com/rrfdth2-sys/WindStars/tree/eb0043f30d56f935585271526353239ac1ac0b90/checks/p0-local-20261224/31-neighborhood)已提交回读。仅银岭站场固定轨道简化，原视觉、移动道岔、挡架、60Hz固定步不变；全世界注册28485→27201、乘降后启用10342→9107。Q1 1280×720 RX7700S同机地下静止21.412→22.426，行走12.581→11.688 FPS（−7.1%），行走P95 120.9→109.3ms、步求解6.935→6.356ms；按需查询树重建53→61次，原因未闭合。630/630原生轨头支撑、原东西道岔回锁、双挡架、实际潮汐乘降、8合成旧键、三次地表跨界通过；既有短暂离地及平均移动帧率回退，HOLD，默认OFF，不纳入较优P0-30。完整线路行车、急停/升降长循环及Android NOT RUN。
- 00:15实查共享额度6%，用户此前授权继续。P0-32基于P0-30，仅针对短真实移动采样中的查询树/CPU重复操作等确证热点，保原游戏功能与可回退候选；不刷登记数字，不改正式地图、main/develop、B25、原G、PR、挡架及0–5.8m NO-GO，不签APK。

## 2026-12-24 · 23:56 P0-30 地下连续土建代理（北京时间）

- **P0-30** [d489d157](https://github.com/rrfdth2-sys/WindStars/blob/d489d15751bed0ab37960f4837dcbfa2b3b9fd8f/checks/p0-local-20261224/30-civil/README.zh-CN.md)，封闭线路10个施工区均处理。实心土建盒17,874→3,528代理；Forge注册52,211→28,813→14,467（累计-72.29%），潮汐站活跃2,897→2,395，全世界活跃10,717→10,215，非Forge7,820活跃/14,018注册。保留全部52,211视觉实例、原轨头/枕、挡架和60Hz步进；施工线仍封闭，新轨0m。
- 同机Q1 1280×720 RX7700S一轮P0-29→P0-30 A/B：地下静止18.142→24.214、往返8.856→12.099FPS（+36.63%）；P95 90.9→54.6/145.1→115.1ms。草地静止8.186→7.992、往返8.639→8.826FPS，静止略退。地下静止求解器7.001→6.099ms/步，模拟38.68→26.12ms/帧。两版实际潮汐乘降、隔离43断面215探测、轮轨、制动、挡架、合成旧档通过；草地两组短暂离地后恢复，正式接入HOLD、30FPS未达。封闭实车/全程道岔升降/用户真档/Android NOT RUN。初版诊断全唤醒，记录HOLD勿接入；修正版无侵入计数已复核。
- 23:56实际共享额度7%；用户授权继续。P0-31集中真实活跃物理负载，分类远区、非Forge与无效运动学更新，择高收益可回退工法，同机同画质验证。B25及正式地图/主干/PR/原G/Android签发/挡架/0–5.8m NO-GO不动。

## 2026-12-24 · 23:42 P0-29 全图同画质实测与继续扩大授权（北京时间）

- **P0-29** [e57932e](https://github.com/rrfdth2-sys/WindStars/blob/e57932eda46cde8cb05f0b8d47ab6274d7ca0f50/checks/p0-local-20261224/29-forge/README.zh-CN.md)，远端22文件回读相符。私测完整世界可运行、正式推广 HOLD；封闭施工线 1040.451m 上18条普通边 [40.657,961.900)m 约921.243m，原两端、站台/道岔/升降以及挡架独立体保留。5952埋入螺栓仅渲染、17964轨腰/轨底/轨床/垫板盒合518闭合表面组；保留4996轨头、1488轨枕及原土建实心盒，视觉52211实例、材质和矩阵不变。Forge注册52211→28813（−44.81%），公共站点启用3520→2897（−17.70%），草地整图注册66225→42827；不把封闭线当作通车。
- 同 Windows RX7700S/D3D11/独立无头 Edge、E21+P0-22/23、1280×720 Q1、DPR1、倍率1 一轮原入口实测：草地静止7.310→7.349 FPS、往返7.783→8.228、潮汐地下静止18.968→20.761、往返9.561→11.227；P95 分别173.6→175.5、161.5→147.6、84.9→66.7、139.4→127.4ms。地下静止求解器每步7.053→6.514ms。均未达30FPS；草地每帧追6步且绘制6556次，仍较慢。四原入口加载、两次真实潮汐站乘降、隔离承托/制动/挡架/异常合成档案通过；两组草地均短暂离地并恢复，接地原因HOLD。封闭线实际通车、完整道岔升降、用户真实存档、内存、长时稳定、Android NOT RUN。
- 用户23:23明确允许继续用剩余额度，23:41要求迅速推广全图地下并大量削减碰撞。23:42实查8%，现有P0性能线继续，优先剩余碰撞中的细碎静态/重复件、简化承托代理及活跃物理负载，目标按游戏功能等价而非毫米级复现。保留P0-29私测可回退，其他正式地图、B25、原G、main/develop、PR、挡架与0–5.8m NO-GO不动。新轨0m，未签APK。

## 2026-12-24 · 23:01 地下 Forge 碰撞体游戏等价验收与限额收尾（北京时间）

用户 22:29、23:00 明确放宽非关键物理数值一致性：以游戏外观、实际运行与必要玩法为标准，允许稳定的非关键误差；优先过滤无实际玩法作用的独立装饰碰撞、重复碰撞，保留轮轨、承托、制动、道岔、升降、步行、上下车、联锁、旧存档和冻结边界。历史 HOLD 不改写，功能未测仍记 NOT RUN。

- **P0-27** [b9a83de](https://github.com/rrfdth2-sys/WindStars/blob/b9a83deabfb425a514a781f0cc96cc7a87d8f924/checks/p0-local-20261224/27-gameplay/README.zh-CN.md)：360–460m 隔离样段注册碰撞 5011→2466（−50.79%），原角色三组120步接地、4660轮位支撑/侧最大2.59mm、6498连续扫掠/侧、制动通过；52,211视觉实例不变。原P0-24空心网格内部语义差异仍保留历史HOLD。P0-25非关键箱体扩展360步有峰值姿态差异、最终静置稳定；仅原生夹具功能等价，不作为注册减量或实机验收。
- **P0-28** [2c3dc44](https://github.com/rrfdth2-sys/WindStars/blob/2c3dc44498e6a73e272274fb24bc67c9316500b4/checks/p0-local-20261224/28-west/README.zh-CN.md)：新增460–560m下坡反弯段，累计两段200m分别隔离验证。注册5017→2490（−50.37%），段末活跃4694→2325（−50.47%），Forge末活跃8637→6268（−27.43%，仅对应本试验）。保留52,211视觉实例和原60Hz固定步；两组160步接地、轮位承托、扫掠、四次制动、挡架、10异常合成存档拒绝通过。两组起步原轨枕重叠于第3步解除。完整同版游戏、正式实车、乘降/道岔/升降、设备FPS及内存 NOT RUN，正式接入 HOLD；私测开关默认OFF；未开放封闭段，未增加通车里程。
- **E21 实机收尾回执** [135f685](https://github.com/rrfdth2-sys/WindStars/commit/135f68550eee432a012bc9f0a33a8e166fe2a28f)：Windows短测 D19→E21 静止3.958→4.555 FPS、运动3.570→3.825 FPS，运动P95 339.2→302.2ms，仍HOLD；原始召车16.887m、乘降、联锁、退储、8合成旧键恢复通过，原会话中断及接地差异未证明解决。Android NOT RUN。
- 23:01 共享 Work/Codex 实查 **8%**，credits 65；进入原限额最终针对性测试与打包，冻结新增实现与派发。现有独立候选和 A 回退包保留，不能将两个样段或各项收益虚构为全图实测。正式地图、main/develop、PR #1–#6、G/B25、Android签发、原挡架与归档0–5.8m NO-GO均保持不变；新轨0m。

## 2026-12-24 · 20:06 限额综合交付收口（北京时间）
用户18:13实报11%，18:43、19:56实报10%；此后未实查，不自行估算。当前停止实现，保留全部原始有效成果和运行回退版。

- **P0-25** [1abc390d](https://github.com/rrfdth2-sys/WindStars/commit/1abc390d0b351d21abadb84f4eaad60b76bf1911)：北弯100m的644螺栓几何包含5152角通过，最小Float余量0.9965mm；7跨格件保留，屏蔽637后454.186m原箱体接触冲量变化，6步偏差13.154mm，落体从32步起差异，初始重叠并列命中改变。48原生步均值17.311→13.601ms、快照不变，但安全HOLD，**全部644保留**。72步入口、81探针、8合成旧键和图像PASS；READY接收状态未测HOLD，屏蔽版FPS、实车、Windows、Android NOT RUN。
- **P0-26** [461d529c](https://github.com/rrfdth2-sys/WindStars/commit/461d529c534a1726d6ac340d43819d9e19c17c09)：固定Rapier 0.17.3 JS/WASM绑定无Compound构造（不可外推所有上游版本）。三代表位置共享固定刚体测试，实心体10→10、固定刚体新增0→3、原分区可登记10→0；初始重叠、原箱体、落体姿态无过滤查询一致；数量/登记门失败HOLD，不扩到100m，不改运行源码。动态/性能/实车/Windows/Android NOT RUN。三个地下减量方案P0-24/25/26不合流、不推广，保留52211原始实心碰撞。
- **核心最终交接** [fbefccf](https://github.com/rrfdth2-sys/WindStars/commit/fbefccfe255a07fbdc58aa318276027f387084dd)：E21 Review ZIP 50,481B/21文件，SHA256 7455c6fd8688fd173fedf8a1283e712ab2a4d6696cd7ecb8f9dfdba207f7adb5；从文件库取回逐字节核验，已交用户，**源码补丁与验收资料，不是安装包**。原 A 完整地图16,508,000B/111文件文件库回读匹配，SHA256 9bb9dc4d0ed713bdef5f7495d2630bed9e27101de6ee12e90fb58dd259a8fa6f，原WebView2短路径READY30.9秒；用原ZIP，解压新短路径，保留game及三个DLL并运行WindStars.exe。该候选历史草地往返、矿车乘降联锁、8合成旧键通过，非60FPS。
- **最终边界** Windows离线，云端缺874项精确原始输入；E21四文件补丁/关态/原生限定验证通过，接地/乘降/实际整机联合性能HOLD。未构建新整图、未复测真实GPU/Android、未签APK。P0-22至26全未接入；不把局部提速叠加，不把有缺失输入的云端当用户真机。恢复Windows后优先读取原有 evidence/map-p021/edge-5XIHIS/receipt.json、两原PNG及会话90829结束状态，避免重复压测。正式地图、主干、G/B25、PR、双挡架/0–5.8m NO-GO、旧档、新轨0m不变。停止消耗开发额度，待设备恢复及确知最新额度再进行同版实际验收。

## 2026-12-24 · 18:06 地下 Forge 碰撞源头试验（北京时间）
用户16:45、17:35实报共享额度12%；其后未实查，不估算。17:43指令集中优化地下52,211碰撞体，先100米隔离，首轮争取50%，70–90%须安全证据支持。冻结新增功能，不开新任务线。

- **P0-23** [73ddb3e](https://github.com/rrfdth2-sys/WindStars/commit/73ddb3e32ed42cdfa07b80fe6457f70aa12cc854)：云端同画质 P0-22→23 固定步静止轨道重复读取1429→247，均值2.075→0.654ms，P95 7.6→2.3ms；113472跳过项复读一致，96步轨迹/双向跨界/81探针/双挡架/8合成旧键/第24步整帧像素PASS。求解P95 84.0→86.4ms，整体收益HOLD；原攀爬点、Windows/Android/联合未测。独立补丁6230B，VITE_WS_PRIVATE_P0_DOCK_LEAVES=1 默认OFF。
- **P0-24** [23a5581](https://github.com/rrfdth2-sys/WindStars/commit/23a55814e47d876d91062e6c72e0b51a5c976675)：地下北弯360–460m，XYZ (155.722,-22.563,-85.705)→(68.974,-15.180,-45.212)，5011→2466（-50.79%）；地表同100m为20个共享网格（跨界网格去重，含与地下不同的土建任务）。全Forge注册52211→49666，样段预热活跃3100→1528，近区求解均值16.814→15.725ms、P95 31.939→26.336ms；RSS增量79.18→74.79MiB、快照8,006,362→10,196,231字节（+27.35%）。真实地表入口双方Forge激活4210，读图后仅7个间隔1.203→2.059FPS，不能确定归因或外推整帧。完整画面像素、轨头/净空/支撑/壁面/侧道48步通过。但三角面替代实心盒导致2592个中心命中→1，4044射线中787距离变化，最大0.002265mm，落体末步偏差0.9033mm/0.09836m/s，36句柄改变，故**HOLD，不推广、保留原实心盒**。地下实车运行、Android、Windows NOT RUN。实验补丁默认OFF，仅隔离取证，不合流。
- **后续安全候选** 样段644螺栓盒共5152角完全包含在对应原实心垫板，最小内余量0.99747mm；保持垫板实心理论减644（12.85%），仅包含几何证明，尚未独立验证接触、查询/句柄或性能。未发现原生完全相同的重复注册；地下全段细分钢材/轨床0.37m、枕木排0.62m、洞体0.35m。不得将空壳方案携入可玩版本，安全优先于减量数字。所有正式地图、G/B25、主干、PR、挡架、旧档、0–5.8m NO-GO、新轨0m、APK签发不变。本轮现有线程已收尾，等待最新实报额度。

## 2026-12-24 · 16:36 云端性能优化阶段收口（北京时间）
15:09 用户实报共享额度17%，其后未取得最新读数，不自行估算。15:22 用户确认 Windows 暂不可用、转云端。现有三条隔离线均完成本轮，未新增线程。以下指标为不同候选独立结果，不相加；Windows 与 Android 整帧目标未达验收，既有稳定 A 保留，不默认启用实验项。

- **P0-21** [ebb8962](https://github.com/rrfdth2-sys/WindStars/commit/ebb89623372c240650f5bf95187ceb2efb0f532d)：RX7700S Edge Q1 1280×720 完整地图 D19→21 真实移动 4.731→6.549 FPS，P50 216.6→140ms、P95 253→192ms。42 个对齐固定步全查询重建 14→1，平均树更新时间 31.99→2.21ms；有序运行存在负载差异，不宣称单因果。32m 地形更替 66,225→66,219→66,225 为正常共享块保留与退役/新增，非丢失碰撞。81探针/10原生/挡架/跨界/8合成旧键/同像素通过，接地历史回归 HOLD；默认OFF 103文件与D19相同。
- **M03 同帧矩阵** [e47e999](https://github.com/rrfdth2-sys/WindStars/commit/e47e9999281e6e4115305f9a882214ffbfaa4eee)：本机 Q1 同机位20交错对，17对更快；全场景遍历2→1，CPU提交P50/P95 58.6/78.8→52.3/67.4ms，GPU查询38.98/53.48→33.19/42.64ms，绘制6635/三角形5266048不变，主画面和反射覆盖RGB零差异。默认OFF逐字节一致；持续整帧和Android未测，旧镜面实验保持OFF。
- **M03 水面反射样本裁剪** [5199ac4](https://github.com/rrfdth2-sys/WindStars/commit/5199ac4c8317842474c47dfaadbc929b450591b1)：独立静态站场反射绘制2549→733、三角形30588→8796；固定56°恒色覆盖前/转/回/近机位零像素差异，不是完整画面光照验收。原生/类型/补丁可逆PASS，默认OFF 93产物逐字节一致，完整世界启动52,211封闭构件PASS。完整WebGL配对超时410秒，整帧/shadow/P50/P95与云端/Windows整体源码摘要差异HOLD。RX7700S、Android NOT RUN。
- **P0-22** [04ef570b](https://github.com/rrfdth2-sys/WindStars/commit/04ef570b1cf4580e05ffd59bcd45d3540d4f70cc)：云端Q1 1280×720 SwiftShader全图各288固定步，封闭区完整扫描408646→69030（-83.11%）；预热均值10.11→3.92ms（-61.29%）、P95 25.1→11.3ms，3秒安全预热检查408646不变。81探针、288步碰撞轨迹、双向跨界双挡架联锁、8合成旧键、第24步画面一致PASS。返程换块连续接地11步；第151步接触原有meadow-stone、152/161步原生攀爬竖速+3.28m/s、162松键离地、182恢复支撑；该具体云端现象不代表历史Windows接地PASS。物理三文件独立补丁8238B，仅匹配前像，VITE_WS_PRIVATE_P0_DOCK_SWEEP=1，默认OFF。勿与Windows断线未提交补丁叠加；E21联合/本机FPS/Android/APK NOT RUN。
- **E21 联合** [3b66a73](https://github.com/rrfdth2-sys/WindStars/commit/3b66a73c3637006a87b28a4826901c8cad9a14e0)：41 Git对象、D19基础四文件补丁正逆向及交换顺序、四模块OFF产物与D19字节一致PASS。Rapier射线10组/跨越64步/25检查、Three矩阵恢复与异常退出13例PASS。Windows两版已采往返，矿车最后见finite-approach，断线会话最终结果未取回；恢复优先读取原 evidence/map-p021/edge-5XIHIS/receipt.json，不重复压测。接地/同车乘降/联锁/8旧键终读HOLD；云端联合全图/实际GPU/Android NOT RUN，稳定A仍保留。正式地图、冻结G/B25、主干、PR、挡架、0–5.8m NO-GO、新轨0m均不变；未签APK。
- 结论：本轮三条云端任务收尾，未达到30/60/120FPS验收，不将局部优化提升冒充最终帧率。待用户最新实报额度再调度，Windows恢复后先取原始回执及同机同画质验证；不重开专项或重复无判别力测试。

## 2026-12-24 · 13:57 性能攻坚阶段收口（北京时间）
共享额度实查18%（不等于Dot额度、不得推算其后消耗）。60/120FPS、移动流畅度仍HOLD。冻结约束、B25、原G、5.8m NO-GO、新轨0m、正式主干与Android签发均不变。保留同画质真实证据及完整地图可运行候选，不将专项Q0提升冒充正常画质Q1或合成独立改善。

- **P0-18** [69aede0](https://github.com/rrfdth2-sys/WindStars/commit/69aede0cb1ed99b89fc8a996b7ba4f45b79ecb9a) 本机RX7700S Q0 653×361同机同画质实测6.236→7.565FPS、帧隔160.36→132.18ms、非Rapier模拟58.09→32.28ms、停车道岔检查每步7.038→0.619ms，六固定步不变、PNG字节一致；81探针、26原生、8合成旧档、跨界及挡架PASS。原大跨越计数仍HOLD（后续19修正）。两文件 parked-occupancy.ts、m02-transfer-native-fixture.ts，VITE_WS_PRIVATE_P0_CLEAR_MEMO=1，默认OFF。
- **P0-19** [651e0b0](https://github.com/rrfdth2-sys/WindStars/commit/651e0b090ef84858b252f9e8244df6e2530324e7) 实际第20步执行，全唤醒后统计漏记；修正计数保留原断言，64步25对照与42步落体一致。第16+18可独立运行，不需要第17；26原生对照、形状查询1932→968，两Q0入口图像与81探针/跨界/挡架/旧键通过，未重测FPS。高质、真实升井、Android NOT RUN。
- **C18 综合** [9539304](https://github.com/rrfdth2-sys/WindStars/commit/953930419ce84deb7ed3aa10212eb0dbdc28044e) 18独立接入B、不启17和反射；Windows短路径宿主READY24.3s。实际Edge Q1 1280×720 B4.641→C18 4.511 FPS，P95 268.7→295.4ms，非步进模拟59.95→35.23、求解73.42→88.12、渲染51.60→63.85ms。整帧性能HOLD，同帧图像字节同，26原生/跨界往返/原车召回乘降/拒绝危险收板/退储刷新/8合成旧键PASS。ZIP 16,511,162B、SHA256 D37DB60AE06EADFB743A83170989726F9F05E7F0A0F27E5A7C1B2F4C54D12959。保留实验不默认。
- **D19 综合** [7387e8d](https://github.com/rrfdth2-sys/WindStars/commit/7387e8d36029b6c9b4d21c3d268114db566dcc23) 独立Windows READY23.6s；Edge Q1 1280×720 C18→D19静止5.415→6.152FPS/P95 217.3→190.0ms，实际走路5.057→4.560FPS、P50 187.6→205.9/P95 235.5→319.2ms。原第20步/64步25对照/42步落体/跨区返回、矿车乘降联锁/8合成旧键及同帧图像通过，但移动性能HOLD。D19 ZIP 16,512,459B、SHA256 8ba568accb5244595a02d32187f130b11d16d061882abc54f62afd3c8e22af24（构建回执）。A与C18原ZIP哈希未变；真实高质与升井、Android未运行。
- **P0-20 移动回退复核** [fdd9416](https://github.com/rrfdth2-sys/WindStars/commit/fdd9416768fff899432f81ecfa9a4f4762061d0c)：原配对增加303.5ms，70.3%集中返程过零前后两区间。反向补测15对齐区间中值 C18 225.2ms/D19 195.7ms，未稳定复现原回退；两版35次全树更新、D19无新增区域激活/失效/求解旁路，尚未证实区域切换为成因或有安全去重。两版跨界库存均66,225→66,219→66,225，固定数量断言失败保留；D19最终旧档复读未完，松键后落点不同；整体HOLD，无运行代码变更。不要以该补测作为D19默认上线依据。
- **本轮交付判断** 已有完整地图Windows A稳定候选（启动验证而非性能达标），保留源与真实可回退ZIP；C18与D19只作为有实证的实验对照。无法宣称地表—地下全网实车或Android已验。保留后续根因证据而不在缺乏可判别收益时反复微调或消耗额度。所有正式版本、主干、PR、挡架与应用签发冻结。

## 2026-12-24 · 12:49 综合候选与性能专项交接（北京时间）
11:58 用户明确全力攻克性能：保持完整地图、现有画质、近景模型、原材质与光照，不用删图、降分辨率或限制探索冒充提帧。真实共享 Work/Codex 12:49 为23%（非推算），15%冻结新增、8%最终验证打包、5%停止开发；不增线程。桌面60 FPS目标、30 FPS阶段门、120 FPS远期目标，均未达到。逐项区分原生、真实本机硬件Web、Android；不同独立候选结果不得相加或宣称同一构建PASS。

- **M02综合版** [a3394ae](https://github.com/rrfdth2-sys/WindStars/tree/a3394aed469a43d5ff1b0d1fa103577963400cf9/checks/m02/local-m02-train-ux-20261224)。P0-14稳定包+R20、M02、C03、M03+C、M04-A+B+D，9次提交44文件远端回读。Windows独立ZIP实物16,508,000 B、122条目，含WindStars.exe；SHA256 9BB9DC4D0ED713BDEF5F7495D2630BED9E27101DE6EE12E90FB58DD259A8FA6F。Windows宿主同ZIP READY 30.9s。真实本机Edge Q1 1280×720 A稳定2.701→B联用3.876 FPS，P50帧间隔375.7→246.1ms、P95 422.8→348.0ms，绘制7862→6566、求解136.6→95.6ms，同机位截图逐字节一致。原矿车召回16.887m、乘降、车内转向、联锁拒绝、退储、刷新及8个合成旧键 PASS；稳定版探索93.035m往返。车内草花遮挡、长目录存储、实验关态重建哈希、性能HOLD；B仅实验P0-15/16+静态合批，第17只预检未接入。正常更高画质、真实载客升井、Android NOT RUN。保留ZIP但暂不当作流畅成品交付。
- **P0-14～17** [7ee4e10](https://github.com/rrfdth2-sys/WindStars/commit/7ee4e106d897eaca7d7da8b48dea2b1641c50a6f)：Q0草地4315→2767绘制，2.205→2.720 FPS，RGB零差异；[f76fea0](https://github.com/rrfdth2-sys/WindStars/commit/f76fea0eb4e6157877d2b0ebb8e3d0fa55ed3d75)：24m→6m封闭格，活动封闭碰撞5816→3520、完整库存66225，每步26.61→19.13ms，2.758→3.301 FPS，启动11.772→15.333s HOLD，默认OFF；[1f307fb](https://github.com/rrfdth2-sys/WindStars/commit/1f307fb63ebe71202cd17f5336c78b0638ebf0b0)：RX7700S Edge硬件D3D11，固定Q0 653×361同画质2.949→5.074FPS，建树每帧6→1，求解130.7→86.6ms，固定6步不变，81探针与旧档/双挡架/跨区运行、逐字节截图通过；活动17529，库存66225。P0-16依赖完整第15 sealed-cells及Rapier 0.17.3调用序，不叠其他查询包装器；[9ea8aba](https://github.com/rrfdth2-sys/WindStars/commit/9ea8aba7a13f40fc6fa38b8336fd7f09aea052f8)：同Q0 5.321→5.741 FPS，求解活动碰撞17529→11336，完整库存66225、帧外还原原集合，求解81.25→63.42ms，均6步，截图字节同、81探针/25原生/跨区回归/旧档核验通过；首个合成大跨越计数异常HOLD。第17默认OFF，实际高质、载客升井、Android NOT RUN。剩余求解63.42和其他模拟61.56ms；继续针对非步进模拟去重复工作，保全图安全。
- **M03纯视觉性能** [5c06ce2](https://github.com/rrfdth2-sys/WindStars/commit/5c06ce22cfc652ad7afcfe46483022dbfa714515) Q0绘制2767→2012，Q1 7504→6635，554933像素零RGB差，同三角、反射/阴影、物理摘要；提交23.2→19.4ms但实际2.37→2.72FPS，稳态HOLD；静态合批仅可选开关。反射合批 [299805f](https://github.com/rrfdth2-sys/WindStars/commit/299805f18ea04cc69a81a95b7d1e34da1a7baf40) Q1整帧6635→4332、反射4280→1977、同5,266,048三角帧/反射像素零差，但提交49.4→57.0ms，FPS2.86→2.43，性能HOLD，默认OFF；综合及Android NOT RUN，不用调用下降代替帧率。
- **内容合入前验证** C03 [dfe7baa](https://github.com/rrfdth2-sys/WindStars/commit/dfe7baa6e86bb6b177f7e0fa3bfe7477a5e0033d) 28动作保留、操控42/42伤害25/25起停32/32反馈54/54，完整世界10/12 HOLD；M03+C [8fc40fa](https://github.com/rrfdth2-sys/WindStars/commit/8fc40fa6e84131661f7182e5595266795b9b0295) 四构造、6个GLB哈希及0新增碰撞/点光，默认OFF93文件字节一致；M04-ABD [68fba38](https://github.com/rrfdth2-sys/WindStars/commit/68fba3883efae8b87afbae7d980cad8742a45209) 六区324实例/4材质28批次，68,783三角（全LOD），0碰撞/刚体/光、OFF95文件字节一致，保留旧站台HOLD。M04-D [6609965](https://github.com/rrfdth2-sys/WindStars/commit/6609965fc445cf772a54085342a9f178604eea75) 归燕隘176.32m往返、晒染坡62.19m同车回乘、轨迹哈希一致；原桥南遇敌及站台接缝HOLD。以上先独立验证，后综合真实边界见首项。
- **冻结与回退** B25 / 原G / 正式地图 / Android签发不改，main/develop不合、PR#1–#6不关，0–5.8m归档NO-GO、双挡架保留，新轨0m。所有候选源证据于独立分支，不上传私人资产或构建产物。后续同版正常预设运动路线、帧间隔P50/P95、原车/旧档回归，未达60fps实判HOLD；不承诺启动或真机流畅。

## 2026-12-24 · 11:25 限额收尾与集成候选交接（北京时间）
用户11:20正式限额令；11:20共享额度实读36%，11:22用户提供35%。不新增线程/专项/非必要功能，原10线完成当前阶段即暂停，15%冻结新增功能、8%最终验证打包、5%停开发；以现时真实读数为准。优先区域渲染/阻断探索/安全铁路，保留B25、正式地图、原G、Android签发、旧档、main/develop、PR#1–#6、0–5.8m归档挡架。所有以下成果为隔离候选；不可将独立验证拼成全网通过。
- P0 [8b019b5](https://github.com/rrfdth2-sys/WindStars/commit/8b019b5389eec305bc73e06275aa16210ddd1596)本机RX7700S Edge Q0：草地5,541→4,317绘制；封闭Forge主相机保守覆盖剔除40,719→8,018实例、阶段13三角2,660,316→2,267,904，同帧RGB差0。93个24m封闭物理格、库存66,225/求解启用19,825；近区预唤醒、完整索引/挡架保留。短测草地1.235→2.261 FPS、潮汐1.292→2.521，合成地下旧档单次启动114.356→17.833秒；稳态帧率HOLD，Android NOT RUN。继续实际局部视野、材质实例、LOD和前方预载。
- 云R10 [fb9f6bb](https://github.com/rrfdth2-sys/WindStars/commit/fb9f6bb750b8144b8a4bbf2fa2794609a4183383) 200个原生站场夹具79占用/121空全等，58,462→8,809查询；真实全图固定步347.833→131.833（−62.1%）；稀疏软件Chromium帧率HOLD。R2原车召车16.886921m、踏板、步行入车、落座成功，正常刷新可见干地但READY超时，刷新后旧键比较未完成，原井复验NOT RUN；保留R1/R2失败记录，不因省额度弱化断言。R10不作已通过整合。
- M02 [8c24c76](https://github.com/rrfdth2-sys/WindStars/commit/8c24c767395a6283ba941299116a116977a77b02)调速/乘降/车内镜头系列；[dc0a47d] 安全回落单步2.085→0.101m、原车召回16.887m；[d1cd1a4] 下坡超限850→0/960；镜头车外2.502m→内壁内0.318m、9拒绝/3自动返回，封闭客车往返各18.739m。自然路肩HOLD、原生验证，Web/Android NOT RUN。最小22-runtime.patch基于dc0a47d，SAFE_BOARDING/CABIN_VIEW开关隔离，不合宽车厢。
- M02 [071ea3a](https://github.com/rrfdth2-sys/WindStars/tree/071ea3a09202d287bf5649ebb00ffb9726763a29/checks/m02/cloud-rail-cartography-20261224) 真实R8轴线 2584.483318m（L0 1506.724277/L−1 206.908248/L−2 870.850793），含封闭Forge 1040.450733m。122节点104边17站位6道岔2升降。32项测试及五层地图像素通过，图册已交付；全网连续运行HOLD，新增轨0m，0–5.8m仍NO-GO。
- M03 [fc847d1](https://github.com/rrfdth2-sys/WindStars/commit/fc847d1faf6f1abc8f083914878bc18f7c86ed16) 听水洞往返原生、偏差7.1/11.6cm，乘降净空/冷启等HOLD；[347d4f6]月弦观景架1.023m净空、零碰撞/点光。默认OFF；Web/Android NOT RUN。
- 工坊 [088a935](https://github.com/rrfdth2-sys/WindStars/commit/088a9354f4f7632decec0664436c6e36489f220b) 私有本机37 .blend/42 GLB/13项目、26分区106,460放置；R20骨骼65动作28、真实Forge两村落配方+命令第三变体。11 E10-B请求HOLD，任意编辑通用回写/全图替换未验。
- M04-A [1a99603](https://github.com/rrfdth2-sys/WindStars/commit/1a99603a95230c0a5245de5c2535644093d779dc) 双地表区域219株、1材质12局部实例批次、36,930三角、两Forge参数变体、3,526采样/1,961步等同，ON+61,082B，OFF等同。M04-B [c4469dc](https://github.com/rrfdth2-sys/WindStars/commit/c4469dc6124b38c9b4e56e85e301decc37293fa9) 两矿区108.016m/1,892步原生、155承托102墙锚、完整步道净空4.291/1.144m、共享一材质37实例，OFF等同。M04-C [9765031](https://github.com/rrfdth2-sys/WindStars/commit/9765031c9158f126fef6f172adfe874bd10a46a0) 民居/木仓真实近远LOD、可编辑Blender，木仓519支持点6008步，阁楼与铁路包络相交不建；双栋组合未验。三个景观线零新增碰撞及实时点光，真实Web/Android NOT RUN，未并正式地图。
以上已停工线只保留整合，就绪候选统一来源、版本和依赖，避免重复重测。最终仅交隔离综合预览，实际不能验证的功能默认关闭/HOLD，绝不当成正式签发。

## 2026-12-24 · 09:26 R8 原井同版复验（北京时间）

[1ac8029](https://github.com/rrfdth2-sys/WindStars/commit/1ac8029b49a7f070cedfc9d74837a7c09718a0a8)：与上一批 R8 银岭换乘使用同一个95文件 ON 构建。原 Tide 车真实触控登乘、原道岔切换、载人上升58.43519482333088m，3019移动步、带针运行0，高侧固定轨驶出端口4.392302414189018m，19移动采样、864轨头读取，s43.25061m处停稳且拒绝非安全位置下车；六个旧合成存档键不变，两个安全挡架在位、52211原碰撞保留、无故障。本轮仅升井与驶出，不宣称R8下降/全网联运。原始 R4/R5 往返另记录。R9继续读取剩余空间查询来源，非放宽联锁。帧率HOLD、Android NOT RUN、冻结原基线及归档段不动、未合主干未发APK。

## 2026-12-24 · 08:05 早间交接 · R7/R8（北京时间）

- [R7 bb9dc5d](https://github.com/rrfdth2-sys/WindStars/commit/bb9dc5df2e1e9dac42ceb795b743f31e197a52a9)：只读计时，450步/636300刚体访问，安全守卫累计1419.3ms（3.154ms/步）；235725查询包围检查302.5ms。计时含附加控制窗口与开销，不能与单帧直接相减。Rapier P50 167.7ms；普通固定步与查询仍是主要优化方向。
- [R8 e66570e](https://github.com/rrfdth2-sys/WindStars/commit/e66570e03212b50b98dbbd5ce3c5e890f307416e)：银岭封闭接收端两道岔占用，原始每臂23细盒查询由包住全部顶点、外扩50mm的宽盒作预排除；宽盒阳性或不明仍逐项原查询，保留原筛选顺序与安全联锁。0/audit/1原生隔离夹具650姿态、1300反馈（185占用/1115空）全等，2144次宽盒阴性逐项验证全通过；细查59800→10488，含宽盒13088（−78.1%），物理快照/原道岔动态206帧每模式全等。
- [R8 d60954d](https://github.com/rrfdth2-sys/WindStars/commit/d60954d1ea8e5f4225c0676c39e33bc96df59683)：完整95文件世界OFF/ON固定低画质265×146实触控，空间查询172865/330步→139829/402步，平均523.8333→347.8333（每步−176，−33.6%）。相同软件环境全帧模拟P50 333.6→238.7ms；转视角样本3/7不足，**流畅度HOLD**，不得当作手机/Windows GPU帧率。
- [R8 ef75f30](https://github.com/rrfdth2-sys/WindStars/commit/ef75f30933ef553dbd5a2f4b44686c6fca0cb0a1)：同一R8 ON完整构建银岭原矿车实际触屏召车、放踏板、步行入车、落座 revision1、普通刷新安全回原站台PASS；支撑gap=0.010195770263671883m、法线Y=1，6个旧合成键及其他三车不变，接收端仍封闭，无异常，两个挡架激活、52211原碰撞保留。不宣称全网贯通或原井R8往返通过。
- Windows 三任务的最终远端阶段仍为 P0 [346c498](https://github.com/rrfdth2-sys/WindStars/commit/346c4987ba515982b835f61fe31fa4a7da16453a)、M02 [365bd37](https://github.com/rrfdth2-sys/WindStars/commit/365bd3707bf8163ff480c8e6587740cc3655a985)、M03 [ca8bba6](https://github.com/rrfdth2-sys/WindStars/commit/ca8bba687e99947db3a4bcda15cc1014ed1df62b)。电脑离线，P0第六阶段待原回执；真实本地Edge/Android未验。

保持全局红线：不动正式地图或B25，不合主干/关PR，不恢复0–5.8m档案轨接，挡架保留、新轨0m、不发APK、Android NOT RUN。仅隔离证据与候选补丁，不代表正式版本放行。

## 2026-12-24 · 06:50 R6 回归与固定分辨率性能补记（北京时间）

- 同一 R6 ON 95 文件构建：[bc66772](https://github.com/rrfdth2-sys/WindStars/commit/bc6677222b5e6d7b0db4101af348a4da71b7e040) 原 Tide 载人升井 +58.435194823m、高侧固定轨出口 +5.243172414m；3019 次实际升降移动步、带针运行0、816 次轨头读取；不安全下车实拒，6个旧合成键一致，无异常。范围仅原车升井与高侧固定轨，不是车场轨接或R6完整往返。
- [40b4b94](https://github.com/rrfdth2-sys/WindStars/commit/40b4b94128e2b7a128ee5f09ed1340ece751a01f) 实际软件渲染 Chromium 固定最低画质，关自适应，OFF/ON 各6次实触屏记录，同265×146分辨率，47/45帧（真实转视角各12帧）；转视角 DrawCall P50 3194→1912（−40.1%），帧间隔P50 1066.6→950.1ms，P95 1500→2166.6ms反而变差。六旧键一致、无请求与页面错误、保留52211个封闭Forge碰撞体、远端只启用2挡架。**性能流畅度 HOLD**；非 Windows 硬件或 Android 真机，不能据此发版。
- 下一步 R7 只读分项计时，区分旧安全守卫／原生求解／空间查询和渲染耗时，避免简单降低画质或削弱碰撞。正式地图、B25、主干、旧PR、0–5.8m归档挡架保持不动；新轨0m、APK未发、Android NOT RUN。第9号令统一联合验收仍 HOLD。

## 2026-12-24 · 05:50 夜间阶段交接（北京时间）

本次仅记录隔离开发与证据；不改变原第9号令的联合验收 HOLD，不将最新私测当成正式地图／全网贯通，也不改变 0–5.8m NO-GO。B25、主干、PR #1–#6、正式地图及签发未动，新轨 0m；Android 真机 NOT RUN。

| 独立工作线 | 已回读的 GitHub 提交与真实边界 |
|---|---|
| 云端 R4/R5 完整世界    | [ceb84bd](https://github.com/rrfdth2-sys/WindStars/commit/ceb84bddf704e2eef2b70f56b6713644e9c6960e) 审计补丁（非生产合流）；封闭 Forge 的 52,211 碰撞体保留，远处只激活两个安全挡架；R5 固定轨视觉实例化。实际同环境软件渲染全帧 DrawCall p50 5472→3191；严格移镜样本不足，流畅度仍 HOLD。 |
| 云端原 Tide→银岭→Tide | [76e6ccf](https://github.com/rrfdth2-sys/WindStars/commit/76e6ccf57a88e25788bd564c5f63df638404afe9) 同一 95 文件 R4/R5 Web 构建真实触控：原 Tide 车升降各 58.435194823m，银岭地表 s=131.10035m/v=0 停稳、下车、重登并返 Tide s=1.8m/v=0；6038 个升降移动步、带针运行0，正反固定轨见证485/463，轨头最大误差0.304495mm、床面0.161721mm；旧六键保持原样，普通刷新位移0.006446mm。非车场矿车进井、非全网跨车换乘，不计升降为轨道里程。 |
| 云端 R6 道岔实例化 | [ce160ca](https://github.com/rrfdth2-sys/WindStars/commit/ce160cab4bad151e622fadb8fecea8c265d8fcad) 双车场道岔隔离原生206动态帧/模式，视觉矩阵与物理轨迹一致；[fb6c96d](https://github.com/rrfdth2-sys/WindStars/commit/fb6c96de463fbfe36441f80f7509a6b1118772f9) 实际完整世界单帧绘制3633→2453（三道岔1185→12，14,220面不变）；[7fce7d4](https://github.com/rrfdth2-sys/WindStars/commit/7fce7d4425f10fd3b30258c28f363e88ed873a18) R6 ON 同版真实召车、踏板步行、落座及普通刷新安全回原干地 PASS，6旧合成键不变。R6 OFF 与旧 R4/R5 构建并非逐字节一致，不宣称；原井 R6 首次启动因浏览器包装器缺失，未执行游戏，使用已验二进制复跑中。独立触控A/B性能复验待跑。 |
| 本地 6.3 持续 P0 | [346c498](https://github.com/rrfdth2-sys/WindStars/commit/346c4987ba515982b835f61fe31fa4a7da16453a) 五阶段已提交，草原低画质绘制5541→4317、车场1844→1392，324条射线及碰撞清单一致；植被同步生成280→207、1652次活动格核对一致、实际键盘跨界复用12格。51帧十秒采样草原1.329→1.219FPS、地下1.453→1.238FPS，Rapier约89%记录耗时，故流畅度HOLD；这些非真机手机数据。电脑离线，第六阶段对照是否完成未知。 |
| 本地 M02 | [365bd37](https://github.com/rrfdth2-sys/WindStars/commit/365bd3707bf8163ff480c8e6587740cc3655a985) 三阶段远端审计，5380次轮轨检查、三个1345步原生测试、7物理快照一致；矿车召车/倒向模型旋转修正，轨距1.06m、长2.40m；实际 Edge/Android NOT RUN。 |
| 本地 M03 | [ca8bba6](https://github.com/rrfdth2-sys/WindStars/commit/ca8bba687e99947db3a4bcda15cc1014ed1df62b) 溪崖岔口灯石纯视觉默认关闭，原生最小净距1.236m，0新增碰撞/实时点光，2823步/公开源码2858步，OFF/未设置/0构建字节一致；实际触控、日夜画面、动态铁路及FPS NOT RUN。 |

**后续**：保持私测开关及原铁路的安全限值，完成 R6 原 Tide 真实运行及 A/B 诊断后才考虑下一轮性能候选；电脑恢复后先核查 P0 第六阶段原回执，再串行安排 M02/M03 实际浏览器验收，避免重启同任务与抢占用户电脑。已发布正式安装包未更新，不签发 APK。


## 最新跨会话交接 · 2026-12-18～12-19（北京时间）

### 2026-12-20 · M02 桌面 Web 隔离双入口预览及状态口径

- **交付体不是统一贯通版。** 精确集成源码 `fde824701558c054ab932d8bfecad3a937d587ed`；`notSameBuildEndToEnd: true`。车场入口 `yard` 采用 93 文件 `c48ca6294289aadf1d4eb239e46a80a90f0edbb3774b8f41283bdb98427a6ae9`，银岭车场／踏板／座位／安全刷新开、井与车场直连关闭；原潮汐井入口 `shaft` 采用 91 文件 `1e3dc16bd2566b588946484c040e0797e3e027b6db59ac3275540435ed43af4e`，封闭原井开、车场关闭。两个入口的 M03 河岸观景台与美术样板均 OFF；保留两套原构建文件，不改开关互斥守卫。
- **私有桌面包已实际解压验证。** 单包 19,198,353 字节，SHA-256 `4ccfbcae93ef139ca562c87b61323f0df9a694bb65cd0f8674992df671b8ff28`，包内 `README.txt`，桌面 Node.js 20+ 与 Chrome／Edge，解压后用 `node preview.mjs yard` 或 `node preview.mjs shaft`；独立浏览器上下文，合成档，不接触用户存档。交付包的两个入口在 Linux Chromium 用用户同一启动器实测，真实召车开始行驶、实际登车并显示前进按钮，两进程退出 0；这是启动冒烟，不代表在 Windows、macOS、Android 或同一趟实测贯通。普通桌面启动保留沙盒，试玩上下文拒绝外部 HTTP(S) 请求。此物非 APK、非 B25 更新、非公开站点。
- **同树逐项证据保留。** 门 1A 真实全关逐字节 PASS（799 碰撞体、切口表 0）。第 9 号门 2 已通过项：原生换乘／42cm 踏步、车场 Web 四相刷新、另构建原矿车载人升井 58.435m；**M03 往返 HOLD，Web 的 null 保存→还原仍 NOT RUN，联合验收不放行**。门 1B 全开仍不可对照。地下 V2 `95a46cc` 与地表 R4「栖灯驿」`4cfd6b5` 定为美术标尺；本次预览不将美术样板挂入正式地图。
- **触屏设置小修单列。** [`feature/m02-yard-mobile-settings-fix@aacac22`](https://github.com/rrfdth2-sys/WindStars/commit/aacac22a62e83b603dde8dec15bf1711f16b949a) 在 d28 原经验证布局后只加第 7 号令回执。实际重建与该令 93 文件清单 `e31f3fa…` 逐字节等同；三相齿轮、四相刷新、五项联锁经过同 Web 构建实测。未合进上述双入口。Android 真机冒烟、原生档案桥与 `bfe619a` 宽车厢本轮隔离／NOT RUN。主干、PR、B25、原 G、归档挡架和签发未动，不出 APK、新轨 0m。

### 2026-12-20 · 第 9 号令：同树门 2 回归与首包放行结果

- **基线与美术定案。** 集成树 [`fde8247`](https://github.com/rrfdth2-sys/WindStars/commit/fde824701558c054ab932d8bfecad3a937d587ed) 不动。门 1A 仍 PASS：`ccedb4b` 和集成 tip 全关实际 Chromium 各 799 个碰撞体，排序字节 SHA-256 `4b2401c72808e35033b8a31f2a718f1b96b99dee2c2ee53d62de694d4c73e194`，地形切口表均 0。地下矿洞风格定案用潮汐廊 V2 [`95a46cc`](https://github.com/rrfdth2-sys/WindStars/commit/95a46cc371b6d382a8535df8b5624e55a4a09f06)，推广时用户要求 minPathClearance 安全边距 ≥0.8–1.0m，新视觉层零实时点光。地表标尺定案用栖灯驿 R4 [`4cfd6b5`](https://github.com/rrfdth2-sys/WindStars/commit/4cfd6b508d817cddd16d029c3b2b446082b1d26c)；本次只记录标尺，不执行全图推广。
- **同树原生 PASS，彼此是独立夹具。** 同一角色乘原客车去、回各 18.739289849m，换乘步行 2.111570366m，原客车空驶回库 22.117255519m、原矿车驶到站 16.886921427m，同人登上原矿车落座；未让车场矿车进井。原生踏步开、关均 exit 0：开启实际走出 9.044378034m、回原站台 6.058777690m，关闭保持七级原踏步和 0.4153864387m 原落差（约42cm）。2.40m 原矿车车体及 1.06m 设计轨距均重新核对，3.40m 保守占用箱不可混称车长。档案参考车箱 s=0–5.8m 581 个静态姿态在同场踏步前后均最低 25.310523986816406m（s=5.8，Δ0），达到未舍入 ≥25.310523m；只用于对应档案参考姿态，不代表动态/全图。实停在月台的原矿车是另一实际姿态，净距仅 5.793128490447998m，不得合并为上述门槛通过。
- **同树 Web 刷新 PASS，配置独立。** 93 个资源的车场开、观景台关构建 `c48ca6294289aadf1d4eb239e46a80a90f0edbb3774b8f41283bdb98427a6ae9`。踏板、停厢站立、落座、原矿车离站归库后四相都经真实 Chromium 冷刷新，进程各 exit 0，回原安全站台，六个旧测试键逐字节不变。离站指车离站、玩家留站台，不包括玩家离开站区。
- **同树满载升井。** 91 个资源的封闭井构建 `1e3dc16bd2566b588946484c040e0797e3e027b6db59ac3275540435ed43af4e`，车场和观景台关闭。原 a3b2030 Web 真触控脚本通过、exit 0；原同一矿车满载实际升井 58.43519482333088m（3019 物理移动步，带针运行 0），上端驶入固定钢轨 5.357452414189019m，轨头读数 864 次，在 s=44.21576 处停到 v=0，同一席位；不计升降为轨道里程，不是车场矿车入井。
- **M03 / null 及门 1B。** 集成树 M03 观景台缺构建锁定原场地回执 `e5b26988…` 与触控原路线回执 `924ff3c0…`；真实不匹配旧回执触发原守卫，构建 exit 1，集成 Web 往返 NOT RUN，不算 6c0115f 历史 PASS。独立真实 Rapier 障碍使现有 `yardTransferSaveTarget()` 返回 null，移除后恢复正控制；源码仍明确在 null 分支不覆盖旧位置，不绕过旧还原守卫。正常消费者的 Web 保存→还原负例 NOT RUN。门1B 全开运行时碰撞/南鞍切口差异仍 NOT RUN；正常 Web 无该原生切口挂载，且车场与观景台有既有互斥，不通过删守卫解决。
- **门 2 整体 HOLD，不发统一试玩包。** 以上属于同源码树，不是同一全开 Web；未改集成 tip、main/develop、PR #1–#6、B25、原 G、正式地图、Android 或签发；原挡架保留，归档轨接仍 NO-GO、新运营轨道 0m；Android 真机 NOT RUN，不出 APK。

### 2026-12-20 · 第 8 号令：受控集成，门 1A 通过、门 1B 未放行

- **仅集成分支真实二父合流：** [`integration/m02-walk-transfer-20261220@fde8247`](https://github.com/rrfdth2-sys/WindStars/commit/fde824701558c054ab932d8bfecad3a937d587ed)，基线 `main@f5043d1`。按指定来源顺序，远端合流节点为 `ccedb4b→9672477`、`e664e7e→5b4b73b`、`4191d95→722d278`、`5d14386→e9cd10d`、`a3b2030→679484e`、`6c0115f→fde8247`。本地首节点保留二分标签，所有远端节点的源码树与同序本地测试树相同；末树 `ac8466716e1a18f354fca9c05dbf3a68b18fb60d`，本地探针节点 `a0cb90a`。未合 `d7d2a12`、`c791c80`、`bfe619a`、`4f11028`、`7bb6b2e`、`9ad55bf`；移动齿轮独立变更 `d28a20f` 待合，不在本轮。
- **冲突最小处理：** 指定五份文档无实际文本冲突；南鞍同名测试保留原生独立测试超集，增加的试验仍默认关闭。最后 `m02-dual-entry.ts` 并接只保留两侧所有权与条件，Vite 保留车场和观景台互斥原守卫。保存分支 `else if (yardSave===undefined && ...)` 保留，`null` 的真实端到端负例没有运行。
- **门 1A PASS（09:45 用户修正口径）。** `f5043d1` 仅七个文档／配置文件，不能构建物理世界，**未作主干运行时哈希通过**。标准 Vite 全关，无 G/统一铁路/井、sealed、车场、南鞍、M03 等试验旗。以真实 Chromium 开启 `ccedb4b` 和等树集成 tip，起点、初帧、输入和已加载九个地块相同，各 **799** 个实际 Rapier 碰撞体完整排序清单逐字节相同，SHA-256 `4b2401c72808e35033b8a31f2a718f1b96b99dee2c2ee53d62de694d4c73e194`；实际地形切口表均 **0 行**、其原始字节相同。未外推其它区域或动态覆盖。
- **门 1B HOLD：** 本地等树集成候选的真实 Vite 守卫诊断，车场独开对照构建退出 **0**（93 文件，`c48ca629`），车场和观景台同时请求的构建诊断退出 **1**，保留的校验拒绝组合；诊断使用仅可读标记触发构建分支，不是原版观景台私有收据。守卫源码对车场旗为真时无条件拒绝，不依赖标记内容；南鞍实际切口注册仍只在明确的原生试验入口，正常 Web 无挂载。因此全开后的运行时碰撞清单与切口字节比对为 **NOT RUN**，不将构建拒绝或静态源码冒充动态碰撞差分。
- **门 2 未开跑 / 试玩未发布。** 同版乘车换乘、踏步、四相刷新、满载升井、观景台往返及 `yardTransferSaveTarget() === null` 负例均 **NOT RUN**。2.40m 车长、1.06m 轨距、约42cm踏步及 `≥25.310523m` 静态跨证据边界保留为验收断言，历史独立通过不替代本轮。原 G / B25 / Android / C03 / 签发 / 正式地图、归档挡架及 PR #1–#6 状态不变；主干未合并，新轨 0m，不签发或发 APK，Android 真机 **NOT RUN**。需协调统一场景的互斥规则与允许碰撞清单后再提门 1B，不自行松绑。

### 2026-12-19～12-20 · 通宵核验（北京时间）

- **T1 · 隔离 Web 刷新修复 PASS。** [`feature/m02-yard-safe-reload@5d14386`](https://github.com/rrfdth2-sys/WindStars/commit/5d143860c6f33340f9ab96c7189e4588de9b647f)，父基线 `e664e7e`，开关默认 OFF；只在隔离封闭车场临时登乘相位回退原同站已验证干板，保留原恢复守卫。真实 Chromium 普通刷新：踏板中途、车厢站立、停稳落座、原车实际退储离站后均启动且可控；支撑 `m02.ridge-tide.exchange.board`，法线 Y=1，脚底探针差分别 0.0121031 / 0.0121031 / 0.00987534 / 0.0121832m。六个旧/G 测试键每相刷新前后逐字节相同，四个独立真实回执退出 0；此前五项触控/键盘联锁负例复跑 PASS，另旧存档套件 21 PASS。离站指**原车离站，玩家留站台**；玩家步行离开站区、既有坏位置迁移未测，不以局部验收代替完整换乘。
- **T2 · 纯只读 Gate 0 完成。** [`audit/gate0-20261219-lineage@01fd22d`](https://github.com/rrfdth2-sys/WindStars/commit/01fd22dc41f33e47c8f35abfda02351fdc555cdd) 提供 9 个 merge-base / ahead counts、8×8 含祖先判定、6 个共同基线 diffstat 和分支差异。九个相对 main 的基点均为 `f5043d1`；六分支共同基点 `1fec7c7`；`ccedb4b` 与 `d7d2a12` **互不包含**（共同祖先 `88c62b2`）。三个指定文件的即时补丁相同：矿灯可视模型、只读支撑探测及界面变化，无该补丁改变碰撞注册的源码证据；不等于已比较运行时碰撞哈希。M03 观景台默认关闭，只在验收收据和私有 sealed host 下挂载；main 未引用。没有执行合流。
- **T3 · 显式档案往返 HOLD；静态采样门槛 PASS。** [`feature/m02-yard-explicit-save-ui@cec13b6`](https://github.com/rrfdth2-sys/WindStars/commit/cec13b68f9b6309df98d6ad724bdb46ade2f20ab) 只加测试脚本和净化回执。踏板中途、车厢站立、停稳落座三相，真实触屏设置齿轮均被车场面板盖住；原有 Esc 打开设置后，实际触摸导出均报“安卓导出尚未就绪”。导入按钮确实打开原文件选择器，均未选文件；同相重新导入和导入后读回 NOT RUN。六个旧键在此失败流程保持逐字节相同。无模拟原生桥。
- **静态净空边界。** 581 个跨证据采样，s=5.8 最小值 **25.310523986816406m**，以未舍入门槛 `≥25.310523m` 通过，差 **0.000000986816406m**。另一连续保守下界仅 25.300523986816405m，不足以证明全程通过。不替代同场实装、动态净空或 Web 实测。厘米级错位、断电、倒行、双承载者争抢、42cm 真踏步 Web 触控、Tide/车场跨候选对照为 NOT RUN。
- **冻结与恢复点。** main/develop 仍为 `f5043d1`，PR #1–#6 均开放，C03 仍 `4f11028`，轨接归档仍 `76ee86e`。挡架保留，新轨及通车增量均 0m；正式地图、原 G / B25 / Android / 签发未动；无 APK，Android 真机 NOT RUN。下一步决策：正式合流表仅用 Gate 0 证据、处理重复补丁；决定为档案往返走真实设备桥还是另行批准隔离 Web 浏览器文件导出入口；补同场净空或真实控件前不开放步行换乘闭环。

### 2026-12-19 · 第 5 号令：轨接正式归档，步行换乘进入验证

**正式拍板：车场→Tide 轨接 0–5.8m 已正式归档 NO-GO（152 接触体全清零，闭壳 36 姿态实撞挡架 −0.854m，挡架保留、新轨 0m）；主线切换为步行换乘闭环 GO。** 这里“全清零”指 152 个接触体全部分类、**未归类数为 0**，不是接触清零；“实撞”指原生静态闭合车身形状与真实挡架重叠，不是移动车辆撞击。GO 指进入步行换乘闭环的联锁验证，不代表步行闭环验收完成或开放。旧轨接调查原始字段和值仅作历史留存；`yardPair` 判定口径与复算按数据作废，不得作设计依据。原 G、B25、Android、签发及 PR 状态不变。

### 2026-12-19 · 第 3 号令收口：银岭车场 0–5.8 米维持 HOLD

**裁定：暂停该段施工和铺轨试探；新轨 0 米、通车里程增量 0 米，原挡架保留。** 不改正式地图、原踏步、工法限值和车辆权限，不合并分支，不发 APK。原生只读专项：`feature/m02-yard-shaft-5m8-feasibility` @ [`9ad55bf`](https://github.com/rrfdth2-sys/WindStars/commit/9ad55bf13d8a67eb2a4896302c2d16b981e2a543)，父基线为原测绘 `7bb6b2e`；关联踏步仍为 `4191d95`。四项卡点均未闭合：

1. **连续四轮承托 HOLD：** 117 个原生静态采样姿态，仅 s=0 的四轮落在原 Tide 主线、s=5.80 的四轮落在车场钢轨。中间 115 个姿态无一具备四轮承托；没有跨两个钢轨所有者的四轮承托。坡度和曲率合格不是实体轨道已铺的证据。
2. **地基工法 HOLD：** s=5.80 的九点探深 0.663941–0.798351 米，最小仍超既有短基础工法 0.35 米上限 0.313941 米；最大差 0.134410 米，高于 0.09 米上限 0.044410 米。宽基础最佳支座净高 0.245574 米，仍比 0.34 米门槛少约 0.094426 米。未安装承托件，不放宽限值。
3. **挡架及周边车体净空 HOLD：** 实体挡架侵入保守静态车体盒的采样区间为 s=3.45–5.80，共 48 姿态，最小有符号间距 –1.000546 米（s=4.55），不代表车体碰撞或制动位移；既有踏步保留，跨试验静态最小间距 +25.310524 米，不是同场载客通行验证。未做动态制动。
4. **井口几何及交权 HOLD：** A、B 到已注册高侧端口的三维直线差分别 26.613577、26.105554 米，不是沿轨里程；轨距均为 1.06 米不能代替净空、对位、机械锁定或正向车权。井主机当前为原 Tide 车，车场矿车未获井口接车授权。

**117 个姿态碰撞分类复核（只读，不能当作实驾净空）：** [审计 `936aeac`](https://github.com/rrfdth2-sys/WindStars/commit/936aeac37aa321f0d8e216fe655d40027c411b1d) 在同一专项分支上继承 `9ad55bf`，诊断通过、接轨仍 HOLD。 旧报告的 117/117 为保守占用包络与原场景碰撞体重叠，不等于车壳在 117 个位置撞岩。按原生注册来源、碰撞组、实际形状及世界坐标包围盒归类；未导出的原轨单体名称不造名。复测共有 152 个不同碰撞体（覆盖姿态 / 独立实体）：原 Tide 固定运行轨头网格 37/1、原 Tide S43 运行轨头 117/115、原 Tide S43 轨头下钢型件 78/18、车场运行轨头 53/15、车场封闭挡架组件 48/3。18 件轨头下型件的最高面比配对的实际运行面低约 21.000 毫米。旧 117/117 原场景接触在本次采样中归为原线钢轨/道岔钢型件，除单列的车场挡架外，未找到岩土、其他非轨道固定物或其他车辆接触记录；这不等于验证了另一辆车到场时的动态净空。独立复测的实际闭合车身包络（2.40 × 1.24 米）与轨头/钢型件的采样最小静态净空均为正，但实体挡架仍撞入车身包络，共 36/117 个姿态（s=4.05–5.80），最差有符号间距 –0.854193 米（s=4.95）。没有运行安全、连续四轮支撑或跨车主车权的推论。

`rig.head(frame, hand)` 是单侧钢轨探头：只接受启用且非传感器、组为 `steel` 的碰撞体；单次探头是轨距一侧的短射线，接缝回退还同时要求前后两侧射线与 42 毫米踏面形状探测，向上法线阈值 0.92、相对轨头高差阈值 0.024 米；不是整车四个轮点的通过证明。原生测绘另做四个轮点。矿车 `halfLongM=1.70` 来自 `railCartPreset.occupiedHalfM` 的保守占用值；2.40 米车身半长为 1.20 米，前后各预留 0.50 米。这不是实际壳片外缘，也不是制动距离；原停车余量 `stopBufferM=0.12` 米另计，本次没有改它。

**设计边界与当前实现（不同层次）：** [车场规划](https://github.com/rrfdth2-sys/WindStars/blob/e664e7e84da4c262bc0189440c36f6c2ea8db52a/studio/examples/m02/ridge-transfer.candidate.json#L3-L18) 保留独立地表客车与矿车；[Forge 车场定义](https://github.com/rrfdth2-sys/WindStars/blob/e664e7e84da4c262bc0189440c36f6c2ea8db52a/studio/forge/m02-transfer-site.ts#L98-L117) 把矿车分支名义接到原高线 s=58.40（A），沿用[12-17 原设计说明](https://github.com/rrfdth2-sys/WindStars/blob/6143b1275214b136c6c6f9ac5a1b8e501c9f7219/studio/forge/m02-transfer-site.ts#L94-L111)，规划停车交接点为原高线 s=51.25，距 A 沿原线 7.15 米。这个点不是升降台；原高线自身 s=0 才是高侧井口，A 到该端在原高线的弧长为 58.40 米，不是 26 米。26 米级读数是直线坐标差。[线路构造](https://github.com/rrfdth2-sys/WindStars/blob/e664e7e84da4c262bc0189440c36f6c2ea8db52a/src/cartography/m02-transfer-travel.ts#L21-L45) 只做到原高线交接标，入台归独立的原井主机；[调度合约](https://github.com/rrfdth2-sys/WindStars/blob/e664e7e84da4c262bc0189440c36f6c2ea8db52a/src/cartography/m02-transfer-dispatch.ts#L207-L223) 仍要求井在上层、已对轨、销锁、甲板空以及对该具名矿车的真实授权。实装车场 [`observeShaft` 仍为未接入](https://github.com/rrfdth2-sys/WindStars/blob/e664e7e84da4c262bc0189440c36f6c2ea8db52a/src/cartography/m02-unified-yard.local.ts#L86-L94)，原井仍由原 Tide 车与控制器持有。源码支持“原主线有条件的矿车进近交接”，不支持“直接驶 26 米进井”，也没有“车场矿车永久货运专用”的裁定；同一车上实际升降台没有证明。

### 活跃分支补记（已核实快照，不合并）

下方 12-18～12-19 的十项原快照保留；这里补上其后的独立成果与限制：

| 分支 @ 提交 | 当前证据等级 / 状态 |
|---|---|
| `feature/m02-unified-saddle-civils` @ [`bbb7450`](https://github.com/rrfdth2-sys/WindStars/commit/bbb7450b3b3c06d3bc7f517ea04e8b1d115b8296) | 旧 91 文件私测构建，独立 Web 触控 PASS：原 Tide 矿车载人升降各 58.44 米，返原站零速下车并冷开，6 项模拟旧档不变；不是车场矿车、全图或安卓验收。 |
| `feature/m02-yard-shaft-boundary-survey` @ [`dc565bf`](https://github.com/rrfdth2-sys/WindStars/commit/dc565bfb39b870654ddce32ffadd27952f732195) | 原生测绘 HOLD：另一条约 18.77 米候选两端在严格车体扫掠中与车场原钢/井端岩土冲突，井端四处桥台均未通过；只存诊断，未施工、未开权。 |
| `feature/m02-yard-shaft-5m8-feasibility` @ [`9ad55bf`](https://github.com/rrfdth2-sys/WindStars/commit/9ad55bf13d8a67eb2a4896302c2d16b981e2a543) | 原生隔离测量完成，0–5.8 米正式 HOLD，不铺轨、不拆挡；安卓及跨车主入井 NOT RUN。 |

以下按指定提交及其回执记账。夹具、原生和 Web 触控的通过仅限各自场景；从 APK 解包的 Web 资源在浏览器里通过，不等于安卓安装、真机或真实用户存档通过。本批不合并分支或 PR，不发布 APK，B25 保持冻结。

| 分支 @ 提交 | 验证层级 / 状态 | 已核实结果与边界 |
|---|---|---|
| `feature/m03-unified-river-lookout` @ [`6c0115f`](https://github.com/rrfdth2-sys/WindStars/commit/6c0115f1578e3b700776e314fab6adbf5ada1c47) | Web 触控 · PASS | 同一次 Chromium 移动视口会话：潮汐廊原矿车下车，步行 60.49 米到实体观景台木面，步行 60.88 米回原泊位并重新登上同一辆矿车。停车车辆及 7 项模拟存档值不变；Android 与真实用户存档未测。 |
| `feature/m02-yard-shaft-boundary-survey` @ [`7bb6b2e`](https://github.com/rrfdth2-sys/WindStars/commit/7bb6b2e0cac7312c8a332bd4f62356d944667070) | 原生测绘 · 接轨 HOLD | 银岭车场分支约 5.80 米缺口：0–11 米每 0.05 米共 221 姿态，四轮同获车场钢轨承托仅见于 5.80–11.00 米；无跨两车主的四轮连续承托。挡车器保留，约 3.45–7.40 米区间侵入整车包络；未铺新轨、未移交车权，通车里程未增。 |
| `feature/m02-dry-yard-last-tread` @ [`4191d95`](https://github.com/rrfdth2-sys/WindStars/commit/4191d95a82974fb588df92186ae072b94369d931) | 原生隔离夹具 · 局部双向 PASS | 原末级到干地落差约 42 厘米。夹具中增一块有真实地基承托的踏步：同一角色实走 9.04 米到原干地，6.06 米返回原站台；9 处地基读数、905 处车辆净空检查通过。仅夹具，未装入正式地图，也不证明步行贯通松岭南站。 |
| `feature/m02-unified-transfer-ground` @ [`e664e7e`](https://github.com/rrfdth2-sys/WindStars/commit/e664e7e84da4c262bc0189440c36f6c2ea8db52a) | 原生 · 同角色换乘落座 PASS | 同一角色乘原客车往返地表（各 18.74 米），从实车下到共用站台，再登上独立原矿车并落座。没有载人矿车出站、井口接车或全图贯通证据；Web、Android NOT RUN。 |
| `feature/m02-unified-saddle-civils` @ [`a3b2030`](https://github.com/rrfdth2-sys/WindStars/commit/a3b203059be7b21984d403910409d0a340230bde) | Web 触控 · 载人上行 PASS | 同一原潮汐矿车载乘客实升 58.44 米，驶出上层井口 5.36 米后零速停稳，原车原座及封闭挡车器保留。仅该指定提交的上行；不含下降、换乘、全图或 Android。 |
| `feature/c03-touch-skill-polish` @ [`4f11028`](https://github.com/rrfdth2-sys/WindStars/commit/4f11028efd62ea5547499c83c5922fdd98404c6f) | Web 第一版对照、自动回归 · 技术项通过；美术待验 | 灵角璃月第一版角色、单手剑和参考视图已落库，构建及 C03、C06、存档、内容协议回归有通过记录；角色模型尚待美术验收，暂停动作细调。Android NOT RUN，未签发。 |
| `feature/m02-android-private-preflight` @ [`c791c80`](https://github.com/rrfdth2-sys/WindStars/commit/c791c8025a865dc8566690a9ce9d046d7d4d57ad) | 仅浏览器 · PASS；Android NOT RUN | 从未签名候选 APK 解包 93 个精确 Web 资源，在隔离浏览器验证模拟存档预览/取消、导入、备份和新页面冷开；未安装 Android，未测系统文件选择器、真实用户旧档或铁路运行。 |
| `feature/m02-unified-sealed-forge` @ [`ccedb4b`](https://github.com/rrfdth2-sys/WindStars/commit/ccedb4b9ab704fa51506cc4a9fffddc479e38ff8) | 原生实体共装 + 局部 Web 触控 · PASS | 10 区共 1,040.45 米 Forge 轨道按封闭实体共装验收，两个端挡保留、零路权。同构建通过潮汐廊局部移动端控件和有承托矿灯测试。不是千米线路已通车或全图贯通；Android NOT RUN。 |
| `feature/m02-unified-interlinks` @ [`d7d2a12`](https://github.com/rrfdth2-sys/WindStars/commit/d7d2a12e4900620e1fede5c7f1d2dde3a2766305) | 局部 Web 触控 · PASS | 原潮汐廊到下层信号短程控制、笼式矿灯及真实墙/地支撑通过；128 盏装配，2 处无合格支承跳过。未改铁路实体或碰撞体，不证明三大互联贯通；Android NOT RUN。 |
| `feature/m02-passenger-auto-cold` @ [`bfe619a`](https://github.com/rrfdth2-sys/WindStars/commit/bfe619af5f3167d475d0f6efbc2593ecc7042d8a) | 局部 Web 触控 · PASS | 约 2.50 米宽客厢的外观与触屏操作面板、实际短距离发车通过；轨距仍 1.06 米。160.70 米是候选线路长度，不是本次实驾里程；此提交不证明全线、自动巡航往返、冷启动或 Android。 |

### 历史 S0–S2 交接积压 PR（待清理）

核对时以下 PR 均为 Open、未合并。本次只列清单，不关闭、不合并、不改变任何 PR 状态：

- [#1](https://github.com/rrfdth2-sys/WindStars/pull/1) · 导入可运行的 V0.2 基线、V0.3 原型与 S0 验证记录。
- [#2](https://github.com/rrfdth2-sys/WindStars/pull/2) · S1：永久地图内容包、存档迁移与云岭驿站。
- [#3](https://github.com/rrfdth2-sys/WindStars/pull/3) · V0.3 S2：C02 与七站循星之旅、跨版本探索存档。
- [#4](https://github.com/rrfdth2-sys/WindStars/pull/4) · 交接总账：S2 七站路线、云端回归及恢复断点。
- [#5](https://github.com/rrfdth2-sys/WindStars/pull/5) · S2 阶段交付：五层探索、云舟、月脉双庭与全图素材适配。
- [#6](https://github.com/rrfdth2-sys/WindStars/pull/6) · 0.3.2 第一轮：风车花坡、湖岸光照与可上下通行的月脉矿口。

## 最新跨会话交接 · 2026-12-13（优先于下文历史）

### M02 三处独立贯通与地表/地下差异化首样 · 2026-12-17
- 23:10 U01 碧峡安全岸锚真冷启 PASS（c662b0ffcd4bc1f38746dbe29c793412a710009b），私有导数 a835354e…保留原精确G的69非程序资源。对照原G真实冷启HOLD 06d1d5d：真实碰撞脚下差0.570m超原0.42m支撑门，保留失败。导数拒写坏坡位置、保留原安全锚，设置和探索照写，在第二真实Chromium冷启回同区干岸误差1.6914cm、6旧键未改，不强制挪位或放宽物理。原G/B25/Android/签发仍不动；备份中。M02地表160.70m首触屏候选 a5f2edb 因原殿阻断西站入口HOLD，钢轨净空原宿主通过，优先换到同泊点另一侧，原殿不移。地下封闭原宿主注册 dc45c8d；f602a774 真胶囊会被望台南侧墙拦，侧袋尚缺落脚台，不开放。
- 22:58 两类独立试验均达目标长度：原90.329m地表和30.493m地下回执保留、不重复计数。另选西中干谷160.696594m/1.979%/R105.132m/0°，86支点、桥6.90m单跨、105读的旧路最小净空4.374m，原8.36m车双向与障碍制动通过（143fba247bc37e3fc8fffc1f9d828797146f4564）；地下全长121.973775m/10.614%/R10.983m/14°，436岩壳承托、7.658769m跨层，任一层真实占用只拦该层，同车双向通过（ee1369361aeae3fa90db6f64aed976a31ec91498）。双车型工程图已更新；主网V8不增米，不算真实浏览器、安卓、开放车站或发布。地下封闭原世界 opt-in 已编译，通行仍不授予；地表原宿主入口准备中。
- 22:51 后续核对：V8对应同车南鞍175.200149m新增实驾覆盖，去重Web下限1664.817354m，实体仍1683.421723m、无新站/环。构建2c9e6074精确同包两入口真实触屏 f36b825b5dae32749345a80c3fe1499617297144：玉谷越接缝6.33371m、潮汐廊道岔锁到西支后3.50280m，旧档各7键不变、其他车静止；不是三线或两路线完整联合验收。第三线预检7b28303：236地形半格无冲突，但两站/宿主及南鞍端帽重叠，需共享原宿主和实体授权。换乘共享角色原生样4689791（两侧真实胶囊各走1.98m，座位仍测试回调）；实际Web换乘未验。南鞍最终80文件精确备份、四截图和801连续实测样点已私有归档并回读；B25冻结、Android未验。
- 南鞍林场—银月南麓最终 3/3 独立通过：专用候选 c52474602f01ceade7aeed695e0f966ce7b9af7c，同一车真触屏每向 197.51793m，两站零速、返站误差0、正常下车、10旧档键不变；增量124.998059m早已在实体账，接线去重175.200149m。无新公开站/闭环；独立通过不等于统一版本运行。
- 玉谷—镜月湖和潮汐廊—银岭统一候选 4ccd071bf7a07a0ebabd2b6c162894ba579a986c，精确生产包2c9e6074…已经构建，离线真Rapier装配三台独立车、11站、529不重叠切面；共享生产Web触屏截至本记录待验，B25不动。换乘客厢门 29daf0a 双侧开门/闭门/运行/未靠泊实体胶囊通过，真实角色控制交接待接入。
- 22:29 用户授权地表缓坡舒适与地下立体探索两套隔离Forge工法，保留旧连接，不阻塞M02主干、换乘或U01。真实几何审计：固定路L0=1646.113415m，L−2=37.308308m；总1683.421723m（独立候选叠绘）；其他地下层无可证实装轨坐标，最大15.954683%、最小平面R6.038544m、纵断面R9.554140m、固定轨超高0°；5.55m活动轨与竖井分别标明。
- 西南干谷地表独立短样 8c72b1e5ee224c81cc1a9ba90f46ed0453de762d：90.329m、两处平直台、2.945%/R44.615m/0°，8.36m车真Rapier双向停车/实体障碍制动、56支承落地；首筛没找到合格150–180m走廊，不扩大解释。东侧地下121.974m螺旋测绘 ceccaa5705d2b98dd559947dd517b1b36bd0e6dc，隔离实构首段30.493m/14°原车往返、实体岩壳/109段承托及未开挖阻挡负例 1255d0f48f06be90a62e136f5136a2e48c7f5c85。后两项不计主网累计、不算真实游戏/安卓或发布。合同继续覆盖路径共用姿态、限速联锁、旧档回滚；图示分主网、分层、纵剖、轴测、横断面、可信门禁。

### M02 21:40续接：南鞍首向到站、统一入口首建、枢纽矿车自动储线 · 2026-12-17
- 南鞍生产游戏局部门禁改用坡轨面法线、保持旧1mm接触；定点e12先确认可见轨段端面抢射线，再换同截面共源连续钢轨，4,001微米邻域检查及缺轨负例。第一实际 Web 原车南鞍→银月南麓实站197.51793m零速，返71.47m仍行驶时墙钟外部脚本超时，只认首向，保中止；重新从原站同字节完整跑，不拼接、不改游戏速度。完整双向/防护/存档待回执，仍2/3。跨候选图V7实体1683.421723m、生产覆盖下限1489.617205m，不把预跑或旧短样叠加。
- 玉谷和矿井统一入口 `feature/m02-unified-interlinks`：开洞/替换区至少394.473m分离、445+84半格不重叠，`land.ts`原单写者禁止硬开两入口，隔离版一次提交几何；避免重复银岭与潮汐旧车，初次TypeScript strict及真正生产Web构建90文件/26,144,901B，原生联合与真Chrome还待。保持两个旧通过包可回滚。
- 银岭枢纽 [c59f45f](https://github.com/rrfdth2-sys/WindStars/commit/c59f45fc8254aefe489eda4d77d6920dc1c503ad)真客车18.739m自动入台，[2101390](https://github.com/rrfdth2-sys/WindStars/commit/2101390173e8c4c2f756eaae85e2a936a15fdd2a)实际拆销及读回丢失两车零位移，[3bb3356](https://github.com/rrfdth2-sys/WindStars/commit/3bb335616cf7b62b6af709ff6538a4457c70935b)原矿车自动出储→台→入储两轮四段67.548m、实际堵位/清除不自动解锁及人工确认。玩家由操作员模拟上下车确认，不是游戏角色、下井或Android。独立90.479m试构不记主干。


### M02 跨层生产双向实驾通过，南鞍接轨实体完成待局部复验 · 2026-12-17
- [矿井1fec7c7最终真正生产Web](https://github.com/rrfdth2-sys/WindStars/blob/1fec7c7b8c4a4c49906371c5093607dc7727dcfa/checks/m02/ridge-tide-link.production.touch.json)：独立 b04afb99 同车原潮汐廊↔旧松岭南往返258.601m轨程、116.870m垂直总程；14.25m实体驻停复读锁，原站回到s1.80，零速下车，6个旧档逐字节不变。冷启实际3D漂移0.00645mm过2mm，6038升降步无带锁运动、125621真实扫掠，正486/反463固定接缝，无错误。上版真实往返但Y43mm的HOLD独立保留，不拼接。111.950m新轨已在V6单向覆盖，双验不重复加。3目标中2在独立候选双向通过，非同图，自动全程/真机未跑。
- [南鞍-银月隔离实体9366b14](https://github.com/rrfdth2-sys/WindStars/commit/9366b146ed579b8fce22b82b00d4960093f0eb60)：124.9980594918m新接段+既收50.202089594=175.200149086m，真同车原生两向各184.500149m含旧两端，两端零速，324122扫掠，无碰撞或最终阻塞；中段首次s266.989瞬态轮面拒绝独立保留为HOLD，不向Web/运营开放。精准40轨坐标 studio/examples/m02/saddle-silver-intertie-steel.candidate.json。旧126.625规划因根盘保护弃用。下一步局部实因及用户入口复验，唯一Chrome已转此线，不重复其余旧线。
- [双车换乘隔离实物3c2f35e](https://github.com/rrfdth2-sys/WindStars/commit/3c2f35e55820fe38ce0a2a57d117fc610aac6eb3)：90.479m独立工坊候选轨和2个稳定实体（3物理车体），真实客车81.713m+矿车109.604m/8运动段、12实切、4次实体踏板占位拒绝、独立停车回读；人工参与控制，不作自动载客换乘、下井、实际Web或Android。候选小样工程不计主干或新站。


### M02 银月西转实构、矿井生产单程附证、换乘枢纽首批 · 2026-12-17 20:39 UTC+8
- [银月提前西转 d90ed2c](https://github.com/rrfdth2-sys/WindStars/commit/d90ed2cbd5774b8607f13b66fd4156b06cbd43ad)：50.202090m新轨隔离同车双向，原步道保持；互斥14.659m旧样不叠加。接南鞍剩余126.625m仍未实构，轮廓遇树410原根盘保护，另解避让。台账V6实际12曲线入图，跨候选累计1558.423663m，含单向的游戏Web实驾米数下限1489.617205m，三目标独立候选1/3，0新增公开站/环；不作一个整图已开放里程。
- [矿井实际生产单程 3d9e957](https://github.com/rrfdth2-sys/WindStars/commit/3d9e957)：d5b006c5 潮汐廊→松岭南同车升58.435m、覆盖111.950346m新固定轨并实地下车、6旧键保护。修订78f8b3c4整趟真实往返回原位，但冷启Y+43毫米超过2毫米，整体HOLD（车行本身过）；对齐原宿主58毫米落脚常量的新独立包 b04afb99 从原站完整重验，不拼接、不改阈值。
- [枢纽实坐标和状态机 6143b12](https://github.com/rrfdth2-sys/WindStars/commit/6143b1275214b136c6c6f9ac5a1b8e501c9f7219)：松岭南东侧，原站保留，10m新台、16m平直台轨、双储/挡车/三真S43隔离组装验证中；87.069504m源方案不计已通。车辆 [99254c9](https://github.com/rrfdth2-sys/WindStars/commit/99254c9fc2cedd92de4b39cfb5fd8ee33ce1917f) 8.36m机车+客厢、4座及双门灯窗、6轴、1.06m原矿车兼容，7项L1通过，两车实际换乘及Android未验。B25冻结。


### M02 新增独立地面客运／地下矿车换乘枢纽 · 2026-12-17 19:26 UTC+8
- 不改变原三大互联优先、不重复动力学、不让车辆美术或枢纽阻塞主干。以银岭—潮汐廊实图，优先松岭南地面侧、避旧站路及玩法。复用1.06m轨距Forge和有效资产，地面独立机车+客车（窗、座、灯及实际车界），地下原小矿车；两真实实体稳定ID，独立速度/牵引/制动/轴距/车界，停车位持久化。不换皮、不生成移除、隐藏或瞬移。
- 设施：换乘台、两条实体储车线、自动实体道岔、挡车、占用与井口联锁。真实下车、进储、锁定切换、另一辆出储、真实上车；双向执行，目的地引导及可人工接管。验证连续调度、取消、储线满、净空、停稳以及持久化重载。独立分支分别做地面勘测/Forge调度和车型接口；未实测不能计新铺/换乘通过。U01并行、B25冻结、不签发。


### M02 玉谷西岸—镜月湖首条互联双向生产 Web 通过 · 2026-12-17
- [be1758ab 双向原始实驾](https://github.com/rrfdth2-sys/WindStars/blob/be1758ab7102304c3a725c6452e71f636909b152/checks/m02/jade-mirror-drive.production.json)：85 文件 8375fbb9 同包，同车同座rev1，双岔先人工物理锁好，栖月西岸手动倒至镜月北岸零速，再选目标原生自动返同栖月原站[141.03,8.62,203.62]，零速下车。369.03728m单向含旧轨，738.07456m往返不当新增，两岔及西口前后均过，311182轨头、6514轮体、347253车体检查，旧档隔离和原位复位通过。258.493038m 新轨两方向均覆盖，不二次计新铺；+1/3跨网目标完成独立候选双向验收，0新站/0环。不宣称自动自行扳两岔、全图共运或Android。
- [dc31185](https://github.com/rrfdth2-sys/WindStars/commit/dc31185)原包首次 s14.81067、行357.82661m北岸斜轨被未校正竖探命中触发制动；[80a9dfb](https://github.com/rrfdth2-sys/WindStars/commit/80a9dfb)按实际轮轴计算探针踏面、不改轨形/检测门槛，0.0629445异常复现与失轨/错位负例保留。最终独立同一实际会话不拼旧趟。
- [ac4b4bb 同包补验](https://github.com/rrfdth2-sys/WindStars/commit/ac4b4bb655cf1cf0220b2ca083ca0ad6f2e52e78)：自动沿原北线到浮岛湾118.57635m，保持岔心原线位后正常过；地图7唯一站/3车，北岸共站不重复，不当新站。施工候选累计1508.221574m；Web覆盖至少1377.666859m，均跨候选去重，原694.688m独立闭环；不能加成同张地图贯通。B25/default G未动。


### M02 潮汐廊—银岭独立跨层载车双向实跑 · 2026-12-17
- [实车回执 69524e3](https://github.com/rrfdth2-sys/WindStars/blob/69524e3e1f4c00ad58a86456b1caf48c86cc2028/checks/m02/ridge-tide-link.connected.json)，[坐标与实体 28065b1](https://github.com/rrfdth2-sys/WindStars/commit/28065b1a7d1993396b32d919a12291c0424eb732)：地下23.308308m+地面88.642038m，新固定轨111.950346m。独立5m共用活动咽喉是替代旧区域直轨不重复计；58.435195m升程另记。潮汐廊 L−2 实站→可动轨→原车升井→松岭南→岩台北 L0，再倒回原站，共304.200686m轨上行程及116.870390m升降行程，不当新增；23068 步/221534真实扫掠/0安全干预。默认G、既有首环 S43 与B25不动，Web/自动/Android 未验，无新增公开站或闭环。
- 后续独立插拔宿主优先做真实双端接缝、地图/站点及回退；不重复再跑已验岭西长段。玉谷镜月另开唯一Chrome测试在跑，已有双转辙L1、真实旧栖月口与深谷岔入新实体段实证，尚不宣布站到站贯通；共享站atlas去重 a0037d2 隔离，不改正在实驾的包。南鞍—银月直连最近旧步道约3m，无提升/覆土空间，另找绕到站外的立交。


### M02 玉谷—镜月隔离实体 +258.493m，双转辙生产联通待验 · 2026-12-17
- [坐标及源码 b5d2984](https://github.com/rrfdth2-sys/WindStars/commit/b5d2984e40bc9af284435084334918e0645a9903)：改镜月北岸旧线站间约s14分出，经东湾与旧路立交，接玉谷西岸首环深谷段反向s10口，避保浮岛湾原站。19曲线、518坐标，36落地承托，最大坡15.82%、最小R9.117m。独立Rapier预选固定线路同车去275.270m/返275.248m，两个数含旧轨，不当新铺；实际新258.493038m，0新站/0新环/0跨区正式贯通。生产双动态岔、原站仍可用与同车跨线候选继续，冻结B25。
- 地下 [897b971](https://github.com/rrfdth2-sys/WindStars/commit/897b971f655badb0939025c7dfa1cc29f0add969)旧方案勘测；改走潮汐站间另一侧和银岭南原站步道外，上下引线独立实体长度、升程及施工坐标以新实证再更正。南鞍银月改远端绕行，不以118m直弦标施工。

### U01 地下从L−1沿干坡走到L−2、冷重载通过 · 2026-12-17
- [现有精确Web触屏回执 08ad576](https://github.com/rrfdth2-sys/WindStars/blob/08ad576019bf140fca41ec49dca37df51eb945fd/checks/u01/g-dry-descent-touch.production.json)：沉星阶道46.00m/降16.30m，126帧125接地，坡顶离地一帧即复地；层图与位置对应；同测试profile冷启位置差0.022mm，5原合成键及5车未改。原岔口双环挡镜头仅进优化队列；不改运行时，Android未测。另 [南鞍局部联合 55071f4](https://github.com/rrfdth2-sys/WindStars/commit/55071f41237dc4acc5d0483539b9a72b26f5d741)封存29.976m实际站外往返、不脱地，以及局部120.742m树冠/LOD及风摆证据，不再阻塞轨网。


### M02 用户最新调度：全图互联优先 · 2026-12-17 17:39 UTC+8
- 互联三线并行：南鞍林场—银月南麓（避已失败直线/保护旧路）；玉谷西岸—镜月湖（不重复侵浮岛湾停车区的约210m走廊，换端口、桥隧或高程）；地面—地下矿区（改下端/衔接方向，不重复旧干廊碰撞）。力争百米级可施工走廊；用既有 Forge、桥隧、削填、长井/Z与真实联锁，保护重要建筑、旧交通、核心探索与功能。真正接通后再扩大主环和区域环。
- 普通景观独立，不阻塞互联。U01并行，B25/default G冻结，不签发。各批附实际施工坐标全图及统一口径：新增实体/累计去重/证据覆盖/实体贯通、唯一站点、闭环、区域连通、真实阻塞与替代；严禁把规划、往返里程及候选叠加当通车。保留已验、原输入和关键候选私有校验备份。17:39 为调度变化，不是新增施工或通车。


### M02 岭西—南鞍林场实体延长及同车实驾通过 · 2026-12-17 16:35 UTC+8
- [最终生产 Web 回执 ce98775](https://github.com/rrfdth2-sys/WindStars/blob/ce987757d1614483f9ab5bfb3b2e1a58fb045b00/checks/m02/ridge-link.production.json)：自已验90.472291m延长136.142645m/1站，新同服务226.614936m/4站；松岭南自动跨双实缝至南鞍新站、原车零速下车，再上同车手动倒至岭西零速落地。各向新轨实际132.54265m（末端3.6m实体缓冲不计）；8318采样、6138接缝读最大差0.162mm、89612真轨读最大误差0.763mm、10个旧合成键不变。独立多线候选本身520.381258m/16站，不叠计首环、未连银月南麓、未新增闭环。Android未测，B25未动。
- 两处分层承托实证，收边版 e23ded2 八处墙侧射线 0/48→48/48，最终版89文件/21,484,990B、86482dfb…；原对照及中止都不拼接。站外坡道人行仍 HOLD：原轨道候选未含 [efa8418](https://github.com/rrfdth2-sys/WindStars/commit/efa8418) 的独立坡道修正；弯道树冠只属视觉 HOLD（不移旧树根/不伪装碰撞），继续离线核最小变体。与银月南麓的直连粗测触旧路和保留带，未施工。


### M02 岭西实体延长及新站生产 Web 实驾通过 · 2026-12-17
- [实际生产Web回执 9e9b166](https://github.com/rrfdth2-sys/WindStars/blob/9e9b166b474ac5584e33d2753044652ebf660ef4/checks/m02/ridge-west.production.json)：原30m银岭线向岩台北外侧新增60.472294m、1个实站岭西观景站，合90.472291m/3站。松岭南原车自动上山、岭西零速实体台下车、复上同车手动倒车归松岭南、停稳再下。行程166.521m非新建，最外3.6m缓冲未计实驶；旁四车及八原测试槽不变，2418路/地/水保护查询通过，实际另走旧路未跑。
- [796d69a](https://github.com/rrfdth2-sys/WindStars/commit/796d69a5db2fcdd173e901313984ae34a50c492e)保留首趟 s74.61 站前竖曲线扫到原生轨头与制动；曲线加长至3.5m，0.13/0.19/0.26m双向8328次前瞻通过，修后整趟独立通过，不拼接。独立候选本身384.239m/15站（不将独立首环加总），未连首环、未增加闭环，Android NOT RUN，B25与签发不变。


### U01 镜月湖旧环路至北岸站步行往返通过 · 2026-12-17
- [独立生产 Web 实走 0846991](https://github.com/rrfdth2-sys/WindStars/blob/08469915d8a11d5e7372347c23b54562144cf6d3/checks/u01/g-lake-north-bank-footpath.pass.json)：旧岸路自然接真实北岸原站，步行原路折返47.416m；167/168运动采样接地，返起点约0.073m，5辆矿车不动。五个旧合成存档逐字节不变，16次写入只落候选副本；副本唯一收集进度为触及原旧星014。首趟断言拒绝保留，不拼接。
- 恢复与旧实证同一85文件指纹1406b72e…后才运行；原嵌图柴堆字节精确重建，原Web、清单及脱敏证据有私有回读核验。未改生产源码，不重新测试已验游泳和铁路，Android/正式素材准入/签名无新结果，B25/default G未动。


### M02 玉谷西岸—镜月上游跨区勘测：未达施工条件 · 2026-12-17
- [209.696m路廊 ab6824f](https://github.com/rrfdth2-sys/WindStars/commit/ab6824f325ebc361cb6c677734d85c02c48a7d33)，[1520点纵断 a734c75](https://github.com/rrfdth2-sys/WindStars/commit/a734c7559beddcb61869d86c94b19286b7f00b69)：旧步道与北峡溪相连导致无中间安全干基，估需27.07m净跨及约13m高构，未试造。
- [两真实接点探测 cea18a0](https://github.com/rrfdth2-sys/WindStars/commit/cea18a0de7f423e702afef16ae5918d09fb754b7)：镜月分岔最有利纵断仍触浮岛湾原停靠载客车体；待实际双向转辙、共用占用联锁、起点净空151.920mm相对180mm及连续包络通过才可重启。暂不重复同端局部试探，不建无可接端点的桥。实体新增0m/0站/0闭环；既有首环与银月—镜月联合不变。独立 U01 仍推进，不改 B25/默认G。


### M02 银月南麓—北环—镜月湖双端联合实驾通过 · 2026-12-17 13:20 UTC+8
- [实际生产干态同一趟 92b6a57](https://github.com/rrfdth2-sys/WindStars/blob/92b6a57178298da1a705ea682453a9606362933d/checks/u01/g-dual-end-same-station.pass.json)：原线125.776352m，新增西15.117783m与东18.2m，合一条159.094134m实体封闭候选。银月南麓原车原站出发，真西挡停、经旧线跨东两个实体接缝到真东挡，实际选原银月站再返，原坐标同里程零速落脚；无换车、重置或模式切换。三缝实际双向、26,900新钢头读；4其他车不动、6旧槽字节不变、两端禁下。不把路程往返约309.78m或测试步进算新铺里程。旧导航公开范围不变，0新公开站，安卓/真雨/签名未做。合并的87文件精确Web指纹 1ab92271…，实际 trace 与证据已有一份独立私有备份。
- 两侧新端保实体挡，尚未与原跨区首环相接；隔离中轮渡、地下原洞等不动。跨层勘测[15c61457](https://github.com/rrfdth2-sys/WindStars/commit/15c61457)找到35个地面/洞体分离测窗，但下层709条满足坡度曲率的引线均触旧干廊，不挖井、不降门。下一条跨区联系需真正可接、避旧设施的新走廊；不重复已经通过的联合干态测试。B25/default G仍冻结。


### M02 银月南麓西口独立实驾通过，转双端联合 · 2026-12-17 12:29 UTC+8
- [银月南麓原车往返西口 5de31d2](https://github.com/rrfdth2-sys/WindStars/blob/5de31d2230dc20c17d8e8124c896876e9c4adc56/checks/u01/g-silver-foothill-west.pass.json)：15.117783m实体独立候选，16实际干基。原北环车从原站倒跨实缝，真西挡在s2.06967m零速拦停，新端不能下车；原触屏换向回同站s18.71778m停稳落脚。441倒/460正实际接缝读、12,126新钢读；4其他车不动、6旧槽逐字相同。保留旧环径前外端真挡。不含镜月东，不公开、不签发、真机与真雨未跑。
- 既有镜月东18.2m单侧[33fcfe1](https://github.com/rrfdth2-sys/WindStars/commit/33fcfe1695623d480250a21e394bf3aa0dcb4ac8)通过，另有私有精确可恢复包。下一批用独立第三候选测试两端同一北环车，先验组合轴、老站和旧档，再完整跨三道新缝与旧线并从原站落脚；未经联合不得将两个候选里程当成已贯通。保护既有首环、DEFAULT G和冻结B25，未开任何新外端。


### M02 镜月东浅滩桥接入，18.2m封闭实体段实驾 · 2026-12-17 12:12 UTC+8
- [镜月东两缝及浅滩回站实证 33fcfe1](https://github.com/rrfdth2-sys/WindStars/blob/33fcfe1695623d480250a21e394bf3aa0dcb4ac8/checks/u01/g-mirror-trunk-shore.pass.json)：同一北环车从浮岛湾跨125.77635m/136.97635m两道实体缝，真远挡于141.84166m令车停稳，倒回原浮岛湾台正常下车，回归误差22.93mm。原11.2m加7.0m实体轨共18.2m，车心进入第二段4.86531m；第二缝正、反各461，14,822原生轮头读，4干岸墩。停用岸墩、缺钢和保留旧挡的负例均拒；旧地、路、S4指纹以及6旧槽未变，邻近下一段旧路未单独步行重跑。新公开站/上市运营0，雨天、安卓、签名未做。
- 18.2m远端原路保护不足，不续铺也不去挡。下一个独立接驳任务为银月南麓西口15.117783m闭端，保原环径，不和镜月合并为同候选，不重复跑东线。不抢主线，不改冻结B25/default G。


### M02 镜月湖东首段真实接旧轨通过 · 2026-12-17 11:57 UTC+8
- [同车实际生产 Web 往返证 0d26ed2](https://github.com/rrfdth2-sys/WindStars/blob/0d26ed226dbdd3059ae1925524bfb4d00a12a9c8/checks/u01/g-mirror-trunk-first-approach.pass.json)：旧浮岛湾同车触屏过原缝，在11.2m实体段内行9.06476m受真挡停，施工段禁止卸客，反越同缝回旧站停车并落地（回归误差22.92mm）；439正向/460倒向实时接缝读、8,954实际新钢轮头读。其他四车不动、六旧槽字节未变；新增正式站0，不开放、不签发，真机与实际雨天没做。原旧站车壳阻点及对照负例留[8ce1bb7](https://github.com/rrfdth2-sys/WindStars/commit/8ce1bb789436239e9e4cfd6ea61c01cae76cb0ca)，未移除真实钢或障碍。
- 继续接同一候选已实构的7m浅滩跨段，移除/替换只能按原封闭施工票与真实外挡实证。18.2m远端前旧步道净空不足，之后不贸然铺。银月南麓西口[独立馈线15.117783m 706ea3f](https://github.com/rrfdth2-sys/WindStars/commit/706ea3f24600925ce863d066e18f283eb39107e0)仅构造、未生产实驾，远端因旧环径保持挡；不和镜月湖加总为已通车里程。
- 待选跨区域口：[北环保护窗 f0527ee](https://github.com/rrfdth2-sys/WindStars/commit/f0527ee8abc5575a45708cf1d942fe6f1ae16449)、镜月双层同场实碰 4d6a7bb；银岭/潮汐南廊附近12处井位侵旧洞或引道无足够纵坡（027e1fa），不降低保护或用局部筛查代表全图无可连。B25/默认G保持冻结。


### M02 全图主干首批实构 18.2m，仍独立封闭 · 2026-12-17 11:36 UTC+8
- [镜月湖东端 11.2m 干地样段 2ab1e158](https://github.com/rrfdth2-sys/WindStars/commit/2ab1e158)由实际旧轨端与切向定位，实体钢与支撑、双向扫掠及挡车负例通过；旧端生产接驳未验。
- [外延 7.0m 跨浅滩 fd607a20](https://github.com/rrfdth2-sys/WindStars/commit/fd607a20)，两批构造同链 18.2m，新增站 0、开放口 0。4个实体岸基，0水中墩，实测水面至梁下约1.15m，保S4和旧步道；416前后扫、416轮读和缺钢/缺墩/挡车负例通过。仅离线和真实物理检测，不代替生产实驾/通车；远端保真挡。
- [宿主区域接入预检 a130873](https://github.com/rrfdth2-sys/WindStars/commit/a1308732277eeca3b0db7e4a52b30d225fa6fe10)用真实镜月—北环端口验追加、拒绝和回滚；当前宿主支线先验冻结11.2m首段的原轨接驳，同车前后真实有限验收，不抢占后续道路保护和地形施工。已交手机施工图及私人精确备份索引；严禁把独立线路累计为同线通车里程。B25未改。


### M02 首个跨区实体环线手动、自动双验通过，启动全图主干 · 2026-12-17 11:29 UTC+8
- [手驾原站归位 b8c2930](https://github.com/rrfdth2-sys/WindStars/commit/b8c2930cbdc50b3a772e3f71ce354a449ad1a58c)与[独立生产 Web 自动完整一圈 d014c50](https://github.com/rrfdth2-sys/WindStars/blob/d014c5035ef558d9456072ce30e628afa5b3569a/checks/u01/g-return-automatic-one-physical-circle.pass.json)均通过。自动只按一次，同车同乘员走实际轨道 694.688185m、原19.73m载车井和实体西岔，29个真接头、201550次原生轮读，回到原栖月西岸 [141.03,8.62,203.62] 以0速停稳并下车。候选原档对照和默认G未变，实际雨天运行及Android均未跑。雨天限制的负例实测仍拒绝启动，原挡未拆；未签、未公放。
- [623.65m环境中断原始回执摘要 81314d4](https://github.com/rrfdth2-sys/WindStars/commit/81314d488fecef812e018908d9e9cedc0109014b)保留为未完成。最终通过是同一字节包重新从原站发车的独立行程，不拼接。原 V01-B/V01-G、精确场景构建输入及最终候选有经核验的私有备份，不把原件送上公共仓库。
- 用户 00:11／09:34 UTC+8 的规模化施工授权已满足。已启动独立主干几何/Forge和宿主接驳验证，先找首环与镜月湖北环、银岭等现有线可真实连接的一段，再依证据扩主干/区域环及分支。初期不宣称已有新铺里程；验收前保实体封端，不修改冻结B25、默认G、主线或真实档。U01继续独立，雨天/真机另验。


### M02 自动整圈试验越过旧停点 · 2026-12-17 10:40 UTC+8
- V01-B/V01-G 的 Drive 原始 ZIP 已按源 SHA-256 与压缩包完整性校验，已留独立私有备份；以精确旧素材重新生成候选，不以其他 APK 或替代素材补缺。回程几何按[恢复记录 9d767b5](https://github.com/rrfdth2-sys/WindStars/commit/9d767b5372a8e9d071adfd47df9aea5393b4bfb8)逐阶段核对。
- [真实停点和原司机制动刷新修复 4a95730](https://github.com/rrfdth2-sys/WindStars/commit/4a95730e6069e8ff8ff9ee175f5a019efd5aaa7e)：原 WEST 锁销真实到位，旧选线停牌读数使原司机保持刹车。继续用原司机正常制动积分和前方实测刷新；不移除安全锁、实际障碍或联锁。严格 TS 与 13 项针对性测试通过。
- 重新从原站开始的独立生产 Web 自动实驾，10:40 检查同车已到轨道坐标 301.23m，越过实体升降、道岔及原 259.46m 停点，无人工接管、无记录故障。**进行中，不是整圈通过**。验收须同车回到栖月西岸实际站台停稳，再按用户已给授权开始全图主干；雨天运行、Android 未验。B25 与默认G保持冻结。



### M02 首个跨区环线手驾回到原站 · 2026-12-17 UTC+8
- [手驾实圈完整回执 b8c2930](https://github.com/rrfdth2-sys/WindStars/commit/b8c2930cbdc50b3a772e3f71ce354a449ad1a58c)：独立生产浏览器触屏，同一矿车从栖月西岸进线路再回到同一物理站台停稳。轨程 694.688185m，另经 19.73m 载车升降；两处原实车阻点已通过；29个实体接头与201,548次轮轨真读，终点速度0，原合成档及普通G索引不变。自动整圈与Android均NOT RUN，公共通行未开启。
- [连续真实钢头与全线原生回执 3ab6b58](https://github.com/rrfdth2-sys/WindStars/commit/3ab6b587b45d427136d79acc579da54a94b1f6ca)：把保松段两件改为同股真正连续钢件，仅在密封登记点用双顶面与原轮踏面补证，保外接头双件和旧阈值，缺件负例仍拒绝，不改旧树地基。手驾精确独立包87件/25,636,724B，清单 eaaa1312e83ac7adaf19b0943dd95dff8e7ecb0551ff147e4f47b0d2d4bf087f。
- 下一门：独立同车自动走完整闭环，真实锁销、雨拒、原站真停与异常取消/联锁保持。手动通过不等于自动通过，更不触发规模化建设；自动也实证通过才按原授权扩全图。B25和默认G保持冻结。
- U01 [B26 未签候选网页联调 dc56abf](https://github.com/rrfdth2-sys/WindStars/commit/dc56abf52fa1a029cb422b4c5e6fa2c2ca831e4d)：直接提取同一85文件包现存网页资源，风语草原与溪风村触屏双向26.512m，原五个合成槽逐字节未改，真实游戏仅写候选副本。不是Android安装/覆盖或真机存档通过，未重跑不同包的511m旧验收。


### M02 首圈实驾断点：东弯已通过，保松接头待修 · 2026-12-17 UTC+8
- 回程实体长度 482.180483m，拟完整环线路程约694.688m，另有19.73m载车升降。两端及升降均有同车实测，[dfd7679](https://github.com/rrfdth2-sys/WindStars/commit/dfd7679d362dda69de978a1d41bc4c53eab617df) 不等于同车绕完整环。
- [R2 实车回执 8cd7140](https://github.com/rrfdth2-sys/WindStars/commit/8cd7140d82380fb2afffce643deb7b8724b805e1)：同车从栖月西岸出发，通过升降及原 s223.125m 东弯阻点，在 s259.45746m 的新轨头承托检测处停稳，实驾254.42746m；终点未回站，最终存档比对与自动整圈未运行。
- [接缝修复及边界验证 54b972b](https://github.com/rrfdth2-sys/WindStars/commit/54b972bea0a3437db9cbfac6032395f1ab5a1d47)：原实车停点的独立轨头微缝已离线修复；全线碰撞压力验证仍有玉谷保松段钢头10/11 的真轮投射失败。0至1mm的有界接触对照没有满足原上表面法线门槛，不修改判据，不把离线压力点算作又一次实车失败。仅继续检查原路线的局部纵坡过渡，保护树、地基与钢头归属。离线通过后在精确生产候选从原站分别做同车手动和自动完整回站；雨天/真机另验。首环仍为 HOLD，未开始全图建设。
- U01 独立并行：[B26 未签包检查 12e1d48](https://github.com/rrfdth2-sys/WindStars/commit/12e1d480e206f2ce0fa5263b5fd696dbd326aeb9)已确认镜月湖候选包名、实际版本及冻结B25保护，安卓真机、覆盖安装和签发均未做。B25和默认G不变。

### M02 回程482.179m整包冷载，实体两端接续在验 · 2026-12-17 UTC+8
首批长段[71.542558m双向生产实车22ece8d](https://github.com/rrfdth2-sys/WindStars/commit/22ece8d134514f94e07156918f13fbb41834e7f5)已修原微缝：同车双向五实接缝、两挡间车心67.24581m；59,608运行钢头读回，不再缺钢。后续[北83.055m独立同机7c046db](https://github.com/rrfdth2-sys/WindStars/commit/7c046dbb5b88148eb6f2609c06b42bf944e45393)增加绕原松11.5125m、两缝实车双向。手机图914da3a为71m已验当时冻结，原G原5线14站323.77m，候选不得混计正式运营。
北绕最后[s68→s100实体接齐8eb1fbc](https://github.com/rrfdth2-sys/WindStars/commit/8eb1fbcd59545f8e6f9a797d0669e02239626245)32.045m，保原松/旧田/屋路与S4；东侧原Rev3连3批至s100实构75.188m，未冒充各段已独立实驶。[全回程工程账def220ee](https://github.com/rrfdth2-sys/WindStars/commit/def220ee1a15f3cfee5ef21a7f21c6e4aa9542bb)482.179386m，30真实区、29同址接头，原保旧脊14.900m只计一次。已批准的绕线后更长，不再声称初测331m是实际精确施工长度。[最终封闭完整生产冷载0814c6b](https://github.com/rrfdth2-sys/WindStars/commit/0814c6b3ee584df7be08011b820782f9b06f97ad)：6,441实体、445同源切片、29活缝及22施工挡、19.73m两端状态、旧cw-main 13原生探针无漂移、三原档键逐字未写。
[真实两外口缺件拒绝正负回执8db3e5e](https://github.com/rrfdth2-sys/WindStars/commit/8db3e5e868d8798207ef032d85756cbd22215d59)：玉谷/S43均零对位缝和两边真实独立钢头，原键与硬挡不自动开。当前在同一次干态生产候选用唯一原车实际短距双向越两端、实际载人经原井（独立旧19.73自动往返证据7bb1b8c）。不以两只车、里程归零、简化路线或分别试两端冒充同车完整一圈。通过后才分别真实手动/自动循环，若天气/原锁/支撑拒绝即保挡，不签发。雨水物理[原低端入口承重硬阻f051171](https://github.com/rrfdth2-sys/WindStars/commit/f0511710)仍HOLD：42m只建末端3.24m和301.84L有限干池；现有s68沟至北绕管线10.282m/落差.575m却穿原洞壁、承重底板及挡墙，不能省去或假造S4出水。干态工程与雨天公共准入必须分开。B25和默认G不动、Android未测、实体运营环0。

### M02 北样实测过、四段开始铺设，长段实驾查出微缝 · 2026-12-17 01:40 UTC+8
[北绕20.531m样段及实体检修阶井最终生产触屏4088476](https://github.com/rrfdth2-sys/WindStars/commit/40884763cdd06ae11eac9314f342d4fd1894f167)：地表原路与实体阶井，原车行驶两真挡之间约16.058m，修四片内围护55mm及原检修底台70mm后，最终真实正2015/倒1726次安全扫，非端挡/缺轨均0，旧档不写。不是公共站，实雨/Android未运行。已依用户批准立即交 Forge 分段；[更新手机图5c5c3e9](https://github.com/rrfdth2-sys/WindStars/commit/5c5c3e9c8fe5fde7c28c5e79ae82989133d5532e)为北样通过、36m待铺时刻，保旧图。
[四段36.111m实构30b412d](https://github.com/rrfdth2-sys/WindStars/commit/30b412d87414d0c04d844b188680ab6d8cf39193)与原样段/经真裁保旧脊14.900m合[71.543m工程链91ec178](https://github.com/rrfdth2-sys/WindStars/commit/91ec178de71927f8461a980b7969eeeab8ce3490)；隔离只有九内QA挡暂拆，外真挡保。实际生产北端可达真停，倒向于s20.388安全停在低微缝，[真实轨头负例 2b60a76](https://github.com/rrfdth2-sys/WindStars/commit/2b60a767b3903bbf2bbdd972880cd8656b51c67e)确定位独立碰撞原点单精度导致两轨头端纵向微缝约10µm，不扩大射线/动力阈值，复用同轨实体焊与共享原点保接头两原归属，待精确新包实驾。
北坡在另建[11.512m绕原松5b62398](https://github.com/rrfdth2-sys/WindStars/commit/5b62398fbd5c762d97dd0f2263b6f611c2de5601)真保地表、松和1.25m门；s68后不足指证，端仍封。另一边东Rev3北出[18.670m干地高架18c6df3](https://github.com/rrfdth2-sys/WindStars/commit/18c6df3e5932af03ada6883f8c022e27389899ad)六干脚、实际原屋37体不碰、原生通过，等待宿主，绝不与另一包合称已经贯通。
原19.73m同车载人[生产Web自动双向实停7bb1b8c](https://github.com/rrfdth2-sys/WindStars/commit/7bb1b8cd9644d6178d38f18566e0181551fbb120)，玉谷东↔东草甸原站，2168实步零提前伸销；不等于回程实体闭环。B25/default G不改；无APK签发；U01独立镜月湖及场景实证保留。

### M02 首环东缺口批准图内北绕 · 2026-12-17 00:42 UTC+8
用户明确选择“同意图内北绕，先验再施工”。只在独立候选启用[175.121m方案 27198ce](https://github.com/rrfdth2-sys/WindStars/commit/27198ce4ceb01b9dba56f39b9224235e513fafb7)，保旧可玩边界、原房农田及旧路，先做最难桥隧样段并在真实候选验地基、覆岩、净空、承托、接缝、原景和排水范围；验证通过后交现有 Forge 分段，不再等逐段批准。31条保护预警的[原对象只读回执 c81f3bc](https://github.com/rrfdth2-sys/WindStars/commit/c81f3bce0f48fa5f770946965fc12c49197f2823)仅辅助保旧，不等于构造通过。禁止未验先开端、超图、砍改重要旧设施或宣称全线已通。19.73m自动载车另验，U01并行。首环真手动与真自动各完一圈后按00:11授权直接转全图主干率先；B25和默认G不动、不签发。

### M02 回程待确认具体北绕范围，独立补自动载车 · 2026-12-17 00:28 UTC+8
北绕175.121m详细测绘（相对旧案按同起点折算 +32.282m；不等于整环增量）仍只读。已在私聊请用户选择“同意图内北绕，先验再施工”或“维持原走廊，暂不动东端”，不是重复要求后续全图批准，不因等待中止其他任务。[c81f3bc](https://github.com/rrfdth2-sys/WindStars/commit/c81f3bce0f48fa5f770946965fc12c49197f2823) 的31点/74横样全部为L0原散景保留：一棵真碰撞松的拟洞冠至模型底3.913m（不等于根系、地质已验），7株无碰撞蕨类的拟梁底余量最小0.802m，墩基须避根；没有新授权开挖、没有新增土建。本批正式环境复核后仍需承托、地面保护、接缝、排水、真车。
西排水[修六外托鞍 a0d7d6f](https://github.com/rrfdth2-sys/WindStars/commit/a0d7d6fb42a4e280d346f93a039deb0222c1a2c2)真实生产干检：170管腔0碰、36独立承托/外壳读回、间隙≤0.0183mm，333件，旧路/地面/树、S4及三挡不改。场景无可施加设计降雨/毫米时强的已有接口，实际雨流与下游NOT RUN，不能提前撤挡。已调同一宿主独立复用19.73m自动载车到站门，前次手动不重跑。B25/default G未改，闭环0。
U01 [镜月湖最小分档 30ebb37](https://github.com/rrfdth2-sys/WindStars/commit/30ebb373ca775147a649e6ec15d2fa75a543a5d5) 实际水下低档52→36粒、毁档负例不写旧槽，正常触屏入水、下潜、稳深、主动上浮回原岸，0新素材、增120B，关闭原包逐字节一致；不含完整W14/R2、Android未测、未签。

### M02 已授权阶段切换：首环通过后直接全图施工 · 2026-12-17 00:11 UTC+8
先完成当前回程的实际施工与实体贯通，再以同一实际矿车分别手动、自动跑完整圈回同一站并实停。两项均通过后，已授权自动进入独立候选的全图铁路线规模化施工，**不再等新批准**。顺序：全图主干环线，区域环线、跨区连接、山地、地下矿区、探索支线。以 Forge 分区批量复用桥隧、道岔、转盘及单体/多级组合升降（各能力按真实门），合理地形改造、开凿、高架、盘山或跨层；保护重要建筑、原交通及玩法。保留稳定端口、地图/DLC增量和回退接口。统计同构建新增实体米、可运营里程、实际站数、实体闭环；覆盖率/区域连通率先定义目标区域和分母。U01并行，B25/default G、主线签发、真实用户存档均不动。本次是**后续阶段**授权，不把尚未通过的回程假作闭合，不替代需要另核准的地图边界/显著新占地。
当前真实断点： [西链227.841m全量生产冷载和回退 62fb82b](https://github.com/rrfdth2-sys/WindStars/commit/62fb82b33fe7b08936ea1a609fe34b5d979c0b3b)，134原地半片视觉+碰撞同裁，390替补三角逐片验，关闭冷启全部恢复；保留三处实体挡件，未跑整段。原散布树490在独立场景原模型/原碰撞一并就近迁2.433m，开启关闭各冷启真实见[3c06b5e](https://github.com/rrfdth2-sys/WindStars/commit/3c06b5e81426517dad4ff2c68a6b34b2e87dff9f)。西排水[5ae24c4](https://github.com/rrfdth2-sys/WindStars/commit/5ae24c4b5593c72350aa01f552ba3dc0aae03aa4)仅独立70秒设计脉冲，不是实雨；实际生产落载发现3处承托侵入套管，按实证修鞍座，不屏蔽碰撞；持续雨/实际下游NOT RUN。
东侧[Rev3绕阁楼桥11.398m真实双向 d7a5be2](https://github.com/rrfdth2-sys/WindStars/commit/d7a5be20c140116eb1a2bf94c47dd609d9401b08)，原房和原步道保留、同车跨5缝到新挡再倒回岔前。东侧连接最后待处理：原口在0.90m越旧可玩界，进路提前4.1m可避界但旧cw-main低位短接不能沿合规转弯、坡接[ba70537](https://github.com/rrfdth2-sys/WindStars/commit/ba705379e6e7e06f7286e17046503fbbaab98c58)。138.34m长回转仍过坡/边界/保护。更北的[175.121m测绘 27198ce](https://github.com/rrfdth2-sys/WindStars/commit/27198ce4ceb01b9dba56f39b9224235e513fafb7)仅是可核对选项：R6.50/坡14.724%，旧路覆岩1.301m、全幅不越界/不涉水，原loft真实37盒扫不撞；尚有31通用保护脚印待核原对象，约75m隧、86m高架的实际承托未验，未获该具体扩幅施工授权，不预铺。轮转：实体排水修复与只读保护归属并行；不做第三轮无区分平面盲筛。实体闭环仍0，Android未测，未签发。
U01 [田缘18株、院落柴堆、F08两户贴图同包 743f299](https://github.com/rrfdth2-sys/WindStars/commit/743f2994f92d71b2bc7bfa5bef8a5a44c6ae5428)，85文件、原G关闭逐字节恢复，实际院落触屏7.54m，住户PNG 11→7和旧5槽不改；农圃本轮未走，Android与正式准入未宣称。

### M02 回程西链结构接齐，仍按真碰撞拦车 · 2026-12-16 23:40 UTC+8
玉谷西门户[三缝同车往返 6dd1c88](https://github.com/rrfdth2-sys/WindStars/commit/6dd1c88c882694747ac85888b932152fb07aca18)：三批20.294m结构、车心可驶约16.636m，旧岸走到旧台、触屏同车往返并安全下车。保真实前挡，后方原树490未移且真实扫掠可拦。中段12.661m出洞、23.500m续入岩均隔离候选。向玉谷岩跨16.629m、西折82.252m、[末段54.508m结构接合 c474050](https://github.com/rrfdth2-sys/WindStars/commit/c47405003771674af32e4848df339c2c91d87be7) 联成[12来源、227.837m、11个几何接缝 ab758db](https://github.com/rrfdth2-sys/WindStars/commit/ab758db765cf839772195e99ec525249d4f38337)。这仅是编译隔离几何，不加成通车。原八段同世界大包络2类61碰a2c756d，调竖曲及短洞侧壁后[同验1668双向姿零碰890540d](https://github.com/rrfdth2-sys/WindStars/commit/890540da7904860e3d82aedeb80cb389f22c2ae6)；其试验不含原实景树，不能代替生产，原挡保留、原松绕行与排水仍待。本轮两轨面缺件负例、旧岩未切负例均留。
东端[护田新增15.504m生产Web双向 952e7ef](https://github.com/rrfdth2-sys/WindStars/commit/952e7ef896c42f88a7f134797fe18ef3c835469a)，同车越4真缝、真挡拒下。修了共享数字里程错误套用旧主线门/停靠：按实际边归属。原S43与扩展包同点复现主线撞原西支钢轨（锁MAIN仍真），是既有HOLD，不减碰撞。井场桥原34坏斜桁生产真实拒启；Rev2保持真几何并通过[原步道桥下实际触屏往返 3043f52](https://github.com/rrfdth2-sys/WindStars/commit/3043f522b9b78e31b078f9015339492e90c34b0c)，桥上真过缝但近末端撞[原可进阁楼屋面36号件 ec2aabd](https://github.com/rrfdth2-sys/WindStars/commit/ec2aabdcb7cf5c1c85c93813aaf1c1321ee2026b)，原屋不得动，桥仍HOLD。
[同车真实闭环验收门 0a238e2](https://github.com/rrfdth2-sys/WindStars/commit/0a238e2dfea37ffd1a55e53510ad9f63f653e210)严格TS+24隔离测试。稳定有向边、实际锁、实测几何和同车同点停车必须齐全，拒原路倒回、陈旧反馈、错向/零跳；合成对照非实际试车。19.73m单升降仅真手动，自动跨层未运行；跨区实际闭环0，未开边，未签，B25/default G/真实旧档不动。
U01 并行：[G15一组原庭院柴堆 811b71d](https://github.com/rrfdth2-sys/WindStars/commit/811b71d54f0bee1e88be76a13f4232b02ef40fd5)，对照/新候选触屏7.924/8.054m全接地，+1绘制+108面、0新碰撞；旧档与五车不改，关闭可逐字节恢复原G。下一批同候选合G田缘/F08/G15，不以三独立测试冒充联合通过，Android仍未测。

### M02 331米回程首批双向实车 · 2026-12-16 22:40 UTC+8
先验[最难桥隧样段 e563c7d](https://github.com/rrfdth2-sys/WindStars/commit/e563c7d195879f977c90d0d01a6acf793589ca77)：22.3m土建，生产Web同车载人跨桥入洞、实体挡停、拒绝洞内下车、倒回原隔离台。原岩负例s8.70012真挡。按同意直接续建。西侧[两批实装 c462bc8](https://github.com/rrfdth2-sys/WindStars/commit/c462bc8d7e60769e328a39f8367f1630fe64445d)形成43.84236m独立全长，两实际内缝同车双向，旧档不改；西中段原石stone.311保留。
东草甸端[S43两段 c3ffcb9](https://github.com/rrfdth2-sys/WindStars/commit/c3ffcb9b0141663b1f1250273bc406fa7c5d7358)新增24.4873546m，同车原东草甸站→原岔锁销→两个实体缝→新挡，再倒过原岔到岔前，未回原站。原挡负例保留能停；共同路基最大嵌接约7.686mm，5mm优先目标HOLD。额外北肘39465a6约8.005m仅静态，后续不得侵入cw-crop农田（b01cbc0）。
玉谷西门户861908a＋e6d664c＋a829d0e约20.29401m实体候选，在合成生产候选中联测，保松和旧石，外端在真实陡岩前闭锁。先做合法短隧或局部绕线，不因任何单区停工。排水托槽、管道及有水/堵塞对照21e62f1：正常仍溢水，正式容量、真实雨流和旧路步入试车台未验。地图[独立图层及证据登记 235efac](https://github.com/rrfdth2-sys/WindStars/commit/235efac775a521c345d4b7d87fa0ac74f1aa6e30)按图面冻结时刻分列，玉谷20.29401m为之后的静态增量，不反向覆盖原图。不得把支线跨候选里程合称贯通；0运营新增、0闭环，Android未测，B25及默认G不改，不签发。
U01 F08 冷加载两户位图11→7和像素、实际触屏/档一致见[bce393d](https://github.com/rrfdth2-sys/WindStars/commit/bce393d22a5ebd1d587ae5a0e802895652e97cb1)，独立可关，未测手机性能。

### M02 331米图内回程获准施工 · 2026-12-16 21:28 UTC+8
用户明确批准在独立候选内开展[331.295m图内回程](https://github.com/rrfdth2-sys/WindStars/commit/2a49cb0dc752dfd72b2a0ad09da1924f2bd83b4c)，覆盖此前仅限小修/择线的约束。批准合理大范围局部地形改造、开凿、隧道、高架桥、桥墩、挡墙、坡道；保护重要建筑、旧交通与玩法区，普通景观可合理调整。先真装并实车验证最难桥隧样段；通过即交现有 Forge 分段批量施工，无需再问本段/分段批准。最终先验实体轨道连接，再真实手动和自动同向循环返回同点；保持未验远端关闭。东草甸真岔76e0cf9与栖月西岸实驾fcaee8b为起讫门禁，不把331m测绘当已建。U01与其他区域并行；默认G和B25冻结、不签发、Android未测，不改真实玩家旧档。当前进度是受权开工。

### M02 331米图内回程待用户选择 · 2026-12-16 UTC+8
[图内方案测绘 2a49cb0](https://github.com/rrfdth2-sys/WindStars/commit/2a49cb0dc752dfd72b2a0ad09da1924f2bd83b4c)：真实栖月西岸→s43 封端附近内绕331.295m/R≥6/拟坡≤11.885%，比图外北案约多21m。不越现图，当前拟坡约101.493m需深切/隧道、166.345m需高架类，峰岩侵9.681m、离地7.045m，非最终设计/盖岩、地基及旧设施保护未认证；既查的外扩方案仍深切。仅询问批准独立最困难处桥隧小样还是暂缓此圈，未批准整圈/外扩/正式施工。原两口闭，物理环0，G/B25保持。另并行核对待验素材准入，不因未确认此回路中止 U01。

### M02 s43 新址真实游戏封端通过 · 2026-12-16 UTC+8
[同车生产Web回执 76e0cf9](https://github.com/rrfdth2-sys/WindStars/commit/76e0cf989fa9691e5a9f748c2bf487cb003c423c)。独立显式开关构建84文件 `9688213c…ec3defa1`。原东草甸上原车、无命令岔前零速、触屏请求后实际轨位/独立销读回，通过真实岔头到闭端 s8.02065m/零速，实际挡件触发预制动，按下车被拒；旧正式槽及G槽不变，0页面异常。未拍同页图不重跑，默认G未开启，0新增站/运输边/运营里程。19.090m候选不当通车；闭环仍0。后续重点是从原已验栖月西岸到这个不同于 upper.14 的真实并口完成全走廊勘测，保护旧松和原高架。Android未测，B25未改，不签发。

### M02 s43 真实道岔原生整车、U01 G田缘未签包 · 2026-12-16 UTC+8
[新址承托 44cb987](https://github.com/rrfdth2-sys/WindStars/commit/44cb98770b73569dd531ff9198ee45596e7cc71a) 干地避原桥，5基、45探针，有19.09m几何备用但不计实铺。[s43整车 9909323](https://github.com/rrfdth2-sys/WindStars/commit/9909323c22ac7bd0ff53f380573d540b984518d3) 隔离真实Rapier 280kg两路线各正反、10,328次四轮0失撑、最大0.0874mm；实锁、占线、车尾退出门禁过，默认G未装。[控制句柄 5c96c87](https://github.com/rrfdth2-sys/WindStars/commit/5c96c871e06d645a249d5454c249cec62ad140b1) 仅隔离通过，无生产入口；支端封停不下车，不登记通行，当前在尝试狭窄可撤回生产宿主胶合，Web还未验、闭环0。
[U01田缘896451e](https://github.com/rrfdth2-sys/WindStars/commit/896451e9e173e03d2be98baa5baece54d8d03d1e) 新18株、合计79例原5种，15.08m真实步行，旧水/路/碰撞/档不改，移除增量逐字节回G。[G田缘B26未签 c5d3161](https://github.com/rrfdth2-sys/WindStars/commit/c5d31611053141f528e192d3e90e48f0786b8f89) SHA 93f1df20884faa12a83a4ebb3a285692fe7df2685ea3c8712a24303bffa3de79，14,499,484B、82 Web项，原签名未使用。实际包Web分别冷开过两处新缝，合成旧档与5旧键保持，0.4.0/B26来自实际Manifest/浏览器代理，不是真机。未重走511m，38+3正式素材、Android同签覆盖/实档/签发仍HOLD或NOT RUN，只本机无发包，B25不改。

### M02 原桥位并轨的两项实体否决 · 2026-12-16 UTC+8
回程北案约174.5m、梯度最大15.7%可配上侧；旧西口保护为有实体的松，不是可拆占位。东草甸 upper.14 的 12.397m geometry 只证明接近；直接叠两条钢轨有 [18对实体碰撞](https://github.com/rrfdth2-sys/WindStars/commit/ef783c9353484347c961fc5b5f5f4dfb4a64cb86)。[垂直换位 0425416](https://github.com/rrfdth2-sys/WindStars/commit/04254167a6014ae50c8ecc07788bdcb3d08d24f0) 正位支承采样过但换位撞桥/轨；[单心轨水平摆动 1f6e8fe](https://github.com/rrfdth2-sys/WindStars/commit/1f6e8fe207c4413352b8f062a53c694908b760e7) 181位置不撞桥，却在西岔两端错50.2/53.9mm、承托及轮缘失败。仅否决原桥现有小盒方案，不说所有道岔无解；不切旧高架、不降门限、不试车或开外端。下一步转可容纳完整道岔的不同接点；G默认里程未增、闭环仍0、B25未动。

### G 手动升降与既有玉谷西岸实接 · 2026-12-16 UTC+8
[独立手动并口 46f499a](https://github.com/rrfdth2-sys/WindStars/commit/46f499a44cf0d5c1e351146d0208be9ed35df60b)，不安装到默认 G：同车实际载人升降19.73m双向出井，返回低口并倒驾穿 G 原玉谷西桥，栖月西岸真实停靠下车。2168运动步0提前伸销，2736接缝承托点最大0.110mm，原普通档及G槽未变，另三服务不动。未在本轮复测银月和高侧至南田，不开自动。北回线 [测绘 d605452] 174.5m 梯度上限15.7%可匹配实轨，但西口保护是有物理的旧松树，东草甸原5.70m内部轴不足，门禁保持。正在找真正可落地的道岔与并口，实体环仍0，B25冻结，Android未测，无签发。

### U01 G 双扩展同包通过 · 2026-12-16 UTC+8
[生产 Web 实驾回执 e41db14](https://github.com/rrfdth2-sys/WindStars/commit/e41db14098f6f21e0dfe8e408247e2d182e8855d)。在 8db626c 后从中断工作区恢复，源码 32e734c，Web 7bca4d00…／82文件。实际同候选 323.766319m／14站／5辆原车，两次独立冷开分别实驾玉谷西→栖月西岸及银月南麓→北环望湖，停站下车，原旧档保持；同包净增72.192m／2站。未开新增外端，无跨服务路线、物理环0、Android未测、未签发。手动升降接驳另在 G 衍生候选验证是否保留新段，默认 G 与 B25 不变。

### M02 两段实驾增量与 U01 旧档门禁 · 2026-12-16 UTC+8
[手机分层图及台账 ebf24c3](https://github.com/rrfdth2-sys/WindStars/commit/ebf24c350bbf1b97292ae1b92a8a85211d90cc76)：F 默认仍 251.573937m/12站；另 [银月南麓 d3c93fd](https://github.com/rrfdth2-sys/WindStars/commit/d3c93fd79edf8e639aad66dd4c0240b420d6e871) 41.083346m/1站与 [栖月西岸 fcaee8b](https://github.com/rrfdth2-sys/WindStars/commit/fcaee8b2e7f233c386c7947c6ce4985de8766394) 31.109036m/1站各自完成真实双向、接旧步路与存档保护，跨候选实驾累计 323.77m/14站，默认同包没有两段。西跨桥保留原石，19.7m河床不加墩，西端实按后退仍闭锁；两新区端口均未成环。[东岸备选回程 25c72b9] 北案约174.5m、已有坡度超限及高架轨面离地约19.5m，南案159.4m深切，均 HOLD、未铺。[U01 可选升井 953d460](https://github.com/rrfdth2-sys/WindStars/commit/953d4601a4c445d8e16dc8d6c7828a7e26b2a3f9) 同一车玉谷载人19.73m上行并至南田、反行现有接缝至西南。非默认F，自动跨井不开放；引轨与升程单列。
[存档型 B26-V2 全程 f68c0cb](https://github.com/rrfdth2-sys/WindStars/commit/f68c0cbcf681c0c08f59213eda9d19f22946a092) 按实际未签 APK 27d35565…中81项网页资源，在 B25 合成 v2 真冷启动迁入私有副本，511.185m、31段、6次门闸、旧图→两屋→农田→旧桥→返回，5个旧键未改，72次写入均为副本；不代表 Android 覆盖、用户真实档、低版本回装或设备性能。沿用资产附带私有文本已发现，原包只本机；净化独立候选4208da11…只移元文本，解码像素和网格等价待最后真回执。未签、不发、38+3只在授权用途待审。两段新轨排下一综合批，与迁移补丁不在同一次验证混合。B25冻结。

### U01 B26 未签预检与存档阻塞 · 2026-12-16 UTC+8
[未签 B26 私有候选回执 c385af9](https://github.com/rrfdth2-sys/WindStars/commit/c385af9c83ae344c034a9b3f740d0c64f7fd3ec9)：14,479,172B SHA `42094b6a7768b0695432d5052282929f95cf4730d9731c6f4e93116970ccd9ea`，81份Web与F一致、原生dex和资源表同B25、清单仅 versionCode 25→26，校验确未签。真实生产触屏单次512.323m/31段、6次门闸、两栋居民房/农田/木桥往返，原槽不改。F原生候选默认读取试验 sessionStorage，不会在同包覆盖后自动显示 B25 的持久进度；因此**正式覆盖签发 HOLD**。独立默认关闭的合成 v2 只读迁移、浏览器重启/损坏档拒绝/旧槽保护验证正在做；Android、跨进程及同签覆盖未跑。候选未发，冻结 B25 和真实用户档不动。
[20/50/100m单井 004ee78](https://github.com/rrfdth2-sys/WindStars/commit/004ee78d3b440c59f3dbebbaff0051c792e960c6)：独立原生 Rapier＋生产WebGL触控两端，同车双向/分段实体/闭锁/断电与卸载、100m实体障碍拒绝已验；默认24m门禁不变，中停/正式地质/Android未验、不计路网。玉谷西回程 [0307d9e](https://github.com/rrfdth2-sys/WindStars/commit/0307d9e3b7caaf632a711d44883c626e76917898)：Forge 31.085m，19.7m干岸单跨、双侧旧路落脚碰撞通过，实际生产车往返正在验；外口仍关闭、不计闭环。

### M02 实体贯通与环线施工优先 · 2026-12-16 10:42 UTC+8
用户要求保留现有任务和源，不重启，开发资源转真区域连接和闭合回路，现有独立候选准许合理局部挖整、桥隧、坡道及升降，不迁重要设施。镜月湖朝另一既有线、东草甸/溪风村/玉谷方向真正不同的回程走廊两路并行；Forge 批量施工后凭源/真实游戏验收计入，不再以无连接孤线凑里程。实际线长/站数、开放贯通、实体环数及综合体验分别计。升降两技术及 U01 并行，B25不改。
[U01-F 1b49c75](https://github.com/rrfdth2-sys/WindStars/commit/1b49c75c7992c2616f25cbfef6fa22e4b5e25571)：综合五线251.573937m／12站，北环望湖实驾直达浮岛湾77.493m、独立 E真实入口回执8a96872；玉谷视角遮挡以乘车时适量收镜头修复，未挪树，非乘坐与旧档又验。未默认安装升降；正式未签 Android 候选预检中，真机未跑。
[A及并口合同 1cef48f](https://github.com/rrfdth2-sys/WindStars/commit/1cef48fd01068ca23c634c6feac8f91c81e40647)：独立真实场地19.73m同车载人双向和高侧到东草甸原站；实物末帧移位时保持插销缩紧，再确认零位移/零速伸销，生产Web复跑2168运动帧0提前，没授权自动，也没默认接入U01。[B c9e876e](https://github.com/rrfdth2-sys/WindStars/commit/c9e876e0855b6ec6f092d5fea735fc8383bc7bcc)：独立原生 WebGL/Rapier 8+8+3.73m 双向同车自动接力，6次闸销序、12次进出、失电闭门轮挡；不计世界轨道/路网，未迁移正式存档、Android未测。50/100m独立参数化仍验证，不以样件为世界实测。

### U01 综合 D 同包验证 · 2026-12-16 UTC+8
[同包真实游戏回执 60b3179](https://github.com/rrfdth2-sys/WindStars/commit/60b317953f62ccfe05c1bb086c79efc83e99848a)，[五线分层输入/实跑 d1500a0](https://github.com/rrfdth2-sys/WindStars/commit/d1500a0098ee116a7cc3673cdbddc54cac4e5473)。81 文件20,967,124 B，旧 68 非代码资源不变。五条线同一生产候选 209.893405 m／11站，五个不同旧档进站→触控上车／自动／地图／刹停，各非当班车不移动，旧槽未变；L0 为9站/17边/4车，L−2 2/1/1。仍不声称五线贯通或都在同一局完整往返。原有地形与村庄功能不覆盖，补入岩土分层＋82簇岩缝草及溪风村东路3款复用素材33实例、无新增模型纹理。实际触控溪风村桥下游泳4.874m，L−1步行+重载，蓄力和飞行下落接地通过；玉谷相机被树短暂挡住已记录，后续候选实证修，不移树。W14/W12/W13未确认联合准入、F06/F08仅未纳合、复杂灌溉/水磨坊隔离。另 [北环 41.681m/1站 abeb248](https://github.com/rrfdth2-sys/WindStars/commit/abeb248492a4d8013bef988317e094468398e9c2) 真车北环直达浮岛湾，拟下一批替换镜月旧入口（不双算），当前 D不含此段、升降跨区未接。Android/签发NOT RUN，B25不改。

### M02 A/B 升降技术储备 · 2026-12-16 10:16 UTC+8
用户明确两种路线同时研发；不阻塞 U01 整合和区域铁路。A [13dd7e8 同车实测](https://github.com/rrfdth2-sys/WindStars/commit/13dd7e8c691882fd68c61612c457d6f26f8643f9)：同一车同一乘员 19.73m 双向、两口驶出及回玉谷西站，闸锁和错误输入拒绝；高侧完整引轨真实阻挡，不宣称东草甸到玉谷已贯通。先定位实体和修候选，再分阶段参数化 20/50/100m 并实测多层停靠、分段资源、手动自动。B 复用原机械/半物理/Forge 的独立 ≤8m 三级 Z 字例（8+8+3.73m，中段实体载车接力），不自动替代 A，不登记真地图未验证跨区边。各自保留真实 Web 回执、可回滚，无签发、B25不动。

### M02 三条区域线与 U01 首次联合增量 · 2026-12-16 UTC+8
[M02 分层总图及账本 5811f6d](https://github.com/rrfdth2-sys/WindStars/commit/5811f6dba5e418d4acecec867aa66da90b7a580d)：跨独立候选真实五线累计 209.89m／11站。[镜月湖 7ffaeca](https://github.com/rrfdth2-sys/WindStars/commit/7ffaecaf86f0cff06541a37bc527c0e191133fa2) 43.012m／2站；[银月北岭、潮汐南廊 c564bb1](https://github.com/rrfdth2-sys/WindStars/commit/c564bb141a0e1708a35d1e9ea0610a753159f607) 30m L0 与14m L−2／共4站，实际往返、步行接入、读档。还不是五线同包或互联；区域环未通过所筛地形，旧样段48.93m／4试验站另计。升降 [3b64e77](https://github.com/rrfdth2-sys/WindStars/commit/3b64e773737e9a921d35b6c9a8f1cc0547e029fc) 引轨92.35m待接、井程19.73m；[85d3f8d 预检](https://github.com/rrfdth2-sys/WindStars/commit/85d3f8d43a518a066fc262c588c0e223a904fd6c) 现场扫掠及独立载车夹具通过，真实乘员同车已驶上台、完整两向接通未验，未加跨区通行权。
U01 [首批组成 b6d2039](https://github.com/rrfdth2-sys/WindStars/commit/b6d2039c26cc3589a89d0a2ad702dec529ecc936)：岩土分层与岩隙草入综合候选，无新模型；实际双线分开点测、旧档未变；动作、水下、真实联合回执仍验。[溪风村补景 4871489](https://github.com/rrfdth2-sys/WindStars/commit/487148985a4cdb8c003bb5acdae422ba71a5b9c1) 复用3款CC0、33实例，无新增纹理碰撞，独立触屏通过，尚未合进联合包。B25不改，Android与签发NOT RUN。

### U01 大世界综合候选 · 2026-12-16 09:20 UTC+8
用户转向统一整合和成规模世界建设。[已验证的双线五站大世界 7a10d4b](https://github.com/rrfdth2-sys/WindStars/commit/7a10d4b1704a085a4f12cbe733dbd2eb080f2232) 为首个综合继承候选，不重启旧工程。不覆盖更新后的功能，先确认 V01 地形/道路桥和村庄、S4/W14/W12/W13、V01-D 地图、C06、S6-B、F06/F08、M02 的实际继承和证据，再以可回滚批次加入已验部分。Forge 复用 531 库存及已授权资产批量实际部署，按唯一资源与实例分别计数。联合实游验证旧档、跨区步行/铁路/飞行/水域、碰撞、地图/导航和资源释放；移动性能只用真机证据，不虚报。灌溉/水磨坊/复杂机械未成保持独立，六元素与雪山不启动。M02 原分线继续，不挪抢。阶段交付应列已并功能、实际内容与资源数、未并原因、联运问题与签发准备；冻结 B25，安装包签发另获授权。

### M02 全图并行施工 · 2026-12-16 09:10 UTC+8
保留 7a10d4b 双线五站，不重开 M02、不等载车跨区接通。东草甸—玉谷优先单体载车升降；单体如不可行，按用户定案做三座各≤8m 的真实 Z 字（2号在1号上左、3号在2号上右），实体过渡轨/承重平台、双向、自动接力、人工接管与安全联锁。与地表干线/镜月湖、山地/地下/区域环线并行，在独立候选按地形允许局部挖填、桥隧、挡土、盘山；保护原重要建筑、道路、水域及玩法设施，重大地形改造与设施搬迁另提。Atlas 下一批合并真实规划图、已建里程、站数及未接端口，阶段状态空间上区分，预留 DLC 稳定合同；不把孤立路线冒充贯通。维持冻结 B25/正式地图，不签发。

### M02 载车升降接通双线 · 2026-12-16 09:06 UTC+8
用户选用升降机连接东草甸与玉谷南，玩家留在车上。以 [7a10d4b 五站实测基线](https://github.com/rrfdth2-sys/WindStars/commit/7a10d4b1704a085a4f12cbe733dbd2eb080f2232) 为回退点。站位、两端实际有源轨口与承托，及独立半物理载车机构/闭锁安全并行推进；[旧5×4m地形侵入与8m合同](https://github.com/rrfdth2-sys/WindStars/commit/9234b701b1094e6e601ecfdbdc2d04d3849444eb) 是淘汰证据，不可直接套用。两端均验收前不登记连通；平台获确认后才允许驶入/出，实际正反向、乘员随车、失败联锁、地图与旧档一并复核。现为施工开展，未证明选址或通车；不触原矿梯、正式地图、冻结 B25、签发。

### M02 开阔地点闭环筛查 · 2026-12-16 UTC+8
[真实地形与可复跑负例 2ae7148](https://github.com/rrfdth2-sys/WindStars/commit/2ae714867c041d276355dac58c1fec0bb659e926)：杉木里东台地58.458m，半径6.071m、接原路入口可行的离散证据存在，但843/2934轨车扫掠点落保留区、54点撞旧石树；栖灯村道南入口已有石木阻挡，溪风村东需要切削约4.89m且侵犯既有道路和民居。都不施工，不开放环线。保留已验双线五站，避免把同一受保护位置反复变线。符合保护约束的低改动现成场地目前未找到；后续可保留为地图扩建的一体化布局，或待明确授权后评估正式场地与分层设施。不是全图无法建环，也未做 L2 或 Android 测试。

### M02 双线后续连接否决 · 2026-12-16 UTC+8
[两线步行换乘勘测 ca75205](https://github.com/rrfdth2-sys/WindStars/commit/ca752051e0ad6f8924bb673595b8ca6864386d1e)：夹口水平 5.408m / 高差 20.582m；绕现有栖月桥约 323m 的自然野地变体仅旧地形离散通过，无双线共存触控；无证据表明新铁路截断旧正式道路。连续换乘 HOLD，不造线/传送。[玉谷南直线就地闭环负例 6bd3a76](https://github.com/rrfdth2-sys/WindStars/commit/6bd3a768dc1fa8945844a1b4e454272bdac2c3b1)：101.458m几何环半径6.071m但南绕伤旧水与石且需大挖填、北绕侵朝灯山道，均不施工。下一批若选闭环需另择开阔可到站区域，不再重复固定玉谷两端的相似调参。双线5站实测基线完整保存，Web恢复包已私下逐字节回验，B25冻结，Android未测、未签发。

### M02 同一大世界双线五站 · 2026-12-16 UTC+8
[联合源码及实测 7a10d4b](https://github.com/rrfdth2-sys/WindStars/commit/7a10d4b1704a085a4f12cbe733dbd2eb080f2232)。保留 91.381m 溪风村三站自选经停，增 [玉谷南数据 90b4782](https://github.com/rrfdth2-sys/WindStars/commit/90b4782b37d6bcd1b4d1f48fd3e4e0e2e26495a79f0262) 与 [31.5m 两站单线实驾 e40242d](https://github.com/rrfdth2-sys/WindStars/commit/e40242dd9f1918c031c282b5b0f74db9c8473ff6)。同一 77 文件 Web 构建 SHA `723648a28903c94410a15db8407e0b274967083a78010213d8d3575bcf7283ca`，各自以旧档实际走进站、触控上车与短程运行；另一车零速、无授权；全域 5 站/11 段/2 车金线仅本线，地图暂停／关闭制动，原槽字节不变。[双线地图合同 4a8f4e5](https://github.com/rrfdth2-sys/WindStars/commit/4a8f4e584735818ee41fabcf7cb37202d984eee5) 保留稳定ID与隔离，未虚构连通/传送。两个各自全程实测见已有回执，未声称同会话跨区步行；正在只沿原有路径勘测两线间步行换乘。B25/正式地图未变，无APK/签发，Android NOT RUN。

### M02 矿口独立接驳的边界 · 2026-12-16 UTC+8
[站位测绘 d3b4d9a](https://github.com/rrfdth2-sys/WindStars/commit/d3b4d9a287dc46cb9c0e9302176b7134e9039bc4)、[上端往返 055ea17](https://github.com/rrfdth2-sys/WindStars/commit/055ea178221b5b5c63205d8db7c61175ce4c44b2)、[下端绕原固定巨石 9d191f2](https://github.com/rrfdth2-sys/WindStars/commit/9d191f238543808c9f511949138dd46c6394672c) 各自独立验证。并未垂直接通，两端其实同属 L0；无地下/载车验证。[宿主审计 9234b70](https://github.com/rrfdth2-sys/WindStars/commit/9234b701b1094e6e601ecfdbdc2d04d3849444eb) 显示原生 5×4m 台在下端候选穿地最高1.822m、闭锁确认不足；QA8 原升降合同最高8m且只许空台下降，不能复用于该20m行程。此处 HOLD，不安装、不造连线、不动原矿梯/签包。保留91.381m三站及可选经停的实测基线。并行转向真实旧道路和缓坡筛选另一条可双端步行接入的区域样板，仍明确不与主线假连。

### M02-03 自选经停、往返与人工接管 · 2026-12-16 UTC+8
[生产 Web 实测 034229b](https://github.com/rrfdth2-sys/WindStars/commit/034229b66511dd5561a1ae56fd1bd564121d026b)。自选西南站经停和南田终点后实际跑出东草甸→西南→南田停稳换向→西南→原东草甸，回站误差22.23mm；途中可暂停锁停、明确确认才续行，按住后退接管则取消目标、先过零速度再反向。91.381m既有三站和地图几何不变，无实体闭环故循环入口禁用，不签包、Android未测、B25不改。
[矿区反勘 / 南田东接 3cfa9b4](https://github.com/rrfdth2-sys/WindStars/commit/3cfa9b4930b9e67d651414a2c171e5f766a14b35)：矿区断面两侧可走地形水平仅4.47m但落差19.49m，按现坡度短桥不可行；保留10.350m几何线头，不设假站。不改原矿梯，先勘测独立垂直方案。三条南田东向和后续早节点侧支均未满足保护门禁，跨溪保留独立。[跨溪南岸实走 8a0bd1c](https://github.com/rrfdth2-sys/WindStars/commit/8a0bd1c95749464a9b6ba2225475f5b6d832fff6)：原候选 Web 双向走3.445m接现有村东路，不把步行验证当铁路连通。
 
### M02-06 东草甸—南田三站实驾 · 2026-12-16 UTC+8
[生产源码及回执 d52979e](https://github.com/rrfdth2-sys/WindStars/commit/d52979e8fcf3753e1a8721792a1b7c481b64ba5f)，[实测地形 cf5af9e](https://github.com/rrfdth2-sys/WindStars/commit/cf5af9edcf81dfd565a5e5f65f90e652dbdb3f71)，[注册验证 ce5bea8](https://github.com/rrfdth2-sys/WindStars/commit/ce5bea83624dc190c7a5b2101e61a684585a87e3)。全长 91.381m、新增 19.045m，初始旧站坐标与 ID 不变。生产 Web 真实触屏：东草甸上车、自动越过未选的西南站、南田停车，实际走进原井场环径再返回上车、手动倒回西南站，停靠误差 22.52mm，接缝支承探测最大 0.110mm。地图 3 站/10 段/1 车，普通旧档槽字节不改。两次生产构建 77 文件逐字节一致；Android、签发 NOT RUN，B25/主线未改。西向矿区 [测绘 da719ac](https://github.com/rrfdth2-sys/WindStars/commit/da719ac00d541197195b92a12a47fe5c29e9bbe6) 进入下一独立候选，优先可接旧步路方向，不改既有矿梯。湖向所测直连需切约7.09m岩坡，已拒绝。

### M02-05 两种地形实驾验证 · 2026-12-16 UTC+8
[源码及生产 Web 回执](https://github.com/rrfdth2-sys/WindStars/commit/ce33c84f036fc69bf8366ffa5ffcc386025e37b7)。24.488m 贴坡和 24.446m 双岸跨溪样板各独立正反向、回站与读档，回站误差 21.56/23.81mm；跨溪双岸实体台阶可步行，467 条真实 Rapier 射线水中零碰撞，桥下最低净空 2.6597m。2,907 点旧桥及旧水联合指纹保持，活体实体挡杆负例在接缝前 2.237m 稳停。贴坡台外自然步路仍 HOLD，两样板未接入正式线路，Android NOT RUN，冻结包未改。验收已交接后续溪风村接续线测绘，从真实站点延伸而非假连样板。

### M02 大世界首段触屏往返通过 · 2026-12-16 UTC+8
[运行源码 d9dac9b](https://github.com/rrfdth2-sys/WindStars/commit/d9dac9b31370fcc7ad1e36c69815ce130085af2b) / [真实触屏回执 4c03537](https://github.com/rrfdth2-sys/WindStars/commit/4c0353758b948edb98e2626a6760630800d4077d)。[改线 7b111e8](https://github.com/rrfdth2-sys/WindStars/commit/7b111e89b06a43b1abf7245f3c68919547d8ef1f) 缩回东端避让实体农田，保持原地块、道路、稳定站 ID；总长 72.336 m，泊位间 65.136 m。Chromium 生产触屏用隔离旧档实走上车，滑行与行进拒绝下车、自动跨原 x248 界停东站、步行进入既有村路，返程实驾回西站，停车误差 23.77 mm，隔离档重载、正式档字节不改。大小地图 2 站 / 7 段 / 1 实时车。Web 77 文件 20,770,446 B，清单 SHA256 `efcbca736a54ee6357de117ab82c810c50ac4e88aae47d40667ea608b138dfd8`。此批未含多区枢纽/升降/环游，未签包，Android NOT RUN，B25 冻结。下一批继续 [贴坡及跨溪两种样板 fc02e59](https://github.com/rrfdth2-sys/WindStars/commit/fc02e59b15195a390f66412a5d404eef68b9bb8c) 的真实游戏复用验证，几何通过不等于实驾通过。

### M02 首段实景联调 · 2026-12-16 00:40 UTC+8
QA10 已以同一独立试玩身份私发；[源码](https://github.com/rrfdth2-sys/WindStars/commit/59e3267561223759cfd6b670e84271a357ed5f61) / [生产触屏回执](https://github.com/rrfdth2-sys/WindStars/blob/1da4afe52cb363c6262f6fa47efe9c8f351e48eb/checks/m01game/rail-qa10-combined.json)。自动/手动接近未对齐空盘可提前召唤，锁定对齐后才放行；Android 真机 NOT RUN。用户 00:21 确认大世界铺轨。以 `6965ad9` 隔离候选为基线，东草甸至溪风村西南入口初版 [4a48244](https://github.com/rrfdth2-sys/WindStars/commit/4a48244f69be21de243b1621c21210d2dea01e96) 79.477m、两端接路；[地图校验 d521ba8](https://github.com/rrfdth2-sys/WindStars/commit/d521ba8c93275a4cd921793f8eb2672c5d0f8b67) 为数据级结果。实景启动发现该初版东端路基与现有农田承托冲突，故此线路尺寸仍是初版，游戏验收 HOLD。保持农田和宿主门禁，先局部改线、再实测全程触控和正反向。横坡/跨溪独立验证，未扩大正式施工。冻结 B25 未改，未签新主包。

### M02 全图铁路 · 2026-12-16 00:13 UTC+8
用户批准独立候选内真实世界建设，冻结 B25 不变。QA9 [源码](https://github.com/rrfdth2-sys/WindStars/commit/5ba4fdffc9c5510cefe564d538ff3281af0eb0a2) / [同站闭环回执](https://github.com/rrfdth2-sys/WindStars/blob/30f1946db4cfbc13247d2bebd1cc37159a8710f9/checks/m01game/rail-qa9-combined.json) 已私发。QA10 空盘提前召唤 `59e3267` 尚跑最终打包触控，不能冒充已发。M02 先真实地形/五层勘测一个首段及两种不同地形样本，扩现有 Forge、版本化区域端口和只读地图位置；明确旧世界/存档不变、无缩放欺骗。手动自订途经/回站及单程/往返/环游在真实站点后统一扩展，保持机械唯一所有者。未授权在冻结包施工，不做多车/NPC/货运。

### 铁路 QA8 已私发，QA9 按真机反馈修正 · 2026-12-15 UTC+8
QA8 [源码](https://github.com/rrfdth2-sys/WindStars/commit/13f2aa40fa943f4e21d980b8e0b38d290e0ac4c8)及[签名包触屏回执](https://github.com/rrfdth2-sys/WindStars/blob/71abdaef7c50f1aa8c194211c31fcce8fdd589df/checks/m01game/rail-qa8-combined.json)，可同签覆盖 QA7。实测连续右、右、左转，锁定后放行，升降 2.8m，实体导向牌；Android 安装性能未测。用户随后截图报告低环缓坡 41.10m 的高低环交叠及无法手动倒车，已由同一负责人从 QA8 开始修复，不重复派发；修复同一包验收，冻结 B25 不改。R01 R2 隔离审计 13/13、补丁 19/19；R02 独立物理站台样本通过，原件与详细回执私有，未接入运行包。

### 铁路 V1（QA7）合包已私发 · 2026-12-15 UTC+8
精确源码 `ba528e08`，[最终签名包生产触屏回执](https://github.com/rrfdth2-sys/WindStars/blob/adeac3e99e56e502ef22b16894b06349f6f38fec/checks/m01game/rail-qa7-combined.json)。四站地图、双单向线、高低两环、四向实体转盘、2.8m 升降、手动及自动改目的地/取消/接管均有对应回执；重新启动为停稳重置，不持久化转盘中途。精确 QA7 与 QA6 同专用证书，vCode7；SHA256 `d5c8dd85cc930033e6a292b9125d3b84147c71fa6699f5fcb6df32cdaa8a2165`。仅私发，原生 Android 安装/性能待测，冻结 B25 不变；外部 R01 R2 和 R02 部件未接进该包。

### 22:40 巡检与阶段断点 · 2026-12-15 UTC+8
[铁路 QA6](https://github.com/rrfdth2-sys/WindStars/commit/807d8a858b4c7b7885bdf0707d80ae79b8d6851f) 已同 QA5 专用证书私发，已验两路实体箭头、占用拒绝和签名包生产触屏，Android 安装未测。QA7 独立做去回双线与末端转盘；用户要求驾驶键底部居中，保留步行摇杆。B25 不动。
[场景四路 Web 组合](https://github.com/rrfdth2-sys/WindStars/commit/36badbb09e8de6ab6222442a4f39cdf202f404ab)已通过生产预检；[加高岸植被](https://github.com/rrfdth2-sys/WindStars/commit/6965ad94cb706f301705201e1b56b5284c541cb5)只做编译和窄复核，未整线、未签发。岩壁材质 [6b7f462](https://github.com/rrfdth2-sys/WindStars/commit/6b7f462d3ae219b80f43902dfea62cd22fecee80)已验，稀疏短草仍独立。中世纪首栋 [5a61a05](https://github.com/rrfdth2-sys/WindStars/commit/5a61a05b0e809216e6880b4b2cc5349f553defeb)实景对照已发。G15 四个原件找到，验证中；雪山仅储备。W14+R2 独立镜月湖实测归档中，不阻塞既有候选。全部运行中的子 Agent 保持原 6.3 Astra 持续配置，不重启。

### 最新场景反馈与真实验收 · 2026-12-15 UTC+8
[贴崖线 e7a520b](https://github.com/rrfdth2-sys/WindStars/commit/e7a520b4154dca07d9c08b79312e82e85c96860f) 保留陡谷，木段同岸斜撑入岩，天然落脚接14.69m土路，去掉拒收的12.85m路堑；生产网页往返480.19m真触控、6处旧址冷启。[水联合 f4ba643](https://github.com/rrfdth2-sys/WindStars/commit/f4ba643d6a8d4dd2b92147e27fca481008488299) 检查42,657水岸点、9,293湿床和单一S4，桥段未变而复用游泳证据。不视为整村/Android PASS。[三型小屋 d1998a1](https://github.com/rrfdth2-sys/WindStars/commit/d1998a1032376a11c384d992b2c1bf3b17f8224d) 外墙与旱路通过，按体验反馈独立补共享小院与生活化细节，不增房数。地图[触控 2cf582d](https://github.com/rrfdth2-sys/WindStars/commit/2cf582d5a1b47d637b255056bb30a98c24e5469a) 拖、捏、回中兼容已有层与传送权限，正在做 69/70 按生产水体启用的上下文对照及临时标记。铁路 QA4 正处理复现轮轨穿模、8–10°缓倾、自由看与一/三人称，原 QA3 已私发。所有场景修复未签；冻结 B25 不改。

### 铁路 QA3 已私发；地图交互独立开发 · 2026-12-15 UTC+8
[铁路 QA3 c85faab](https://github.com/rrfdth2-sys/WindStars/commit/c85faab455e7a0a68236bd7f5007182e618e28a3) 与 QA2 试玩专用包 `art.windstars.realm.railpreview2` 同证书，vCode3，1,508,801 B SHA-256 `346926980d55a79a400226d15634496f333d196d14475f3e9f2410b87a475c41`。三维车体车轨、左右缓倾与高差通过精确生产触控，五处上/下；真机覆盖待验，不动 B25，环线及升降留后续。地图升级继承 V01-D，数据端 [d1e0388](https://github.com/rrfdth2-sys/WindStars/commit/d1e03885cd37da28ce57b39347523879a9ec52e2) 70 条共享目录、原五层 43 控件通过；大/小图触控新线独立，联验待完。石木小屋 [46b65d4](https://github.com/rrfdth2-sys/WindStars/commit/46b65d4be4a61116ef7d6b4676e009e6c5b7a281) 三型可重复生成，首栋已实走，后两栋落位仍待实测。

### 备用机反馈处理断点 · 2026-12-15 UTC+8
[西接缝 d74d485](https://github.com/rrfdth2-sys/WindStars/commit/d74d485bb8d9ec1492ca80c8ffd6c1a965f24df4) 旧石桥→新木栈道→溪风村主路往返 510.05m 实触屏、三处旧档冷启；贴面土路局部仍独立优化；[桥水联合 7efde5b](https://github.com/rrfdth2-sys/WindStars/commit/7efde5bc4bcfd0877ca46f65df9ee9de71e82f54) 一处 S4 端口、约 7.4 万旧水/湿带采样不变、汇流口实际触控游过 5.522m；[水面反馈 588a04d](https://github.com/rrfdth2-sys/WindStars/commit/588a04de8e4e3eb036875d8d7c317fb4d983b8e7) 镜月湖真实双尾浪与入水对照，保持单一水域所有权，未与新水道合并。房屋旧候选 dcfe66d 体量美术 HOLD，按单层石木小屋、短支路与院外细节制作基于 Forge 的不同预设，原双可入民居保留。轨道 QA2 改双向长按、松手滑行、相反方向先刹停，岔前缓停车提示、任意路段停稳上下车；独立试玩不得覆盖正式包。上述修复均未签发，Android 真机另验。

### 铜脉线安卓独立试玩已私发 · 2026-12-15 UTC+8
从 `feature/m01-transit-gameplay` 的验证线路派生独立安卓 QA1，应用 `art.windstars.realm.railpreview` / 矿车试玩，不覆盖 B25/B24 或共用存档。独立 QA 证书，v2/v3、16KiB、零权限，1,504,705B SHA-256 `1fd9da2f74f27f0311bb5eb18ad28b9708b8856ccb56e0e73330b071dee5dda5`。从确切最终 APK 的 appassets 生产载荷实测触屏上车、牵引、制动；Android 安装/手机性能尚待本人实测，不是正式发行。

### B25 备用机实景反馈与独立修复 · 2026-12-15 UTC+8
[桥下断流 faece97](https://github.com/rrfdth2-sys/WindStars/commit/faece9770a2a147d323e2eab7f171b2142aec54c)：旧 B25 生产加载地形和桥却未注册 S4 支流，修复只复用有效正式区水口，现 468 样点由干转湿、桥下深 1.433m、冷启触控实际游 5.536m、7,389 旧水样点不变。旧签包不变，后续与缓坡、连栈道独立增量联合；Android 修复未测，无新 APK。新增外观屋独立处理，保留可入两屋、不做新内景。水域长期标准按游戏级半物理，独立波纹/尾迹不另算浮力。桥线已从交接断点转 GPT-6.3 Astra 持续模式。

### B25 备用机私测签发 · 2026-12-15 UTC+8
[联合触控及未签构建回执](https://github.com/rrfdth2-sys/WindStars/commit/2c6cdc379c77c32a7af4f6fb47905a20fe5c5473)：同会话 31 段、511.211m，旧地图→两户→农田→木桥→旧地图；阁楼原异常见证在当版生产 Web 首显 2.042mm，真机仍待验。用户仅授权同 B24 原证书签名并私发备用安卓 QA。签名后包名 `art.windstars.realm.release`，versionName 0.4.0/versionCode 25，v2/v3 验证、16KiB 对齐、75 ZIP 条目含 71 资产逐项与原候选一致。14,032,969 B，SHA-256 `e391b257e5479dda5035544612cfefb075524c5004a12295d79c6c08656a169c`。已向本人私发 B25 与 B24 对照。未公开、未自动安装、未确认 Android 覆盖/存档/性能，不升正式准入。

### 游戏级半物理铁路首段及 B25 恢复 · 2026-12-15 UTC+8
按[长期交通标准](WINDSTARS_EVOLUTION_AND_HANDOFF.md#交通玩法标准--2026-12-15)，[首段 c4e4cd0](https://github.com/rrfdth2-sys/WindStars/blob/c4e4cd07b2ef71d02ee2210d516e9594f9373046/checks/m01game/p1-touch.json) 在真实 Chromium 手机触控跑通 57.848m 直弯坡主线、正反向及道岔支线、两次上下车、占用与行进换向拒绝、实际障碍扫掠停车。路径唯一积分，保留实验物理原样，不入 B25；移动真机及联运未测。B25 71 件候选产物已按哈希恢复，私有备份已回读，双屋/农田通过；路点触控未完成木桥及回旧区的整段验收，封装仍拒绝、未签发。

### 恢复后实测：M01 影子模式与 Forge 兼容性 · 2026-12-15 UTC+8
[M01 C4/R1](https://github.com/rrfdth2-sys/WindStars/commit/47da514d255e1f3f482ecfd5f6ba85381422663a)：完整包及 B2 子清单核验；真实 280kg 直轨触屏往返、急停及拆轨，2,298 步单向影子观测，每步只由宿主施力、Rapier 单次积分。渐进制动实停 1.140m，满制动力预测 A2/B2 0.602/0.687m，不能用于授权；拆轨当步识别失撑，原控制下步才停。其他风险仅复制输入，Android NOT RUN；实际控制禁用，矿车不进 B25。[Forge 窄对照](https://github.com/rrfdth2-sys/WindStars/commit/ce1974641cc0aba0df23d922977c317df5f584b2) 5 种植被/28 实例/16 来源、8 碰撞引用一致，5 负例拒绝；仅 L0、不新增准入。B25 恢复仍核对原 G6b 派生闭包哈希，不以相似产物替代。

### 19:21 额度中断后恢复 · 2026-12-15 UTC+8
实际查得 B25 `b5f3f4d` 保留 38 项独立审核证据及封装拒绝，旧地图到双屋已实走但未留连续完整回执，当前云工作区未检出当次 B25/C5 临时目录。从提交与原始归档恢复，只补发布联合证据缺口；未签发、真机 NOT RUN、用途准入仍按原门禁。最新 M01-A2/B2 完整交付包进入独立接收、核哈希与 SHADOW_ONLY 直轨实测；C5 当次未推送，远端 C4 可恢复。Forge 增量修订 `9dd9a0c` 与批处理 `926c5d1` 已验证远端，各线接续且不阻塞 B25。

### Forge V1.1 首批工具已实测 · 2026-12-15 UTC+8
[增量验收与分级](https://github.com/rrfdth2-sys/WindStars/commit/a563de9cf071e2217bf9db6c52100568ef560258) 从 F05c 独立分支扩展原 CLI；13 个 L0/L1 入口全跑 35.31s，同输入 13/13 复用 2.18s；仅改农田 PNG 一字节后 12 命中、1 实际拒绝且阻断依赖联合门；恢复后重验；10 个调度负例通过，L2/L3 此批不复用、真机 NOT RUN。[素材统一入口](https://github.com/rrfdth2-sys/WindStars/commit/926c5d1926b538aa450c1e8ef1181403c3cbf5c6) 从 E10-B `f2d695e` 独立分支复用 M4/M8/M5：20 次 CLI（含负例），7 件含 1 件原 HOLD、6 件 WebGL 双视角、1 个 LOD 候选；原 83 准入不变，新准入 0。单独导入未比原 M4 快。不外推整工程或手机；下一批用溪风村独立副本验证，并提取已验工件及本地测试回执，不改 B25/B24。

### 01:58 用户调整：可玩候选优先 · 2026-12-15 UTC+8
B25 从 `b383e78` 复用有效证据，先做 38 件正式准入逐件核验、完整联合路线尚未覆盖部分及本地未签 QA 构建/真机方案。溪风村场景优化、F06/F07 独立性能、直轨乘驾可玩接入三线并行、分支隔离；直轨无需先过复杂道岔或 A2。rolling-18 与后续留存，暂停相似调参；A2 等实际源码。巡检已同步新优先级。现有未跟踪轨道重放/联锁测试保留。B24、正式地图、签名、玩家存档不动；不公开、不签发。

### B25 生产 Web 存档首帧复测 · 2026-12-15 UTC+8
[生产回执](https://github.com/rrfdth2-sys/WindStars/blob/b383e7862c7999bf2a6c10c7e1097657a8f8811d/checks/b25/rendered-restore.json)：原 B24 与 F05 候选通过相同的三个 v2 合成档及原 UI 对照。B25 旧区、阁楼平路、踏步边首次无遮盖画面偏差分别为 37.830、44.919、3.427 mm，均低于 50 mm；再保存最大 3.398 mm。B24 对两个新区位置按预期回退旧区，不作新区定位通过。本次为真实生产 Web 观察，未覆盖底层 restore 旧失败或 Android；38 件素材正式准入未完成，F06 不提升，无村庄 APK，不签发。

### 01:41 巡检：B25 按 F05 继续，M01 保持隔离 · 2026-12-15 UTC+8
[B25 逐文件与设备门禁](https://github.com/rrfdth2-sys/WindStars/commit/9b527091cad9c3e754a31c839ff50e0ec7e6e7be) 38 件来源已核对、测试白名单不等于发行准入；无 adb/模拟器/KVM/Android 设备，覆盖安装 NOT RUN。F07 [3fb4e2d](https://github.com/rrfdth2-sys/WindStars/commit/3fb4e2d886461f02ca77559f4eba2f298baa86ec) 近区收益不提前推广，完整触屏未过停点；保留 F05。[外踏步隔离对照](https://github.com/rrfdth2-sys/WindStars/commit/ef65e7a0124b9aa4d20ae90ed0833ee5688ac7a4) 修正原始定位误差，不放宽 50 mm 冷启动首帧门禁；接续真实生产与未改 B24 对照。水磨隔离去撞后仍无整机、水流及真机，柜组合掉层保留不带，不签发。
[M01 A2 P0](https://github.com/rrfdth2-sys/WindStars/commit/90aa2f330ef318243b4044feb9f4846686b3c5ab) 仅脚本文本私有，修改后源和历史输出 UNKNOWN，编译/运行 NOT RUN，反溜位移、防溜施力和实体平台握手未闭合，不合并。[左岔入口](https://github.com/rrfdth2-sys/WindStars/commit/6808af393774d62ba462ff208e11868c549c60a6) 新构型只是把真实失撑推迟 95.7 mm，HOLD。[双头弹性止挡](https://github.com/rrfdth2-sys/WindStars/commit/c1aae89ffec1bd41b1908b314d38d9d6a0b12ebb) 偏载减小，横移/回弹仍超限。原直轨保留，不重复调参，不阻塞溪风村。

### 00:40 生产候选恢复点 · 2026-12-15 UTC+8
F05 [4190857](https://github.com/rrfdth2-sys/WindStars/commit/4190857bbff8c97d56f05f3bc74bb2abba9ef8df) 固定原运行源 `49de70a`，真实生产触控、地图无扰动快速复测、田桥与双屋冷启；[B25 独立 852a534](https://github.com/rrfdth2-sys/WindStars/commit/852a534c85eeaccf4b0b498735b5eea0bec652d2) 已验 v2 合成档 B24→候选→B24、实际设置构建号及 13 个拒绝门禁。签名未授权，无村庄 APK，无 Android 设备/覆盖安装实测。F05 仍原区加载 38 件村庄资源，准入也仅私有白名单。独立近区加载 [F06c 54ab64c](https://github.com/rrfdth2-sys/WindStars/commit/54ab64cf6381081157f432ff4714d8941df0900b) 旧区资源 38→0、碰撞 932→814，但软件帧时更长，分段证据不当作完整联合，不替换 F05。待整线、状态连续、性能边界与可发行资源处置。柜掉层首轮 HOLD；[磨坊](https://github.com/rrfdth2-sys/WindStars/commit/bf879fd37d9d1af71020440ad66f8aacc13d280c) 隔离扫掠不再挡轮，真实地基、齿轮、水和真机未验，B25 不带；G14 干槽及清单有效。
M01 [严格停车 143146a](https://github.com/rrfdth2-sys/WindStars/commit/143146ae95de2bfda3ec2fb6074c9ceaa4a47e6c) 35/35 实体或联锁拒绝，首失撑制停实测，正常过岔 HOLD 新 Claude A2 未核实。独立止挡 D 从 `372ea516` 单批对照，不变动 F、A 或 C。00:06 审计未覆盖改动；云盘只清历史确证重复缓存，保留原源码、原测试、签名和存档。

### 22:41 两条主线的最新合格证据与剩余门禁
- 溪风村 F02 [265e196](https://github.com/rrfdth2-sys/WindStars/commit/265e196926f5c8cce382faa4bb0fb450b3979950) 四条土路与地图 5613 步通过。F03 [e829e2b](https://github.com/rrfdth2-sys/WindStars/commit/e829e2b81d6e9c657663ba37e2fe27231b050fe2) 木桥实测 14 趟、桥下泳行 638 步；旧区经环线往返 5881 步，原 B24 默认不变。B [9f09af2](https://github.com/rrfdth2-sys/WindStars/commit/9f09af27d1541dacc1f8ee4cb83d5e58b036686a) F02 两户 5555 步和两户冷读，台阶边 60mm 与草穿屋仍记录；G [83cb7e5](https://github.com/rrfdth2-sys/WindStars/commit/83cb7e592cc7ff7f579c9d85da5361dc12e14617) 清理作物，待实景同场。F04 将实际房屋、农地、实体桥和地图同场验，不使用独立通过代作统一验收。溪源和岸线美术、W11 动态接驳、Android 未放行。
- M01 A [ef44530](https://github.com/rrfdth2-sys/WindStars/commit/ef445307eaa93dd1355d71905adfc27a5da570e2) 同一实体六轮切换与 11 个故障拒绝通过，仅空载、无实际过岔授权。C [5260218](https://github.com/rrfdth2-sys/WindStars/commit/52602187a8b85ab29476321dade517784a1d471f) 真实触屏乘坐和冷启独立通过，反刹最低实测 2.681846 m/s²；B [b2443f5](https://github.com/rrfdth2-sys/WindStars/commit/b2443f5979c2fc344f342d9ef862fbba4c65ee61) 28 项只读门禁，新 Claude A2 未核实；D [372ea51](https://github.com/rrfdth2-sys/WindStars/commit/372ea516c8b997c092f76ec4619400408d324e95) 机械台架通过范围已定义，止挡偏载 13 组 HOLD。E 从已有 Forge/坐标与轨遵接续可选直轨数据，不写其他线。

### V01 与 M01 双线：晚间可恢复位置 · 2026-12-14 UTC+8
V01-A [896c685](https://github.com/rrfdth2-sys/WindStars/commit/896c685d7cd21e0e18a7f3b5e6c57775646b15ab) 两个外扩实走，各 2,782/2,764 步，冷重启验证；旧玉道长回线 HOLD。D [7913a36](https://github.com/rrfdth2-sys/WindStars/commit/7913a36b93410a476227ef39ee462db607430aa8) 干路联合 2,976 步及地图投影通过。C [483c115](https://github.com/rrfdth2-sys/WindStars/commit/483c115f64b2846c90de5ab286a7b65f4d80c627) 同一 S4 新水场取样和泳走验证，源池/草显示或动态 W11 未放行。F 接上述证据联合复验，不将独立子测试当完整体验。B 两户本地独立走测，E 正式联合和桥仍未验，G 独立修场景实例锚点。
- M01 [B3 道岔接收](https://github.com/rrfdth2-sys/WindStars/blob/1d6eb85ee315daf71ce0db63be5feff21c84922a/docs/M01_B3_MOVABLE_TURNOUT_INTAKE.md) 与 [B3 机械接收](https://github.com/rrfdth2-sys/WindStars/blob/2d6ae9f4a9055ffafce8976508461d9bffa34837/docs/M01_B3_RAIL_MACHINERY_INTAKE.md) 已保留原件和原测试。机械两项漏检实证已记录，D 隔离修复，不发布。A 保留实际缺辙叉/后轮失撑。C 乘坐从 [86d1dcd](https://github.com/rrfdth2-sys/WindStars/commit/86d1dcd9c8f203fc596912f1c8f75effdf4d39ed) 实测三杆抽取接续，不称载人通过。正式地图、Android 和签名不动。

### 20:56 V01-G 接收及 M01 并行续作
V01-G 私有原件哈希一致、8 项复跑和 114 GLB 索引/共享纹理通过，已复现农田的水文实例参数覆写同名锚点；[接收与修复入口](https://github.com/rrfdth2-sys/WindStars/blob/2ce93264a4f2f89248cad53876c5029351f59a6a/docs/V01_G_RURAL_LIFE_INTAKE.md)。后续待空闲席接 Forge 离线身份隔离及单件机械，不枚举批准。M01 与 V01 并行，[恢复调度](https://github.com/rrfdth2-sys/WindStars/blob/12f9b4e4872e20304a9467b6bf601583dd364d74/docs/M01_PARALLEL_RESUME_2026-12-14.md)：道岔复现后轴双侧失撑 50ms，缺件仍通过、HOLD；直轨乘坐先完成控制基线抽取，不是乘车通过。B24、正式世界及已交付签名不动。

### 下次 Android 更新必须在设置里显示实际构建号
用户要求以后每次更新可在游戏内确认。独立源码 `72ef384e60f8aee27e9c3d35cd77caafeaa27b53`，[两组解包设置页回执](https://github.com/rrfdth2-sys/WindStars/blob/0f6519b3dcb1344968480b05d8ce0176ee4a7e02/checks/android-visible-build/native-version-settings.json)：安卓壳取得已安装的 versionName / versionCode，经本地只读资源交给设置页，必须同时集成 Java 壳与游戏资产；已安装 B24 不自动出现此功能。下一包仍需授权、同包名签名、versionCode ≥25。Android 真机未测。

### V01 溪风村：授权启动真实外扩隔离实验
[集成登记与门禁](https://github.com/rrfdth2-sys/WindStars/blob/af7cd0aa8b8a121b221057f99751c744296c5b7b/docs/V01_XIFENG_WORLD_EXPANSION.md)，B24 精确运行源码基线。A/D 先启动，现已核实旧世界移动 ±248、渲染 ±260 和地图裁剪是不同边界；共同使用 X/Z 米制不规则边界，村址未定。C 仅准备 W11/S4 数据适配；Gemini 建筑与水磨坊待实际原件、Claude M01-A2 不重做。外扩连续试走、地图同步、真实水文、Android 尚未验收；正式地图/签名 APK 不动。西段 -108 新增支架另线[通过](https://github.com/rrfdth2-sys/WindStars/blob/12d1c72dca3c50a099540646471a08f56fa9058d/checks/miners-loop/west108-straight-frame-native-socle-runtime.json)，未入 B24，东段继续隔离。

### B24 私有安装候选已交付 · 2026-12-14 UTC+8
B23 同包名、同签名，versionCode 24，下一版至少 25；[APK 签名和恢复说明](https://github.com/rrfdth2-sys/WindStars/blob/06439e6c4e6809bd63a088455435e854e2986297/docs/R01_ANDROID_B24_PRIVATE_UPDATE.md)，[真实解包入口测试](https://github.com/rrfdth2-sys/WindStars/blob/ed706f22e0df80ebd5506942cee58c217ed0c8e2/checks/b24/unsigned-extracted-production.json)。合入六项已验证反馈；签名包与实测包内所有条目字节一致。模拟旧档与启动通过；Android 真机覆盖安装和性能 NOT RUN。未公开发布；W11、直梁和加密未入包。

### 西支直梁与 W11 均独立于 B24
用户批准上抬平直木梁、岩体局部找平，早期弯木仿形从准入候选撤回。[西支直梁回执](https://github.com/rrfdth2-sys/WindStars/blob/068d9200e0d53158b52b8cfe061e01b595120bef/checks/miners-loop/straight-west-seat-v2-runtime.json)：原料架保留、旧落脚 1589、24 条双向无回归。加密首选 -101 影响 9 个旧点而拒绝；改进的 -108 岩台托座仍待完整回归。W11 原件私有归档、39/39 独立复跑与重建通过；隔离快照指纹候选 42/42，S4/Forge/真机未接入或未测。


### 西支首榀抬梁整跨贴岩原生实测通过 · 2026-12-14 UTC+8
独立 [36dd82e 回执](https://github.com/rrfdth2-sys/WindStars/blob/36dd82efe5a3374119e8d5c950863e08bdb25bef/checks/miners-loop/west-raised-native-pass.json)，源码 `070daff84414500d643f378e2a8435bece7f499d`。原主梁设计与已准入铜条承托射线冲突（实际加载 FAIL）；改为保留原料架、新梁沿轴错开 0.79m、提高样点分辨率，不改陈设、不降旧校验。实际 Chromium/Rapier 贴岩跨 4.99m/68站，顶拟合最大误差29.7mm，最低净高3.767m，厚0.356m；1760样点、其中1589旧落脚、24路线、旧存档标记和宿主标识不变。仅西支一榀通过新样式，其余三榀还是对照支护、未把六点视作已施工。继续用已有 Forge 与矿道合同先从53断面筛出的六点中选一个验真实加密。联合候选仍 `9f32f9c`，未纳入该木架实验、未建APK、Android NOT RUN。

### 19:32 联合生产回执与巡矿加密复核 · 2026-12-14 UTC+8
[精确联合生产回执](https://github.com/rrfdth2-sys/WindStars/blob/c7bb439cbc78a785831b2ebcea3c1c41e398ad40/checks/b23-feedback/joint-water-controls-production.json) 复核 `9f32f9c7f71ad661cac8a64403fdf3426cf46636`，实际浏览器生产入口、触屏潜水/稳深和飞行下落斩通过，未构建 APK。密度 [53 个原地图断面，6 个待试装](https://github.com/rrfdth2-sys/WindStars/blob/6bac142d9f35c07f7cc5ca72fa9a7143f32a162c/checks/miners-loop/density-screen.json)，排除转弯/岔口/已近邻等；无新增实际通行或存档测试。[整跨大垫木对照 HOLD](https://github.com/rrfdth2-sys/WindStars/blob/c027532ffaa5dc7d28e9763ac5ee2ccc18704353/checks/miners-loop/contour-wide-bearing-hold.json)：回归未退，但原横梁至岩顶最大约 2.10m，实景形体不合格。续做西支一榀随岩顶近恒厚的上移主梁与立柱/膝撑实接，过实景、净空、实体碰撞后才加密。保留两点承托的可逆对照，不合入任一旧造型。

### 19:31 B23 场景/操作联合候选；木架艺术要求继续 · 2026-12-14 UTC+8
[联合候选 9f32f9c](https://github.com/rrfdth2-sys/WindStars/commit/9f32f9c7f71ad661cac8a64403fdf3426cf46636) 保留花瓣光点、飞行下落斩、回光密道局部岩纹/生态、两处水景的局部水路和松手稳深。精确树 `5ee357bccd622003a39402ecb7bd3ff69c4c71f7` TypeScript、C03 23检查、实际 Chromium 双触控操作（下落斩、潜水）通过；两处水景在前一联合祖先已验证旧溪流、旧木桥、原水判定/站立/合成存档不变化。回光密道 [14,714帧两条连贯路线](https://github.com/rrfdth2-sys/WindStars/commit/e81129cc83709ff8f920afb0c24be7492073ec15)。悬瀑望台只纳入可辨来水/汇水线路，不称全岩壁美术完成；正式山体、APK、主线不动。巡矿木架四点支撑原型 [实测](https://github.com/rrfdth2-sys/WindStars/blob/cd58add8e271e1c67bc8674ad5c8b686b3c4f7dc/checks/miners-loop/four-frame-native-bearing.json) 路线通过，但用户 19:27–19:28 要求整梁贴岩、窄/破碎带更多榀，旧独立短垫块不合入当前联合候选；以该原型作对照，实测跨梁接触和分段间距。标准 [补充梁跨和间距回执要求](https://github.com/rrfdth2-sys/WindStars/commit/c88ce33ca8697460c8b7758d60d4f5db0f6e5220)，真实浮空粒子回执适配有 7 项负例通过、仍是部分输入 HOLD。Android 真机均 NOT RUN。

### 19:21 恢复 B23 反馈与 Forge V1.0 · 2026-12-14 UTC+8
云工作区恢复到早快照，优先按 Git 与真实回执恢复，原 B23 安装包、地图身份与旧档不动。已用一致 Git 树建立 [三项联合候选 d2b8dc3](https://github.com/rrfdth2-sys/WindStars/commit/d2b8dc3dac8706b1c50dc6edd90e18699eb644e9)，整合花瓣/光点、飞行下落斩和回光密道精修；TypeScript、粒子回归、真实 Chromium 触屏下落斩均实跑通过。未签发 APK/未合并主线。巡矿木架用原图重新验四组、两处水景按已归档候选重核；回光密道可恢复已归档 [140点/同机位证据](https://github.com/rrfdth2-sys/WindStars/commit/3f8013a9c0f613593d48fa38ab64547fcf9c6f3b)，补单水路连续验收。潜水先前只有会话结果、旧本地源码和回执缺失，独立恢复并重验，不直接并入。Forge 永久施工标准 V1 首批 [af803ca](https://github.com/rrfdth2-sys/WindStars/blob/af803caad82c4d18ecfcd71616d6f251c4ac3d42/docs/FORGE_CONSTRUCTION_QUALITY_V1.md) 扩展现有 CLI 的质量回执入口，1 合成正例及 17 负例通过；生成器接线与实际地图/Android证据未完成，不把合成验证冒充正式准入。五线已启动独立恢复，保持总规则和版本门禁。

### B23 用户回报后：飞行下落斩 · 2026-12-14
独立 [C06 分支 b95bdfe](https://github.com/rrfdth2-sys/WindStars/blob/b95bdfeecf25a33f6e7f892c2fee703016973587/docs/C06_FLIGHT_PLUNGE.md)；实际 Chromium 触屏在动力飞行/滑翔中按下攻击即时收翼，实际剑尖朝下、Rapier 单次撞地并接原收招。96m+ 测试在 3.45s 落地；测试中原地面连斩蓄力、普通跳落、上升气流、极近地面拒绝和入水取消路径通过。Android 真机未测，未签发 APK。

### B23 用户回报后：浮空遗迹环境粒子 · 2026-12-14
独立 `feature/sky-ambient-drift` [同机位 night-flight 回执](https://github.com/rrfdth2-sys/WindStars/blob/ea2df20f76b6f1ecb6d32645e90ad73a5dd5f06c/checks/ambient-sky/night-flight-ab.json)。B23 的花瓣同半径三角函数、光点随相机贴近同一窄高度带；候选按世界格分布，花瓣各自随风下落和翻滚，环境光点稀疏漂移与异步亮灭。浮空遗迹 23:25、低画质四帧，视锥内花瓣中心约 15–16→5–7、光点中心 117–124→11–13；绘制调用不增加。跨格、天气/地下隔离、TypeScript 与保留 B23 素材闭包的生产构建通过。未签发 APK，主线和存档协议不动。

### B23 签名候选已私发 · 2026-12-14 16:37（UTC+8）
锁定 [发行回执](https://github.com/rrfdth2-sys/WindStars/blob/5f00404696817e57810fe9561fed9bc3515d80d0/docs/R01_ANDROID_B23_PRIVATE_CANDIDATE.md) 与运行时 `2142576754003ea47c76735ac68ed9f2026e1978`。仅将左侧装卸台两组实体斜撑接到原落地石柱，未纳入隔离轨道、桥、阶、山体和接驳。B23 `art.windstars.realm.release` vc23、同 B22 签名 SHA-256 证书 `1bf07bcb9a4d56968f89082c5dd29bb1390bad86a9e66c6fe10f38c3244c3393`，13,528,496 B，APK SHA-256 `3454e0340c36c6f9a023ffdde2b25625e3aaa44f756eb457d1354e04eeced19a`。确切签名包资源在同 Chromium 磁盘档案完成旧扩展、两次冷读和触屏移动 6.24m；Android 真实覆盖/原生性能 NOT RUN。不公开发行或合并主线；B22 保留为安全运行时，B20/B21 禁用，下一安装包至少 vc24。M01、P4 与后续人物动作未取消；M2 [联锁](https://github.com/rrfdth2-sys/WindStars/commit/8384d65dadc1013882284d495d7cbbd269fb87ed) 的七项拒绝仅合成读数通过，真实机构 HOLD。

### 2026-12-14 16:22 长期演进与跨模型接管为交付规则
[长期演进与跨模型接管约定](WINDSTARS_EVOLUTION_AND_HANDOFF.md) 是各专项共同工程规则，不拆新项目。阶段交接必须锁定源码、数据合同、参数来源、真实测试证据和最后可回滚基线；保留已通过的 P/M 证据和未过的 P4/M2 数据，不改变施工、存档或发行门禁。后续性能/算法替换在独立分支实测，对照通过才申请替换。

### 左道岔锁定直行实车通过但不能变轨；P4 西廊真实面板来源已证实 · 2026-12-14（UTC+8）
- B2 [e0653ef 锁定构型](https://github.com/rrfdth2-sys/WindStars/commit/e0653ef5cae839d86804c5f99d388f3a1f568524) 主/支静态各93断面、延0.90m窗口，不是同一实体机械。实测两构型并置会让固定翼轨/辙叉堵住主77/906、支72/906轮缘样点；活动端约78mm横移且改约8°切线，不能单轴摆尖轨带过。[实际几何对照与装配HOLD](https://github.com/rrfdth2-sys/WindStars/commit/1c8d77b2415dd7f62206e41a9d675a4cdc1cd660)。需要真实两端限位/锁止、可动尖轨和可控辙叉，不可同时隐形换两套图。
- [6c0e09f 真实锁定 MAIN](https://github.com/rrfdth2-sys/WindStars/blob/6c0e09f94e622c9606cabcbd0eec0006315ae50f/docs/M2_LEFT_LOCKED_MAIN_DYNAMICS.md) P 280kg 没有整面代理承托，真实前后轴越过辙叉、后轴越过出口 s10.9，标称通过。正常后轴每侧鼻口窗口仅3/6步有钢轨接触；缺右辙叉心前右接触2/6（正常6/6）、后右1/6，车仍从端口通过。失撑可观察不能保证识别制动，故两轴持续承托、缺件防护、真实机械及分岔均 HOLD/NOT RUN。不动旧B2侧推HOLD或第一批三杆PASS。独立 M2 实车跑完暂不反复；需要真实机械构型或可测分段证据才能继续。
- P4 [3334d0c 候选截面](https://github.com/rrfdth2-sys/WindStars/blob/3334d0c4d79cebf4b9e53ce583518c3ceedf0350/checks/g07-west/west-apron-stock-section-c2c4aaf.json) 对旧正向共享体无交集，非工具失准。[9645359 实际单射线](https://github.com/rrfdth2-sys/WindStars/blob/964535997adda17eddaa7c96c73474499dcd1637/checks/g07-west/west-apron-hit-owner-7292c08.json) 命中唯一变换过的旧西廊壳而非前述正向岩层。[5a586d3 有序生成器实证](https://github.com/rrfdth2-sys/WindStars/blob/5a586d302bd9edaac7ea6c42bca6decbed990199/checks/g07-west/west-apron-rim-generator-9be4a5b.json) 将实际渲染/碰撞各 7544顶点/3772面逐值比对并命中原 `caverns.ts` 的 `trim-side` z段[74,79]（原变换）；不是凭面数猜测。隔溪 ≥6.50m 成对实体尚未证明。继续只找一次可验证的对向保护证据，未切壁未施工。所有工作仍为独立副本。

### M01-M 第一批同场联试 PASS，转实体左道岔 · 2026-12-14（UTC+8）
[130c77b 实体三杆同一矿车往返](https://github.com/rrfdth2-sys/WindStars/blob/130c77b5c15fe436d23c66b310a5f012e6eaf4e4/docs/M01M_FIRST_BATCH_COMBINED.md) 非拼接：同一 280kg 样车真实动力杆 t101 起步、人工渐进普通制动 t160 停 s4.15542、释放实物制动并重给有向动力 t358、去站真实换挡 t634 零位移/授权、倒车 t635、t848 回位 s2.58394，实速约 .000157m/s 连续 12 帧符合门槛、无越权。独立实物卡杆+注入监督故障时，紧急制动接管，未重新牵引或倒行；这不是自动障碍定位。原独立 PASS/HOLD 和全日志仍保留。本批隔离（无坡轨/正式场景/玩家乘坐/Android），主线和版本不动。
依用户顺序转第二批：B2 左道岔先查已有真实辙叉、翼轨、护轨和可动尖轨，原端口后0.158m不够实车双轴拓展；利用恢复的原件精确 SHA ee47db4f…4ee1，独立试验接受对照，只有几何通过才做车体主/支线运行。未把加长0.90m当作证明。P4 并行从实际共享岩层宿主只读导出截面摘要，未切墙。

### 实体动力/制动杆与渐进制动通过单项验证；P4 岩壁工具停点 · 2026-12-14（UTC+8）
- [实体三杆单项 7d51cf9](https://github.com/rrfdth2-sys/WindStars/blob/7d51cf98b1a3edfbd677a6a9a39efa060a140722/docs/M01M_PHYSICAL_SERVICE_AND_POWER.md)：动力必须真实到位、有本帧授权且制动实际释放才能牵引。常用制动请求切断牵引，旧方案等实物杆走满1.68s才施加常用制动，保留局限证据；实体卡死时不能假报到位，紧急制动走独立监督通道（脚本注入信号，不是障碍自动感知）。
- [渐进制动 3ffdeae](https://github.com/rrfdth2-sys/WindStars/blob/3ffdeaea2ab10bc8a155e2be512fc6903c9755a7/docs/M01M_PROGRESSIVE_SERVICE_CONTROL.md)：同约1.350m/s入速、同真实机械测量，按实测制动杆角度有界渐进加力，提前至0.083s开始制动、0.283s额外减速度≥.2m/s²，停车距离1.5913→0.9951m（约−37.5%），停车时间1.883→1.250s。完整驻车仍须真实终点，紧急绕过卡杆；12步真停稳和授权仍不变。分别验收三杆和真实往返，下一批仅组合一次同轨联跑人工停走/自动换向复测；未进正式玩法。
- P4 [26c3809](https://github.com/rrfdth2-sys/WindStars/blob/26c38091a1804cfeee88dc889f95b8e28e317351/docs/G07_M01_WEST_APRON_RESERVATION_HOLD.md)：纸面靠晶溪最近6.532806m，只比6.50厚度门槛多32.8mm，不能当实体隔岩。+0.25/0.50向远离晶溪平移会超出已测旧落脚面；仅外侧移不解限制。现有 Forge 区域雕绘拒绝新切口，未证明在共享旧岩壳上精确长出连续洞面。P4 真实开挖 HOLD，正推进一个只读局部边界提取工具验证，不能授予施工或对外层壁厚报 PASS。正式世界保持不变。

### 280kg 真实机械往返 PASS；45 点旧落脚面确认 · 2026-12-14（UTC+8）
- [95e8e68 实际签发与 Rapier 动态往返](https://github.com/rrfdth2-sys/WindStars/blob/95e8e68ad010c25b5f32caa9c3f443b209310d16/docs/M01M_CALIBRATED_SUPPORTED_RETURN.md)：原真实 HOLD 保留。只在≥2真实轮面承托时沿横向施加反速度、1s时间常数且限50N的被动耗散；此法全段生效、不写位姿不调公差。正常280kg峰值横力0.05697N，无正功；真实换向零位移，返回s2.58469，t543连续12步≤.001m/s及≤.001rad/s、速度0.00008863m/s，越权0。阻挡换向机构仍无反向动力，空载扰动耗能小样、无轮接触力为0。仅已验隔离直轨、现有实际换向杆；实体动力与常用制动杆仍另测，坡道/曲线/升降/载人/B2和Android NOT RUN。
- P4 [c4d4a89 旧岩壁法向 45 点](https://github.com/rrfdth2-sys/WindStars/blob/c4d4a8904e3f18e27fb10992f0bd69a2afebe611/checks/g07-west/west-apron-normal-45-summary.json)：0.10m贴内墙整排0/9可站、中心净高2.31546m；在墙内0.75/1.50/2.25/3.0m的四排各9/9可在旧辉晶廊站稳，0.75排最低净高6.25095m，确定保留的旧入口落脚面。剩余洞口面和对向隔岩≥6.50m仍未证明；下一批只针对这一已知旧入口做局部预留和成对保护，不凭空洞射线猜空间。正式地图/旧档/版本未变。

### 实体往返路程已走完但停稳 HOLD；P4 短折回换局部入口验证 · 2026-12-14（UTC+8）
- [5ac6104](https://github.com/rrfdth2-sys/WindStars/blob/5ac6104c904c7481c222ea50672362f9301437cc/docs/M01M_SIGNED_PHYSICAL_RETURN_HOLD.md)：真实 280kg 车和实体换向杆，正向至 7.46845m、真实签发的换向帧零授权零位移，反向至 2.58469m，均在硬端/授权内。第一遍修正轴向旧字段与二维实速口径后，仍有 0.00145–0.00175m/s 横向余速；虽进站窗口，连续12步二维停稳为0，未报返程完成。实物卡杆重复阻断反向。接续只对照在真实车轮承托时施加受限耗散横向力（全轨、生效方向与速度相反、不改位姿/停稳阈值）；另设无承托和空载对照。动力和制动杆实体未单独验完。
- P4 [短折回 6528374](https://github.com/rrfdth2-sys/WindStars/blob/65283741310f54065d7a872adf7ffea56c019f5b/docs/G07_M01_WEST_REALCOPY_18M.md) 保持旧地板需升3.34m，原短距离最多2.74m，不满足22%。[80点真实测量](https://github.com/rrfdth2-sys/WindStars/blob/c34d2d85745baf0a2ca4284931b1a24725bcbe28/checks/g07-west/west-alternatives-80-summary.json) 显示早起坡侵入旧辉晶廊，20m外绕纸面坡度约18.55%，但入口后七个中心无匹配地面/顶面，不当成空腔。[3eecdcd 入口](https://github.com/rrfdth2-sys/WindStars/commit/3eecdcdafddd0d59ad205a456bb2a44740b55208) 仅3/5断面点有旧地面，负侧两点缺地面和洞顶，需按实际岩壁法向测量；共享岩壁不拆。[只读焊接预检](https://github.com/rrfdth2-sys/WindStars/blob/771567a0a25ec71217bf7c35e65a71af39f93455/docs/G07_M01_SHARED_GEOLOGY_WELD_PREFLIGHT.md) 14/14拒绝测试通过，尚不支持编译和真实焊合。下一批只检全宽靠岸式旧入口及独立隔岩，若不成立保留 HOLD；尚未施工或改变正式地图/存档。

### 15:52 用户解除 P4 局部阻塞：仅在真实 B22 独立副本施工 · 2026-12-14（UTC+8）
此条覆盖此前“只读比较”边界，不解除正式施工禁令。西南双线环优先；矿车主线与高低行人环分开；原四锚点、区域 ID、存档语义不变。首段约 18m 只能局部重新生成地面、岩顶、侧壁与承托，围岩接缝须与真实 B22 煮制数据定位一致，禁止删整块共享地质网格或把既有采样缺口当开通。实证包括可读施工范围与保护点、≥6.50m 隔岩、≤22% 行走坡、≤50mm 误差、既有最小净空、连续双向进退；矿车以独立实体轮轨工况验收。不满足就保留具体 HOLD。接续安排独立 P4 真实副本与 Forge 局部数据合同/验收两线，先通过局部能力再接现有工坊，M01-P/M 并行不等待。正式山体和矿区、真实存档与 APK 均未授权修改、发行。

### M01-M 实体换向杆 + 有向返程授权，组合试车复原中 · 2026-12-14（UTC+8）
- [5ea37dc 真实换向杆](https://github.com/rrfdth2-sys/WindStars/blob/5ea37dc1bfcd61cd4f24290493d142a367a7fae3/docs/M01M_PHYSICAL_GEAR_BENCH.md)：原 280kg P 测试轨用 Rapier 铰链和碰撞，到挡按实际姿态/端点读数而非动画；实证停稳满 12 步才发拨杆请求；实物卡阻有碰撞、到不了挡、超时锁停，无牵引授权。未验证动力/制动杆实体或往返。
- [6be9eaa 独立 41/41](https://github.com/rrfdth2-sys/WindStars/blob/6be9eaaae470f94d447a6df3459db725b556294b/checks/m01-rail/m01m-a-signed-41-independent.json)：精确 A v3 补丁在原包上复跑，真挡位证明、前进授权原子撤销、反向有独立硬端、停稳连续 12 步，若步幅或停车余量不够必须锁停。纯 Node 不能替代往返。
- 云执行一度离线且恢复到旧快照，候选分支及所有原件哈希可恢复；已从私有 Library 取回原 A 精确 ZIP，不重新设计。保持同一 280kg 已验轨和原停车公差，冷重拉 exact v3 与实体换向试验后继续联跑。启动尚未完成则往返 NOT RUN，不把环境故障记成物理失败。B2 保持 HOLD，A2 只读观测不参与力。正式地图/存档/APK 不变。

### M01-M 机械到位门禁、A2 力所有权、B2 接缝实测 · 2026-12-14（UTC+8）
- [机械门禁 3659b13](https://github.com/rrfdth2-sys/WindStars/blob/3659b13b1fb8695ded171303f408b1710322a63a/docs/M01M_MECHANICAL_INTERLOCK.md)：模拟拨杆原型，手动/自动同请求入口；≤.001 m/s 且站位连续 ≥12 步，机械挡位连续另验 3 步，且当步必须有同方向同轨授权，不合条件不牵引。11 步不放行、障碍/卡住等负验收有记录。下一批在现有 Rapier 样段验证可见实际杆件和挡位指示，并等隔离反向签发实现，**未实际往返**。
- [A2 三补丁联合 22/22](https://github.com/rrfdth2-sys/WindStars/blob/3e69e2925001a12b0254e66057d5b1856cf58248/checks/m01-rail/a2-config-track-ownership-combined.json)：真实 P 余速读数约1.266m/s可使旧 A2 挂平台状态错误报停；补丁将无有效物理、平台、脱轨和异常切面保持非停稳且不给授权。真实轮轨占主模式只读，不盖掉 P 的质量、力、力矩、碰撞、弹簧或挡块；虚拟约束保留为独占纯实验。仅核心 TypeScript PASS，缺 MotionModel 的全 A2 和真实力联试 NOT RUN。
- B2 [接触诊断 9c9c2cd](https://github.com/rrfdth2-sys/WindStars/blob/9c9c2cd9bd801effbc126cc98a9db2c68c324020/checks/m01p/b2-exit-contact-diagnostic.json) 复现强斜向前轮轮缘撞右轨出口顶边；[a6aab53 形状等价对照](https://github.com/rrfdth2-sys/WindStars/blob/a6aab535d32b967a22c5d113d0376c873b273b3f/docs/M01P_B2_EQUIVALENT_SUPPORT_COLLISION.md) 以实际钢轨棱柱相同的碰撞盒消除第一次冲击，但后轴近接缝仍减速、最大抬升约 49mm。不得据此归因具体后轮接触或放行。B2 真车准入保持 HOLD，下一道须验证贯通轨头形状和承托，暂不反复调整或用于机械往返。实验、存档和发行状态不变。

### 接手 Claude A2，并启动 M01-M 第一批 · 2026-12-14（UTC+8）
- A2 从用户原聊天完整恢复 10 个源文件；私有归档 SHA `932227ec38387d847f49b0d810200485816d2baadf6411ee81dcec308454c080`，未执行外部 shell，不冒称 Claude 成品 ZIP。原 A 未导出 `MotionModel`，全量 TypeScript FAIL。[A2 配置门禁 13/13](https://github.com/rrfdth2-sys/WindStars/blob/86fb7022883ac5dca2d9eb563a15b4c39d94243c/docs/M01_TRANSIT_A2_SOURCE_INTAKE.md)；[轨道边界回归 4 组](https://github.com/rrfdth2-sys/WindStars/blob/beb69d4a002dfd773ac46508aa3e4d078731e3c8/docs/M01_TRANSIT_A2_TRACK_GUARD.md) 抓到空间弯道真实坡角正弦 .647、原报 .514。600kg/0.9m 不覆盖实测 P 基线，纯模型+修复不等于 A2 宿主实车。接续报错/脱轨/无证据时不得假定停稳，真实钢轨承托/挡块和虚拟弹簧只能择一，不能叠加抵消缺口。
- B2 [4m 实物换装](https://github.com/rrfdth2-sys/WindStars/blob/302760c15efe5c29caed06f69c105a627ea20819/docs/M01P_B2_SINGLE_STRAIGHT_SWAP.md)：正常实车双接缝通过，左右钢轨独立承重；85N·s 侧推导致约 54mm 抬升及卡住，HOLD。下一步 [655a345 接触仪器](https://github.com/rrfdth2-sys/WindStars/commit/655a34540a8cfb4bd0e6eed9af3aa7057ac90935) 同条件查轨壁/端面，禁止以减侧推或加整板通过。B2 [2.40m 车/4m 台静态候选](https://github.com/rrfdth2-sys/WindStars/commit/68e91b3544fc78c4e6086ed3e7afdd1fda7e0487) 未实车；[左道岔 HOLD](https://github.com/rrfdth2-sys/WindStars/commit/437f81aa93fff18cef15d72b54c0daac3ac3f473) 要先解决辙叉、翼轨、护轨和端延伸，不是单拆尖轨。
- M01-M 新范围按用户优先级：首批只做动力杆、制动杆、换向杆和现有 280kg 隔离直轨的真实往返。自动/手动共用机械请求与到位状态，安全停稳、到挡和旧授权释放后才许可反向；分开车辆换向、选轨、转车盘转向。道岔、升降/卷扬/转车盘、可复用 Forge 通用接口和其他车型为后续门禁，未做 NOT RUN。只沿已有 A/A2/B/B2/P 与 Forge 验收路线，不另建引擎、不改正式地图/山体/存档、不出 APK，不阻塞 P1–P4。

### B2 原件已锁定；保留旧 A/P 单程实证，等 A2 才统一接口 · 2026-12-14（UTC+8）
- 用户提供 `WindStars_M01_Transit_B2_PhysicalAssets.zip`（277032 字节，SHA-256 `ee47db4fcd10a55e05c9008e9bc144f98ec4d086c3591fa14c0c8b2465114ee1`），原版本及交付报告保留在用户私有文件中。独立 CRC 与全 [42 个 GLB 哈希/实测索引面数](https://github.com/rrfdth2-sys/WindStars/blob/4407a0ab458e3d20682072ce083e1505af606ca0/checks/m01-rail/transit-b2-original-intake.json) 都与清单一致（21 双，视觉 5272、碰撞 840 三角）。管理侧 42 文件可重复生成的实测独立留存，不把 B2 原始验证器的自报预算/硬编码高差算物理结果。待先修 4m 直轨整板碰撞、两根真实钢轨及实际承托，保持 P 其余 24m 和 280kg 车不变作对照。B2 原车 1.80m / 原台 3m 不能替代合同 2.40m / 4m；道岔尖轨/弧长/碰撞扫掠、LOD 和新长车/平台须继续验证。不计正式准入。
- 旧 A/P [v1 真实负对照，366d1dd](https://github.com/rrfdth2-sys/WindStars/blob/366d1ddb9d8516cd13589169ed678cad4b1bb956/checks/m01p/coupled-a-v1-flat.json) 留存：宣告到站却仍有 0.508m/s，实际下一步多动约 7.915mm，判 HOLD。[A v2 Node 独立 37/37](https://github.com/rrfdth2-sys/WindStars/blob/97a8313bebf8d8a043be10a355d63b919b3dc17b/checks/m01-rail/transit-a-braking-envelope-independent-37.json)；[v2 实体 P 单程真实场景 b6d26bc](https://github.com/rrfdth2-sys/WindStars/blob/b6d26bcd9348688f80d1038dce87e61bba8f920a/checks/m01p/coupled-a-v2-flat.json) 在目标 7.50m / 硬边界 7.55m 前进停在 7.46845m，12 步速度 ≤.001m/s、授权越界 0，错误 ID 零位移，障碍急停余行 .22261m、锁停。仍仅平轨单程；返程、轨岔、坡道、乘坐/升降/旧档和 Android 未通过。
- 用户最新边界：等 Claude A2 才做统一动力学与资产接口。旧 A/P v2 只封存为可靠对照，返程联合接口先暂停；B2 静态修正、同宿主的单构件独立换装可继续，不改正式矿区、山体、存档或 APK，不阻塞 P1–P4。

### M01-P 平轨载重/制动力/固定步帧率，A/P 真正联试前置 · 2026-12-14（UTC+8）
- [a43f0af 实际动载回执](https://github.com/rrfdth2-sys/WindStars/blob/a43f0af970e06f3c64ae11eca23b994ca91ffe0d/checks/m01p/dynamic-straight-controls.json)：约 2.76–2.77m/s 起刹，同 900N 时 220/280/340kg 实测停距约 .775/.997/1.201m。280kg 同速 480N/900N 为 1.646/.997m。实际离屏渲染 30/120Hz、相同 240 固定物理步时，采样位置速度差为 0；只说明该试样步进一致，不说明 Android 帧率。轮辐相位按真实行距按半径转换，仅显示层，不等于轮轴扭矩/悬挂。真实坡轨、联运、载人和设备 NOT RUN。
- A [19898c5](https://github.com/rrfdth2-sys/WindStars/blob/19898c50660cb7448f2e2821a2222dc520eaa2ab/checks/m01-rail/transit-a-physical-seam-independent-33.json) 在私有原包上应用精确补丁独立复跑 33/33。[74d49a2 显式隔离站点](https://github.com/rrfdth2-sys/WindStars/commit/74d49a25ba766f5bd7707c07633c5c4f0fa271ee) 用新的 m01p-flat-proxy 与真实 28m 轨对齐，不借用旧存档 ID，也不借名 B 40m。当前调速目标与每步允许运动不能简单用目标速度×步长等同；高速接近站台时惯性仍在。A/P 正分开方向许可、剩余走廊、速度目标及实测制停包络；正常停稳采用实速 ≤.001m/s 连续 12 步并距实验标记 ±.05m，不把 <.04m/s 显示阈值当停靠。联合调度实际未通过。
- B [38dcbe2](https://github.com/rrfdth2-sys/WindStars/blob/38dcbe29166c66fa337c98eed33d50536baedd11/docs/M01_TRANSIT_B_FORGE_AUTHORING_PROBE.md)：用原 Forge 编译入口验证默认关闭的隔离审查切面，5 轨/4 接缝、7 反例；普通 Jade 输出逐字节不变。没有碰撞输出、地形修改、素材入库或发布，A/P 样段不必等待 B 导出。

### M01-P 控制反馈切面与工坊直轨数据边界 · 2026-12-14（UTC+8）
- A [97f1b36](https://github.com/rrfdth2-sys/WindStars/blob/97f1b3670b6217c1b9092bc2caa3463da9119a61/docs/M01_TRANSIT_A_PHYSICAL_SEAM.md)：只允许隔离单轨、每实际 1/60s 步回传稳定边 ID、实测三维里程/速度/方向和故障；复用移动授权和目标速度，不输出位姿、不运行 toy 积分。原件加两份补丁候选 Node 33/33；实车联试暂未跑，不将 P 28m 样轨别名为旧 e_depot，也不以 P 显示阈值 <0.04m/s 冒充 A 停稳阈值 ≤0.001m/s。后续用独立新 ID 显式匹配量测。
- B [64af751](https://github.com/rrfdth2-sys/WindStars/commit/64af751f83095f61bacbc2055518556d58a0b923)：40m 直轨五段、轨面高 +0.18m、端口零缝与相反切线已静态核对。真实原工坊当前拒绝路线 `rail`，必须 fail closed（不可导出），不可拿普通道路冒充真轨或另造一套引擎。P 独立 28m 场地不是 B 40m 实体。后续只在工坊既有层验证最小专用数据接口，不阻塞 P 实车。

### M01-P 实体直轨真实动力首测通过 · 2026-12-14（UTC+8）
[0b38a2e 说明和机器回执](https://github.com/rrfdth2-sys/WindStars/blob/0b38a2ebca284ef1c49f319d4df01d39c5e8540c/docs/M01P_DYNAMIC_STRAIGHT_LAB.md)：现有 WindStars Physics 类、实际 Chromium/WebGL/Rapier、固定 1/60s。可见承托/枕木/直轨/挡块与实体碰撞相符，车和载荷是真刚体，创建后不写位姿。280kg、640N、1.6s 末速 2.771m/s，撤力滑行 2.4s 行 4.753m；同速加 900N 制动，约 .733s/.997m 降到 0.04m/s 以下。85N·s 侧冲量后 126 步导缘接触、最大侧移 25.3mm；挡块与车全身实体接触。仅作平轨样段证据，不外推制动数值到正式玩法；无悬挂/真实坡轨/弯道/道岔/载人/升降/安卓。下一批同轨做质量和制动力对照、固定步长的不同画面帧率，并准备向 A 的实际速度反馈。旧样车跟路径运动仍只算净空对照。

### M01 A/B 原件接收、三项 A 修复及 B 静态闭合 · 2026-12-14（UTC+8）
- 已从用户文件库核实两份原 ZIP（CRC 通过；原件保留原版本和私有权限）：A `974052ba49b9142f526e1989e7965c32ccba35971f21de227054eeb3e44511b6`、B `e25b95b753dad2596d0c4ec61735f46e9ffff469d596b251cb7a14061adedf02`。[共享隔离合同](https://github.com/rrfdth2-sys/WindStars/blob/2662316afaea9c9ff8a4b780a3dfa878c1a4c3cb/studio/forge/m01-lab/shared-contract-v1.json) 固定 2.40m 车长包络、4m 轨长平台、1.00m 轨头内距、1.06m 中心距、轨面相对基础 +0.18m、轨道三维弧长 s 和独立稳定 ID 映射，均非实体接通认定。
- [A 独立复验](https://github.com/rrfdth2-sys/WindStars/blob/6570604ce9cac6b4dc7269a8378bce56d048b66f/checks/m01-rail/transit-a-independent-29.json)：原包 23/23；补丁修复非法变轨、未知设备/楼层、同轨相邻站绕行后，29/29（含 6 项新增）。Node 控制，不等于真实车体运行。
- [B 独立复验](https://github.com/rrfdth2-sys/WindStars/blob/168ebca2943d1398b49ff4eff4cd6290b35a335e/checks/m01-rail/transit-b-independent-static.json)：直轨样段 40m（站台/制动区不重复计长），2×4m 缓和段坡度约束及 3.84/8m 高差在静态方案闭合，12 项错误反例拒绝；B 1.80m 车和 3.00m 台代理不足共同包络，不能放行。原件轨上平接 48 点正例、20mm 缝 9 点缺支撑，未实测承载。Kenney 作者镜像 CC0 v1.0 实物（3,301,033 字节，SHA 02e14a114bb2904a24a8f5cf0d5c89e21aebe2ba199181a509bc7ae0e10b4aa1）可作候选，内距 0.50/中心 0.60 源单位，不能同倍率转成 1.00/1.06；官站 1.1 未核验。无正式素材准入。
- P4 [真实 B22 60 点回查](https://github.com/rrfdth2-sys/WindStars/blob/ed45670012b97cc3ed1d5efcd1a191e6d1828d11/checks/g07-west/bypass-probe-3be35a8.json)：西折回中线首点 z−77.5 有旧底（低 1.69725m），后四中心均无对应地面或顶；东离轨中线 z−90 可站、z−88 顶净距只约 2.23m 且无对应底；共同接回点也无可直接复用的连续包络。两绕行仍 HOLD。按用户新偏好优先[西南双线环](https://github.com/rrfdth2-sys/WindStars/blob/bfa6616870cbd0f266052525bd6a7fa241c8548b/docs/G07_M01_EXPLORATION_FIRST.md)概念，短路不是第一指标；矿车走顺弯主线、步行分高低环游，均不授权开挖。
- M01-P 启动真正动态 Rapier 小样段：固定步长、质量/惯量、施力滑行与制动、轨道承托和缓冲实体。旧位置驱动样段 2f1a619 独立复跑曾因重复 Vite/WASM 模块失败，不能报 PASS，亦不能作为动力证据。下一批只在隔离宿主继续；正式地图、旧档、注册表、APK 均不改。

### M01 矿车和多层轨道交通前期验证启动 · 2026-12-14（UTC+8）
用户要求在现有矿区与未来山体规划中加入矿车：主线与支线、直/弯/坡轨、站台/挡车/道岔、缓坡与升降机或斜井提升机。隔离样段分别验证自动站间运行、玩家手动变轨、升降停靠互锁、实体共用净空/转弯/坡度及安全读档；只预留未来触发接口，不开发元素系统。先核查已取得的 Train Kit 实物、来源/哈希/适配和准入状态，不假定有全套合格断面。步行路线 22% 上限不直接适用矿车；实际模型+角色+线路未联试的一律 NOT RUN。绕行比较并行但只读，不提前新建洞体；正式矿区、山体、存档、APK 均不改。

### 用户选择：先比较绕行，不试挖 · 2026-12-14（UTC+8）
仅接续 S6/G07 西矿轨接驳的路径对比，不同于开工授权：保留原矿轨锚点、旧矿区 ID 和正式地图，以直连为对照比较同目标的两条绕行候选。保留 22% 坡度、净空、碰撞/退路等原验收约束；区分真实旧地形与拟新建段，不把退路当作已贯通。获准获取隔离只读实体抽样，但不建新洞体、不改地图、存档、版本或发布状态。交付可复核推荐后再决定方案。

### 本轮接续暂停：真实西矿轨接驳需要新几何决策 · 2026-12-14（UTC+8）
[P4 岩壁来源和 18m 断面，a214d1e](https://github.com/rrfdth2-sys/WindStars/blob/a214d1e9a85746a7a7d53c95d69a20241ae3db33/docs/G07_M01_WALL_PROVENANCE_HOLD.md)：真实 +Z 的 12 个壁面命中全部属于共享的 32,046 三角面矿区地质网格，不是可单独停用的部件。洞口后首 18m 的 50 个采样中 33 个不能站立；中线在 z−88…−82 不可站，z−78/−74/−70 没有成对可信地面和顶面。两次实体浏览器复测与远端原始回执字节一致；不切壁、不把模拟洞口结果冒充正式通行。下一可验收项需确定是否为西矿轨在隔离真实副本中设计首段连续 18m 的地面、顶面和区域边界，或另选接驳线路；必须保留原矿轨锚点及旧区域 ID，核查双向通行、退回和默认岩壁仍封闭。正式地图施工另需授权。
P1 独立左装卸台与生产入口验证已完成；P2 木阶/补强木桥隔离验收通过，岸边木栈桥 HOLD，无与当前接驳相依且已选址的其他专项；P3 两层四点存档及坏档隔离已通过，本轮完成；P4 至决策点 HOLD。没有剩余非重复且无需决策的已授权批次，因此暂停空转巡检并保留本文件及各证据为续接点。主线、B22、签名、玩家档、六元素和雪山未改。

### 独立模拟开口通过；抬高栈桥不准入 · 2026-12-14（UTC+8）
- P4 [b6ceb25](https://github.com/rrfdth2-sys/WindStars/blob/b6ceb259b217041ee87d8aae05756fd2026af6b9/docs/G07_M01_PLUS_Z_MOUTH_MOCK.md)：空白隔离试验保留已测 z−88 和 −9.7m 底高，1.60×2.80m 模拟口（0.30m 模拟墙不是岩壁实际厚度），现有 Rapier 胶囊实走去 143／回 144 步、无失撑或碰壁、脚高偏差不超过 2cm；封闭和偏侧对照保持阻挡，试验只可显式进入。远端回执逐字节复跑。正式 HOLD；接续只读核查真实岩壁碰撞来源，若非可独立分离或缺实测覆盖，不得据模拟结果切壁。
- P2 [ab53a79 原始回执](https://github.com/rrfdth2-sys/WindStars/blob/ab53a797ee005c73b1cbecc279033d03641a6dbb/checks/e10b/bridging/pier-shore-lifted-hold-50aea45.json)：精确 50aea45 在同一月湖隔离岸位抬高实测，湿区净空通过（最低被覆盖点距水面约 0.425m），但原岸地面无法给出满足 21% 上限的可靠干坡座，桩脚门禁也未通过。此岸位 HOLD、试走 NOT RUN；停止再试同点，不准入、不改单地图地形或水位。

### P4 +Z 正向原岩壁已实测定位 · 2026-12-14（UTC+8）
[5747825 原位 B22 副本碰撞测量与试走](https://github.com/rrfdth2-sys/WindStars/commit/5747825907dad17ee251bef3751d0487dfcfb7ad)：真实 +Z 距原锚 3.000m 命中墙（z−88）；角色触墙前达 z−88.3121，发现一次攀爬、五帧离地后中止并原路退至 z−91.238；125 物理步，77 采样/51 可站。岩墙后存在地板射线但中心至 z−86 均不能安全站立。两次真实浏览器回执与远端字节一致，正式仍 HOLD 且旧矿墙/玩家档未改。下一项只在空白隔离实验模拟可双向通过的插段，不视为 B22 切壁或正式接口验证。

### 木栈桥真实岸缘原件 HOLD · 2026-12-14（UTC+8）
[138ff99 岸缘原始测量](https://github.com/rrfdth2-sys/WindStars/blob/138ff993093dc6be0c0533d11f79d2fcd984b9fc/checks/e10b/bridging/pier-shore-stock-hold-b9b37fc.json)：独立复用已适配 GLB（a8ced254…bc3b），精确源码 b9b37fc，TypeScript PASS；真实月湖副本岸缘 27 点筛选后仅测最佳一处。网格与物理匹配最大误差约 0.016mm，但接岸、桩底、湿区净空全部拒绝，实走 NOT RUN。下一项仅在隔离站位尝试有可见结构的短引桥、桩底延长与抬面；原件及正式世界、地形和水均不更改，不影响准入统计。

### 四处斜坡冷启动、坏档回退及首道接驳缺口 · 2026-12-14（UTC+8）
- P3 [f2e782f 原生试走回执](https://github.com/rrfdth2-sys/WindStars/blob/f2e782fdae4969dbb10eb55c3fde6f828e03e2ec/checks/mountain-volume-lab/planar-traverse-cold-6f7cf03.json)：独立刷新后精确源码 6f7cf03 在实际 Chromium 用键盘驱动角色逐层走过三个接缝，48 步/层、抬升约 0.514m、无离地；四个分层落点冷读均恢复正确。夹岩档被拒绝返回风语草原，探索进度和导入前备份均保留，邻接和平常槽字节未变。运行时/正式地图未改；P3 后续仅配合 P4 分离真实接驳证据，避免重复。
- P4 [327a184](https://github.com/rrfdth2-sys/WindStars/blob/327a184fe2fb86ca490077574ba999ef53a2cb05/docs/G07_M01_FIRST_CONNECTOR_HOLD.md)：旧实测 −Z 碰壁不是拟议 +Z 线路；已验证的平移实体段距锚点 73m，不能外推到首段。接续单做隔离副本 +Z 原锚点前 5m 的可核验承托和退回，若需正式切壁则保持 HOLD。
- P2 0ef6768 独立验证器通过，核实真实模型字节、14 条通行和 9 种变造反例；已接续同库木栈桥/码头的隔离岸缘落地与净空门禁，非正式开放。主线、签名、B22 与用户档未改。

### 木桥结构实测与 M01 隔离身份接续 · 2026-12-14（UTC+8）
- P2 [dc46866](https://github.com/rrfdth2-sys/WindStars/blob/dc46866795c4dc94284fa8eac5781b22fd6db8c4/checks/e10b/bridging/wood-bridge-visible-deck-summary.json)：精确源码 926eb52，原桥网格五条走线各 26–37 处缺失真实面、原版 HOLD（fe1d2e8）。加入可见走面、纵梁、落地桥墩及端座后，真实浏览器坡地 14 条实走通过，无腾空或误攀；10 条有接缝支撑线与 10 条刻意断缝对照通过。下一项为可复用的安装条件/受力验证，不入正式资产库、不更改 83 款口径，Android NOT RUN。
- P4 [62fd9af](https://github.com/rrfdth2-sys/WindStars/blob/62fd9af44d846b27d5efd066ae7493e675a18e0b/docs/G07_M01_IDENTITY_HOST.md)：已平移的近 M01 几何实验中，98 个实体碰撞/胶囊落点均能映射回两条真实语义 ID，共用原逻辑 L−1。原矩阵无开关结果逐字节不变；无存档访问、无正式注册。下一项仅核对实体入口前缘是否存在未重复的验证空间；B22 正式接驳/读档 NOT RUN，保持 HOLD。
- P3 172bd3c 扩验首次在夹岩坏档后的保存值断言失败，启动回安全草原本身成功。源码显示普通启动会在结束时保存安全位置；候选验收脚本 6f7cf03 改按真实逻辑核查隔离备份字节、进度和邻接存档，真实重跑中。上次两层单点冷启动通过记录保留。

### P3 连续坡面两层真实保存冷加载通过 · 2026-12-14（UTC+8）
[53605d2 真实宿主证据](https://github.com/rrfdth2-sys/WindStars/blob/53605d2ce12fc67c79e2bce8cc5170a6a09988e2/checks/mountain-volume-lab/planar-world-cold-restore-27c949a.json) 对应精确源码 27c949a。初次测试假写档时实际角色留在 L0，触发页面离开自动保存覆盖；改为在坡面落地、按常规流程保存再重新加载。实际同 XZ 上 L−1、下 L−2 分别读回各自区域身份和坐标，均无回退提示，原地表及平面实验槽哨兵未改；正常入口不开接入。TypeScript 通过；正式山体、真实用户存档及 Android 未触及。下一项：同层不同坡段实走后重启读档，以及坏档对照。

### 连续坡面接续：保留冷启动拒绝，验证矿轨局部移位对照 · 2026-12-14（UTC+8）
P3 `86ebb0f` 合同和 TypeScript 可构建，真实第一次上层平面存档记录持久化及当场识别通过；新游戏载入却回 L0（期待 L−1，测试拒绝）。保持 FAIL，正在查保存读回及坡面支撑，不关闭护栏。既有平层快照 `82dd02a` 及连续几何试走 `e8ab209` 不受此判断影响。P4 [99bfc2f 分离合同矩阵](https://github.com/rrfdth2-sys/WindStars/blob/99bfc2fa59b497c51c38d0d8b4a68ff3c7144ceb/docs/G07_M01_P3_CONTRACT_MATRIX.md) 只在平移且测试换层标识的 24 格样段通过真实 Chromium/Rapier，48 对射线物理最薄约 6.703m，最大坡 21.8%、落脚误差 6.53mm，上下胶囊分别 81/134 步无支撑丢失。新鲜远端复跑回执逐字一致。真实坐标、原高程和两个真实 L−1 标签分别被实验合同拒绝；正式接驳仍 HOLD，接续只验证隔离坐标映射及几何槽和原 ID 的区分。未改正式地图、岩壁、用户存档或 APK。

### P2 木阶可复用隔离验收合同 · 2026-12-14（UTC+8）
[7a52adb 隔离候选合同与验证器](https://github.com/rrfdth2-sys/WindStars/blob/7a52adb553a5495eec26b46cc20e7f0f400ecf6c/docs/E10B_BRIDGING_GROUNDED_QA.md)：从真实宿主压缩回执和稳定模型哈希验证原样板座标/朝向、24 个基础点及 161 地表采样、结构碰撞角色和门槛。原始遥测 14 条实走及 2224 步、10 线断缝对照均核；10 种合同变更反例均拒绝（含资源哈希、地表、朝向、门槛、正式注册表）。这是可复核的实验室站点，不入正式资产。按接续规则转验已入候选的桥件，不重复木阶、全库导入或无用视觉改造。

### P3 连续坡面双层隔离实走通过 · 2026-12-14（UTC+8）
[e8ab209 完整宿主回执](https://github.com/rrfdth2-sys/WindStars/blob/e8ab20942629ed9e743fd44972f8f552715109ce/checks/mountain-volume-lab/continuous-shell-host-af09f21.json) 为精确 af09f21：TypeScript 与纯几何用例通过，二层约 16% 连续坡、272 三角面、邻接无新台阶，真实胶囊两路通过，旧档标记不变。这一狭窄平面样板不能代替正式地图楼层和实际矿轨交汇。已接续 P3 将连续平面接入受限的开发数据入口，P4 并行检查实际 M01/M02 是否能用此窄合同而不降低隔岩、坡度和落脚误差门槛。仍未开工或发布。

### 坡地护边真实承托负控通过 · 2026-12-14（UTC+8）
P2 [9b81296 实坡回执摘要](https://github.com/rrfdth2-sys/WindStars/blob/9b81296b23ebe5a32a7f0d8639e2578570acc607/checks/e10b/bridging/grounded-fit-support-proof-eda1f54-summary.json) 与同提交 `.json.gz` 原始数据：源码 eda1f54，真实室外试片（−8,120.25），14/14、2224 步，实际自然地面起落，零离地/攀爬。正例真实支撑和构件支撑同时有；负例十线各 20 点结构断开，上端五线全缺实际支撑，下端五线土坡继续承托、未假装跌落。原 JSON SHA-256 d22545407983f8a14f2137723c88acd2d1ba3570906f4fdbe1b26d937c6d45cc。仅验证一个受控实坡场景，不批准正式素材或部署。顺接只读导出样板验收元数据/拒绝变更；P3 连续坡面宿主仍在复验，P4 正式接驳继续 HOLD。

### 新一批：双层数据输入通过，坡面与承托继续迭代 · 2026-12-14（UTC+8）
P3 [6038996 工坊数据合同与回执](https://github.com/rrfdth2-sys/WindStars/blob/6038996d1d6c2a40289f40215b707ceb2fa0d8a2/docs/MOUNTAIN_P3_AUTHORED_TRIAL.md)：精确 9fda187 TypeScript 与真实浏览器双样板成功（−5/−17m 和 −6/−18m 组分别识别，指纹分别隔离，缺数据／中途被改拒绝），原双层冷启动旧档保护继续通过，生产模式本地 Web 构建不含开发试走入口标记。已从已验收点接续下一批：独立连续高程接缝原型，不做正式坡面。P2 [c6d812b 木阶实坡回执](https://github.com/rrfdth2-sys/WindStars/blob/c6d812b62dbbea3eed225f6252c4795230c838d6/checks/e10b/bridging/grounded-fit-held-gap-c01f786.json)：（−8,120.25）实坡 14 条、2224 步均上/下自然地面，浸没/埋地约束和正例通过；移除低边接头后土坡可承托，旧检查无法识别结构断开，总体仍 HOLD。已从 eda1f54 启动分开检测结构、地表和整世界真实支撑，留存旧失败原始回执。P4 等候连续高程，P1 测完本独立生产入口。没有发版或施工正式山体。

### 持续接续：原生隔离楼层回读通过，另两线保持拒绝门禁 · 2026-12-14（UTC+8）
P3 [82dd02a 精确宿主回执](https://github.com/rrfdth2-sys/WindStars/blob/82dd02ae12af646e3fb505fccc94eecdab6d7ffa/checks/mountain-volume-lab/native-world-cold-restore-a78776c.json)（运行源 a78776c、TypeScript 通过）：同 XZ 真正走原生 WorldCore 和既有 SaveBook，L−1/L−2 分别保存、解码、两次冷启动落回原层。错误层、隔岩和两处未登记深位拒绝/复位，旧地表档和普通试走档保护值未改。默认关闭的新能力仅限隔离测试；下一批已启动通用测试数据合同、第二套合法样板与失败负控。P2 [b2a45bb 两方向坡地实测](https://github.com/rrfdth2-sys/WindStars/blob/b2a45bb919a943e216c512d8f9e6b96c880411e7/checks/e10b/bridging/grounded-qa-two-bearing-no-fit-c1a4de5.json) 每方向扫描 2,760 个位置，均无合格预筛；8 个 Rapier 近似站点亦因坡度、填高或穿地等失败。无实体安装或普遍地形结论；下一批改按实测梯度定向和检验进近长度，不盲扩网格、不降低标准。P4 继续 HOLD 在 7a3a99b，待多洞区间与连续地板真实门禁后再试；P1 隔离生产入口完成，真机需另外验收。主线、正式山体与 B22 不动。

### 接续首批：P1 已验，P2 换向复查，P3 继续双层回读 · 2026-12-14（UTC+8）
P1 [2142576 生产资源入口验收](https://github.com/rrfdth2-sys/WindStars/blob/2142576754003ea47c76735ac68ed9f2026e1978/checks/prism-bay/production-origin.json) 通过：真实 Chromium Android 资源入口读回合成旧档（约 4.6cm 落稳偏差），网页默认出生不变，触屏发一条触感消息、关闭后不发，未做真机性能或升级。无新运行时改动。P2 [08749fe 第一实坡拒绝证据](https://github.com/rrfdth2-sys/WindStars/blob/08749fe35ece5c56c0abb1169cefb8d01ef01319/checks/e10b/bridging/grounded-qa-no-fit-bd04b66.json)：固定朝向范围内没有一个站点通过保守地形预筛（0 候选，未进入实体射线或安装），不等于所有实坡不可用。接续记录拒绝类别并按实测地形有限换向搜索，不降门槛。P3 `b3177a9` 的上层实际回读测试通过，进下层后通用深度护栏把角色送回地表，依法拒绝；`a78776c` 隔离修复仅识别精准实验岩腔，正式地图回退逻辑保持，正在跑完整双层与洞外回退用例。P4 实体 HOLD 留在 7a3a99b，等待相关能力解锁。

### P4 西矿轨量化与真实岩壳负例 · 2026-12-14（UTC+8）
[7a3a99b 隔离物理报告](https://github.com/rrfdth2-sys/WindStars/blob/7a3a99b2812bd1d29d7bf9ab6078b0e8e6a944f7/docs/G07_M01_SHELL_NEGATIVE.md)：实测已拉远端复跑 7 组 Chromium/Rapier 回执逐字一致。当前原生格只保留一个洞位，叠放时两注册方向均丢失一个洞，24 个交叉格无一同时保留上下洞；单独曲线方案的最大楼面偏差 5.38cm 超过 5cm，格线高差约 11.34cm。交汇实体工程 HOLD，不把数学纵剖通过当施工许可。后续待 P3 多高度独立 ID 与连续高程表示可用时再复测；其他独立工程继续。

### 调整持续开发方式 · 2026-12-14 14:17（UTC+8）
[持续接续约定](WINDSTARS_CONTINUOUS_DEVELOPMENT.md) 已提交 `7e35e15`。批次验收、提交、存证后不等待提示词，直接接下一可执行项；单线阻塞切换其他线。例行巡查仅兜底，不重复启动已有执行者。P3 真楼层/区域/存档优先，P2 山坡落地、P4 矿区接驳隔离、P1 已完成左台基础上的真实剩余验收并行。双层洞道世界接入已形成独立试走源码；第一次 `bd2513a` TypeScript 通过，实玩展示检测发现原批处理移除有名岩壳节点，未放行；狭窄的试走专用组修正正在复跑。正式山体、六元素和雪山仍禁止提前启动，不发包、不合并主线。

### P2 护边真实回执复跑 · 2026-12-14（UTC+8）
重获可写工作区后清洁检出 e992fac，用已核原包单独重制同字节木阶 GLB、不重复入库。在有效原有静态结构角色下，[04dafcc 原始行走回执](https://github.com/rrfdth2-sys/WindStars/blob/04dafcc160f137ba3284b81ab79b2ecfff9d502c/checks/e10b/bridging/actual-stair-join-guarded-replay-e992fac.json) 验证 14/14（10 条直线、4 条斜压，1773 步），接缝 410/410 有支撑、所有线检测到 30cm 缺口负例、零离地／误爬。与断线前原文件不是同一回执，这是独立已持久化复跑。仅隔离台架；真正山坡落地、外横坡、临崖地基、安卓和正式准入不通过或 NOT RUN，维持 83 正式款。

### P3 从远端精确复跑成功 · 2026-12-14（UTC+8）
主工作区恢复可写后，清洁检出 21b67b3 实际 Chromium/Rapier 复跑并立即归档 [回执 1eeef3e](https://github.com/rrfdth2-sys/WindStars/blob/1eeef3ed6265bb58710d6c38347a72d9d2db7d94/checks/mountain-volume-lab/closed-columns-replay-21b67b3.json)；12/12 可站、双层各 97 步、旧地表复位坐标逐值相同、旧槽保护未变。澄清：原生仍将未登记试块识别为 L0，新洞与正式存档、入口水域、6591全段回归仍 NOT RUN；正式地图没改。

### 重连后的 P2/P3 源码保全 · 2026-12-14（UTC+8）
云执行端重连中断了两项隔离测试的原始回执入库；重连快照未找到最新工作目录，旧原始回执恢复 UNKNOWN。P2 [e992fac 护边源码](https://github.com/rrfdth2-sys/WindStars/blob/e992fac7a184f3bb2036044d9712c7dd789df8c/docs/E10B_BRIDGING_STAIR_JOIN.md)：断线前采用实际可见网格加已有静态结构角色，观察两组 14/14；默认攀爬护边的四条斜压路线失败；重连后源码语法过，真实回执需重新生成，正式准入仍 HOLD。P3 [779a76c 封闭干洞列源码](https://github.com/rrfdth2-sys/WindStars/blob/779a76c467e8a932a75527fbae2ec2e6e98a3118/docs/MOUNTAIN_P3_CLOSED_COLUMNS_LAB.md)：隔离原型不拦截浏览器响应；断线前观察生成 26 列/296 三角、两低振幅试片各走 97 步，原生楼层仍 L0，旧档复跑未保全 UNKNOWN。两线分别从 Git 恢复，不改正式地图、主线或 APK。

### P4 西矿轨平顺纵剖门禁 · 2026-12-14（UTC+8）
[7767426 独立纵剖](https://github.com/rrfdth2-sys/WindStars/blob/77674263775af8a8e32e6a8af8f0a9d783aa8754/docs/G07_M01_SMOOTH_PROFILE.md)：平滑候选保留四锚、5m 平台及旧区域 ID；541 个点与解析复算最大坡 21.900%，整断面名义最薄隔岩 6.702m。给定非实测误差后仅 6.520m（高于 6.50m 约 2cm）、21.950%，扩大误差反例继续 HOLD；8 项静态测试通过。实际岩壳、自然地面、旧档和新通行 NOT RUN，西矿轨旧岩墙未动，不能作为开工凭据。

### P4 第一贯通线完整交叉断面候选 · 2026-12-14（UTC+8）
[484b890 M01/M02 候选](https://github.com/rrfdth2-sys/WindStars/blob/484b890adde517c8659367345428be3400743f6f/docs/G07_M01_SECTION_CANDIDATE.md)：原几何中心线 3.524m 非整断面；6×4m 名义重叠面实际计算最差 2.627m。仅改 M01 高程，不动 XZ 和旧锚，保留老矿道前 5m 平段，断面试算隔岩最小 6.854m（门槛 6.5）、最大坡 21.882%（门槛 22%）、蕨林斜井投影横距 15m（门槛 9m）。降低坡峰和增加入口平段各有独立失败反例；新鲜远端检出四项几何测试 PASS。真实岩壳、平顺过渡、通行、存档 NOT RUN；B22 西矿轨原墙仍在，正式接驳 HOLD。

### P3 同 XZ 双层隔离适配实测 · 2026-12-14（UTC+8）
[8419488 试验报告](https://github.com/rrfdth2-sys/WindStars/blob/84194880305f7c965707a810238fc8eff512ec5d/docs/MOUNTAIN_P3_RECOVERY.md)：仅测试响应注入临时双层适配，原游戏定位与 Rapier 在同一水平坐标分别正确识别 L−1/L−2、−5/−17m 两个地板，两个登记顺序各 18/18 可站，实测两层均 5m 头空、7m 实体隔层阻挡；6m 隔层负例拒绝，旧档哨兵未改。原生 Forge/地图仍未修，同 XZ 正式生产仍 HOLD；下一步对原生列区间并集、邻接岩壳、出入口、水域和原位存读分别验证，完整 6,591 步与真机 NOT RUN。

### 清理磁盘并恢复开发 · 2026-12-14（UTC+8）
[清理与续跑报告](WINDSTARS_CLEANUP_2026-12-14.md)（c5260d3）：可用空间 4.58→7.39 GB，实际释放 2,803,773,440 B，只移除 11 套可再生重复依赖和 3 个字节相同的 E10 重跑缓存。原始档、独有改动、签名存档、B22、Git 与物理证据保留；四条依赖解析、P1 TypeScript、P4 五项静态测试通过，未全量重建。P1 左装卸台 `4101c4b` 完成隔离回归（3,723 步）；P2 `31ecee8` 贴边留 HOLD；P3 `8cd2643` 室外阶与贴壁样段仅隔离验收，同 XZ 未通过；P4 `9e4ac28` 1,041 步证实旧西廊不是新接驳。P2/P3/P4 已续做护边、同 XZ 隔离、多层线路断面复算；不合并、不重发 B22、不挖正式山体。

### 自检后的第一批远端证据 · 2026-12-14（UTC+8）
P3 [50454bf 横坡与叠洞负例](https://github.com/rrfdth2-sys/WindStars/blob/50454bfb81afe6ce21fc7d78569f822e6fb0689b/docs/MOUNTAIN_P3_RECOVERY.md)：局部整坡后 36/36 可站，抽验最大外侧落差 2.035→0.055m。上下相隔 12m、同投影洞道交换注册顺序，仍只第一条有地板及正确楼层；另一层累计 6 个预期落点缺失，禁止正式叠洞。P4 [acc4aac 预算与端点](https://github.com/rrfdth2-sys/WindStars/blob/acc4aac5b585a4573511f2717ea88a501f024c20/docs/G07_RECOVERY_GATES.md)：5 个静态测试通过，9 套超预算里 7 套只裁不承重的次要装饰回到上限，2 套仍扣留。C01/C18/C19/M04 候选坐标静态通过；C13/C15/E04 暂不放行，M01/M02 交会名义岩厚 3.524m 低于 6.5m，未建新接驳。工作中发现旧快照缺贴图解码生成文件，已找回既有文件而未重导素材。旧工坊 WIP 的 11 个路径与远端验证版字节不一致，不能判定等价；已独立留存，不合入。main/develop 均核对为 f5043d1，本次未写。

### 自检和并行恢复 · 2026-12-14 13:16（UTC+8）
[完整自检](WINDSTARS_RECOVERY_2026-12-14.md) 已提交 b1f234e。上一轮有效总账 33e3d66 后无常驻任务；新连接恢复旧本地快照，不能把缺失缓存当作远端成果丢失。已验证并恢复原 B22 安全版本底线（B20/B21 禁用，下一版本至少 23），不重发。旧 S3-E 6 个已跟踪、5 个未跟踪文件已保留在独立备份，是否已有等价实现和不可见快照中是否有本地独有工作仍待核，不混入恢复分支。P1 左台、P2 结构接缝、P3 隔离山体、P4 G07 几何/预算从各自锁定 HEAD 并行推进，独立提交、正式地图和主线不动。

### E10-B 山地结构候选：Castle 与 Bridging 技术入库 · 2026-12-14（UTC+8）
Castle 原包许可证与哈希已核；[独立 M31 5852c71](https://github.com/rrfdth2-sys/WindStars/blob/5852c71212ce1f4f36a9f6dfdb8125ee955e9a87/docs/E10B_M31_CASTLE_COMPLETION.md) 76/76 技术入库，分 11+65；重导零写入。直桥在正确方向贴缝时有支撑，横向余量仅 0.20 m，20 mm 接缝已有支撑缺口；拱门和窄原尺石阶挡角色胶囊，两种岩石实景外观不合自然坡面。Bridging 已核原发布页与 ZIP 字节相同；[独立分支 19b48e6](https://github.com/rrfdth2-sys/WindStars/blob/19b48e68128bb20bddab4640831a1856115f6ef4/docs/E10B_BRIDGING_STRUCTURAL_INTAKE.md) 五件拆分、UV/PBR 适配、E10-B 初次入库 5/5，重复导入 0 写入。五件实景隔离碰撞检查，木阶带两端临时实体平台实走上下 51/50 步；石桥碰撞对位有 26 处超差，木桥中心有开孔。先以木阶做独立接缝/临边/山坡落地测试，修复或更换桥件再做桥墩及接缝试验。正式准入仍为 83；两分支未合并，不进正式地图、核心或 B22。


### B22 矿厅岩顶真支护，已私发 · 2026-12-14（UTC+8）
折光大矿厅右侧顶梁通过三块按岩形拟合的垫木撑住洞顶、两根粗柱落石基；左侧装卸台不改。锁定 [409a05e 运行时](https://github.com/rrfdth2-sys/WindStars/commit/409a05ed1d5295533b821219c5df2109cbb62515) 和 [4b636ce 侧飞/验收记录](https://github.com/rrfdth2-sys/WindStars/commit/4b636ce108f1f8f1c4d8f3f10880e16dfe660dc3)。全新两路试走 3,723/9,156 步；梁下净开口 3.895 m，新增一个固定网格碰撞，飞行可撞梁并退离，保留旧落脚、地面向导、水域和 B19 触感。B19→B22 独立热更新与两次冷读在同一 Android 资产 origin 的 Chromium 重演通过，原档/通过路线/内容配置保留；非 Android 安装或真机测试。B22 13,528,520 B，正式包名 art.windstars.realm.release、vc22、同 B19 发布证书，SHA-256 `16186e9efc4a49c3e3473a98976c500ae94ba75df8c42044c4b5c08ac2b97809`；B20/21 不外发，下一版本至少 23。未合并主线；旧档迁移仅在已有 B19 正式线可按相同身份覆盖。
G07 最终录像证据 [12 秒游戏加速预览回执](https://github.com/rrfdth2-sys/WindStars/blob/a6e7134eca872bd8e357a9abcea0a4e16df8a13b/checks/mountain-volume-lab/timelapse-receipt.json)，成片已私发。未施工正式山体。


### 山体施工前专项：隔离试验、四锚点及矿厅支护修正 · 2026-12-14（UTC+8）
保留 C06/B19。G07 v2.3 36 套、22 节点、34 连接和四矿区接口的原件已归档；[正式施工门禁方案](https://github.com/rrfdth2-sys/WindStars/blob/174a38bac53ab9fcf266a31ee341d40f0c706e2a/docs/G07_MOUNTAIN_CONSTRUCTION_PLAN.md) 定案为仅做准备，不开工。隔离山体 5bacf6b 实际 WebGL/Rapier 6,591 步，L0/L−1/L−2 往返和五处恢复通过；室外实体台阶、真实贴壁悬挑、同一 XZ 叠洞及一处外侧横坡未验收。四锚点 941ece3 实走 3,822 步、100 点可站可恢复；西南点实际属折光大矿厅，东点距矿梯下站约 3.45m，两西接缝应保留双方旧存档 ID。M29 素材 f2d695e 正式仍为 83；取得合法枕木轨道候选，未准入。
矿厅右侧候选 1aeffe5 的落地木柱已验证，但用户明确横梁应撑住上方岩体而不是只托住旧木架；该候选不发行。下一修正按岩顶→顶梁→粗柱→石基的真实可见承托链实施，左侧矿车台与右支护分别处理。B19 仍是已发送基线，B20/B21 为撤回的预留编号，不复用。正式山体、元素和雪山 DLC 未动。

### G07 v2.3 新旧矿区贯通设计复核 · 2026-12-14（UTC+8）
用户要求保留山体内外路线、未来新矿区与现有矿区贯通，作为工坊跨区域连续空间能力。实际读取 WindStars-G07-VolumetricMountain (4).zip，27193 B，SHA256 edab554dbd34d974df1682969059f49c910f3465214be27101ae939e03172c43，8文件 CRC PASS。22节点34边（19内部、11外部/洞口、4矿区），36配方178实例，13 ways+21 passages，2未来接口。实际核对B18候选src/cartography/world.json的27要素：4接驳锚点均为原feature真实端/折点（ore-line西/东、miners-loop西南、vault-link西端）。M01主矿道137m、M02废弃支路193m、M03深层暗河362m、M04东返程233m，合计925m水平投影长；逐段最大坡比14.59%、20.17%、43.75%、16.43%，各在自身声明上限内，M03水路/跨层实际水场及碰撞未验。M04终点距声明N-DEEP-BASE 36m，需与C18真实接驳而非直接声称节点重合；此前C01首尾各81.49m反向、C13末端32m、C18起端36m、C19末端44m偏差仍在。无向规划图连通、环路秩13，六桥接边、四割点（新矿区节点为叶，另有外部叶），未合并旧矿区原路网，不能以该图证明端点或任一路断开后仍通行；旧ore-line西/东及loop锚点原路确连通，跨区冗余尚需真实路网与实走验证。M01 21m与M03岩壳/水域避让为设计声明，非现场测量。作者validator只读withinContract、layout检查21 passages非13 ways、旧28款fixture；未重算全端点/真实坡度/岩壳/碰撞。实际最新注册表83（68+15）与Python逐件复算36配方，27 exactTriangles不符、9超限，其中新废弃矿车岔道1808>1380；柱/木架的solid-offpath及铺石floor-decor不能充当可承托结构。设计阶段接收，暂冻G07设计规模，建议Dot基于实际B18/后续稳定底座及原Forge进行跨区接驳勘测、独立短样片与旧路/水/档回归，先补端点/预算/支撑，不提前挖正式925m路线。保留2扩展接口（东北山脉、西侧深渊），不另造引擎、不启动六元素/雪山；矿区精修及结构资源门禁保持。本轮实际ZIP读取、图论/长度/坡度/预算计算及远端原地图核对；未重跑来稿validator、真实游戏或Android，不派发/合并/发布。


### G07 v2.1 可施工性复核 · 2026-12-14（UTC+8）
实际收到 WindStars-G07-VolumetricMountain (2).zip，21000 B，SHA256 d23255d9b6dd1c0d9ee2a79cdba69134ac5022306045a59b4cf30f8f8680658f，8文件CRC PASS。Python/NetworkX独立核验原JSON：12节点19边、8独立环路、0桥接边/0割点，新增C14绕过岩柱大厅，任一节点删除后其余规划图连通（无向假设，不等于物理通行）。保留28配方138实例/6拓扑母版；新增02结构化兼容配置，16 passages+3 ways，19条waypoints与02相应points一致。逐段水平坡比独立复算，东口19.375%、南口35.0%（说明称31.5%，已到T2上限）；18条非升降梯实际最大坡比均未超各自声明与分级上限，但C13竖直升降梯的0坡度是独立交通类型而非步行坡度；C13上端与高层节点相距32m，C18深部起点相距36m，C19南出口相距44m，仍缺实际连接；C15一级通道宽4m而T1标准6m，C17声明上限46%高于T3的45%（实际21.43%），部分跨层way未有实体承托证据。原01纵剖样例仍只有4条通道且保留旧超坡入口。作者validator读自报withinContract而非重算坡度及端点，只将16 passages合并旧world校验，未校验3 ways；02兼容配置非已通过原生Forge schema2编译（原Route使用kind/title/nodes，现为kind=way/points）。按本轮实际远端E10-B bc06ed5375e35076e8a28cced211bed278af33df（68+15=83）注册表面数和Python逐件复算，21/28 exactTriangles仍不符、6/28超上限，与v2相同；作者明确仍用28款旧fixture，不能称最新正式表。分类50 decor/83 solid_structure/5 walkable_traffic核实；5个铺装全部solid=false且不等于承托批准，RockPath_Square_Small_2仅干L0 floor-decor，不作楼板/桥面。设计拓扑冻结、02适配草案有条件接收；建议Gemini停止重复整包设计，将最新83款真实注册表及三端点/坡度/宽度差交Dot统一Forge适配，旧01更新或明确废弃，先隔离实测中腹分叉—上层连接—外路—返程。未改正式山体，资源和矿区门禁保持，六元素/雪山暂缓。此次实际ZIP读取、独立图论/几何/预算复算和远端注册表核对；未运行作者validator、Forge真实宿主或Android，未派发/合并/发布。


### B19 触感已私发与矿厅支撑反馈 · 2026-12-14 11:09（UTC+8）
- B19 触感源码 `feature/c06-mobile-haptics@e5cead861578319b20fa98b5e6c0c572146c9b8f`，已私发 `Sentinel_e08e9e035b9081918ec3b8729657037f`。实际 APK 13,528,520 B，SHA-256 `b83328ab243d6943f364872245a9475ea12d7072bb92eb3503ce80f2835ee5fe`，art.windstars.realm.release，vc19，同证书，v2/v3 和 16 KiB 对齐。只新增三种触感及独立本次游戏开关，遵循系统触感，无新增权限和存档持久化。确切 APK 资源模拟反馈消息、关闭行为及 B18→B19 保档通过，未进行真实手机震感/安装。下一可发行版 ≥20。
- 用户实景指出折光大矿厅 L-1 左矿车平台与右木架缺可信承托，已定位原有 loading-bay 和 entry-collar，独立准备贴原岩壁斜托和连接，保护原通行/存档/石龛及碰撞。该修补不在 B19。G07 新设计保留，不借此次矿厅反馈启动正式山体。

### G07 v2.0 多分叉立体交通复核 · 2026-12-14（UTC+8）
用户要求增加分叉、路口与跨层回环。实际收到 WindStars-G07-VolumetricMountain (1).zip，18887 B，SHA256 653290a4e3a8142a14a1d38961524489e7cd1f88ec9abbd9cf50089746b6a97e，7文件 CRC PASS。独立 Python/NetworkX 对原v1与v2 JSON复算：7节点7边→12节点18边；无向规划图连通，独立环路秩1→7，桥接边4→0，割点3→1（N-HALL-PILLAR岩柱大厅仍是全网关键割点），各节点度2–5、5个外部出口标签、五级交通、6拓扑母版、2规划立体跨越、28配方138实例，26示例景观+4实际通道声明=132要素。图论结果假定所有边双向可用，不代表隐藏/单向/水路/升降梯或物理通行已验。正向保留新版拓扑，不再重复扩大规划数量；应增加绕开岩柱大厅的独立上下层连接，并使实际坐标、通道及拓扑ID一一对应。原包实际仅东入口、南水门、Y=-12直线所谓中腹环道、-12→54升降梯；18规划边未形成实景路网，东口29.5/58=50.86%、南口28/52=53.85%超过总48%及T1/T2上限22/35%；东口规划边16%、升降梯规划24→54与样例不一致。T1上层悬桥接驳宽4m而标准6m，T3外部石阶坡度46%超过45%，悬崖观景塔配方55%超过报告48%，antiBottleneckRule写3处立交但实际仅2项。脚本仅检查整体声明及度数/字段，不检查完整连通、割点、分级坡度/实际几何或空间体积。按最新E10-B HEAD bc06ed5375e35076e8a28cced211bed278af33df（83款）与E09正式面数复算，21/28 exactTriangles不符、6/28超上限，原28款旧fixture仍未更新；尤其井台1868>1735、嵌岩住宅1790>1532、深工坊1660>1426、东洞口2110>1969、返程口1582>1443、山顶井亭2504>2008。岩壳32%/6m隔层及流式裁剪仅设计字段，未实际测。设计拓扑阶段通过、施工蓝图暂不放行；下一轮优先修真实注册表预算、坐标连线、分级坡度、双向/安全返程、割点绕行及现有Forge真实小规模隔离验证，不做整山施工，不另建生成器、不放宽门禁、不开发六元素/雪山。此轮实际核对ZIP、原/新版JSON、现有注册表及独立图论/坡度/面数计算；未重跑作者旧fixture验证器、真实宿主或Android，未派发/合并/发布。


### B18 已验签私发；P0–P4 验收断点 · 2026-12-14 11:04（UTC+8）
- **B18 已交付**（Dot 消息 Sentinel_f31b220ca734819189050a44dad96809）：`feature/android-release-b18-candidate@b67f5105cf502a833b615679e5329d5ab896f622`，tree 2e44541d33462af785b0adda48370803ef53d3dc。实际 APK 13,524,424 B，SHA-256 `7ba8e9cd9b15f336059821098b09e62e19807ac9d132918686527ff6c6b012e5`，art.windstars.realm.release / versionCode 18，B14/B16/B17 同证书、v2/v3 及 16 KiB 对齐，DEX/权限不变，33 份生产 Web 资源。B17→B18 确切 APK 资源同源三次 Chromium 冷起，保留旧进度、设置、扩展与备份，星图目标/清除/显示开关通过。Android 真机覆盖尚无回报。下一可发行版 ≥19。B18 **不含手机触感**。
- P0 C06 动作完成，运行时 a560ffce1c000a76abc3cde1420c6fc8b9aa87a7，证据 751c45c1d0cbb4a54691bd21b7b76933bdc519f6，实际键盘、触控、20 项宿主检查、探索/交通/游泳/攀爬验收；8.93 秒游戏实录已私发。保持四段与拖尾，新增长按蓄力、下落攻击和收势。新角色自制 GLB 按独立生成两次一致更新旧指纹，仅改该记录，未放宽发行审核。
- P1 联合了已验 G05 灯龛/检修角及铜矿样 c0ec8f829f1065cc740636b8f5f0cb91263e732a，仅增四份按需资源约 14 KB，旧通路/碰撞不改。联合干线 3723 步、栖灯谷 9147 步、两个水域循环通过，休息角尚未找到不占旧通行的可靠支承。
- P2 M27 cf078840… 七候选五超门槛两实景不符；M28 bc06ed5375e35076e8a28cced211bed278af33df 既有简化没有合格结果，累计仍 83。后续优先可用低面数残岩等独立来源，不凑数。
- P3 3e9b6b3857e353e8027bd01843326d69fc180dff 真实 2496 步和 55/55 接缝站立点通过，限定 L0 有地基木栈道接山路；G06 预算校准 6e0f25f6685e3a5c359f4c1ff11fb624b463381e。正式山体未变，露天石阶、悬挑和 4.4m 洞口还需隔离验证。G07 上游设计记录保留，不直接施工。
- P4 bf3fa5e47dc5c06e7a3404a92984162c0180f023 为只读补丁审计；长奖励 ID、旧镜像失败和只读诊断可拆分审查，多标签覆盖、双重故障备份回滚、`damaged.N` / `meta.held` 未集成。用户 11:03 新请求触感，单独走按键/动作联动及 Android 入口门禁，不改存档架构。

### G07 全山体立体空间设计接收与复核 · 2026-12-14（UTC+8）
用户明确将整座山（包括中腹、高层内部）作为立体探索空间，洞穴→复合山体→更多地貌的生产验证用于沉淀可复用工坊能力，不另造引擎。实际收到 WindStars-G07-VolumetricMountain.zip，16159 B，SHA256 371777f07160fa4699e50544b552a3e16b98f865440f30bffa267187fe561388，7文件 CRC PASS。核对原JSON与脚本：4空间层、7拓扑节点/7规划边、22配方107模型实例、7素材需求（P0 4/P1 2/P2 1），21示例景观+3通道共105声明。作者以旧28项注册表/27旧要素报告合同PASS，liveHostRender NOT RUN；管理AI本轮未重跑依赖旧fixture的Node校验器，仅实际阅读及独立Python复算。最新E10-B cf078840165d062dfb6202b586c801a8a6f4e41e 实际68增量+15旧=83，按真实面数逐件求和16/22 exactTriangles不符、6/22超声明maxTriangles（升降井站1868>1735、嵌岩住宅1790>1532、深工坊1660>1426、东洞口2110>1969、返程口1582>1443、山顶井亭2504>2008）；G07所用扩展资产的层/比例/solid布尔与当前基本登记无冲突，不代表现场用途/承重许可。作者脚本仅查岩壳字段>=5.5、净空数组长度、maxSlope<=.58、素材与面数及layout合同，不实际测32%镂空率、6m隔墙、真实净空/通行、图连通或32x24x32流式加载。示例只3条portal/tunnel/lift，东口坡比29.5/58=50.86%，超过自定48%及该规划边18%，所谓中腹环道在Y=-12且直线，无闭环；升降梯由-12至54与规划24至54不一致，未示西崖洞口/登顶/安全返程实路。7节点7边只有低层单回路，高层升降梯为关键桥接边，未落实垂直双路。岩壳、遮挡、裁剪、流式加载、局部增量均为设计约束，非已实装。设计有条件接收，优先将G06/G07修成真实注册表+真实勘测+可计算拓扑/坡度预算，先隔离验证一段中腹洞厅→高层洞厅→外部栈道与独立返程；保留现有Forge、现有材质/水域/存档/交通，不用装饰柱或木板堆承托，正式山体施工待矿区验收与资源结构充足；不重复S5-A、不提前雪山/六元素。此轮未合并、未派发、未运行游戏或原作者validator。


### Dot 实际接管 · 2026-12-14 10:51（UTC+8）
用户已在 Dot 对话授权按 P0–P4 增量接管；不重复 S5-A，不重构工坊，不启动六元素/雪山，不合并主线。
- P0 C06 远端 HEAD f7635dda183cbbed9232e46cc14819f070ce74b3。原两提交保留剑体/挂点、四段挥剑和拖尾；与 B17 共祖 daaee989d6cc3ce28cec3051dd8aa529257c35e4，原 HEAD 临时合并无冲突。继续下落攻击、主动蓄力、动作衔接及真实游戏和探索回归。新动作未验收。
- P1 G05 6bbcfc861679814e04613b55c53cfdba6c6fa7fc；P2 E10-B M26 504e77b48a77e8204d560102a6ae4a74516189cb，累计 83；原验收保留，矿区与素材增量另验，100/200 不当配额。
- P3 隔离山地试验 5c6a6daca1ae8fbb85d3c82331b5d1cc3ee622fb，准备清单 51db8ec69ccaa04f05b0b3f09efc9490bba2791e。既有木/石桥、平地木屋和室内梯不等于通过露天石阶或悬挑；G06 另核预算、坡度与洞口，不用原坐标施工，正式山体仍暂停。
- P4 实审两个原 ZIP 并做小步适配，不覆盖完整文件、不加入未经单审的新持久化结构。
- **B17 已私发**：实际签发消息 Sentinel_652d8682ae148191a3b6c9bda07a40a4，重验成品 SHA-256 47067095f0d57e45f14f17cf05815f5f1abf81ced708e9788131f5a64b1a2c18；art.windstars.realm.release，vc17，v2/v3 与 16 KiB 对齐，证书 1bf07bcb9a4d56968f89082c5dd29bb1390bad86a9e66c6fe10f38c3244c3393 与 B14/B16 相同。B16→B17 确切原生资产域的合成旧档冷启模拟通过，Android 系统/真机覆盖 B17 未回报。正式下一版本 ≥18，包名、签名和存档协议保持；密钥和真实用户档永不入库。

### 用户决定：Codex额度耗尽，剩余工程统一由Dot接管 · 2026-12-14（UTC+8）
以现有分支和真实交付为恢复点，不重做、不覆盖新旧基线，不因换执行者新建平行系统。优先完成角色C06：HEAD f7635dda183cbbed9232e46cc14819f070ce74b3 已接原骨骼/足IK、重画剑及腰扣、持握收纳、四段全身动作和剑端点拖尾；开发记录模型审计及9项动作测试通过，真实实景质量仍待验；下一步下落攻击/蓄力技、触控及探索/飞行/游泳/交通/存档回归，独立分支先验后发行。E10-B HEAD 504e77b48a77e8204d560102a6ae4a74516189cb 实际68+旧15=83/531，M26三小型残墙/碎石仅封闭不可达干L0布景，100/200为生产目标非放行配额。复用既有成熟批处理及共享缓存。G05 HEAD 6bbcfc861679814e04613b55c53cfdba6c6fa7fc：灯龛和检修角实际局部验收通过，3723干路步、6旧脚点冷启约1mm，铜条121地面/9高位负点与旧一致；新增2文件5385B，未合入APK，其它20套未测。结构实验HEAD 5c6a6daca1ae8fbb85d3c82331b5d1cc3ee622fb：既有原生木桥/石桥各87/87可站，完整两桥+开门入屋+返程2732物理步，存档恢复≤0.013m，冷启0.0002m，原生室内木阶独立通过；未证室外石阶/悬挑/长跨/真机或外部素材承重。山地准备51db8ec…不变；G06实际原件7文件CRC及SHA核对符合已有审计，设计条件通过，14/22按最新注册表原始面数超配方预算，原蓝图坡度/洞口净空需重新核算；优先补类别/支承，不直接应用坐标。C04-R1保留已有成果，新增持久化及跨标签冲突风险须单独审核，禁止覆盖最新版main等文件。S5-A已完成不重复；V2真实挂载后续专项，六元素/雪山暂缓。用户要求接管，给Dot单一恢复指令：读取总账、实际分支HEAD及未完成证据，优先C06和实景验收，继续矿区/素材批产、按条件准备山体，阶段增量验收后沿B14/B16同app ID/证书且版号高于实际已交付最高版本；B17成品仍需核对签发回执，不猜测或复用已用版号。此次仅核对远端、G06实际原件及写总账，未直接派发Dot、未合并/签名/实机执行。
 
### 用户指示：剩余工程由 Dot 接管 · 2026-12-14（UTC+8）
用户表示原执行侧 context/额度耗完，剩余工程转由 Dot 继续。恢复既有分支与实际成果，避免重做；本条为交接记录，不代表已向 Dot 发送消息或授权无条件合并。
本次远端复核：C06 HEAD f7635dda183cbbed9232e46cc14819f070ce74b3，已修正实际剑体、腰挂/手掌/归位，原角色骨骼与足IK上四段全身动作，24点击只结算4段、240ms单次缓存、剑端轨迹拖尾，开发日志9项PASS，待实拍、下落攻击、主动蓄力技及全游戏回归，不重做武器/状态机。G05 HEAD 6bbcfc861679814e04613b55c53cfdba6c6fa7fc，灯龛与检修角实际两场景验收：3723物理帧、6旧脚点、约1mm隔离冷启，灯体离壁12mm、最低净空3.278m，121地面+9高位样本不变、无新增碰撞/灯，铜条两个文件5385B；未全图/Android/联合发布。E10-B HEAD 504e77b48a77e8204d560102a6ae4a74516189cb，M25累计80、M26累计83（68增量+旧15），本批10技验/3准入，仅干L0封闭不可达缩比残墙碎石布景，非通行/承重/防坠；不强迫100/200配额，按实际用途和工艺批产。山地结构实验 HEAD 5c6a6daca1ae8fbb85d3c82331b5d1cc3ee622fb，既有timber/stone两桥各87/87站立探针、栏杆/4柱命中，原木屋阶梯三回环、平地木屋真实开门入内，全路线2732固定步、恢复最大0.013m、冷启0.0002m；不含室外石阶、悬崖贴壁悬挑、动态载荷、真机。G06原ZIP已检、设计条件通过，最新总账已有预算与蓝图问题；用户要求先备料，未授权正式山体施工。
交接优先：1.从C06现有断点继续武器实拍、下落攻击/蓄力技及探索回归；2.G05现有矿区继续精修、统一工坊与成熟素材，逐批合立验证；3.C04/R1增量修复按最新源码移植并验存档，新增持久化键/held元数据方案不得未经批准上线；4.E10-B继续批产和山地资源/结构独立验证，吸收G06设计而非原坐标，纠正预算、坡度、素材用途与层级。S5-A已完成，V2真实运行时另行授权。雪山、六元素、正式山体施工继续暂停。B16稳定发行记录与B17现有候选先查实际签名/源码/回执；后续在同一应用ID art.windstars.realm.release 和同一证书、严格增版号，达到完整门禁再交付；不覆盖原档、不换签名、不擅自合并主线。
本轮实际检查G06 ZIP字节/CRC与文件内容、远端开发记录，未独立执行游戏测试或派发Dot任务。保留用户转发交接的方式。
 
### G06 山地设计交付复核 · 2026-12-14（UTC+8）
实际收到 WindStars-G06-MountainDesign.zip，16029 B，SHA256 15e15f748038b4bce46c96085ef6c208cd27c5ce65721608979e70edef5e1698，7文件 CRC PASS。4地表海拔带、4内部空间、5交通类型、22景观配方/94模型实例、10素材缺口（P0 4/P1 4/P2 2）、5雪山迁移规则。管理AI在隔离目录安全解包原G03-R2、G06，按原脚本期望路径布置G03自带28项示例注册表与旧world快照，实际运行Node校验exit0、60新增示例要素/0合同错误、liveHostRender NOT RUN；非真实当前宿主。独立复算发现原样本11/22配方实际模型三角面合计超各自声明预算；对照最新E10-B HEAD 504e77b48a77e8204d560102a6ae4a74516189cb（68增量+15旧=83批准）和E09当前三角面字段，14/22超预算，例如山顶废弃神殿12264>3400、古拱11249>2650；这只是原注册表面数合计，不是运行时LOD/全场景渲染测量。原validator仅查预算字段正值，不求和；只编译portal/tunnel及模型，忽略盘山way，不能证明立体交通贯通。蓝图盘山两段水平坡比24.4%/55.5%超过22%自定上限，portal约52.7%，示例洞口/隧道宽4m而规划4.4m，贯山86m与概念48m不一致，13组示例景观没有实际连接栈道、吊桥、石阶或山顶。需用真实山体勘测、现有Forge路线/岩壳/支撑与角色通行门禁纠正，不直接使用绝对坐标；L+1/L+2层与海拔不得等同，木板堆/庭院栏/装饰石墙不作桥面、防坠或承重，山体内部需实际岩壳、水域、出口净空和返程。最新M25注册表新增L0 rubble_half、wall_broken、wall_half_endcap_sloped等floor-decor，只能按批准用途布景，部分遗迹外观缺口已缓解；10项suggestedKey为需求名非已存在模型，按真实源库存/授权匹配，不造假ID。保留设计意图、四段空间及内部四区，G06设计条件通过；要求Gemini仅修正预算、蓝图/注册表及设计参数，结构验证交现有技术线；不另建生成器、不动正式山体、不启动雪山DLC或六元素，不将雪山迁移称零成本。已见feature/c06-character-actions f7635dda183cbbed9232e46cc14819f070ce74b3与feature/mountain-structure-lab 5c6a6daca1ae8fbb85d3c82331b5d1cc3ee622fb，尚未复验具体成果，不能认定完成。本轮仅审G06实际原件、静态复跑及注册表核对，未实景运行、派发、合并或发布。
 
### M24、G05 矿区首批、山地准备及 C06 需求 · 2026-12-14（UTC+8）
E10-B HEAD 3405067c28d2b9a53ffdd9c3a3ef317dc55b98db：实际注册表63增量+15旧=78/531；M24 14种去重复几何均经一次工坊/游戏双区检查（开发记录79.307s），6准入，8保留；L0扁叶草、长须草、岩脊小石，L-1短凳/残损桌/布台器皿仅封闭不可达龛静态无碰撞，非坐立/攀爬功能；13文件1086903B、复用128对象，正式地图新增引用0，Token未计量。M23已72。 
G05接入HEAD 1c50a3c60d758f03fa4e0da6ed027d442816c474，原22套设计JSON已存docs/g05-source，候选灯龛/检修角采用已有灯托/旧岩壁及高横架，铜条转90°获得合法支承；仅新增Copper_Bar（干L-1、比例1、无碰撞），拒绝占道箱/木堆。TypeScript/静态门禁开发记录通过，真实游戏及正式APK未验；其余景观未测。B17 APK仅文件库有成品，未见对应完整签发记录。
山地准备HEAD 51db8ec69ccaa04f05b0b3f09efc9490bba2791e：用户明确先素材与技术储备再改造现有裸露山体，内外洞厅/房屋/山腰聚落/盘山路/木栈道/石阶/残垣遗迹，为雪山奠基。正式山体不施工，无坐标，现有Forge结构用于独立验证；78款中外部可承托桥/栈/梯素材0，庭院栏/薄板/静态装饰不可替代防坠/承托。按必要资源及结构实测齐备、矿区精修通过后才开工，累计数量不是放行门槛。C05/G06建议任务，未见交付。
用户反馈当前人物挥剑动作不合常理、剑未显示；建议Codex C06独立分支，首先查真实模型/骨骼挂点/状态机与剑生成持握，再设计3–4段连贯单手剑、下落攻击、主动剑技，真实触控/地面/水/飞行/交通回归；保留探索与存档，不提前六元素或复杂敌人装备经济，不重做引擎。当前未见新角色专项远端提交，不等于未执行。
C04-R1 实际ZIP39534B SHA256 f91cc6bc95a995080bb67c7c57ac0cab6e89b4a79e7793f70396c6aaeb2c34e9，CRC通过；本轮读取作者C04_R1_REPORT.md与static-checks.txt：三模块及两新测试，作者报告11+7新增测试及旧59通过；保留坏主档及好备份、诊断并用户确认停用损坏扩展、首次写失败导出。新增持久化damaged.N与IndexedDB meta.held需单独批准，存在配额、老版清理、停用后位置、非原子跨标签写和双标签试载竞争风险；真实main/完整构建/Android NOT RUN。本轮未独立重跑R1测试、不予正式集成放行，不改协议或存储。S5-A已完成，V2运行时独立后续专项。仅复核远端、实际R1 ZIP/报告及更新总账，未派发、合并或发布。
 
### G05 环境叙事与美术配方接收复核 · 2026-12-14（UTC+8）
实际收到 WindStars-G05-EnvironmentalDesign.zip，16580 B，SHA256 e716d480bca8a03103a76917d6dd036fd1f52a9f6cf17798fad041722a9aecdd，9文件 CRC PASS。22套景观、92项相对模型布置、6区域美术规则、5环境导航通道、5组素材需求；原标18套ready/4套hybrid只是设计标签。三个示例分别5/5/4套、22/22/18模型实例。管理AI在隔离目录安全解包实际G03-R2/G04/G05，按脚本要求重排G03 fixture；Node22.16.0原fixture及换入真实旧B12 E09/world（仍使用R2的13项样本E10表）两轮3/3 PASS。脚本只实例化模型并调用旧G03适配器的layout合同；不实际验证baseTemplateConfig/navigationWays/atmosphere/美术规则、支撑净空/碰撞/水域/灯光或正式Forge宿主，真实渲染NOT RUN。最新E10-B远端565142f1b326bceff3dda361aea49b766c236dcd 实际增量表57行+旧15=72款，G05用28款旧基线，旧表不能作为最新准入凭证。现有Forge Project schema2及Route(title/kind/nodes)与G05自定义project_recipe.1/navigationWays(points)不同，需薄适配，不另建引擎。重点风险：wall_scaffold/pillar仅干L-1 offpath且比例1，不作承重支护或阻塞原路；torch_mounted只是无灯光壁饰，真实背衬与射线仍需验收；地下水岸需逐件确认湿区边界；通用缩放、方向/间距规则须让位于正式资产限定、宿主导航和旧档保护。保留22套美术意图与四层构图、过渡、留白、环境引导，优先在现有矿区试用已适配的低风险工作龛/检修角；用最新正式表中适用的新干L-1物资代替旧不合适占位，禁止未经勘测使用原示例坐标、全量硬套或为配额开绿灯。后续由Dot/Codex复用统一Forge薄适配及实际WebGL/Rapier验收，Gemini不再写生成器。此轮设计条件通过，原ZIP未入库、未正式派发/合并/发布。仅核对当前注册表行数，不将未复核的其他分支变化当完整进度报告。
 
### S5 状态口径澄清 · 2026-12-14（UTC+8）
用户提醒 S5 已完成。复查 feature/s5-dynamic-world-design HEAD 52dd350a06e0c8bbf38215474c9655033882e0f9 的 docs/S5_A_HANDOFF.md 与 design/s5/checks.txt：原授权 S5-A 动态分区及增量地图设计、V2 合同、有界离线原型已经交付并通过阶段验收，原任务按范围完成，禁止重复开发。原 V1 声明式扩展导入是既有功能，B16 仍沿 ABI 0.3.5；离线合成闭包 38687B、传输22092B、复用16595B，强ETag续传、SQLite异常退出/磁盘满回滚测试已通过。下一阶段仅指另行授权的 V2 真实运行时集成（签名/网络/CDN、IndexedDB多标签、区域挂载及真机），并非 S5-A 未完成；B16 发行文档仍明确没有游戏内联网更新。今后总览区分“S5-A 已完成；V2 运行时后续专项未启动/未验收”，不把设计与原型任务继续挂作未完成，不重复派发；当前优先素材批产、地图精修、存档安全和工坊连续生产。此次仅澄清状态，不新增工程任务、不修改运行时。
 
### M22 批量生产、连续场景与环境导向复核 · 2026-12-14（UTC+8）
E10-B HEAD feab8847bac44d6b3cb6b0c1697d8bb74eed1ce7：41加工、40技术及实际运行通过、15美术准入、25因重复/色调保留、1超原区级预算隔离。实际审批表46行+旧15=61/531；冷处理0.471s、重跑0.066s且41复用/0重建，工坊与实景275.203s不含人工审美；30新对象429348B、共用原图集/旧75对象。新件仅干L-1原路外名义比例静态陈设，不支持碰撞/拾取/承重；正式地图新增引用0，不降低门禁，复杂桥梯玻璃独立。阶段目标累计100，尚差39，未测实际Token。见 docs/E10B_ASSET_APPROVALS.md。
环境引导 HEAD d36caa63f2dabc56f87c0a53431d7b53f608d5cc：悬瀑望台相邻岩相补齐，固定贴壁路牌与岩座铆钉、四角不贴合拒绝、减少重复HUD、磨损材质引导；原顶面、水、碰撞、档位不移。已见代码、配方和测试脚本，未见本分支完整验收结果。文件库出现 B17 APK（13507474B）和实景图，仅核对文件元数据，尚未核对实际APK字节、签名及发行回执，不宣布B17已完成正式覆盖门禁。
连续工坊新分支 HEAD 399c7fc533286438632127076b7f2072f0b6195c：B16真实地图合用G03人工矿道与G04天然洞穴，553B组合配置，编译约209ms（开发记录），局部2.1m衰减、1454旧勘测格/湿区保护、幂等与单段增量；旧干路3723步、隔离重载约0.9mm、287旧旱合法脚位及8水探针无偏移，两个取景位绘制/三角/灯数不变，实际Studio与CLI一致。仅两局部区域验证，未与环境引导补丁合并或发行，M22新件未引用，不能推断全地图/手机性能。见 docs/S6B_CONTINUOUS_FORGE.md 和 checks/studio-continuous/live.json、dry-trial.json、editor.txt。
S5-A及B16发行分支未变，未见C04-R1或G05新交付，G05仍为建议任务，六元素/DLC暂缓。本轮仅复核远端源码/开发证据、审批表、文件库元数据；未独立运行、签发、派发或合并。
 
### C04 核心稳定性交付复核 · 2026-12-14（UTC+8）
实际收到 WindStars_C04_QA.zip 42779 B，SHA256 67760110188f934e1f29ec8080ef35dc2fc2b1e70f0d102ae8716167a90de8bd，CRC PASS（30条目含目录）；5个变更文件新SHA全部匹配。隔离解包实际原 WindStars-C04-Claude-Offline.zip，C04.diff dry-run/应用成功，3原文件与5产物SHA全部符合 CHANGED_FILES.json。作者报告基线G5 10111558dbf72da024021cc2b3ab96eaa049d788，修复长任务奖励ID读回失败、写失败后进度无法导出、旧镜像失败导致新版停止保存；作者9/9新增测试及protocol/saves/journal/remote PASS，但用替代Vite、main.save为测试替身，整项目构建/类型检查/真实游戏/Android NOT RUN。管理AI实际以本机tsc strict编译原/补丁save.ts、protocol.ts并运行独立Node模拟Storage测试：长奖励ID、旧镜像失败、写失败后导出含当前进度，原3/3失败→补丁3/3通过；额外验证原/补丁均会在坏主档导入时覆盖已有好备份，首次写入因配额失败时loaded仍false。作者另实证损坏扩展每次启动writable=false、加载0而清单仍1，整局保存影响/界面不能自救是静态推断；多标签mounting回滚等其余候选待验。当前B16远端daaee989…实际读取save/manage/main仍为旧逻辑（blob 9f5593bc…/a7d04ac4…/81444029…），main已含导航等新功能，禁止用G5整文件覆盖；只在独立集成分支移植小补丁并真实依赖全量类型/构建、正常入口WebGL/Rapier、配额/多标签/导出恢复及旧档覆盖回归。建议下一小轮先解决好备份不被坏主档覆盖、坏扩展可恢复的非破坏策略；保留坏原始数据/好备份，禁止自动删包或改协议，无法安全恢复则明确提示且可导出。现有C04三项有条件原型验收，未合并/发布，原ZIP未入仓库，未独立跑作者浏览器测试（本机无项目Vite/Playwright依赖），未派发。保持B16及工坊/素材生产不阻塞。
 
### B16 私发成品、统一工坊八类试走、E10-B M21 复核 · 2026-12-14（UTC+8 09:56）
新正式线HEAD 21a2811e46028b50eca74fbc570316a4ddc8cc42 记录用户已回报B14真机可玩，尚不等于原位更新/保档验收。B16候选HEAD daaee989d6cc3ce28cec3051dd8aa529257c35e4，冻结源4da5acd40fd9dcf7951806bd16b71894e621d769：地下固定地点导航/小地图/六岔口路牌（不自动走、不传送）、潮汐祭场岩面接缝、棕陶瓶与备用齿轮。增量两件5文件45407B，原水、地形碰撞、档格式、应用ID art.windstars.realm.release、B14证书不变；vc16、0.4.0。开发记录两区Forge新票9156/3723步、旧湿路线4679/14714帧、真实B14→B16原生资产域冷启合成档原位差0.04590m、探索/物品/任务/星标/设置/备份/扩展保留、改音量及再冷启通过，导航开关/目的地保存通过。签名v2/v3、16KiB对齐、33归档条目/29 Web资源、无新权限为开发证据。管理AI从文件库取真实 WindStars-0.4.0-B16-S6B-Release.apk，container ls/sha256sum/unzip -t 实核13503378 B、e366f4f51d032810497238f6094b8671c5abc5710184d1796cd844f9ad8de809、CRC PASS，与文档一致，已提供链接。无apksigner、未独立验签/真机；用户应从B14同应用覆盖，不卸载/清数据，不必重导档，异常先停。后续vc>=17，同证书，仍无游戏内联网更新。见 docs/R01_ANDROID_B16_RELEASE.md。导航HEAD 852eafe8d7fd0de613f18eef8bb7c98dfe7d43e8，岩壁/两件HEAD 8748a2dddb4e2909d05f68ed8250b77d7e5e4d33 后者仅补验截图、98原地面+18高处负例、1017步、重载0.103mm，运行源457d74b39e5dbf90c3a87e7f7491006f515bf17c已纳B16。
统一工坊HEAD 0e46654af96bd984d52fff41bbcfd405c4b3cecc，G03真实批次、G04八类配方已映射真实宿主Forge，UI/CLI共用编译、隔离候选根、拒绝覆盖/缺测、分布参数影响结果、种子复现及局部再生成；八类同生产Vite/Three/Rapier实际加载/步行/渲染/隔离重载开发证据通过，森林404/峡谷407/洞穴187/矿道187/遗迹383/河岸362/村庄431/浮岛181步，重载最大1.713mm，G03 26地表模型探针/98步/1.811mm。配方350–517B、声明数据8005–16258B，整组静态检查9–66ms，实玩重启32.2–73.9s；不代表Token、手机FPS或所有参数覆盖。仍独立候选分支，未并入正式APK，未来跨区域/大规模生产、S5加载、正式合并另验。见 docs/G03_G04_UNIFIED.md、checks/studio-unified/G04-live.json。
E10-B HEAD b340e4dcc8681893743337cbb747efb543a62997 M21：4适配/2严格实景通过/2批准（实体木墙根饰材与宽固定窗板，干L0、比例一、真实墙背衬、无交互/碰撞/承重），累计31+旧15=46/531；4新增对象16069B、旧71对象复用、图集0转换12命中。448只归一化、26改过候选、1结构原型、10暂缓。M20楼梯/薄板仍未批。S5-A未变，未见C04交付；S8/DLC仍暂缓。管理AI仅核对远端开发记录及实际B16字节、更新总账，未独立运行工坊/游戏、未派发/合并/签发。
 
### B14 新正式应用线、工坊统一接入与 E10-B M20 复核 · 2026-12-14（UTC+8）
Android新分支 feature/android-permanent-release HEAD `84d54b33bf254e543d3410ee3f645fe0f0e5928e`：按用户此前批准的新长期身份 art.windstars.realm.release / versionCode14 / 0.4.0，独立于旧 .official 安装；首次手动导出旧档、先装原兼容扩展再导入新版，不卸载旧应用。开发记录 v2/v3 单RSA3072证书 SHA256 1bf07bcb9a4d56968f89082c5dd29bb1390bad86a9e66c6fe10f38c3244c3393、16KiB对齐、28归档/24 Web资源、无新权限；同证书B15高版号签发仅结构验证、不分发，下一实际发行至少16。模拟旧B12导出/B14导入/冷重启保留探索设置扩展，原位置差0.0462m，非真机。专用云电脑持久保管新密钥，独立灾备尚未验证，不承诺永久；以后只用同ID同证书。管理AI从文件库取得实际 WindStars-0.4.0-B14-S6B-Release.apk，container实核13457591B、SHA256 efa538a75b63f6fa6d76022f87046f70a092f66e7386ec0dc58646f8aebd6bdc，unzip -t PASS，与远端交付一致；当前环境无apksigner，签名结论引用开发日志，未独立验签或真机。已提供可下载APK。S6-B冻结生产输入不变，旧B13候选保留但不是B14更新路径。见 docs/R01_ANDROID_PERMANENT_B14.md。
工坊新分支 feature/studio-unified-g03-g04 HEAD `72b5beec971d2fbe2ea9ee0112f3519d7c020890`，已读取G03-R2/G04实际原件（SHA与前次交付一致）；新增qa.ts与严格隔离审图入口，拒绝等效/链接路径、非严格模式、未登记资源及覆盖原字节；实际宿主registry/layout合同、原候选根原子写入；TypeScript与静态回归开发证据PASS，真实栖灯谷74物件地形/227道路探针，NEEDS_GAME，WebGL/Rapier/存档NOT RUN，不可发布。G03自动布置和G04八类真实参数映射仍待完成及逐例游戏验证，不声称已全部集成。见 docs/G03_G04_SOURCE_AUDIT.md、checks/studio-unified/G03-audit.txt。
E10-B HEAD `daf8c307649a595600d742a87bb51cdc8ca8132c`，实际批准表29+旧15=44/531。M18新增木/砖直门框2（12次双向穿行/8挡止），M19直栏/折栏2（12挡止/4绕行，72探针最大差3.21mm）；限定干L0非原路、非承重、非桥梯防坠。M20六个楼梯/薄板源几何筛查不放行，既有四方体上限不能贴合5/14级踏面，薄板0.02m不足0.03m静态门禁，复查PASS不等于实际通行。后续复用Forge/WorldCore/Rapier支撑做独立结构门禁，不降质量。S6-B、S5-A、B13旧线未变；C04未见新交付。S8/DLC仍暂缓。本轮仅复核远端与实际APK字节/CRC、更新总账，未派发、签发、真机或合并。
 
### B13 正式续签候选、S6-B 小增量及 E10-B M17 复核 · 2026-12-14（UTC+8）
新增 feature/r01-s6b-android HEAD `f26d25dd662356b53427707f8ef197915b2552ea`，基于S6-B冻结Web源55f62f6040cbbf97b8e3d64756d13410f1da4db0，正式包名 art.windstars.realm.official、versionCode13/name0.4.0，正常原生入口不走试玩槽；未签名输入13450001B SHA256 70fdda29ad858b15fa4cf1bfb3be784ded0e03159ae03b82a1db6276673d6b99。开发记录24 Web文件逐字节对应、28条APK白名单/CRC/16KiB对齐、无新权限；Chromium模拟原Android资产域、合成旧档及云渡星台内容扩展，冷启动原位差7.65µm，旧探索/设置/备份/扩展及IndexedDB保持，改音量实际写入并重启成功。并非Android真机或实际覆盖安装。管理AI从文件库取得真实 WindStars-S6B-B13-Official-Windows-Signing-Kit-UNSIGNED.zip，13442773B，独立sha256sum为14827fed7430defde802b900dc49dff13f98d105da512ce52ab2faa4b940f5db与交付文档一致，unzip -t无错误，含SIGN-S6B-B13.cmd、未签名APK、README及校验清单。已提供附件链接给用户；尚未签名，需原B12同证书的所有者Windows签发与手机保档验收；不卸载、不清数据、不公开密钥。见 docs/R01_S6B_ANDROID_B13.md。
S6-B HEAD `eebd6057ed675b646b7347c18531a22406030ff5`，M13棕陶旧瓶候选增量独立验收：9,307B/144面/215UV、旧灯托共用atlas、九射线支承5.66mm高差、旧走面净空2.606m、25旧脚位/9负例/836碰撞体一致、3723步干路。未找到合适木料位置不强放，未替换已交付Web或B13冻结输入。E10-B HEAD `61496e58cfeb62b29d437915d85afca31a52e374` M17；实际正式增量表25行+旧15=40/531（M15新增3株遮罩植被，M16新增3村庄石饰，M17无新增批准）。M17六件共享PBR贴图冷加工2.698s/3次图集转换，重复0.038s/0模型0图集，单改尺寸0.104s/1模型0图集，源一张共享贴图变化仅重算一张；原媒体/审批表不变。阶段技术耗时非完整生产或token测量。S5-A和旧R01不变，未见C04新交付或G03/G04集成分支；仍冻结辅助功能扩张、先Android验收、后续统一工坊，不启动S8/DLC。管理AI核对远端提交、审批表、开发记录及签发ZIP，未独立运行游戏、签发、真机、派发、合并或修改代码。
 
### 用户确认：G03/G04 冻结功能并统一接入星图工坊 · 2026-12-14（UTC+8）
用户同意上一轮建议：保留 G03-R2 的辅助布置/质检与 G04 的八类场景配方，不再让 Gemini 反复增加功能或重写独立生成器；后续由 Codex 在真实星图工坊接口上统一收口。优先使用现有 Forge Project/Recipe、registry、validate/compile/scatter、实际地形/岩壳/水域及碰撞接口；先修复候选/正式路径隔离、未完成门禁拒绝、数据合同、真实支撑、幂等及局部生成，再逐类通过真实宿主验证。保留原交付包及现有有效成果，不把候选测试等同正式准入。该集成不阻塞当前安卓试玩与 E10-B 持续生产，不启动六元素或雪山 DLC。原包尚在会话附件、未入仓库；集成前需要将两个实际 ZIP 转给 Codex 或在候选位置入库并复验，禁止凭摘要重造。此次仅记录用户批准的方向，未派发任务、未修改运行时代码、未合并。
 
### G04 通用场景模板库接收与复验 · 2026-12-14（UTC+8）
WindStars-G04-SceneTemplates.zip 22574 B，SHA256 `55d8e4b451de6c8b26dab483a579cc8badb6e8c8255e602cf28903f0846d3c93`，13文件CRC PASS。G04依赖未入库G03-R2；原两个ZIP直接合解后 node --test tests/g04/g04.test.mjs 0/5（测试fixture路径不匹配）。管理AI仅在隔离副本按测试要求重排原fixture到src/resources及src/cartography后5/5 PASS；再换入C04包内真实B12 E09数据和world.json，保留R2 E10合成样本（非最新真实M14表），5/5 PASS，CLI 8/8示例合同通过，146模型+浮岛/观景标记2=148新features，分别30/23/17/14/14/23/17/10；Node22.16.0，宿主渲染NOT RUN。保留八种场景配方、种子、密度、尺度、分层布置及参数化输入。
正式接入阻塞：CLI与自带测试用正弦合成地形/地下高度，不能证明实际支撑、岩壳、水域、净空；真实S6-B studio/forge/spec.ts（blob 56a4d720842f5f2b5e930dbbd99d0573185aba52）Brush要求kind/x/z/radius/value，Route要求title/kind/nodes等，G04却输出id/at/delta及id/points/width，模板kind cliff/cave/shore/sky并非现有合法种类，atmosphere也非已证合同，不能直接导入。额外负例：distribution传非法字符串仍生成完全相同delta，部分groundSampler返回null（111次坐标未验证）仍passed=true且产25件；重复同配置+既有输出作base时0新增被判失败。CLI可在liveHostRender NOT RUN时按passed写文件。G04继承G03未集成风险，且新布置与Studio现有scatter有重叠。建议保留配方和意图，改为真实Forge Project/Recipe参数或薄编译适配，复用已有S6B_FORGE_RECIPES、registry、validate/compile/scatter与真实地形、保护水域及通路；合成输出标候选、严格缺数据门禁、参数有效性/幂等与局部重生成，实际宿主验收后才开放。无需再大规模重造工具。原G04/G03 ZIP保留对话附件，尚未入库、未建分支或派发、未修改游戏；不阻塞Android预览及既有S6-B/E10-B，S8/DLC仍暂缓。
 
### S6-B 联合Web交付、E10-B M14 最新复核 · 2026-12-14（UTC+8）
S6-B HEAD `a771040bf75b5b8b01310a460ef867c375897c38`，F阶段复用S4视觉附崖水帘（低中高56/482/482面、0/12/24雾点、洞外零绘制，不新增水动力或碰撞）；A–D/F合立覆盖17个已有分段。开发同树记录PASS：五层33914步连续交通与干湿路、原西5141步、天瀑4679与东潜14714步；独立重构旧932+8410点、28负例、235旧安全点及8拒绝保持；实际工坊按钮与CLI编译一致、局部复原/越权拒绝。可复用配方见 docs/S6B_FORGE_RECIPES.md，交付见 docs/S6B_WEB_DELIVERY.md。实际从用户文件库取得 WindStars-S6B-Underground-Web.zip，13446050 B，独立计算SHA256 `3e30257b17f3b68673df2bbf29db86e7b3ba657ac49b8afe962c9343d2540254` 与开发记录一致，CRC PASS，源树55f62f6040cbbf97b8e3d64756d13410f1da4db0；已核对包内启动器及web目录存在。管理AI未独立运行游戏；本地Web非公网链接、非APK，未合并或覆盖正式安装。新版仅引用一款E10灯托，不等待全库或C04/G03。用户实际打开/设备验收待确认。
E10-B HEAD `a1a840bcaf4e373fcc3acc831ffeb5ab9c7fd6a1` M14：8加工/技术通过、6美术批准（4干L0、2干L-1），累计新19+旧15=34/531；469仅归一化、17改过候选、1结构原型、10首批暂缓。6新件增量12对象159472B、4贴图复用、重跑零新增；Studio/CLI共用可限定技术预算、稳定ID与变更回执，逐项人工准入保留，默认构建不含新19。开发日志PASS，不推断手机性能或Token实际节省。S5-A、R01、V040集成HEAD未变；未发现C04/G03/G04远端分支或新交付，G03-R2保留候选，G04仅建议/待确认，S8/DLC仍暂缓。后续优先可安装预览需求与正式兼容集成/真机测试，签名、迁档及S5独立授权不变。本轮仅核查证据及真实ZIP并更新总账，不派发、合并、发行或修改运行时。
 
### G03-R2 接收与复验 · 2026-12-14（UTC+8）
WindStars-G03-R2.zip 42071 B，SHA256 `494e1ab9ba226273c9b072758fd688f5ee5e4a80ff72c52a4efc12a855d29931`，14文件CRC PASS。Node22.16.0原包6/6 PASS；换入C04已核对的B12真实e09-data.json、world.json（27 features）并保留R2自带E10 fixture再跑6/6 PASS，CLI真实基础world合同PASS，识别旧15/fixture新增13。R2自带E10 fixture blob `016672c0c43416bde7d7bfbbc03d3de9d2c1096c` 与E10-B M13真实表 blob `fe65b40555fdad231762193e9f4229d00069d287` 不同，不能声称完整实际注册表与宿主集成已通过。保留动态分包读取、未知坡度null、逐件未验证、默认strictNotRun、原子临时文件写入、宿主注入接口；仍存在生产阻塞：独立负例 candidateOutPath=outPath 覆盖正式sentinel（即使抛门禁错误）；strictNotRun=false仍写出正式文件（CLI暴露--allow-not-run），报告passed=true而acceptedForOfficialWrite=false；G03允许旧稳定ID qtn:nature:Rock_Medium_3，实际M13 layout仅允许旧模型名或正式扩展artByKey，故合同不等价。bridge仍有重复fallback、模板调用未传hostScatter，测试为mock注入而非真实宿主。建议冻结R2为候选工具，不再开启泛化重写；由Codex在现有工坊接口收口时最小补丁修复输出路径隔离/禁止未验收正式写入/统一状态/真实validate、registry、scatter、track及模板透传，使用真实注册表、真实工坊及WebGL/Rapier验收。待当前Web试玩优先交付后再整合，不阻塞S6-B；R2原包未入GitHub，未创建分支、派发或修改游戏，实际集成NOT RUN。
 
### S6-B A–D 与 E10-B M13 生产复核 · 2026-12-14（UTC+8）
远端 S6-B HEAD `d81cee2b43c374ccdfc0bdc7b329256db05342fe`。A已完成824格；B悬瀑望台/蕨林斜井222格、37处净空以上石垂，7999合法/1227负例，4959干路步与14711原湿路步，补齐9个旧格式开页重载（最大差3.823µm）及10878干底遮挡采样；C琉璃暗河/回光密道/蓝萤庭408格，72966原判定无漂移、14705双水路步、5旧档重载0m；D西廊四段97.6m、3110新增三角面、9570合法/4773负例、4520接触、3955水场探针，5036贯通步含1759游泳。D实际候选地图引用M9铁灯托一件（32791 B、12mm壁缝、3.278m净空、无碰撞或发光行为），两生产线已实现首件真实候选应用。下一步悬瀑望台复用S4轻量瀑布视觉、保留原水动力，随后A–D联合回归及交付；各阶段PASS为开发提交证据，不等于正式世界默认启用、合并或安卓发行。见 DEVELOPMENT_PROGRESS.md、docs/S6B_B_KARST.md、S6B_C_EROSION.md、S6B_D_WEST.md 与 checks/s6b/D-approved-one.txt。
E10-B HEAD `793c5107bd3a9915fd6b48bca4bb0e46c0811563` M13：旧15+增量13=28款已批准（开发注册表，非发行包）。M13审8技术通过8、审美批准5（地表细叶丛/小菌簇/矮方石饰面，干燥L-1捆扎木料/棕陶瓶），增量12对象503008B，重复零写入。全库531：只归一化477、旧15、增量13、改过仍候选15、独立设计原型1、首批暂缓10；503未准入。M12一套实景6件技术门禁32.924秒，M13双区8件72.397秒，仅工具/测试用时，不代表总工时、token或手机性能；全库分类不等于批准。M11a真门洞原型尚未正式开放，禁止生产使用。依现有原则逐批批准、按引用加载、地图作者单独验收，不为消化库存强行布置。见 docs/E10B_ASSET_APPROVALS.md、checks/e10b/production-m13-inventory-summary.txt、production-m13-regression.txt。
S5-A、R01无新远端提交；C04未收到离线交付，G03-R2未收到，S8/DLC继续暂缓。管理AI本轮核查HEAD、提交及开发日志，未独立复跑、未取得新图片/成品包、未确认其他AI未提交状态。仅更新总账，不修改代码、不派发、不合并。
 
### G03-R1 修订包复验 · 2026-12-14（UTC+8）
收到 WindStars-G03-R1.zip（40371 B，SHA256 `0b70508cb58603c08e02389cff26784321d6bc1622bc3a778dff9ede31e3b8c0`），14文件 CRC PASS；隔离 Node22.16.0 执行 node --test tests/g03/g03.test.mjs 6/6 PASS。保留字段分离、Map防原型继承、E10层/尺度/碰撞校验、确定性模板、增量和紧凑摘要。测试为合成fixture，非实际工坊。
正式接入仍阻塞：在已核对的C04 B12真实源码取 e09-data.json（nature.models 68中11批准、village.models 176中4批准）复验，R1误按顶层models读取，实际e09Count=0，真实world.json中的Rock_Medium_3及Bush_Common_Flowers被拒。真实 E10-B HEAD `793c5107bd3a9915fd6b48bca4bb0e46c0811563` 的registry.ts由分包源数据推导productionCatalog，e10b-approved.json已有13行；不能用fixture代替。studio-bridge.mjs仍重写clearance/footprint（仅检查非通道对象首点，宿主检查全部点，且未复用track曲线），未实际调用现有scatter/check。独立负例：空layout/空plan、无QA数据默认strictNotRun=false，仍写出目标文件且compactReport.passed=true、status PARTIAL_NOT_RUN、9项未跑；一件有支撑数据另一件缺失，floating检查WARN且不列入notRun；缺邻域高度样本grade返回0；fs.writeFileSync非原子。修订应限于真实registry/布局与工坊接口薄适配、缺数据默认拒正式写入、部分未测逐项记录、只写独立候选且原子提交、真实接口负例测试；不再扩展模板或复制引擎。原包未入库、无G03分支、真实WebGL/Rapier/Android NOT RUN。本轮只登记审核，不派发新任务或改运行时代码。S6-B远端另见 `d81cee2b43c374ccdfc0bdc7b329256db05342fe`，未深入审核其增量，不在此声称新阶段通过；S8/DLC仍暂缓。
 
### C04 离线任务包已准备 · 2026-12-14
用户确认 Claude 无需直接访问 GitHub，采用管理AI提供任务包→用户转交→Claude离线增量交付→用户转回→管理AI审核与候选入库的方式。已从用户文件库真实取得 G5 源码归档 WindStars-0.4.0-Source-Studio.zip（10111558dbf72da024021cc2b3ab96eaa049d788），CRC PASS；核对 B12 aaaa1feb06e1b23ca7933b0d38a1d8eb3b0d19c7，src/studio/tools/content/updates/specs 的Git tree一致，package及锁文件、入口一致；compare显示tests仅新增R01专项测试，原测试未改。已生成 WindStars-C04-Claude-Offline.zip，913350 B，SHA256 d967c2898ac0a520df867ef41b6b7f5091ac8515c6a47f69ea8d6ed8b0ded9e1；278个真实源码/测试/相关说明文件均与原归档SHA256清单一致，附任务、管理摘要及基线清单，最终ZIP CRC PASS。不是完整B12发布树，不含新增R01测试、二进制模型、依赖、密钥、真实存档。优先审查存档/异常恢复与资源生命周期，按需读其余源码，输出 WindStars_C04_QA.zip 最小增量；实际依赖测试不可运行则NOT RUN。当前包在对话附件中，未上传仓库、未送达Claude、未开始C04代码修改或测试；不改变S6-B/E10-B/S5/R01优先级，S8/DLC仍暂缓。
 
### G03 地图美术质检工具接收与审核 · 2026-12-13（UTC+8）
用户上传 WindStars-G03-MapArtQA.zip，22917 B，SHA256 `14e4be243568ef830cdcf9701aa8f9de81b169ab9008a5890e5bef8874958127`，10文件 CRC PASS；Node22.16.0 执行 node --test tests/g03/g03.test.mjs 5/5 PASS。附带小型fixture（3项）批量生成25项，重跑新增0/跳过25；是隔离JSON测试，不证明真实工坊或游戏运行。保留四类确定性模板、规则扫描、CLI与结构化摘要思路。未执行真实Three/Rapier、WebGL、手机测试。
正式接入暂缓：核对S6-B `dca6f54db4a0a4b8f9f82e5da0e0b63164b592c2` 的 src/cartography/layout.ts、studio/forge/check.ts、scatter.ts，宿主已具正式注册表、地形采样、净空、保护路网和布置功能。G03输出额外lighting/assetId/supportY/embedDepth等违反现有schema:1严格字段合同；现有示例输出不能直接导入。白名单是硬编码副本，非动态注册表。独立负例：非法ID+负scale+null坐标+model/assetId冲突组合被validateLayoutEnvelope接受；resolveApprovedAsset('constructor')返回原型继承项；空数据runVisualQA显示passed=true（仅缺光照警告）；QA失败仍实际写出目标文件。模板自己填supportY且固定间距，不是真实地形/碰撞证据；粗模和接缝依赖输入标记/AABB，不是实机画面判定。建议G03修订为现有工坊的薄适配/只读诊断，使用正式registry、实际地形/碰撞/场景导出，禁止伪造支撑高度，未知/无数据标NOT RUN，先完整门禁后原子写出独立候选，严格字段/ID/范围/资源与输入预算，真实工坊与负例复验；不直接改宿主check/scatter，不另造注册表或地图生产流程。原ZIP未入GitHub，未建G03分支，不宣称生产可调用；待修订再候选入库。无正式源码改动、无派发或合并。
本轮另核对 E10-B 新HEAD `c3f915295c5217270889c2105cee561b4ea2e8c3` M9：首个新增正式准用 `kaykit:dungeon:torch_mounted`（仅干燥L-1固定非碰撞灯托，无自身发光/行为），278面、3对象32791字节；开发证据为真实工坊与隔离Chrome WebGL、站位净空及按引用打包，原普通构建仍5原艺术文件；新正式准入1，总计16（开发分支，非已发布游戏），其余20已适配仍待现场审核。真实矿道应用/Android NOT RUN。G03须复用M9注册表及区域限制，不冻结15款。S6-B HEAD仍dca6f54，S8/DLC保持暂缓。管理AI仅复核提交和证据，未复跑M9。恢复以本节及下方生产核查为准。

### 长期生产原则：持续完善星图工坊 · 2026-12-13（UTC+8）
用户确认：持续完善地图生产“工厂”，目标是在更少 AI token 消耗下生产更大地图、更丰富细节及更复杂地形。地图交付与通用生产能力积累并重，优先复用现有工坊、CLI、素材注册表、生成器和测试体系，不为每张地图重复编写专用运行时代码。
管理AI建议实施口径：把实际生产中重复出现的步骤沉淀为参数化模板、可组合规则、稳定资产ID、确定性种子与局部重生成；共用地形/岩壳/水域/道路/布置、碰撞与预算检查，允许地标和关键景观人工精修。用紧凑结构化输入、按需读取源码与资产索引、增量差异及机器可读验收摘要减少上下文消耗，详细证据留仓库按需查阅。记录生成面积/覆盖格、有效细节、人工干预、返工及质量门禁；可取得真实 token 用量时记录同质量同范围的单位成本，无法取得标 UNKNOWN，不将工具耗时冒充 token 节省或整体提速。运行时性能、包体及真机预算独立验收；不以随机堆砌、重复场景或降低质量换取面积。
不新增当前阶段的独立大型工坊重构，不中断 S6-B/E10-B/S5/R01 收尾；在现有生产中增量完善可复用能力。S8/雪山 DLC 仍暂缓，后续沿用已验证工厂，不另建引擎。本次仅记录用户长期方向及管理建议，未改游戏源码、未派发任务或合并分支。
 
### 最新生产核查 · 2026-12-13（UTC+8）
- S6-B HEAD `dca6f54db4a0a4b8f9f82e5da0e0b63164b592c2`：继西线顶壁修复 `42d07fa7e8f09686bab3be01f39990a2c0b123c2` 后完成干层 A 候选；沉星474格、潮汐248格、密殿102格，共824格真实顶/双侧岩壳。开发证据 PASS：31209合法/4312负例、6660侧接触、16890湿干采样、3961物理步、7旧格式重载；原位最大新增位移0，主壳+1584三角面、199 draw calls不变。候选默认关闭；未新增外部模型、未发行、未合并。见 docs/S6B_A_DRY.md、checks/s6b/A-gate.json。下一批天然B，继而C/D，保护既有通路和水域。
- E10-B HEAD `79ac622f860c7fcfb9aaedf35e84e457174906de`（M8）：优先36项=5既有+21完成可复现适配+10暂缓；485其余非首批待审，另10既有E09，总库存531。新增正式准入0，旧15不变；21项仍须实际场景光照、物理、预算验收后逐件/逐批注册并验证工坊/生成器/运行时。M8工具日志PASS：21缓存命中零重建、单项修订仅重建1项、错误隔离与M7增量衔接。见 docs/E10B_ASSET_APPROVALS.md、checks/e10b/production-m8.txt，stage SHA256 `ccbc38ccd615a34701a7167236a2145857e73a8dc500a934a223418cc6335f11`。不等全库完成才释放已通过门禁的单件；不降低门禁。
- S5-A、R01 HEAD 仍分别为 `52dd350a06e0c8bbf38215474c9655033882e0f9`、`aaaa1feb06e1b23ca7933b0d38a1d8eb3b0d19c7`；C04/G03未见独立远端分支，离线执行/交付状态未知。S8/DLC保持暂缓。
管理AI本轮仅核对远端HEAD、提交变更及已提交测试证据；未复跑、未获取新图或游戏包、未修改开发代码或派发任务。当前恢复位置以上述HEAD为准；S5实际实施需既有独立授权，正式安卓仍待集成及真机验收。
 
### C04 辅助审查访问阻塞及离线恢复 · 2026-12-13（UTC+8）
用户转达 Claude 当前网页会话只能读仓库首页，git clone/安装npm依赖失败、无可用GitHub写入连接器；按其报告，C04审查/测试/修复尚未开始，无提交。管理AI核实R01正式B12基线 `aaaa1feb06e1b23ca7933b0d38a1d8eb3b0d19c7` 及其 package.json，建议将该固定提交的源码归档与管理交接 `ddc5a9850fee21638870633cf59b7cdf00022264` 的归档交给Claude离线审查。归档入口为 https://github.com/rrfdth2-sys/WindStars/archive/<固定SHA>.zip ，管理AI容器git访问DNS失败，归档本体未下载验证；不声称Claude已取得资料。只审查既有运行时、提供最小差异补丁/新增测试/问题复现与NOT RUN声明，依赖缺失不伪造结果；不改正在生产的S6-B/E10-B，不扩展S8/DLC。C04编号仍为候选，未建分支，未派发或实施；收到实际补丁后再核对基线、占用及冲突并在独立候选分支验收。G03执行状态未核实。现有项目优先级不变。

### 当前优先级与远端复核 · 2026-12-13（UTC+8）
用户明确要求先汇报进度、先完成当前项目。S8 P0/P1/P2、S9、DLC-01工程实施暂缓，保留两份设计包与三项已定规则，不新增相关任务；优先收尾 S6-B、E10-B、S5 动态世界基础设施及 R01 正式安卓。S5 下一阶段授权边界不变。以下新断点覆盖下文历史快照：
- S6-B HEAD `65d814ea82b859d28720ca26e2e8c77d75ec8131`（07）：新增西线连续实录证据/复现工具，213真实帧、960×540、20fps、10.65s，MP4 SHA256 `5269e9d3b3705508dfa0c63d9cf7a7a08423ab5cf97ba1f8efacc2c1f3a6115f`（开发回执）；三个既有ZIP未改。此次没有新增区域，仍待干层A范围确认及天然B、水蚀C、西线D，保持保护区和原存档。证据：docs/S6B_WEST_REFERENCE.md、checks/s6b/west-video-format.json。
- E10-B HEAD `1fe9e931888107f1a7656bd0b532bcb99e973e25`（M7）：中性曝光重拍531/531、模型/几何/依赖未改，13张联系图，36款矿区候选重选，Studio/CLI回归证据已登记；新正式准入0，仍只有原E09 15款。证据：checks/e10b/refinement.json、docs/E10B_ASSET_PRODUCTION.md。下一步不再重复全库取景，优先实际材质/尺度/碰撞/LOD/预算审核与合格批次注册，工坊放置→生成→游戏复验。
- S5-A `52dd350a06e0c8bbf38215474c9655033882e0f9`、R01 `aaaa1feb06e1b23ca7933b0d38a1d8eb3b0d19c7` 无新远端提交；S5 真实挂载仍待，B12真机迁档及覆盖未确认。
管理AI核对实际远端 HEAD、两次新提交变更及上述记录，未取得本次新视频/图片实物，未独立运行测试（NOT RUN），其他代理本地执行状态 UNKNOWN。建议先核对占用，推进S6-B新范围与E10-B正式准入，保留S5独立门禁与R01签名/迁档流程，集成及正式发行仍按既有验收与授权。仅更新交接总账，不合并、不修改游戏、不派发重复任务。

### S8-A 用户确认的设计决策 · 2026-12-13（UTC+8）
用户明确确认以下三项，作为 S8、S9、DLC-01 与星图工坊后续合同及验收依据，覆盖下文历史待决记录：
1. **环境持久化：解谜永久、自然复原。** 解谜完成状态、已解锁的永久机关/路线以稳定 ID 持久化；自然元素状态按材料和区域配置逐步恢复，不永久记录全域每格变化。恢复不得导致玩家被困、掉落或丢失解锁成果。具体衰减、离线恢复和版本迁移参数待技术验证。
2. **火焰传播：限定标记区域。** 仅授权且显式标记的可燃区域可传播，禁止跨区域无界蔓延；未标记区域不可由传播点燃。有限燃料、传播预算、熄灭及安全退路须验收。
3. **DLC 反应规则：首版统一核心规则。** 地图内容包仅引用已注册规则、材料及允许的机关配置，不新增/覆盖反应算子、不执行脚本；核心规则版本与 ABI 兼容性由核心升级处理。未知规则/能力拒绝，不静默降级为可执行内容。
以上为用户已定方向；具体实现约束是管理AI据此拟定的验收要求，非已实装能力。下一工作为 S8 P0：从实际稳定基线审计 A1–A9 接口，补合同与负例测试，随后再审查 P1/P2 实施条件；不重新策划、不抢占 S6-B/E10-B/S5/R01，不擅自合并。原设计包哈希及 16/16 原型证据见下文，运行时/安卓仍 NOT RUN。当前仅更新管理交接，未派发新代理任务、未改正式代码；S5 实际集成的独立授权要求不变。
 
### S8-A 接收与 DLC-01-A 联合初审 · 2026-12-13（UTC+8）
用户上传 `S8-A.zip`，23135 B，SHA256 `b54f4e1e49f514d67c941eb38d2cf941989568e80fca14e71f5b00d9e4ae515e`，11文件CRC PASS。三份JSON解析PASS；Draft2020-12 schema及样例完整校验PASS。管理AI在隔离容器执行 `node feasibility/element-verify.mjs`（Node22.16.0）16/16 PASS，26规则覆盖15组合（19 simplified、4 visual_only、3 deferred）；冻结至92kg/m² 9.25s，回暖至64以下42.25s，非水库格水冰循环10kg/m²守恒，3000步随机压力有限、同输入复现。4096格tick中位19.35ms/p95 42.10ms（作者11.03/12.04ms），均非手机；不能据此保证分帧预算。原型未核实游戏源码接口A1–A9，不含真实物理、分区、存档、分帧、事件限额；实际宿主、安卓 NOT RUN。
保留刺激/状态分离、2.5D稀疏格1m/16×16、4Hz目标、物理投影、跨tick连锁、无脚本数据、旧档基线与可恢复路径。技术门禁：P0以实际源码映射A1–A9；P1按阶段过滤规则（原型全部执行）、明确纯表现不改变状态（wind_water.spray当前扣水）、冻结/融化同阶段与水库收支、分帧原子提交与关键反应超预算策略、事件限额、燃烧区域上限、规则hash迁移。独立负例检查发现现有schema接受负/零盒尺寸、未知材质、缺sourceId的repeatableSource、重复region ID、极端风速；需数值/总体积上限、条件必填、跨引用与命名空间授权校验，不得直接用于发行。API需补水刺激、风向矢量、层/世界命名空间、卸载恢复策略与S5 256m地图块到16m元素块映射。所有值为候选。
联合对齐：Geo统一rock、Y-up；冰湖厚冰1.2–2.8m超过动态冰500kg/m²总限（0.545m）及lake_water 140kg/m²（0.153m），永久冰川/厚冰用固定几何、薄冰交互与动态冰桥分开；蒸汽凝结平台不在合同，改为预置可切换机关或后置；水渠导流/升降台/岩震碎冰仅地图预制有限状态并待接口确认，非流体或任意地形模拟；风播种P3，P2用预设种床/藤蔓，神殿登顶不得依赖未实现组合。保留DLC八区与双环，不强行缩减。R02→R04等路线补端点与回程，安全路径不依赖未实现反应。两包初审通过不等于最终合同冻结。用户随后已确认解谜持久、自然复原、火限制标记区、首版统一核心规则；以本节上方最新决策为准。下一步P0代码审计与合同修订（不重复设计，不提前抢占S6-B/E10-B/S5任务；运行时实施需按既有授权）。原ZIP仍在会话附件，未上传GitHub二进制或原始文件；仅更新总账，不修改其他分支、不派发、不合并。
 
### DLC-01-A 最新接收回执 · 2026-12-13（UTC+8）
用户上传 `DLC01_Everfrost_Design_Package.zip`；SHA256 `590916cc83cd15cec6e1c1fdf062ee3ab98e9120b31318bddacfa95d80e9b26b`。管理AI独立解包，11文件CRC PASS，两份JSON解析PASS，7份指定设计文档齐全，4张1344×756 JPG概念图实际查看；不含运行时代码。设计候选初审有条件通过，保留8区、双螺旋立体动线、六元素局部交互、无致死严寒惩罚和星轨美术母题。4,096m边长、16.78km²、Y=-180~1480m、256逻辑块均为设计目标，非实测可玩面积。暂不承诺8–10/14–16周、1.1–2.2GB、62%复用、60fps或9块高精度同时加载；须经真实工坊/手机预算验证。P0精简版为作者建议、未获用户定版。
阻塞：统一Y-up（美术/参数误写Z-up），四张概念图的孤岛/海岸仅参考、不得替代北大陆连接规划；地表高度图与多层洞穴分离；真实E09/E10-B资产稳定ID和准入核实（目前仅15款原E09正式，文档示意ID不可直接调用）；补路线端点、方向、层ID、回程/安全恢复、R02→R04主线接口与P0六元素最小可用场景，避免推迟R05/R06后阻塞登顶；冰桥消融、蒸汽凝结、岩震碎冰、温暖域等遵循S8-A合同，禁止自造反应或永久卡路；确认S5真实V2挂载及核心ABI升级后才可发布独立无脚本DLC包。手机帧率/内存/包体、真实地图生成、碰撞及存档 NOT RUN。
本次仅更新总账；原ZIP仍在用户本轮会话附件，GitHub未存放原始二进制或七份源文档，不能宣称Codex已可下载。下一恢复：按上述SHA取得原ZIP；Claude S8-A交付待核实，再联合审查技术合同与Gemini设计修订，不另开引擎、不重复派发、不修改S6-B/E10-B/R01或合并分支。

### 新会话接管核查 · 2026-12-13 23:20 后（UTC+8）

管理 AI 已读取 CODEX_START_HERE.md 与本总账，核对 GitHub 远端分支列表：原交接备份 `67b1499ec75c2609212d875c0f38515ced799598` 与当时 handoff HEAD 一致；S6-B `3ef2388668846111c0e00629db7652bfa9cb35ce`、E10-B `46178db35b4f505d021cde3bd9904b468315a661`、S5-A `52dd350a06e0c8bbf38215474c9655033882e0f9`、R01 `aaaa1feb06e1b23ca7933b0d38a1d8eb3b0d19c7` 均与下表一致。main/develop 同为 `f5043d1a79cc72edb401c28019b2d764f6d089e4`；不把它们误认为正式 B12。未发现 S8-A/DLC-01-A 独立远端分支，外部交付仍 UNKNOWN。

- S6-B：读取 `checks/s6b/strict-pass.txt`、`west-pass.txt`、`SHA256SUMS.txt` 及 `docs/S6B_PRODUCTION_PLAN.md`，已有日志 PASS：37,096 探针、3019 合法点/965 负例、1796 面一致；三份 ZIP 哈希与下文记录一致。继续前确认 Dot/本地工作树，下一候选干层 A；全域、默认启用及 Android 尚未完成。
- E10-B：读取 `docs/E10B_ASSET_PRODUCTION.md`、`checks/e10b/bring-your-own-pack.txt`；已有日志 PASS：531 原库存规范化和真实渲染（生产文档记载），原生 Resource Bits 76 写入、重导 76 复用、CLI/工坊产物一致及异常隔离；正式仍为 E09 原 15 适配件。下一步审核材质、尺度、LOD、碰撞、预算，再用已批准小批走通工坊→地图→游戏。
- S5-A：读取 `docs/S5_A_HANDOFF.md`、`design/s5/checks.txt`；已有离线合成增量/续传、SQLite 提交前后退出及磁盘满回滚、冻结 V1 兼容 PASS。真实 IndexedDB、V2 签名/CDN、区域挂载及安卓 NOT RUN；影子 profile 阶段仍需用户授权。
- R01：读取 `docs/R01_OFFICIAL_CONTINUITY.md` 与 `checks/r01/OFFICIAL_B12_SIGNED_RECEIPT.txt`；既有验签回执 PASS，B12 APK SHA-256 `faee1e6fa922f26024f7e824482d5845504f6eebec4854b3c8288c0d0e8808ae`，包名/证书保持，后续版本码至少 13。真机安装、迁档、重开、覆盖未确认。

本次仅远端文件和证据核查，管理 AI 独立测试 NOT RUN，未取得二进制实物、其他 AI 当前会话状态或本地未推送改动；不重复派发、不修改游戏代码、不合并、不签发。恢复位置仍为下表各自分支；六元素及雪山 DLC 原分工保持。先确认已有工作占用再推进，S5 下一阶段单独授权。此次记录只更新 handoff 总账。

用户决定保留旧对话并新开窗口。继续 WindStars 原创日式幻想观景与自由探索，不重策划、不重复开发。下一窗口优先核对 GitHub 实际 HEAD、Dot/各 AI 已有交付及本地未提交工作，按任务所属分支恢复。以下为本次远端核查快照，非实时 Agent 状态。

| 任务 | 固定断点与恢复入口 | 状态 / 下一步 |
|---|---|---|
| S6-B 全域地下重构 | feature/s6b-underground-world@3ef2388668846111c0e00629db7652bfa9cb35ce；docs/S6B_COMPATIBILITY.md、docs/S6B_WEST_REFERENCE.md、docs/S6B_PRODUCTION_PLAN.md | 原233处冲突已修复，37,096严格探针通过；首批辉晶南肩/沉钟北喉仅各3.7m高位墙区，3019合法点、965负例、1397步试走通过。06源码重解压复验完成，未默认启用、未全域完成、无APK。继续干层A（dry-descent/tide-hall/vault-link）前核对实际工作；逐批验收再天然B、水蚀C、剩余西线D。 |
| E10-B 全量素材生产 | feature/e10b-asset-production@46178db35b4f505d021cde3bd9904b468315a661；docs/E10B_ASSET_PRODUCTION.md、checks/e10b/bring-your-own-pack.txt | M1–M6：531/531完整、规范化、真实渲染，436几何签名，565共享依赖约109.86MB；50款LOD诊断，15款减面候选（35244→27784面），36款矿区送审。原生CC0 ZIP无自制清单也可在工坊/CLI一次导入（填写来源作者与URL等），Resource Bits 76写入、0隔离；重导0写入、76复用，两端一致。支持静态glTF/GLB、哈希与版本、错误隔离；尚不是全自动正式准入，当前仍15款原E09正式适配。下一步材质风格/尺度/真实碰撞/预算审核，按合格批次扩展现有注册表并实际工坊放置、生成与游戏复验；不将全库存塞APK。新包沿同一增量管线，非CC0须另行人工授权核查。 |
| S5-A 动态世界架构 | feature/s5-dynamic-world-design@52dd350a06e0c8bbf38215474c9655033882e0f9；docs/S5_A_HANDOFF.md | 设计、V2合同、合成增量/断点续传/SQLite回滚验证已交付，非正式运行能力。下一阶段需授权：影子profile只读V2清单、闭包、真实IndexedDB多标签/损坏恢复，再独立区域真实挂载。保留V1、离线运行，主动联网，不执行内容脚本。 |
| R01 正式安卓 | feature/r01-android-migration@aaaa1feb06e1b23ca7933b0d38a1d8eb3b0d19c7；docs/R01_OFFICIAL_CONTINUITY.md | B12已在用户Windows本机签发、独立验签，art.windstars.realm.official，code12/0.4.0，仍G6/B11内容，无S6。后续同包名、同证书、递增版本码（至少13）、所有者本机签名；真机安装迁档、重开及下次覆盖仍待确认。禁止上传密钥或真实存档，旧安装保留。 |
| S8-A 六元素技术设计 | 用户上传 S8-A.zip，11文件，独立原型16/16 PASS；架构初审有条件通过 | 与DLC联合审查已进行；三项用户决策已确认；P0源码接口审计、规则与安全合同修订、真实宿主及移动端验证待办；未接入运行时。 |
| DLC-01-A 雪山设计 | 用户已提交 DLC01_Everfrost_Design_Package.zip，v1.0 概念交付，管理AI初审通过（有条件） | 7份MD/JSON及4张概念图完整；待统一坐标、真实资产ID、路径门禁和S5/S8合同。未入运行时，原ZIP尚未入GitHub；见本节最新接收回执。 |

### 新阶段用户决策：六元素与首个雪山 DLC
- 六元素固定为风、水、火、冰、草木、岩。涵盖环境状态、材料属性与真实物理交互，不是单纯伤害属性；底层支持全部15种两两组合、多元素连续反应、优先级、衰减、局部计算预算。并非要求首版实装全部；具体反应须有条件，非真实全域CFD/热力学。风水雾化、风火助燃/热气流、风冰扬雪、风草木播种、风岩扬尘；水火灭火/蒸汽、水冰冻结、水草木生长、水岩侵蚀；火冰融化、火草木燃烧、火岩热裂/特定材料熔融；冰草木霜冻休眠、冰岩冻融；草木岩根系攀附/风化。自然慢变化可简化或只在指定机关触发，避免无限反应、卡死及永久断路。
- Claude（S8-A）负责状态场、反应/材料合同、现有WorldCore/Rapier/角色/水体/天气/生态/存档/工坊/S5分区接口、性能与安全门禁；交付 ELEMENT_ARCHITECTURE.md、ELEMENT_REACTIONS.json、ELEMENT_MATERIALS.json、ELEMENT_API.ts、ELEMENT_STUDIO_SCHEMA.json、ELEMENT_TEST_PLAN.md、ELEMENT_PERFORMANCE_BUDGET.md 与阶段计划。模块名仅建议；未核实接口注明假设。优先雪山风场、冰水相变、火/融雪、岩面结冰、草木生长；后续扩展岩/生态/多元素。
- Gemini（DLC-01-A）负责雪山整体地形/海拔/路线、原创新美术与元素机关、工坊参数、素材清单及移动端预算。暂拟银霜山麓、凝镜冰湖、永冻冰窟、逆风峡谷、沉岩矿脉、长春秘谷、失落神殿、极光之巅；名称/区域可调整。交付 DLC01_WORLD_DESIGN.md、DLC01_ART_GUIDE.md、DLC01_REGION_PLAN.json、DLC01_ELEMENT_EXPLORATION.md、DLC01_TERRAIN_PARAMETERS.json、DLC01_ASSET_REQUIREMENTS.md、DLC01_PRODUCTION_PLAN.md，地图/区域/元素/机关概念图（明确非实机）。统一遵循Claude经审核合同，不另造冲突机制；不复制其他游戏地图或美术。
- Codex/Dot 负责实际代码、工坊生产、集成及测试；管理AI负责核查、审核、任务交接。路线：V0.4.x完成现有基础设施→S8-A/S8-B六元素→S9雪山环境→DLC-01首个独立扩展（具体版号和排期暂定）。自由探索优先，NPC/复杂战斗/抽卡/装备数值/强制生存后置，不另建引擎。
- 现有任务不因未来规划中断；Claude/Gemini设计可以并行，不擅自派发或声称已取得设计。S5-A后续实际集成需授权。禁止未经授权合并main/develop、覆盖其他分支/真实存档、清档、强推或公开私钥。每轮交付或中断记录分支、SHA、测试PASS/FAIL/NOT RUN、产物哈希、阻塞和恢复位置。效率统计生产与运行性能分开，不凭空计算加速倍数。

### 最新交付补充
S6-B 首批西线源包 WindStars-S6B-FirstDry-Source.zip，SHA256 6862a9a3a0f27a35067282385c9921b1cbd23c35db254244ee278edd187af9f2；Web与Review哈希仍如下文。当前管理AI只读取远端证据、更新交接，不独立重跑、未取得本轮新ZIP本体、未修改游戏或派发。未推送文件、其他AI本地状态不在此次备份范围。保留历史记录供追溯。

## 最新恢复点 · 2026-12-13 · S6-B 全域地下矿脉（优先于下方历史记录）

2026-12-13 23:13（北京时间）恢复核对：S6-B 实际远端 feature/s6b-underground-world@0190a62f3e92804193e194098134fa7245bb3c84，相对 S6 d9bebc27aee5046c33a8afc9301e5e038add3c57 ahead 5 / behind 0；最新提交 S6-B: 05 · 西线首批离线复验、双包校验与恢复位置（15:11:37 UTC）。运行源码冻结 060190127835dc8aa18a32ec49898b57111ee711，05 仅交付工具/证据。Dot 最近可读取报告与 04 一致；其未提交工作及当前执行状态 UNKNOWN。恢复前须核对实际工作树，不抢占他人工作。

- **折光矿脉原位门禁已通过（隔离候选、开发日志）**：原 233 冲突已修复；932/932 格心，严格 37,096 条探针（含重复样本）零失败，最大相对旧恢复误差 0.3104 μm；12 次真实浏览器重载，32,046 Three/Rapier 三角面一致。修复低壁/实体净空，不改玩家存档。五层 33,914 步、双水环 14,714 步、折光 6,469 步有测试记录；非真实玩家存档或 Android 验收。见开发分支 docs/S6B_COMPATIBILITY.md、checks/s6b/strict-pass.txt、f96bc6a-*.txt。
- **首批西线已完成（隔离候选）**：辉晶南肩、沉钟北喉各 3.7 m 高位墙区；3019/3019 旧合法点、965/965 原负例、3019 地板射线、1796/1796 Three/Rapier 面一致，1397 步双向实走、4 处恢复、栖灯谷 9162 步回归。旧水域、交通、地表、L-2 与矿梯未改。工坊与 CLI 共用 west-cuts 适配，四组同机位元数据一致；独立 Web 21 文件离线重载、正常入口、正式槽哨兵保护通过。源：docs/S6B_WEST_REFERENCE.md、checks/s6b/west-pass.txt、west-web.txt、west-forge-tests.txt。Dot 后续已复核同机位元数据与 Web ZIP 哈希，并交付两组真游戏对照和独立 Web。未做 Android 包、未改正式地图。
- **生产效率**：Linux x64 Node24.24.0，21 次中位；折光编译 3.959 ms，岩壳 77.215 ms，CLI 0.723 s；西线两段编译 1.379 / 1.715 ms，共用壳 0.541 / 1.019 ms，CLI 生成 0.841 s（含原栖灯谷）。西线范围设计与共享适配等约 5m20s 区间，非独占人工工时。无同质量手工对照、热缓存/增量端到端完整对照或手机性能，禁止声称加速倍数。见 checks/s6b/timing.txt、west-timing.txt。
- **封存交付摘要**（Web ZIP 已独立回读，审核 ZIP SHA 来自开发记录）：WindStars-S6B-FirstDry-Web.zip SHA256 dceb0ca3537809339456891733c09c9b63197d8504f03530f13eaf2f37c4f85e；WindStars-S6B-FirstDry-Review.zip SHA256 28210bd6e2bae115b06887541571a1ec812f036ad826996eab47cc651e20dffd。见 checks/s6b/SHA256SUMS.txt。
- **下一恢复动作**：从 feature/s6b-underground-world 最新干净工作树继续，先 git status -sb、git log -5 --oneline、核对 Dot 是否已接手。按既有 docs/S6B_PRODUCTION_PLAN.md，建议下一小批干层 A（dry-descent / tide-hall / vault-link），先冻结旧三维位姿/负例、坡面 Float32 顶点、接缝与地标，再复用 preserveLegacy、同源壳和工坊编译；小批验收后推进天然 B、水蚀 C、剩余西线 D。保持原水体、交通、角色、唯一运行时、稳定 ID、协议和真实存档；不擅自迁移坐标，不发正式 APK，不合并。每批记录冷/热/局部重生成、人工干预、QA/返工、三角面、包大小及失败率；质量门禁不可降级。全域仍未完成，候选未默认启用。
- 本轮管理会话仅复核远端源码差异与已提交测试证据并更新 handoff；容器无项目工作树，git ls-remote DNS 失败，未独立运行 npm/浏览器、未改游戏代码、未派发 Dot、未合并；NOT RUN。正式 Android、真实存档导入及移动端性能仍待验收。

### 其他恢复点（北京时间 2026-12-13 23:15，核对固定远端提交）
| 工作 | 已记录远端断点 | 状态 |
|---|---|---|
| Build 11 | feature/v040-integration@d721508b7445482660471d3380a4bbb3d9577c6f | 用户 8/8 真机功能反馈，非 S6-B 验收。 |
| S6 原始样板 | feature/s6-cave-generation@d9bebc27aee5046c33a8afc9301e5e038add3c57 | 历史原样板 233 冲突仍保留为负对照，修复在 S6-B。 |
| R01 · 正式 Build 12 | [feature/r01-android-migration@aaaa1fe](https://github.com/rrfdth2-sys/WindStars/blob/aaaa1feb06e1b23ca7933b0d38a1d8eb3b0d19c7/docs/R01_OFFICIAL_CONTINUITY.md) | 用户在 Windows 本机签发、Dot 独立验签并已交付手机。唯一正式包名 `art.windstars.realm.official`，版本码 12，后续同证书、同包名、递增版本。真机安装、迁档及下一版覆盖尚未确认；不上传 APK、签名密钥或玩家档。 |
| E10-B · 通用素材入库 | [feature/e10b-asset-production@7c1a979](https://github.com/rrfdth2-sys/WindStars/commit/7c1a979076c8c4985ee5a207f23eedee40fb4bf8) | 531 源条目、436 种几何、531 真实渲染；[通用增量 M4](https://github.com/rrfdth2-sys/WindStars/commit/b257689a6587c7f914c51c1f85af4eb08a20aeb6) 两入口实测第二批、重复零写入、缺件隔离、按依赖重建；50 款低模试件仅 15 款达技术门槛。正式游戏仍只含原 15 款准入，下一步面向矿区提交少量视觉/碰撞/预算送审批次。不要将候选库存写进正式发行。 |
| S5-A · 分区和增量协议设计 | [feature/s5-dynamic-world-design@52dd350](https://github.com/rrfdth2-sys/WindStars/blob/52dd350a06e0c8bbf38215474c9655033882e0f9/docs/S5_A_HANDOFF.md) | 已交付设计/数据合同；合成离线续传、闭包和回滚通过，原解析器验证五个真实 V1 包。协议 2 未接入正式游戏，真 CDN/Android/IndexedDB 待验证，下一阶段须另行授权。 |

### 上一恢复点（历史证据，不再作为任务状态）

用户要求：使用星图工坊 V2 将已验证的折光矿脉样板推广到全部既有地下矿道、洞厅、遗迹及水域；提高程序化地图生产效率，优先修复旧存档兼容，保留当前成果。用户反馈 Build 11 八项真机功能体验均通过，但旧矿洞仍有长方体白盒观感，美术未通过。原版和 B11 为不同应用，后续统一正式安装。地图与自由探索优先，NPC/复杂玩法后置。

### 固定分支、证据与恢复顺序

| 工作 | 已核实远端断点 | 状态、下一步 |
|---|---|---|
| Build 11 | feature/v040-integration@d721508b7445482660471d3380a4bbb3d9577c6f | G5 10111558dbf72da024021cc2b3ab96eaa049d788 构建冻结；G6 455192bedbf12c7f5f7f0ca92d4d1c0c4302fa1c 自动化；用户 8/8 真机反馈已记录 docs/V040_FINAL_HANDOFF.md，非量化或全机型实测。 |
| S6 样板 | feature/s6-cave-generation@d9bebc27aee5046c33a8afc9301e5e038add3c57 | 隔离试玩可交付、正式地图替换阻断。先读 docs/S6_ECHO_STUDY.md、checks/s6/pilot/blocked.json、checks/s6/SHA256SUMS.txt。 |
| S6-B 全域 | 建议 feature/s6b-underground-world，从上述 S6 断点续建 | 用户已要求下一阶段并询问进度；远端分支查询未见此分支或新增 S6 提交，本地工作 UNKNOWN。先检查实际工作树与 Dot 已有成果，勿重复开发。 |
| R01 统一 Android | feature/r01-android-migration@180e71e8c2c28679c46145b31040d8cee28ff94c | 原签名未确认可用；.official Build12 对齐未签名候选、12/12 发布门禁通过，仍为 B11 内容，不含 S6。docs/R01_OFFICIAL_FIRST_INSTALL.md。待所有者本地持久签名、备份、首装和选定主档迁移；不得擅自造密钥或覆盖旧应用。 |
| E10 素材 | feature/e10-asset-expansion@27247fb56216b49358f090b9db5b95bf6c6503e8 | docs/E10_ASSET_INTAKE.md；287 项 KayKit 候选待二进制入库及准入，不能假定已集成。 |

S6 样板范围：折光大矿厅、辉晶东西矿轨、巡矿环线。UI 与 CLI 同源，四种配方（mine/crystal/abandoned/ruins）、重复生成、种子、局部缓存、撤销恢复及 23 项非法输入拒绝通过；25 个 E09 实例、960 格、31,842 三角面、183 钟乳石、21 壁晶组、95 塌落岩体、5 木架、1 装矿支线、18 滴水源；遗迹预设仅离线生成验证，尚非全域生产。矿洞连续 6,463 步、旧栖灯谷 9,165 步、五层 33,974 步回归、11 组同机位、独立 WebGL2 离线启动通过，均来自开发测试日志，管理 AI 未独立重跑或审图。

**正式替换门禁：** 932 个旧合法合成落脚点中 699 可原位恢复，233 被新增障碍占用（矿厅88、主轨21、环线124）；tests/s6-offstage.mjs 当前应退出2。优先改几何/布景而不是改存档；复验全部932及非格心边界。任何不可保留的迁移须先提出方案并取得用户批准；不得跨墙/跨层/重置位置、清档。通过后才分区扩大。按天然岩洞、人工矿道、晶矿、废矿、遗迹、水域分类；湿区/斜坡/井道等未支持类型须可复用扩展与测试，不直接套平直干矿模板。保留原水体、交通、地标、唯一运行时与角色控制；程序批量生成+重点景观精修，不仅换色或种子。无正式合并授权。

**生成效率核查：** 已确认工作流可复用、四预设同源、确定性与局部缓存通过、自动输出上述规模几何/布景并导出 Web。尚无相同地图、相同质量、相同环境的旧手工与新管线耗时/人工干预/Token 对照，也未见 S6-B 批量生产记录；不能给出加速倍数或移动端 FPS 提升。建议 S6-B 从每区记录冷生成/热缓存/单区重生成耗时、面积/洞段数、人工编辑分钟与次数、校验/返工耗时、失败率、三角面与包大小，至少三次同机同输入测量并报告中位数；分别统计生产效率与运行时真机帧率、内存、温度，保持美术/存档门禁不降级。当前 72.325 秒为矿洞测试脚本 wall time，不是生成耗时。

**已封存交付物（仅记录摘要，管理AI未取得本体）：**
- WindStars-S6-EchoMine-Review.zip SHA256 9f981e7cb18b65a0738561df27b746d7fd3f6f4780f8ba2c280574fee877191f
- WindStars-S6-EchoMine-Source.zip SHA256 5aa7aa06f5dc506b5a18944fffae44f1a775ffc2f0cdb7609e10e7c1095b4dc2
- WindStars-S6-EchoMine-Web.zip SHA256 462a797bd341940bff1bde72d58dd3b1d9e8105c56e40024c2cdd4f16487d679

S6 仅可独立试玩，不可热装协议1或发正式 APK。S5 动态地图分区/增量更新仍为后续建议，不在此轮擅自开发。恢复时先核对实际远端和本地未提交改动，再按最新实际状态继续；不重复开发、不擅自合并 main/develop、不删除/强推、不提交签名秘密或真实存档。本次仅备份管理交接与用户要求，不派发任务、不修改游戏代码。

核对日期：2026-12-12（北京时间）。项目管理快照；不是所有 AI 本地工作树的实时视图。每个已完成状态均限定验收层级。
## 2026-12-13 16:03 · S2-X / Build 8 接管核对（最新，覆盖下方历史恢复点）
- 管理AI核实远端 feature/connected-world-studio@4c9f5af7b37cac5dd5107e25036ec44fc46eabe0，核心0.3.3 / Android versionCode 8；相对 feature/layered-world-visuals@f3532f0aecabf103fb30ab9c58f4f9591bde2717 ahead 2 / behind 0。PR #6 仍开放未合并；其他AI未提交工作 UNKNOWN。以实际最新工作树为准，不自动合并。
- Build7补测：开发记录 npm run test:protocol、npm run test:storage、node tests/strata.mjs、STRATA=1 npm run test:offline PASS，核对 checks/connected/b7/strata.txt、offline.txt 原始日志；这些是基线证据，不自动继承为Build8全回归。
- Build8编辑器MVP已实现：studio.html、studio/studio.ts、src/cartography/{layout,cells,excavation,props,traffic}.ts、world.json、tests/studio.mjs；五层预览、摆放、导入导出、校验、独立草稿试走。checks/connected/editor/roundtrip.txt：木箱碰撞高度1.07533m、定位恢复偏差0.01748m、正式存档隔离；protocol.txt 20条PASS、build.txt tsc/Vite PASS（大chunk警告）、signature.txt 同签名版本码8、assets.txt 21文件与dist一致且无编辑器入口。均为Codex原始记录，管理AI静态核对，未独立执行。
- APK 日志 SHA256 adbde6c362b91251693d0a7f6d7e6bac1511702a22db27443ee082d605f4f93a；Web ZIP 847db2f5cf6b9f322dc2f78ca8aceb42c5eddff1c2024fd1e624cfc6597b5908。未取得实际二进制，独立验签、真机、Build8旧路线全回归及新线路验收 NOT RUN。
- 实际 world.json 仅 meadow-way、meadow-stone、meadow-flower 三项；隧道/portal/lift/cable/boat 类和运行时模块已存在，但正式新增路线尚未落地。tests/studio.mjs 验证模型放置并用warp定位，不证明连续实走、召回或地下环路。traffic.ts 可跨站直接召回，需检验沿线净空、途中跳离与多站召回/安全泊位；不据此宣称缺陷已复现。
- **恢复位置**：feature/connected-world-studio 最新工作树，先 git status -sb、git log -5 --oneline；读取 DEVELOPMENT_PROGRESS.md、docs/S2_X_CONNECTED_WORLD.md、src/cartography/world.json 与 tests/studio.mjs。沿用 npm run studio 及现有模块，先实装第二地表入口→地下支路/环路→回地表，再实装一条地表至山地可召回交通；从出生点真实按键验证，补旧七站、跨层、途中保存/重载、触控、内容包和断网回归。不要重做编辑器、NPC、物理或引擎；保留稳定ID与协议安全边界。下一阶段实装未开始于本管理AI会话。
- 本轮阻塞：容器无本地工作树且 GitHub DNS 不通（git ls-remote 失败），仅通过GitHub连接器读取远端与测试证据。未改源码、未合并、未覆盖其他开发分支；本次仅更新交接总账。下一步由有可运行仓库的开发环境从上述恢复位置继续。

## 当前决策
- 原创二次元日式幻想3D观景、自由探索优先：自然风景、建筑、植被、光影、天气、动作/飞行、摄影与轻量探索。暂不扩展复杂战斗、经济、背包、角色养成或强制主线。
- 用户要求准备原 Codex 任务恢复，实际额度状态与其未提交工作未知。Claude 额度耗尽，由管理AI接手C02，已在隔离分支实现修订并接入；离线/性能延期至可玩切片完成。
- 不为候选数量而扩展范围。目标是精修出生点周边约200米并形成村庄、森林、山顶、天空岛的探索路线；V0.3.1 风景探索体验版仅为建议交付名，非正式发行。
- 用户明确要求：符合游戏风格才使用，不符合则不用，不强行融合已购入/下载/入库素材。具体资产准入规则见 CODEX_START_HERE.md；候选库存不等于运行时选用清单。
## 2026-12-13 用户最新优先级（覆盖旧任务顺序）
NPC、对话、日程、任务等扩展内容后置；已有候选保留，不删除、不重复开发。地图与自由探索优先，尽早交付本地可运行游戏基座，后续用内容更新包逐步完善。保留当前有效玩法、存档、物理及单一运行时。
当前核实的开发分支 feature/exploration-route@88113ee6dcf01e62fb6ae946e20bddb6e5924077，详见该分支 checks/s2.md：七站连续路线从出生点用实际按键通过，不用warp；F02发现和摄影辅助已接入，无新NPC；C01翼骨、G01三阶光照和边光、F03混音脚步已选择性接入；阶段测试41桌面/7触摸/19数学/5宿主物理、内容包升级回滚、构建及安卓版本码4测试APK签名记录PASS。该报告来自Codex，管理AI未独立复跑。尚无可下载APK附件经核实，安卓实机NOT RUN。最终提交未全量复跑历史套件。
本轮优先：保留已验证七站路线→精修主要观景区与地形、建筑、植被、道路、水域、镜头；补可达性和必要多层碰撞→可离线安装的Android测试包、构建产物、SHA256及安装/升级说明→实际导入、回滚、存档保持验收。新增NPC及全面性能优化不阻塞首版；不盲目扩大地图或强行用素材。
内容更新与核心更新必须区分：现有协议1 .wind.json 支持已注册 timber-inn、sky-terrace 等声明式内容，不允许注入代码；新类型、外部模型资源能力、核心逻辑和原生壳仍须兼容核心升级。不要把所有后续版本承诺为仅内容包。Android现有壳无网络权限，先支持本地文件导入；可选签名在线目录须独立配置与授权，勿声称已部署自动推送。签名、包名、版本码和存档迁移应兼容，不提交密钥。
## 基线和阶段
| 项 | 状态 | 证据 / 恢复入口 | 下一步 |
|---|---|---|---|
| main / develop | 未集成源码 | f5043d1a79cc72edb401c28019b2d764f6d089e4 | 不直接覆盖 |
| S0 导入 | 有既有验证记录，待合并 | PR #1；feature/import-v03-workspace@a7f7919c1f16086a45252aed6fc29b8885025317 | 审核与S1共同历史 |
| S1 更新、存档、云岭驿站 | 既有A01–A06浏览器PASS，真机NOT RUN，待合并 | PR #2；feature/worldcore-content@b3f920dd5286b533e8164195d06459fb7ce1522a；该分支docs/ACCEPTANCE.md、checks/ | 优先作候选适配基线，复验后决定合并 |
| 另一路WorldCore | 稳定区域/ID候选，有历史测试；与S1分叉 | feature/v03-world-core@672cc45eedeacd1368763af9e2dbbaad56614d40 | Codex比较重叠和有效差异；不双重实现 |
| S2 立体空间 | Build8 五层编辑器MVP及模型试走有PASS记录；正式新增洞道/交通待实装 | feature/connected-world-studio@4c9f5af7b37cac5dd5107e25036ec44fc46eabe0；checks/connected/editor | 按顶部恢复点实装地下环路与可召回交通 |
| S3 美术、动画 | 有候选资源，集成NOT RUN | G01、C01、Nature、G02状态如下 | 精修一处场景及角色动作 |
| S4 天气、光照 | 候选阶段，游戏验收NOT RUN | G01 / 后续环境模块 | 单一时间天气状态与渲染循环 |
| S5 高级渲染、性能 | 未确认完成 | 原总任务书 | 能力检测、降级、真机测量 |
| S6 打包与发行 | Build8 有构建、签名及资源一致性记录；正式发行未完成 | checks/connected/editor；A07–A17 尚未整体验收 | Build8全回归、安卓实测、附件核验与存档升级 |
## 并行任务与资源进度
| ID | 负责人 | 当前状态 | 证据 / 位置 | 下一步 |
|---|---|---|---|---|
| F01 QA | 免费GPT | 已入库，静态初审；游戏回归NOT RUN | WindStars_AI_Resources.zip/F01_QA | 复验楼层、门、楼梯、存档和缺包 |
| F01 Gameplay | 免费GPT | 未确认独立交付入库 | F02原报告引用F01接口，不能替代实际文件 | 查找旧交付，避免重复对话实现 |
| F02-01 NPC | 免费GPT | 独立7/7 PASS，用户决定后置 | candidates/f02-exploration | 首版不阻塞，不重复开发 |
| F02-02 发现/探索 | Codex | 已选择性接入，七站连续路线PASS（开发记录） | feature/exploration-route；checks/s2.md | 地图可达性与场景精修 |
| F02-03 摄影 | Codex | 构图辅助已接入原镜头 | feature/exploration-route；checks/s2.md | 保留有效功能 |
| F02-04 提示/标记/收集 | 免费GPT | 独立8/8 PASS，待集成 | 同上 | 地图投影、遮挡与独立存档 |
| F02-05 测试 | 免费GPT/管理AI | 本轮37/37 PASS | npm test；Node22.16.0、TS5.8.3；a5f6c244de4f6051e020e2f45b57a0c7c2113167 | 精确TS5.9.3及游戏端复测NOT RUN |
| F03-01~05 音效 | 免费GPT/管理AI | 独立复验38/38 Node + 10/10 Chromium PASS；已入库，无正式音频 | candidates/f03-audio；npm test、npm run test:browser | 保留旧正常音效；审查合法风格匹配素材，Codex共享总线适配；真机NOT RUN |
| G01 NPR | Gemini | 已入库候选，未集成 | AI Resources ZIP/G01_NPR | 验证Three.js版本与真实渲染，测试人物不作正式模型 |
| G02 环境 | Gemini | 历史有交付文件名，未确认当前仓库入库与测试 | 待核对WindStars_G02_Environment.zip | 先验收已有文件，不重造 |
| G03 场景布局 | Gemini | 建议待执行，活动工作树未知 | 计划：村庄、森林、山地；优先复用自然/建筑资产 | 先确认G02范围；完成一个精细可用场景 |
| C01 动作/IK | Claude | 已入库候选；历史15项单测PASS，宿主适配NOT RUN | AI Resources ZIP/C01_Animation | 额度恢复后择优复用；不新建循环 |
| D01 空间模块 | DeepSeek | 暂无经核实交付；不优先使用 | 旧并行任务书 | 先核对现有S1建筑，不重造 |
| TA 参考 | 技术美术 | 已入库参考；未适配 | AI Resources ZIP/TA_Reference | 许可逐项确认，按WebGL移植 |
| A01 Nature | 管理AI | glTF Release 已核实存在 | asset-quaternius-nature-gltf-e471872c817b；43,347,603 bytes；CC0 | 只选需要的模型，授权/运行时/手机复验NOT RUN |
| A02 Village | 管理AI | Release已核实上传；原始ZIP及375文件内容校验PASS | asset-quaternius-medieval-village-gltf-e60dea67c10f；55,889,551 bytes；176模型 | 仅按需加载，渲染/碰撞/真机NOT RUN |
| PM 自动入库 | 管理AI | 第三次云端发布PASS，已核实Release及附件 | 99d3304；runs/48992591129 | 后续使用原始ZIP哈希和已审核内容摘要；不重复下载 |
| A03 音效素材 | 管理AI | 复跑成功；3/4候选下载（森林、草/石脚步、木脚步），雨声超600秒审查上限拒绝；全部待试听 | run 48994400160 / artifact 16624719296；docs/AUDIO_ASSET_REVIEW.md | 更换或审查长雨声来源；试听、解包/预算/授权验证后才正式发布 |
| C02 运动物理 | 管理AI接手Claude | S1 独立分支已接入；构建、19项数学边界、5项真实宿主物理及驿站/存档回归PASS | feature/c02-traversal-integration@8ab8ca316793b5ed5009a5f542287f810e16c540；run 49000162429 | Codex核对工作树并择优接入；完整操控/Android NOT RUN，不重复开发 |
## 当前执行顺序
1. 继续 feature/exploration-route 最新工作树，地图与探索优先，NPC后置；保留已验收路线，先精修可玩地图。
2. 构建本地测试APK及可复现产物，检查签名、升级、断网运行、存档和内容包导入回滚；真机未测则标记。
3. 首版交付后按需通过兼容内容包或核心版本升级完善。暂缓全面性能优化。
## 断点更新规则（每次任务完成或中断）
每完成一轮规划、模块交付、阶段验收或任务中断时备份；更新对应任务行，不堆叠重复历史。必要的历史证据放所属分支进度文档或测试目录；本总账只保存简明状态与链接。记录日期、负责人、任务ID、实际工作分支和Commit SHA、完成项、变更文件、真实命令及PASS/FAIL/NOT RUN、阻塞、下一条可执行动作、资源路径/依赖。任何一方未提交的本地任务状态标UNKNOWN；不要推断其完成，也不要覆盖他人代码。写入前读取当前版本，写入后读回核验。若无写权限，输出精简交接记录供用户转交。
## 新窗口最短恢复指令
“继续 WindStars 项目。先读取 handoff/ai-resources 分支的 docs/CODEX_START_HERE.md 和 docs/PROJECT_STATUS.md，核对实际远端与当前工作树。按现有任务继续，不重新策划、不重复开发、不自动合并；完成后更新对应进度和证据。”

## BGM 候选计划（2026-12-12）
三首均已收到；轻量化及响度复验完成，用户已确认付费生成并授权项目上传，音频本体尚未发布。生成与下载时确认商用授权，保留来源记录；不直接仿制既有游戏音乐。不将未经选定的曲目上传公开仓库。后续按听感和实际游戏表现筛选，沿用宿主音乐系统。

## BGM-01 / BGM-02 候选交付（用户上传）
- BGM-01 Sunlit Rolling Hills.mp3，183.72s，4,365,497 bytes，原SHA256 31fa5748b1dbfdf9bd2a5858bb20c3bd6f16f1947f4b442592a0bf14a297162c；原响度-16.6 LUFS，true peak -4.8 dBFS。建议旷野日间。
- BGM-02 Mountain Inn Welcome.mp3，182.832s，4,334,737 bytes，原SHA256 e1c6a3f9e15b39621e790b60821f8535f36ccd42d8b3ecd92e0310a4c4233af8；原响度-15.3 LUFS，true peak -3.3 dBFS。建议村庄/驿站。
- 当前推荐候选ZIP WindStars_BGM01_BGM02_Candidate.zip（本地/聊天交付，非GitHub Release），3,909,137 bytes，SHA256 7c9ff5a400fcd0825f5e986a21928bb2f502b3ba89f4430945cc6cfec5c682b3；CRC PASS。44.1kHz立体声Ogg Vorbis，标称96kbps，保持完整曲式，恒定增益，移除封面与元数据。BGM01 183.68s、1,956,106 bytes、-21.05 LUFS、-8.69 dBTP、SHA256 92332c5f1ed9a7bfcbf86a917c94b6de9c9eb8f301ad5bf307d9e00f3afdd816；BGM02 182.8s、1,964,211 bytes、-21.02 LUFS、-8.96 dBTP、SHA256 07250dd74b81f497479bccb6cc611316f60587a4d6a3d636bb3cc639821dc56d。替代前次32kHz候选，不重复入库。原曲结尾明显衰减，建议完整播放、2–4秒淡入淡出及可选静默间隔，不强行无缝循环，不塞入F03环境循环。音频本身未上传公开仓库，生成时商用授权和公开再分发范围待核实；完整试听、游戏端、移动端和循环效果NOT RUN。
## BGM 01–03 最新交付与授权确认
用户确认曲目在 Suno 付费订阅有效期生成并授权上传项目。官方付费下载商用许可参考 https://help.suno.com/en/articles/9601665-what-rights-do-i-have-with-a-paid-subscription 。不得标记 CC0，不将源码许可自动扩展至音乐，不保证版权保护。保留原音频来源与哈希。
- BGM03 Floating Islands.mp3 原时长187.584s、4292477 bytes，SHA256 710ef2f1df5693b2180ffa813efc5ce87b1a4c5dcfcbacc14a64763557d6a07c。与前两首同次交付；候选Ogg 187.56s、1887136 bytes、-21.05 LUFS、-9.33 dBTP、SHA256 095ec7f5265886d2878dd7bdd2d69c70ab56ce7242d611d4c59792f34fb7ec63。
- 三首候选合包 WindStars_BGM01_03_Candidates.zip，5785686 bytes，SHA256 9a5e49eb6ab1f59a990b391f08688a78d8cce5b2c4ed39053f379c541e0ab4e4，CRC PASS；原两首Ogg字节保持不变，第三首按相同44.1kHz立体声、96kbps目标和-21 LUFS处理；完整曲目、无强制循环。附MANIFEST.json及说明。
- **音频本体尚未上传GitHub**：当前连接器无本地二进制Release上传接口，容器无法解析GitHub；不使用绕过Suno下载限制的方式。用户可用已认证GitHub网页或本地gh完成一次上传。拟用tag asset-windstars-bgm-9a5e49eb6ab1（尚未创建），只发布此合包，不重复发布两首旧包；附件SHA匹配后更新总账为已入库。
- 游戏试听、完整风格验收、Android及宿主集成NOT RUN。勿重复生成音乐。

## S2-X 最新用户反馈（2026-12-13）
用户报告新增地图初步实玩验证通过，但跨层往返不便，要求拓展地下/地表联通、复杂隧道及天地交通。拟执行 docs/S2_X_CONNECTED_WORLD.md；地图扩建计划尚未实施。光影分支 feature/layered-world-visuals@0c01d184788b4fcc7351dd3d1b26809ea8bf98e9 已继承五层地图 feature/s2-strata@c56c25f589320479e1532999328923f066e4edf0，共享 land/main/caverns 正在改动，优先完成光影后从实际最新提交续建，不开重复世界或覆盖工作。NPC后置。

## 2026-12-13 下一轮恢复：编辑工具与技术路线
用户同意暂留 Three.js/Rapier，不立即迁移 UE/Unity；下次 Codex 额度恢复后告知，先做轻量可视化地图编辑器 MVP，服务 S2-X 连通地图/交通扩建。独立开发工具，不放入 Android 游戏运行时；复用现有稳定 ID、地块、模型、坐标和声明式内容协议。建议第一版支持五层预览/切换、地标和模型摆放、洞穴中心线与断面参数、交通站点/路线绘制、保存及导出校验；先在一个小区域验证编辑→导出→实际游戏加载/碰撞→存读档，不重造完整 Unity 类编辑器。不破坏已有地图，不扩大内容协议权限，不允许内容包执行代码。新增运行时类型需兼容核心升级。后续按需做材质和光源编辑、分区加载。先完成现有光影任务和保存当前成果，再实施；具体 MVP 范围为建议。Unity URP 仅作为实机测出明确瓶颈后的独立评估备选。无自动额度监控或已发送任务的承诺。
最新核实：feature/layered-world-visuals@0c01d184788b4fcc7351dd3d1b26809ea8bf98e9，PR #6；核心 0.3.2、Android 版本码6。新增遮蔽图、环境反弹近似、坡面岩层、云和湖面着色、区域光照、风车花坡、矿口覆土、浅河与桥；源码已核实。Codex 记录七站与地下往返、七次恢复及协议通过、签名连续；最终九组同机位对照与触控分层星图回归待完成，真机整体未验收，APK 附件未核实。地图编辑器与 S2-X 全部扩展尚未开发。

## 2026-12-13 15:17 Build 7 审查与下一轮
最新 feature/layered-world-visuals@f3532f0aecabf103fb30ab9c58f4f9591bde2717，PR #6 未合并，核心0.3.2，Android版本码7（运行时修补 bd4e509）。核对源码增量、checks/visuals.md、compare.txt、spring.txt、assets-check.txt、signature.txt 和画布截图。矿顶北沿接缝和河岸镶边修复；无传送七站、八处落地恢复（最大0.04858m）有日志；九组同参数画布检查证明画面改变而非美术质量PASS。管理AI实看 meadow-before/after 和 river-after：花坡、风车、前景层次、云色与湖岸确有改善；远山几何感、风格一致性及洞内重复柱石与平整材质仍需深化。9组中8组来自Build6，Build7替换浅河对照。触控星图与离线全套为Build6证据，Build7尚未复跑；真机覆盖升级/性能未独立核实。APK日志SHA256 0f205111d25c68ba96d787aab0bb3194f173fac303e138ece2a10724e741edfb，Web ZIP d0f357224e097cfe232c630c7e926e0f14be7dd9325d005f009352a0a54bbc5a；未取得二进制附件，不声称独立验签/重算或运行。两包244款库存仅15款入游戏（与0.3.1相同），不以使用率衡量质量。下一轮：锁定Build7并复跑受影响的分层/触控/离线与升级测试；轻量地图编辑器MVP（独立制作工具，五层预览、实体/路线编辑、校验与导出；先用真实游戏接入的一个小区域验证闭环），以此制作S2-X第一条地表第二入口→地下环形支路→回地表，以及至少一条地表至山地可召回交通，再接天空；沿用已验收云舟与现有渲染，不重做引擎或物理，不开发NPC。保留已有存档、稳定ID与内容协议安全边界。适配库存屋顶/窗扇/廊架可与新区域同批做，不要求强行用尽。不要宣称编辑器或交通已开发。优先级为管理AI建议，用户已同意编辑器方向及地图/交通扩建。
