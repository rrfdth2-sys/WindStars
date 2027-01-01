# DryBank 876 · 下一次设备采样能判别什么

**W01 和 A01 数据读取核验通过。实际设备计时未运行。** 本目录只提供离线读取脚本，没有改包、诊断面板或启动参数。

## 现有入口

- [Windows W01](https://github.com/rrfdth2-sys/WindStars/tree/dfd1295131ab4c693566f73e273e95f1a090b45b/checks/k-876-drybank-windows-trace-20270101) 仍是可用的独立采样入口。本轮流式核对 19,835,058 字节原 ZIP 的 SHA-256、CRC、155 项文件、命令与诊断入口摘要。Play-Trace.cmd 指向 `node trace.mjs --high`，GPU 计时默认关。W01 包没有内置 check-report.mjs。原 Clean 与 Trace 使用不同隔离档。
- [手机 A01](https://github.com/rrfdth2-sys/WindStars/tree/1774c9e5a58766dc1c99aac8d7ee3a5c51ff49a3/checks/k-876-drybank-trace-20261231) 是已验源码增量，配套检查器限 D876-A01。没有可由本轮直接安装的包。原 DryBank 普通入口的 v2 汇总不能当 W01/A01 的逐帧文件。
- 已核 `frame-core.mjs` 58–106、169–206 和 `overlay.mjs` 的实际挂载点，以及 W01 编译脚本。每个有效回调至多一个 WebGL2 `TIME_ELAPSED_EXT` 查询，范围从镜面前到调色后。异步结果回填发起帧，最多 6 个在途查询。扩展不可用、冲突、未就绪、disjoint、队列满或上下文丢失时该值留空。支持扩展不保证有有效样本或使用硬件渲染。
- `simMs` 与 `renderMs` 使用 performance.now，分别记录固定步循环和同步渲染调用的经过时间。渲染调用可能等待浏览器或驱动。GPU 与 CPU 重叠，不能用前者减后者推导纯 JS。铁路、求解、规划、扫掠与查询存在嵌套。没有线程 CPU 时间、各通道 GPU/CPU 时长、相机高度朝向或根级计数。角色坐标、层和指针移动不能替代相机矩阵。

## 读取一份原记录

在已有 Node.js 22 或 24 的机器上只需 [frame-audit.mjs](frame-audit.mjs)，直接指定本地导出的单个 JSON，最大 8 MiB。无外部依赖，不读取存档、扫描目录、联网或改写原文件。

```sh
node frame-audit.mjs "WindStars-Frame-example.json"
```

- 退出码 0 表示所查窗口与计数自洽，**不能证明设备身份或性能通过**。2 表示部分窗口、无游戏实绘计数、时序或质量等需复核。1 表示文件、版本、计数或时间校验失败。脚本按构建名、源码摘要和记录器识别输入，不验证来源签名。支持的记录器为 D876-W01 和 D876-A01。
- `ordinary` 统计有世界提交的 game 回调，排除菜单、星图、传送后首回调及零绘制。每项保留 n、P50、P95，最近秩取样。菜单和落地不应混入普通对照，落地首回调及下一间隔另看 travel。样本少于 20 时 P95 即最大值。用 `elapsedMs`、`fixed`、`simulatedS`、`simulatedPerWallS`、`over100msRawGameDeltas` 同时核对推进，窗口中的暂停会影响墙钟比例。原引擎接受时间单帧最多 100 ms。
- `followingGapMs` 将第 i 个回调对到第 i+1 条的 rAF 间隔，仅保留相邻、同层、同区域、同分辨率、无落地事件的游戏对。最后一帧没有对应间隔。worst 列出五个大间隔及前一个回调的指标。按固定步数和画布指针事件分层，other 也可能有手柄或键盘转向。间隔与回调存在时间关系，不能单凭相关性认定原因。
- `gpu.validOrdinary` 给出可用分母。只有明确 measured 的结果计算分位数。没有有效样本则 n=0 且 P50/P95 均为 null。若缺测集中在卡顿帧，即使其余帧有 GPU 数据，也不能排除 GPU 长尾。先检查 issues、notes 和各状态数量。

## 最小判别顺序

1. 仅在获准的空闲设备满足电源和内存条件后，核对实际浏览器图形后端、GPU 型号和硬件加速。保留独立档和同一高档、分辨率、供电与窗口。先用 W01 原入口记录一段 10 秒、GPU 关的正常站立与转视角，另记一段固定区域短走。无需为本轮重新跑整段水陆或联程。
2. 若多次大间隔随固定步从少至多而增加，先按相同固定步比较 simMs、求解和刷新。大间隔本身会引起下个回调补步，须核对停顿之前一帧。若步数相同而 renderMs 升高，再在相同地点和操作下独立采开 GPU 计时的窗口。不要将计时开启和关闭的样本混成一个总体。
3. 若有效 GPU 时间也升高，下一步需要一次有标记的设备分通道采样，将镜面、主场景含阴影、调色分开，并记录每段前后 WebGLInfo 差量及相机矩阵。整帧查询和同目标分段查询不能嵌套。若 GPU 平稳而提交墙钟升高，需 Chromium Performance / 系统跟踪核实渲染主线程运行、阻塞与驱动等待。只在有可靠线程时间和可对齐的同帧标记时给线程 CPU，不用 wall 代替。若两者都不升高，检查回调间隙、长任务和调度。W01 现有记录单独无法归因到铁路或倒影，不据此删除模型或重做批绘。

## 回读和负例

[contract.json](contract.json) 保存 18 项 W01 离线记录器逻辑检查与两份既有 A01 无光栅负例。W01 使用锁定入口内原记录器函数和本地模拟时钟、界面事件及计时器，未载入游戏、浏览器或个人数据。A01 使用 [历史两次 QA 地图落点](https://github.com/rrfdth2-sys/WindStars/blob/1774c9e5a58766dc1c99aac8d7ee3a5c51ff49a3/checks/k-876-drybank-trace-20261231/route.json) 留存的原始 JSON，均被标为 REVIEW，普通实绘样本和有效 GPU 样本均为零。未把模拟计时值收入性能报告。

有相应私有原料时可在本目录复算。Python 3.12 与 Node 24.24.0 已核过下列两种形式。脚本先按原 ZIP、入口和记录器片段三重摘要限制输入，使用内存流，不启动游戏或解压整包。

```sh
python3 -B check-device.py "$W01_ZIP"
python3 -B check-device.py "$W01_ZIP" "$NIGHT_RECESS_JSON" "$EAST_CHANNEL_JSON"
```
