# 原 W01 的低干扰读法

这是内部分析说明，适用于[已发 DryBank 876 W01](https://github.com/rrfdth2-sys/WindStars/blob/dfd1295131ab4c693566f73e273e95f1a090b45b/checks/k-876-drybank-windows-trace-20270101/README.zh-CN.md)。**先看已有 W01 JSON。只为定位函数时，原入口和 DevTools 已经够用。** 分项试件 S1 仅用于需要同一帧边界的工程复核。本轮没有新增试玩请求。

## 原包能回答的事

| 问题 | 原 W01 JSON | 原浏览器 Performance 记录 |
|---|---|---|
| 哪个回调后有大间隔，累计多少固定步 | 直接有帧距、输入类别、固定步数、接受的时间和余量 | Main 上能看回调时序，整个帧的数字以 W01 为准 |
| 固定步循环、求解、铁路、规划、扫掠、查询刷新 | 原窗口时长及各项现有计数，同一帧汇总 | 可找相关栈。短步可能没有栈样本，无法逐步精确拆分 |
| 地被生成、场景矩阵传播、列表投影和排序 | 缺少各调用区间 | 连续热点通常可定位。函数采样不能保证每次调用都有边界 |
| 倒影、世界、调色和阴影各提交多少 | 原版只有总绘制和总三角面 | 可尝试按调用者分开热点。常规 JS 采样不能还原每个通道的精确计数 |
| 驱动等待、GPU、长任务、GC | 有条件的整段 GPU 查询及观察器。没有系统线程 CPU 时间 | 可找 GC、长任务、渲染或调度线索。GPU 轨不能直接换算为本应用分通道耗时 |

### 先读原帧文件

Windows 的 `Play-Trace.cmd` 在 `app` 启动 `node trace.mjs --high`。资源走原包离线校验和本地响应。正常入口、清洁版和 S1 不要混用。原“记录 10 秒”默认未启动，GPU 计时也默认关闭。“记录落地”等待正常地图传送成功，“导出 JSON”显示“已写入”后原目录为 `%USERPROFILE%\Downloads\WindStars\DryBank-876-W01`。使用现有文件即可。不读浏览器目录、档案或保存页面。

在本仓库的当前检查目录，用已有 [原解析器](../p0-876-drybank-rail-structure-20270101/frame-audit.mjs) 读取一个指定文件。该脚本不内置于 W01。

```powershell
node ..\p0-876-drybank-rail-structure-20270101\frame-audit.mjs "D:\QA\WindStars-Frame-example.json"
```

1. 核对 `recorder=D876-W01`、`build=DryBank-876`、`source=34267cc8…`、原记录无 `spanProbe`。先看 `issues` 和 `notes`，特别是窗口完整性、质量、尺寸、守卫、计数和传送配对。`CONSISTENT_INPUT_ONLY` 只表示内部校验通过。JSON 没有设备身份证明或签名。
2. 普通回调只看 `phase=game`、有绘制、有三角面且 `afterTravel=null`。以记录 UUID 和 `frames[i].i` 定位。分开放置传送前后的菜单、星图和落地首回调。`jumps[id].choiceMs`、`warpMs` 在回调外，不能算进首回调。层别用 `layer`，不要用坐标正负或倒影开关猜层。动作、区域、镜头条件、尺寸、画质、分辨率、GPU 开关和 `fixed` 不同的样本分组，不将聚合 P95 当作单帧。
3. `rafGapMs[i]` 是进入当前回调前两个 rAF 时间戳的间距。排查回调 i 之后的停顿看相邻同层同区同尺寸普通帧 i+1 的 `rafGapMs`，原工具 `worst` 会列出五个例子。首行前距、末行后距及跨区配对可能缺失。rAF 时间戳不等于 JS 进入时刻或屏幕显示时刻，时间上相邻不能单独证明原因。
4. 读 `inputDeltaMs`、`acceptedMs`、`accBeforeMs` 和 `accAfterMs`。原游戏单回调接受的增量最多 100 ms。检查 `accBeforeMs + acceptedMs − fixed × fixedDtMs ≈ accAfterMs`、`fixed=steps`、`railCalls=fixed` 和 `solverCalls=steps`。同时看 `simulatedPerWallS`、`over100msRawGameDeltas`、`input`、`cameraMoves` 与 `cameraHeld`，防止把少推进当作更流畅。输入类型和角色坐标不能给出精确相机朝向。
5. `callbackMs` 包含模拟、表现更新和渲染等工作。`simMs` 包含固定步循环。`worldStepMs`、`solverMs`、`railMs`、`planMs`、`sweepMs`、`queryMs` 与刷新项可能嵌套。`renderMs` 是同步提交经过时间，可能包含等待。`gpuStatus=measured` 才看 `gpuMs` 及有效分母。该异步 WebGL2 查询只覆盖整次渲染，回填发起帧。不能把 GPU 时间与提交时间相加或相减推算 JS 或显卡瓶颈。
6. `support` 和 `eventLimit` 决定观察器是否有覆盖。`longtaskOverlapMs` 和 `gcOverlapMs` 是与回调的交集，`…BeforeMs` 是回调前空档内的交集。`long-animation-frame` 仅在支持时出现在 `events` 中。用同一页的 `[atMs, atMs+durationMs)` 和 `[beginMs,endMs)` 求交。多类事件可能重合，不当成额外 CPU 时间。缺失或截断不能推断没有停顿。

## 需要函数归属时怎样读 Performance

只适用于已安排的设备分析。基准帧文件保留原开销，带 DevTools 的跟踪单独标注。不要借此再次启动云端软件渲染、刷新地图或改变画质。

- 原包加载完成后，固定高档、关闭自适应、100% 渲染比例。若需打开 DevTools，用单独窗口，先确认游戏画布没有缩放或失焦暂停。保持记录前后的前台状态、分辨率与设备电源模式一致。
- 在 Performance 选普通运行时录制，关截图、内存附加采样、详细绘制与 CSS 选择器统计，不限速 CPU 或网络。保留 JavaScript 栈采样，勿勾选 Disable JavaScript samples。只保留问题附近的短窗口，不用 Reload。录制、切窗、停止、导出自身的边界不用于普通回调。切窗导致页面隐藏或跟踪不完整时标记缺测。
- 在 Main 找对应的动画帧回调，选择问题窗口看 Call tree 的父子关系和总时间，再看 Bottom-up 的 Self time。按脚本 URL、位置和上层调用者区分同名函数。递归时只读最外层总量或最内层独占样本，各层 total 不能相加。若 Third parties 或 Ignore List 隐藏本地脚本，先还原这些栈再看。
- 若 Main 显示长空档，先核对前后台、长任务、GC、驱动或调度证据。不要用空白区或单条 GPU 活动猜某个着色器。原 JSON 和 DevTools trace 没有共同的应用帧 ID，没有可靠标记时只作同类动作窗口比较。不得按最近毫秒或列表序号强行拼接。
- 跟踪只在本地查看。浏览器性能文件可能包含本机路径、地址、页面内容和扩展信息，不随诊断脚本提交或上传。

### 原 W01 调用位置

来自 [原字节定位](evidence.json) 的 `contract.anchors`，行、列从 1 开始，列按 JS UTF-16 单元。以下仅适用于锁定的原脚本，勿套用到清洁版、S1 或格式化后的脚本。原包没有附带 .map，两段脚本均无 sourceMappingURL 或既有 `performance.mark/measure` 分项。编译后函数名可能因引擎内联、匿名函数或采样丢失而不显示。缺少栈样本不等于未执行。

| 脚本 | 函数或调用点 | 行、列 | 用途 |
|---|---|---|---|
| index-Dwu4ngRO.js | C5 → Aa | 1176,87258 → 1176,87301 | 外层动画回调及其实际执行体，星图会提前返回 |
| 同上 | za 定义和调用 | 1176,82447 / 1176,87762 | 固定循环的一次真实推进 |
| 同上 | pf 和返回的更新闭包 | 328,2729 / 338,1360 | pf 是构造器，逐帧热点看闭包 |
| 同上 | z 调用 | 1176,89759 | 只看这里的地被，前面的 b 是生态更新 |
| 同上 | reflect 定义和调用 | 328,611 / 1176,92898 | 条件倒影，关闭时可能仍有开关处理 |
| 同上 | 世界 render / 调色 apply | 1176,92968 / 1176,93051 | 两次调用间还可能有观察逻辑 |
| three-Bm3G5O4Q.js | renderer.render / 场景与独立相机传播 | 3840,28530 / 3840,28703 | 同名的其他更新不全属于这个区间 |
| 同上 | Object3D.updateMatrixWorld | 5,70905 | 递归入口之一，不能仅凭名字将全帧合并 |
| 同上 | qs 定义和 render 中的调用 | 3840,30287 / 3840,29332 | 主投影递归，按倒影、世界、调色的外层调用者区分 |
| 同上 | 列表结束及排序 / 阴影入口 | 3840,29356 / 3840,29578 | 阴影入口可能早退，必须结合实际画次 |

DevTools 可显示主线程任务及抽样栈，短调用和内联栈可能漏掉，尤其无法从某个样本直接恢复一次投影结束与下一次排序开始的精确边界。只有需要这种精度和每个通道的计数时，才使用[默认关闭的独立 S1](REPLAY.zh-CN.md)。[Chrome 官方性能面板参考](https://developer.chrome.com/docs/devtools/performance/reference)说明了运行时录制、JavaScript 采样、Call tree 和 Bottom-up 的区别。本轮没有采集设备 trace。
