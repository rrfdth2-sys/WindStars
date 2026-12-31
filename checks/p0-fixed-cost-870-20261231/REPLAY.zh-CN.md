# 复算与回退

## 无需私有源码

在本目录执行，保留 Python 断言，依赖上一阶段原有的 [A 乘降数据](../p0-rail-870-20261231/station-A.json) 及其同目录脚本。

~~~sh
sha256sum -c SHA256SUMS
python3 -B analyze.py
python3 -B safety.py
~~~

- [analyze.py](analyze.py) 把 A1、B、A2 各自的主记录和同名 `-times.json` 按原字节拼回，校验 [三份原始摘要](raw-sha256.json)，再重算 [summary.json](summary.json) 和 [segments.csv](segments.csv)。原始 `steps` 列名见 `headers`，`stamps` 顺序为各段线程 CPU、墙钟、守卫查询增量、完整索引更新增量、整步 CPU 与墙钟，均从原始测量获取。时间单位 µs，段名见 `seg`。用完整回调边界相减，避免重复累加父子区间。首尾两次 A 是独立进程。
- [safety.py](safety.py) 对比乘降状态、输入摘要、故障返回值及查询量，检查真实拒绝记录、异常全量恢复和 Web 未运行原因。复核通过只表示证据自洽。试件保持 HOLD。
- [census.mjs](census.mjs) 的 `cb` 为形状请求内实际调用 `world.colliders.get` 的次数，含试件主动核对。另列 `lookups` 为车场登记表的 get 次数，首次取得车场引用前无法观察该项，首步不可作为零次读取的依据。`sensor`、`enabled` 统计对应原生状态读取，`known`、`unknown` 按传感器读取时能否归类计数。`foreign` 为未使用的保留列。时点刚体分桶依次为 bodyType、唤醒状态、是否在 Rapier 活动列表、当前与下一姿态是否相同、线角速度是否均为零。参考函数摘要只用于分组统计。
- [samples.py](samples.py) 以 V8 单调时钟和 22 个步内时间戳配准，首末误差门限 5 ms。时间戳仅作区间归属，未将样本数乘以间隔推算 CPU 时间。函数位置为编译产物零基行、列。原始 V8 记录在私有归档。

## 独立私有恢复

两份压缩包共同构成恢复输入，已有原版无需重复上传。完整包和资源不提交 GitHub。

| 私有文件 | 字节 | SHA-256 |
|---|---:|---|
| WindStars-Mirror-K-454818c-Offline-Private-20261231.zip | 94,851,558 | `49791cb44e4caf10076cda719913d0028e0a5cfb2ac4c8882a568aec813f823f` |
| WindStars-454818c-870-ArmProbe-HOLD-Private-20261231.zip | 10,010,247 | `85124e883a4b5b34fa979987fb316b3bb93ad48c06ca2d2296263609ac3a6631` |

第二份已从私有保存位置回读，逐字节比对后在空目录展开 1,042 项。原版伴随包提供原始锁定内容、5,984 条文件摘要和其中 3,234 个依赖成员。两树分别 870 项。手工复核时，`KIT` 指向含 bundle.json 的原始解压根目录，`BASEZIP` 为第一份 zip 的绝对路径，`EXP` 指第二份解压根，`NEW` 指不存在的独立目录。

~~~sh
set -eu
umask 077
python3 -B "$EXP/checks/p0-fixed-cost-870-20261231/checkpoint.py" restore "$KIT" "$BASEZIP" "$NEW"
python3 -B samples.py "$EXP/raw/original.json.v8"
~~~

恢复时原树、正向应用、反向撤回、再次应用和归档试件逐一核对。实测资产由每份测量清单的 31 个输出和原版伴随包内的 70 项共同提供。额外的 [recovered.py](recovered.py) 对应此处的回读流程，参数为 KIT、含原试件 zip 的目录、含回读 zip 及其解压目录 isolated 和上述 NEW 即 fresh 的验证目录。[恢复结果](restore.json) 含三份 101 项测量清单。

## 仅在受控环境重放

Linux x64，Node 24.24.0，Python 3.12，Git 和 C 编译器。使用本分支 checks 目录及新私有空间。`U` 指原包按自带 rebuild.py 异目录复建的根，包含 seat、ref、public、inputs 和 node_modules。已有相同核验结果可复用。测量夹具与上一阶段共用原始 [入口](../p0-rail-870-20261231/route.mjs)、[主机](../p0-mobile-present-20261230/env.mjs) 及 [线程时钟](../p0-mobile-present-20261230/thread.c)。

~~~sh
set -eu
umask 077
D=$(mktemp -d)
P=../p0-rail-870-20261231
export NODE_PATH="$U/node_modules"
cc -O2 -fPIC -shared -o "$D/thread.node" ../p0-mobile-present-20261230/thread.c
python3 -B "$P/prepare.py" "$KIT" "$U" "$D/base" A
python3 -B stage.py "$KIT" "$U" "$D/trial"
A="$D/base/A"
B="$D/trial/B"
runFixed() {
  nice -n 8 taskset -c 6 node --v8-pool-size=1 "$1" "$2" "$D/thread.node" "$D/$3.json" "$4"
}
runFixed profiler.mjs "$A" original A1
runFixed census.mjs "$A" census A1
runFixed census.mjs "$B" countB B
runFixed "$P/route.mjs" "$A" A1 A1
runFixed "$P/route.mjs" "$B" B B
runFixed "$P/route.mjs" "$A" A2 A2
runFixed faults.mjs "$A" fault-A1 A1
runFixed faults.mjs "$B" fault-B B
runFixed "$P/station.mjs" "$B" station-B B
~~~

原版 Vite 配置、入口、96 项锚点及 57 个开关按原文件校验。[stage.py](stage.py) 在隔离目录做源差分与 TypeScript 无输出检查，[candidate.mjs](candidate.mjs) 对 B 的模块图单独替换三个已锁定摘要的输入，仅在那里启用 `VITE_WS_PRIVATE_P0_ARM_MISS`。其中两个源成员属于原版的 96 项检查范围。原检查清单始终保留，未为试件重签，不应把 on 目录作为可发行工程。回退直接使用原版 A，或在独立试件中反向应用差分并按 [trial-lock.json](trial-lock.json) 核对原根。首次构建未转发两份新增替换，已在测量脚本纠正，失败摘要与原版宽筛反例保留在 [prior-attempts.json](prior-attempts.json)。

[Web 测量构建](webprep.py)保留原渲染器和自然时钟，用单独的试验清单和只允许隔离触控测试的启动适配器，原启动器与正式资源不变。[once.py](once.py) 对共享渲染锁只尝试一次，未取得时立即返回，结果以 [lease.json](lease.json) 的 `entered` 和 `result` 为准。没有生成任何产品包。
