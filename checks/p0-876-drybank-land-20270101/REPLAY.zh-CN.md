# 复核、重放与撤回

## 已归档结果

在本目录运行，Python 3.12，保留断言和 LF 换行。不需要游戏包或联网。

```bash
set -eu
set -o pipefail
sha256sum --check SHA256SUMS
python3 -B verify.py | cmp - summary.json
python3 -B verify.py --csv | cmp - timing.csv
```

[原始记录](runs.gz.b64) 按 Base64、gzip、UTF-8 JSON 依次还原。字典的八个值均为原 JSON 文本，含原换行，按 [index.json](index.json) 核实长度和 SHA-256。两组各含一份进程回执和三次启动。`route` 组 A1、B2、A3 有后续合法传送，`first` 组 B1、A2、B3 到首次就绪及出生核对为止。不要合在一起比较退出时内存。

[verify.py](verify.py) 从时间标记复算墙钟、进程主线程 CPU、就绪时 RSS 和峰值，并逐项比较各帧、全图地块、开口、角色与碰撞清单。它会核实本组实测的耗时次序及反例。重跑绩效应另存，不能把归档的耗时关系当作新机器的默认结果。

- `stages` 每行记录阶段名、从导入前开始的墙钟毫秒、同一时间段的主线程 CPU 毫秒。`terrain` 与 `terrainEnd` 包住原 `terrain(scene)` 调用，含开口、两级 LOD、岩性和外延。计算临时表的分配、查表和清空均在内。后面的质量选择、陆标、洞穴、铁路、原分区初始化、六步主循环及确认挂载在 `ready` 前完成。程序自身设置 ready，此处只观察。
- `firstRAF` 在原 boot 返回并经过一次事件循环后取实际单调时间。六次与主循环上次时刻间隔都超过 100 毫秒，原上限与步长生效。后续传送时从原时钟继续，推进间隔 100 毫秒，传送和固定步均保留。模拟菜单通过原按钮的 `.click()` 入口，事件不带设备信任标记，未写入角色位置、速度、接地或成功标记。没有游戏档输入。
- 时间从宿主导入入口前计至观察到页面就绪，含相同观察代码及原资源请求与解码路径。启动器、源及清单检查、差量组装、DOM 描述准备、Node 建进程和 WebGL 未计入。`wholeProcessSec` 从拉起 Node 到退出，含上述进程内准备、就绪后的哈希及各自操作，不代表模拟推进时间。
- `memory` 为观测点的字节数，`peakKiB` 为截至该点的峰值 KiB。没有测 GPU 或手机内存。观察器保存地块引用、碰撞引用和测试模块的内存字符串，不能将进程 RSS 视作产品增量。计数夹具和独立显式回收夹具不参与时钟比较。
- `terrain.hashes` 每块按原顺序存中心 x/z 和近远两份 SHA-256，外延存名称与单份摘要。摘要涵盖每项几何属性和索引的类型、数量、原字节、分组、绘制范围、选定材质字段、阴影标志及局部姿态。[physical.mjs](physical.mjs) 也扫描所有原近层和外延面，检查登记的 529 个半格都未被重新填入。开口块的远层索引仍引用近层。两个 LOD 分开取摘要。
- `inventory.digest` 包括每个有效句柄、父体、形状与几何、姿态、启用、传感器、分组、摩擦、恢复和事件配置。`streamDigest` 另按原九块的顺序核对流送地形和附属阻挡。目录下不含地形高度表、完整模型或私有档。

## 观测本身的反例

[首次 A 预检](preflight.json) 保留失败状态，未加入任一计时组。出生后主动调用 `world.forEachCollider`，当时读取到 19,625 个启用项，关闭设置后下一次分区与求解联合断言失败。首次没有单记具体故障字符串。原版 `world/sealed-cells.ts` 396–399 明确让该调用走全量恢复，514 行也保护底层集合的枚举。没有移除或绕开这些入口。

正式夹具在 `world/solver-regions.ts` 72 行原本就有的启动登记回调里附加一次旁观记录，未额外调用枚举器。原 19,630 项中 42 项属于初始流送，分离出 19,588 个其余成员，后续拼入实际当前流送清单。读取前后核实原封闭区、求解器及流送中心不变。每次还检查句柄唯一、全部有效、总数等于原世界注册数，没有因预检失败放宽联锁或回退断言。此观察开销在两种启动中相同。就绪后用原函数检查站立及负例，会计入后续累计查询，不作为无诊断开销的帧耗时。

## 在获准环境复建

本次环境为 Linux x64、Git 2.56.1、Node 24.24.0、Python 3.12.16、Three r180、Rapier 0.17.3 和现有 `@napi-rs/canvas` 0.1.100。使用已授权、未修改的 `WindStars-K876-DryBank-Private-20261231.zip`，以及原锁定依赖。不需要安装、编译 Web 包、开启端口或访问设备。

