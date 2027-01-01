# W01 S1 · 隔离解析、启动边界与复算

先看[原 W01 的读法](DEVTOOLS.zh-CN.md)。以下是工程 QA 说明。原包不需要安装增量。S1 在本目录外没有自动启用入口。

## 入口、版本与回退

[可选脚本](w01-spans.mjs) 使用 Node 内置模块。仅对解压后的指定 W01 目录生效。原游戏普通版、其他版本和原清单内任一文件被改写的目录都不适用。原交付包保持只读，无需服务器，不新增用户测试任务。仅在显式启动 QA 时由本地进程在内存中替换两份已核的脚本响应。需要已有 Node 24 或 Node 22.15 及以上的 22 系列、原包支持的桌面浏览器，不补装依赖。

```powershell
$stock = "D:\QA\WindStars-K876-DryBank-Windows-Trace-Private-20270101"
node w01-spans.mjs --check "$stock"
```

- 参数为含 `Play-Trace.cmd` 与 `SHA256SUMS` 的目录。只给脚本名显示用法。`--check` 校验并导入启动器模块，不调用 `openWorld`。失败则停，不能用其他摘要替换检查值。原 ZIP 的大小和摘要另见下表及 `check.py`。
- 明确选择 `node w01-spans.mjs --run "$stock"` 才打开 QA。此分支本轮 **NOT RUN**。进程内同步模块钩子只匹配指定启动脚本 URL，导入一次即撤销。保留原启动器对入口、资源、依赖、来源和本地响应的检查，再核对两份响应的原字节及变换后摘要。沿用原 `openWorld` 正常高档菜单、离线模式、阻止服务工作线程、浏览器沙箱及原下载处理器。没有设置设备仿真或软件渲染参数。
- 显式 QA 使用全新 `%LOCALAPPDATA%\WindStars\R8-63-DryBank-876-W01-SpanQA-<UUID>\Profile`。不拷贝、打开或迁移旧玩家档。新临时用途的 Profile 是本机独立存储，关窗后可能仍占用本地空间。不会清理其他目录。原包和 QA 不并开。退出 QA 后仍用原 `Play-Trace.cmd`，无需还原任何原文件。
- S1 的记录和 GPU 选项仍由原面板决定，默认全关。只在原记录窗口收集新计时。导出仍需原界面的可见 JSON、人机交互和回执校验。预期目录为 `%USERPROFILE%\Downloads\WindStars\DryBank-876-W01-S1`。脚本不读玩家档、不收集按键内容或额外位置、不上传。原 W01 已有的角色位置、层、输入类别和设备计时仅留在本地。导出失败以原面板信息为准。
- 对照时保留正常 W01 的无附加分项样本，单独看启用 S1 的记录。不把额外计时从帧时中机械扣除。设备开销或可见状态不稳定时保留原入口，不转用 S1 作性能基准。

| 固定输入 | 大小或 SHA-256 |
|---|---|
| 原 ZIP | 19,835,058 字节，`ab3f017068bf1bbd0a067d23b1dd5db04d3dbf1d9d7694d9959d13dc2bc88b51` |
| SHA256SUMS | `73f1416d8a494e424c6c77334317aeb82c5f36ea13ebd5ee9ba7097f78df5772` |
| 原 W01 Web 清单 | `b4f00f4bd4f8b54152a1bdca2e53e9aaa67154f5c6060463e9a2d35a2542ccc9` |
| 相邻原解析器，LF | `cfd927998dba3e9a249ce005155a7f78b68b6ec202df88faaa8d887974e4a3e3` |

三项输入和三个派生体的单独 SHA-256 见 [evidence.json](evidence.json) 的 `stock.pin` 与 `stock.derived`。目录读取固定原清单的 155 项，逐层拒绝符号链接。不把原清单摘要称为变换后的 Web 摘要。本工具不为外来的 JSON 提供签名证明。

## 按同一条记录解析

在 Git 仓库本目录保留 [frame-audit.mjs](../p0-876-drybank-rail-structure-20270101/frame-audit.mjs) 的相对位置。读取明确指定的单个非链接普通文件，最大 8 MiB。仅打印到标准输出。普通 W01 请用原工具。

```powershell
node read-spans.mjs "D:\QA\WindStars-Frame-example.json"
node read-spans.mjs "D:\QA\WindStars-Frame-example.json" --rows
```

1. 保留原 `schema`、`recorder=D876-W01` 与原导出器。区分试件须检查顶层 `spanProbe.variant=D876-W01-S1`、原 `web` 摘要和时钟。`id` 必须是原导出器接受的 UUID v4。每条 `frames[i].s1.i` 必须等于 `frames[i].i` 和索引 i。星图提前返回，没有 `s1`。菜单与普通世界分开，镜面是否执行取自原函数实际参数。
2. 退出 0 只表示检查通过。2 表示 `REVIEW`，查看 `invalid`、`original.issues` 与 `original.notes`。1 表示格式、版本、摘要、原记录计数或读取失败。若有坏行，不使用该份汇总下性能结论。`--rows` 显示逐帧分项。用 `(id,i)` 从原文件查回该帧输入增量、累积量、求解、铁路、位置等项。
3. `ordinaryGroups` 按层、实际镜面、质量、尺寸和渲染比例分组。每项为有效数量 n 和最近秩 P50/P95，不含缺失值。小于 20 个样本时 P95 等于最大值。进一步比较请用原行区分区域、动作、固定步数、镜头和尺寸。无镜面时 `views.mirror=null`，分位数为空。打开落地记录时查 `afterTravel`，不可与连续行走合计。`followingGapMs` 只配对相邻且同区域、层、尺寸、画质的普通帧，不推断因果。
4. 视图内的分项相互排斥，外层与内层相互包含。以下恒等式用同一帧、同一时钟、未取分位数的数值检查。绝不能将不同列的 P95 相加。

