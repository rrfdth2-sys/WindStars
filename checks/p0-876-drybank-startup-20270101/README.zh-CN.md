# DryBank 876 启动与首次分区构造

**结论为 HOLD，默认关闭，不替换交付版。** 原版从地形构造到等待洞穴装饰，连续 7.78–9.11 秒没有给定时器回调执行机会。在山谷建好后让出主线程一次，两个计时口径的最长回调间隔均缩短。总就绪时间方向相反，不能认定能更快进入游戏，也不能认定已消除 Windows 无响应。

**最值得继续查的是地下导览牌的贴墙计算。** 在另一次仅测到导览构造的原版启动中，268 次 Three.js 射线花了 1,635.821 ms，占这个构造器耗时的 98.136%。这是贴墙选址，不经过 Rapier。没有减少物理体或删除路牌。

## 哪些数据能回答这个问题

- 对照为 [已交付 DryBank](https://github.com/rrfdth2-sys/WindStars/commit/692fa1d6ac7d09ae0341f8dae4adf3def902e9fe)。只读核对 876 个源文件，摘要 `34267cc8…`。实际启动器 `node play.mjs --verify` 核过交付的 101 项，清单 `574e2a40…`。完整摘要和依赖版本见 [pinned.json](pinned.json)。
- 既往 [P0-49](https://github.com/rrfdth2-sys/WindStars/commit/e768c60b7231301c9dfad9fbabfe53f363a9690c) 有 Windows 约 20 秒就绪记录，[8b019b5](https://github.com/rrfdth2-sys/WindStars/commit/8b019b5389eec305bc73e06275aa16210ddd1596) 有合成地下旧档启动总时长。复查交接记录、本地专项报告和本版启动链，未找到同一版同一测点的让出主线程试件。此前约 29 秒及 RenderProcessUnresponsive 属于历史反馈。当前没有对应的设备事件时间线。[W01](https://github.com/rrfdth2-sys/WindStars/tree/dfd1295131ab4c693566f73e273e95f1a090b45b/checks/k-876-drybank-windows-trace-20270101) 的手动录制在就绪后开始，无法倒推加载时发生了什么。
- 实测复用由同源 876 树生成的既有 CPUOnly 入口 `42fb21e8…`。运行真实 boot、场景生成、实际资产读取及解码路径、Rapier 0.17.3、首个主循环、存档确认和输入回调。Three r180 保留投影、排序、影子与材质提交列表。使用桌面参数 1280×720、DPR 1、高档 2，空内存档，自然出生。按启动器的设置顺序在就绪后选高档。没有在本轮另建 Web 包。
- 每次独立 Node 进程，串行，同一脚本固定输入，无真实 DOM 布局、窗口合成、音频后端或 WebGL 驱动。时钟从导入 QA 入口前开始，到首次观察到 `body.dataset.ready === "1"` 为止。包含 QA 模块加载与内存标记开销，不含事先校验、启动器启动、浏览器创建、页面导航或 GPU 成本。没有清空文件缓存。回调间隔来自 16 ms 探针，包含前后尾段，不能替代 Chromium Long Tasks 或厂商的无响应判定。

## 结果

每行一次启动。A 为原路径，B 为一次等待并附带下述按钮保护。单位秒。第一组令初次动画时间等于游戏已记录的 last，隔离零步首帧。第二组用实际单调时钟经过一次事件循环后派发首个回调，后续均为匹配的合成输入。两组分开比较。

| 试次 | 最长回调间隔 | 地形开始时排队的回调等候 | 到地形开始 | 就绪墙钟 | 就绪线程 CPU | 首回调步数 |
|---|---:|---:|---:|---:|---:|---:|
| pre A | 8.664 | 7.876 | 5.238 | 20.343 | 20.036 | 0 |
| guarded B | 4.240 | 3.415 | 3.150 | 19.170 | 18.859 | 0 |
| post A | 10.337 | 9.169 | 4.113 | 21.093 | 20.829 | 0 |
| elapsedA | 8.639 | 7.827 | 3.939 | 20.132 | 19.816 | 6 |
| elapsedB | 4.734 | 3.219 | 2.756 | 22.335 | 22.048 | 6 |

第一组 B 最长间隔比两次 A 均值短 55.37%。B 总就绪看似快 1,547.490 ms，但在进入地形前已经快 1,524.988 ms。那时还没走到本次新增的等待。第二组最长间隔短 45.20%，就绪却晚 2,202.635 ms，线程 CPU 多 2,232.258 ms。后者从等待洞穴装饰至就绪多 3,283.816 ms，包括铁路组装多 1,494.151 ms 和首个回调多 698.072 ms。不能把差异单独归因给一次等待。额外按钮挑战的最长间隔仍有 5.523 秒。样本不足以作稳定提速、尾延迟分位或无响应已解决的判断。

## 首次进入时，主线程在做什么

下表仅列三次未改逻辑的 A 原始范围，毫秒，包含父子区间，不能逐项相加。完整墙钟、线程 CPU、期间定时器次数见 [stages.csv](stages.csv)，全部样本与摘要见 [原始记录索引](index.json) 和 [summary.json](summary.json)。

| 顺序与位置 | 墙钟范围 | 解读 |
|---|---:|---|
| main.ts 107–110，地形预装入口 | 874–1,368 | 同时有内容包启动。先准备联合场区、地貌与井区，后建渲染器 |
| main.ts 153–156 及 assets.ts | 441–907 | 4 个 GLB、1 个 KTX2 及初始化物理并行，在此窗口有回调执行。请求和决议时间重叠，不能把它们相加当解码 CPU |
| 创建 Physics 到天空入口 | 11–21 | 此处仅为早期世界对象及监测初始化，后续仍会注册大量碰撞 |
| 天空、地形、地标、山谷 | 地形单项 2,876–4,315 | land.ts 359–440 构造 100 个 52×52 地表块、双层 LOD、开口与外延地貌。后续地形准备依赖原块与顶点，不能只按出生视锥删远区 |
| WorldCore 和 CaveGuide | 1,608–1,895 及 1,468–1,520 | 前者含路网、地下结构、碰撞与异步装饰发起。后者同步用岩壁求牌面位置 |
| 等待洞穴装饰到批处理 | 79–94 | world/caverns.ts 453–463 的任务也会引用物理世界，保持原启动及汇合顺序 |
| 铁路导入到山脊入口 | 4,108–4,385 | 此窗口有 13 次定时器机会。内含 Forge 导入及挂载窗口约 911–1,068 ms。整个铁路时段不能视为一次连续阻塞 |
| main.ts 1648–1650 | 297–367 | 首次 armSealedCells 加 installTerrain59。首个成功挂载在 sealed-cells.ts 117–122 消费 pending 项，就绪前的第二处调用不会据此构造第二套相同分区 |
| 首个主循环到返回 | 1,307–1,817 | 包含首轮呈现更新、镜面、主画面、阴影及调色列表。simEnd 至 mirrorList 包含呈现、矩阵及投影排序，不能单列为镜面绘制成本 |
| main.ts 1321–1334 | 确认到撤加载层 0.8–1.3 | 首次提交后才确认内容包、写入内存档、撤加载层、发布 ready。可选着色器模块在支持时可提前下载，queueSurface59 在 ready 后安排。本宿主不支持这一扩展 |

**首帧的积累有实际影响。** last 在 main.ts 1318 设置，早于首次分区启用和地形准备。elapsedA/B 实测首次回调间隔 344.287 / 721.482 ms，原逻辑将 dt 截至 100 ms，两次均运行 6 个 1/60 秒步，首段至 simEnd 为 330.146 / 467.989 ms。没有重置时钟、减步或提前宣布就绪。此处尚未验证浏览器实际首次 rAF 时间戳。

## 隔离候选与边界

仅在 [guard.mjs](guard.mjs) 显式传入布尔值 true 时生成两处内存差异。默认返回原文，任一输入不匹配立即拒绝。没有生产开关、部署、覆盖文件或持久状态。原入口和源树随时可用。

1. main.ts 原第 181 行前，山谷完成后、WorldCore 和洞穴异步任务启动前，等待一次零延迟定时器。保留所有对象的创建顺序、全图就绪条件和首帧。原来地形开始时排队的回调到 arts 等待段才得到执行，现在在 world 前执行。回调时加载层仍存在，游戏键盘处理尚未注册。
2. m02-full-world-perf.local.ts 原第 84 行前，诊断按钮在 ready 前直接返回。额外等待会让未完工的世界多一次被访问的机会。对原版和未保护试件各做一次早期 DOM `.click()`，分别在角色位置和世界变量初始化前触发 ReferenceError。层级为加载层 40、面板 19，强制 DOM 事件绕过命中测试。不能据此断定真实玩家能误触，也不能将其归因于历史 PC 无响应。加保护后两次提前点击均无状态变化，就绪后启动、得到一条 6 步样本并主动停止，状态为 cancelled。没有声称完成 10 秒采集。

[pinned.json](pinned.json) 记录启用后的内存树摘要 `a3e8823f…`。两模块各新增一行，esbuild 单独转译并撤行后，源码和转译输出均与原件一致。实际 A/B 采用固定摘要的同源 QA 模块，在内存映射到相同两个位置，回读实际加载的模块哈希。未制作生产候选整包。

**功能分项 PASS。** 同口径 A 与 B 的每个对应采样点的位置、动作、接地、绘制列表计数、身体及碰撞数、查询与恢复步一致。出生高档 65 骨 28 动作、5 车 2 井、627 刚体、19,630 注册碰撞，分区 7,784 中活跃 106。零步首帧 4,814 次提交和 6,703,983 面。按实际时间差派发的首帧 4,755 次和 6,625,766 面。用原 KeyW 回调按下、保持、松开。零步组第 6 步三次均短暂为 air，第 12 步恢复 run，第 18 步 brake。经过时间组第 6、12、18、24 步均接地，末点查询累计 3,173，注册碰撞增至 19,636。第零步未发布场站状态，不计为联锁通过。所有正步采样均核回两个实体挡架、封闭接收端、无授权、角色胶囊和求解恢复。没有运行全程乘降、读旧档、设备键鼠或可信触控。

## 能否把远区纯视觉工作延后

[单次原构造观测](boards.json) 在 CaveGuide 返回时即停止。6 个定义中 L-1 与 L-2 各 3 个。两片岩壁各 16,806 和 32,046 面。原构造器 1,666.895 ms 墙钟、1,662.491 ms 线程 CPU。其中 268 次原 intersectObjects 累加 1,635.821 ms 墙钟。首个点 36 次射线后不挂牌，其余 5 块牌均以不可见状态创建，水平离出生点 244.306–339.358 米。这时物理世界尚未建完，调用前后保持 25 个刚体和 479 个碰撞。该次局部测量没有测到完整首帧。

**值得下一步做的是按固定岩壁和路牌定义预计算贴墙结果。** 保留无合法挂点的负结果、原顺序与原材质，精确匹配岩壁几何、变换、定义、算法版本后才读取，否则在原位置重算。要核地下旧档出生、自由传送以及靠近时的 HUD。exploration/wayfinding.ts 185–188 与 246–255 用同层 10 米内的牌替换 HUD，并在 19 米内最多显示 3 块。简单延迟到进洞会把同步停顿移到落点，也可能改变提示。此轮没有动它，不能把 1.636 秒算成已获得的提速。

**NOT RUN。** 实际 Chromium 首屏、着色器与 GPU、硬件 FPS、Android、Windows、老档恢复及导航穿越。需要独立设备从导航前开始的 Performance 记录，覆盖主线程长任务、首次绘制与合成、加载层消失、首次输入处理和首次真实固定步。把这些点与 W01 就绪后采样分开。此次未取实绘锁，未重装依赖或写入大包。没有修改正式地图、画质资产、存档、冻结点、主干、PR 或铁路联锁。双挡架保留，新轨 0 米，无 APK。

## 核验及恢复

在此目录只读复算，无需运行游戏、连接真机或安装依赖。Python 3.12 下保留断言。

```sh
set -eu
sha256sum -c SHA256SUMS
python3 -B verify.py | cmp - summary.json
python3 -B verify.py --csv | cmp - stages.csv
python3 -B verify.py --negative | cmp - challenges.txt
```

- 将 [observations.json.gz.b64](observations.json.gz.b64) 解 Base64 再解 gzip，得到 15 行 UTF-8 JSON。[index.json](index.json) 逐行给出次序、分组和带换行符的 SHA-256。每条 times 依次为标签、从入口起经过毫秒、进程主线程 CPU 毫秒、已执行的探针次数。pulse 是经过毫秒、同线程 CPU 毫秒、已产生的标签数，最后一条为结束时补记。线程计数读数有粒度误差，小区间可能为零或略大于墙钟。asset 请求标记在得到 Promise 时记录，resolve 为观察其决议的回调，不表示纯解码时间。板牌计数另存 [boards.json](boards.json)，原始调用耗时逐项保留三位小数。
- initial 在零步读取未发布的场站 JSON 失败。首版 A1/B1/A2 的插桩局部变量遮蔽了试验标志，B1 虽标 B 却仍为 A，三次全部排除。controlBefore/yieldOnce/controlAfter 是未加按钮保护的先导测试。edgeA/edgeB 是相应的两条异常回调，保留当时脚本摘要。gatedEvents 单测提前触发与就绪后开始和停止，不能混入常规计时。仅 pre/guarded/post 与 elapsedA/elapsedB 进入正式比较。三组的帧时间戳不能混合。十项负例见 [challenges.txt](challenges.txt)。
- [offsets.json](offsets.json) 的位置是已锁定 QA 模块内的 UTF-16 偏移。观察用 Node 模块加载钩子只改内存副本。probe.mjs 核对未启用及未保护的旧入口指纹，并核对实际加载的脚本。early.mjs 仅用于重现未保护的异常，不是部署入口。guard.mjs 中的 apply 是唯一供隔离源码试件使用的组合入口。禁止单独采用 candidate.mjs 中的中间步骤。需要回退时去掉覆盖，或用 revert 核回原摘要。

### 已有授权私有工作区时

使用原 Linux Node 24.24.0、同一套锁定依赖与 [此前 CPU 入口准备说明](https://github.com/rrfdth2-sys/WindStars/blob/eb32e3b5beea57182e6972207f1be81ff3b766b8/checks/c03-drybank-shore-20261231/REPLAY.zh-CN.md) 中的 A/stock。只需要该说明至 prepare.py 产出的宿主，不运行水陆路线。COACH 指 DryBank 的 coach，APP 指同级 CloudBrook-Private，CPU 指先前 CPU A/stock，NODE_PATH 指该宿主依赖，THREE 指 coach/node_modules/three，OUT 为新的私有输出目录。请按原相对路径恢复两个既有检查脚本，代码会核实其摘要。

- [../p0-mobile-present-20261230/env.mjs](https://github.com/rrfdth2-sys/WindStars/blob/aac67d80b9b4e3bb91247b0b53e72f7543282415/checks/p0-mobile-present-20261230/env.mjs)
- [../p0-render-870-20261231/lists.mjs](https://github.com/rrfdth2-sys/WindStars/blob/f3bc215a0d8bfcad926f110547d5454e7d84defa/checks/p0-render-870-20261231/lists.mjs)

```sh
set -eu
umask 077
mkdir "$OUT"
export NODE_PATH
node pin.mjs "$COACH" "$APP" | cmp - pinned.json
startup_observe() {
  timeout 100s node --max-old-space-size=3120 --v8-pool-size=1 "$1" "$CPU" "$THREE" "$OUT/$2.json" "$3"
}
startup_observe probe.mjs pre A
startup_observe probe.mjs guarded B
startup_observe probe.mjs post A
startup_observe first-turn.mjs elapsedA A
startup_observe first-turn.mjs elapsedB B
timeout 100s node --max-old-space-size=3120 --v8-pool-size=1 probe.mjs "$CPU" "$THREE" "$OUT/gatedEvents.json" B --challenge
startup_observe early.mjs edgeA A
startup_observe early.mjs edgeB B
startup_observe boards.mjs boards A
```

独立启动的耗时、工作集及调度可变。新记录应独立保存，不替换本次归档。宿主有既有的 Three 多实例及 Rapier 初始化接口弃用警告。不要据此把列表计数换算成设备帧率。