1. `DB` 指向保留原文件名的原 ZIP，`DEPS` 指向已安装原版 node_modules，`NODE_PATH` 指向有 Canvas 绑定的 node_modules。使用绝对路径。
2. 复用同一分支的 [stock.py](../p0-876-drybank-board-hud-20270101/stock.py)、[stock.json](../p0-876-drybank-board-hud-20270101/stock.json) 和 [native.mjs](../p0-876-drybank-board-hud-20270101/native.mjs) 中的只读核验或模拟 DOM 函数。不要使用其 HUD 改动。已有核对过的 34 项输入时可直接令 `INP` 指向该目录。
3. 将以下四个已归档的宿主文件放在一个独立的 `HELPERS` 目录。程序会核实摘要。旧版宿主可能有 Three 多实例和 Rapier 初始化 API 提示。

|宿主文件|来源|
|---|---|
|env.mjs|[aac67d80](https://github.com/rrfdth2-sys/WindStars/blob/aac67d80b9b4e3bb91247b0b53e72f7543282415/checks/p0-mobile-present-20261230/env.mjs)|
|lists.mjs|[f3bc215a](https://github.com/rrfdth2-sys/WindStars/blob/f3bc215a0d8bfcad926f110547d5454e7d84defa/checks/p0-render-870-20261231/lists.mjs)|
|host.py|[9b693874](../p0-876-drybank-board-mounts-20270101/host.py)|
|qa-trace.json|[9b693874](../p0-876-drybank-board-mounts-20270101/qa-trace.json)|

```bash
set -eu
set -o pipefail
umask 077
export NODE_PATH
D=$(mktemp -d)
PRIOR=$(realpath ../p0-876-drybank-board-hud-20270101)
INP=${INP:-"$D/stock"}
python3 -B "$PRIOR/stock.py" "$DB" "$INP" | cmp - "$PRIOR/stock.json"
python3 -B prepare.py "$DB" | cmp - source.json
python3 -B typecheck.py "$DB" "$DEPS" | cmp - typecheck.json
node survey.mjs "$INP" "$PRIOR" | cmp - survey.json
node guard.mjs "$INP" "$PRIOR" | cmp - guard.json
node --expose-gc memory.mjs "$INP" "$PRIOR" >"$D/lifetime.json"
node immediate.mjs "$INP" "$PRIOR" | cmp - immediate.json
node tint.mjs "$INP" "$PRIOR" | cmp - tint.json
python3 -B launch.py "$DB" "$HELPERS" "$DEPS/three" "$D/route" ABA
python3 -B launch.py "$DB" "$HELPERS" "$DEPS/three" "$D/first" BAB --first
```

[launch.py](launch.py) 只在限权临时目录展开 101 项 Web 文件 28,326,155 字节供同组三进程复用，每组后退出临时目录。没有把依赖、恢复包或整个源码树复制出来。本次临时区为内存盘。每次运行前后核对整份 Web 清单。[boot.mjs](boot.mjs) 通过内存加载钩子加入计时、读取器及原生 CPU 列表输出，[turn.mjs](turn.mjs) 只截短就绪后操作。新输出留在私有临时目录，计时、内存和加载调度可变。仅在新归档目录使用 [pack.py](pack.py) 的显式 `--seal` 写出原始记录索引，已存在的文件会拒绝覆盖。

## 差量与回退

- [prepare.py](prepare.py) 核对原 ZIP、876 项整树及原 `src/land.ts`，重建并比对 [terrain.patch](terrain.patch)。[typecheck.py](typecheck.py) 在独立临时目录展开原类型检查所需的 465 项，核对六个依赖版本，执行 Git 正向检查、应用、严格模式 `tsc --noEmit`、逆向检查和撤回。整树摘要从 `34267cc8…` 到 `f2f41d89…`，撤回恢复初始值，详见 [source.json](source.json) 和 [typecheck.json](typecheck.json)。
- [overlay.mjs](overlay.mjs) 只在原编译入口摘要吻合且显式布尔 true 时产生等价的内存修改。它使用与源码差量相同的 [window.ts](window.ts)，只移除类型标注并匹配已编译的高度函数名。已核主模块候选 `22b367c0…`，撤回为 `0bfea5e2…`。尚未重编生产包。该覆盖不用于新版本或未经核实的输入。
- 默认不开启差量。停止独立宿主即可撤去覆盖。源码测试树若已应用差量，必须先核对候选摘要，再从该树依次运行 `git apply --reverse --check` 和 `git apply --reverse` 处理同一个差量文件，并核对原摘要。无需改已交付入口或放宽原启动器校验。