### 原始字段的计时边界

所有新时间点使用同一页面的 `Math.round(performance.now()*1000)`。原数组中的时刻单位为整数微秒，解析器输出的差值为毫秒。两端相减的纯量化误差至多约 1 微秒，父时间与端点比较允许 2 微秒的舍入差。浏览器精度限制、停顿、调度和计时代码本身另计。相同端点仅表示该时钟未分辨出时差。旧原生记录的 4 微秒是许多已取整段相加的最大差值，不能当作设备精度。

| 每个非星图回调的 s1 项 | 原样存放的内容 |
|---|---|
| `t[0..3]` | 原 simBegin 之后、simEnd 之前、地被 z 调用前后。地被外的生态及 HUD 不计入地被 |
| `t[4..8]` | 倒影入口前、主画面前、主画面后、调色入口前、调色入口后。实际包含参数求值与少量记录开销 |
| `f` | 每个真实 za 调用的起止时刻，长度等于 `2 × fixed`，含零步场景 |
| `c` | 对应 t[4..8] 的五组累计 calls、triangles。原渲染器已关自动清零，必须从零开始并与原末值闭合 |
| `m,k,b` | 原倒影条件值 0 或 1，结束时槽位 k 必须清空，无法归类或重复嵌套次数 b 必须为零 |
| `v` | 倒影、世界、调色三个槽。未执行的视图留 null。执行的槽各有 11 项，顺序见下文 |

每个执行的视图依次存矩阵开始和结束、投影开始和结束、结束列表及排序完成、阴影开始、阴影前绘制数与三角数、阴影结束、阴影后绘制数与三角数。矩阵区间包括场景与本次独立相机在 renderer.render 入口的自动传播，不含倒影相机预先准备或其他更新。投影是 qs 全部递归的外层调用，排序含列表 finish。阴影区间是 be.render 的同步调用，即使早退也可能非零。阴影的画次和三角面已包含于所属通道。

```text
fixedWindowMs = fixedSumMs + loopOtherMs
hostMs = matrixMs + projectMs + finishSortMs + shadowCallMs + otherMs
renderWindowMs = mirrorHookMs + views.world.hostMs + betweenMs + gradeHookMs
```

`fixedWindowMs` 属于原 `simMs`，`renderWindowMs` 属于原 `renderMs`，`groundMs` 在两者之间。倒影、调色的 `hostMs` 是各自完整外层调用的跨度，含进入渲染器前后的准备，不能与 hook 再相加。`betweenMs` 单列主画面结束到调色前的观察处理。`otherMs` 是余下的综合耗时，可能含准备、绘制分派、驱动等待与清理，不能称为纯提交或 GPU 时间。时序倒置、越过父区间、额外视图、缺少应有视图、计数逆行或终值不符均需复核。

## 无游戏复算

`verify.py` 只需本目录和相邻的三个 [0036ea5 归档](../p0-876-drybank-frame-cpu-20270101)。核对解压后的固定 SHA-256、原高档与未启用试件、A1 数值分段、三次传送和合成时钟开销，不运行游戏。此处已用 Python 3.12.16 和 Node 24.24.0。复查文件摘要用原 LF 字节。

```sh
sha256sum --check SHA256SUMS
python3 -B verify.py | cmp - summary.json
```

已有获准的固定私有原件时可复核原编译片段、导出器、独立命令行和路由。以下只用临时目录核验展开的 41,744,545 字节原件，不调用 `--run`。运行结束清理自身临时目录。没有内置原 ZIP、用户 JSON 或存档。

```sh
python3 -B check.py "$W01_ZIP" --pins-only
python3 -B check.py "$W01_ZIP"
python3 -B routes.py "$W01_ZIP"
python3 -B cli.py "$W01_ZIP"
```

- `check.py` 支持在 ZIP 后顺序指定原 `frame-audit.mjs` 及 `A1.gz.b64`。`cli.py` 可单独指定原解析器。程序执行前按固定 SHA-256 约束原件。若原始输入或派生摘要无法核上，停止，不尝试兼容其他版。
- [contract.mjs](contract.mjs) 先校验修改前后脚本与语法，再取原录制器及实际调用位置的片段。DOM、场景方法、输入、时钟、GPU 查询与事件观察器为替身。导出测试使用原处理器及临时文件。分项基准改用真实 Node 时钟和空场景方法，块时长每次会变。本轮最初测试脚本误读 `derived.launcher`，修正为实际键 `derived.launch` 后才取得本目录结果。计时逻辑未因该问题更改。
- [routes.mjs](routes.mjs) 使用原本地路由回调与模拟请求，核对 101 项和隔离路径。没有发起实际浏览器网络请求。[cli.py](cli.py) 重建两个合成输入并核回已留摘要，直接执行两个命令行工具，另外检查损坏文件、编号、版本和相邻分析器。
- 这些检查不能代替 Windows 真实启动、实机 GPU/GC 支持、真实设备的操作或性能归因。缺少原始设备样本时维持 **HOLD**。
