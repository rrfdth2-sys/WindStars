# 复核已有证据与私有恢复

## 只读核对

在本目录使用 Python 3.12，保留断言。以下两行无需私有包或游戏进程。

~~~sh
sha256sum -c SHA256SUMS
python3 -B analyze.py
~~~

- 每轮的原始 JSON 按 `stamps` 字段拆成一对文件，如 [A1.json](A1.json) 和 [A1-times.json](A1-times.json)。分析脚本先按原顺序重新拼接，按 [original-hashes.json](original-hashes.json) 比对字节，再重算 [summary.json](summary.json) 和 [segments.csv](segments.csv)。P 有调用栈采样，单独报告。
- 每步 `steps` 的列名见 `headers`。对应的 `stamps` 按序记录 21 段线程 CPU、墙钟、场景查询增量、完整索引增量、整步 CPU、整步墙钟。时间单位为 µs。整步从 `simulate(step)` 前至返回后。铁路段包括 `rail.tick` 的全部同步工作。求解段为调用 `solve()` 所在区间。嵌套的 `builds` 提供回调、步号、阶段、CPU 和墙钟。菜单单独记于 `jump`。该项和 `travel` 内的重建同属一段。
- `rows` 的回调从 `renderer.info.reset()` 前至动画函数返回后计时。场景一致性摘要计算在回调外。整段 `routeCPU` 与 `routeWall` 另含输入、菜单、摘要、采样和少量日志。GC 是 Node 观察器事件与回调墙钟区间的交集，不能与 CPU 相加。主线程时间由 [thread.c](../p0-mobile-present-20261230/thread.c) 读取 Linux CLOCK_THREAD_CPUTIME_ID。环境见 [env.mjs](../p0-mobile-present-20261230/env.mjs)。
- `audit.py` 只在另一次复核中从摘要里分离累计完整刷新数，不改游戏计数。原 A1/B 摘要须逐项重现才接受复核。P 有独立采样构建，未拿它的表现状态摘要替代 A1。乘降坐标摘要取至小数点后六位，记录每 6 个样本中的首个和末尾样本，完整 260 个样本与 118 个摇杆事件分别保存摘要。
- `analyze.py` 要求保留 `raw-foreign` 失败。验证成功只表示这份 HOLD 资料内部一致。

## 从备份独立复现故障

以下私有包都保留在 Library。协同使用可恢复完整源、原成员、编译输入、依赖与测量代码。无需在线安装。请在项目以外的全新私有空目录解压，保留文件名。不要覆盖原包和产品版。

| 包 | 字节 | SHA-256 |
|---|---:|---|
| WindStars-Mirror-K-454818c-Offline-Private-20261231.zip | 94,851,558 | `49791cb44e4caf10076cda719913d0028e0a5cfb2ac4c8882a568aec813f823f` |
| WindStars-Mirror-K-870-DeckRead-HOLD-Private-20261231.zip | 3,896,929 | `ff1db2c801ba19336121ba759352d0708524064e1aa44234fb51aa1c1952816d` |

已重新读取第二包，与创建时逐字节一致。第一包沿用已独立恢复的原件，并重验包哈希和清单全部 5,984 项，其中 3,234 个为依赖。令 `BASEZIP` 为第一包绝对路径，`KIT` 为其解压后含 bundle.json 的根目录，`HOLD` 为第二包解压根目录，`NEW` 为尚不存在的私有目录。以下命令从证据目录执行。

~~~sh
set -eu
umask 077
python3 -B "$HOLD/checkpoint.py" restore "$KIT" "$BASEZIP" "$NEW"
cmp fault.json "$NEW/fault.json"
~~~

恢复程序检查每个成员，基于原版重放、撤回和再次应用补丁，逐字节比对 870 个试件文件，再用锁定绑定执行小世界。试件树 `98970f369d24f83538841383bb39483351a1d795d722adaa2fde9c4bf60f0e9d` 只改动 [trial-lock.json](trial-lock.json) 中的一个成员，原 96 个受检文件均保持。故障记录 SHA-256 应为 `934fca2695f83602d3dfbbafe7ad4a86929002e90f15e9f18309596d5486edc8`。回退直接沿用原版，不加载候选。

## 仅供再次调查时重放整个原生流程

本次复用了已经完成原版复建的目录 `RESTORED`。若独立恢复环境没有它，可先在全新目标执行 `python3 -B "$KIT/rebuild.py" "$RESTORED"`。以下步骤只用于受控重放，日常核对运行本页首段即可。环境为 Linux x64、Python 3.12.16、Node 24.24.0、Git 与 C 编译器。当前命令指定逻辑核 6，独立状态复核脚本指定逻辑核 4。实际回放需具备相应核心。临时目录须在 Git 工作树之外。

~~~sh
set -eu
umask 077
D=$(mktemp -d)
cc -O2 -fPIC -shared -o "$D/thread.node" ../p0-mobile-present-20261230/thread.c
python3 -B prepare.py "$KIT" "$RESTORED" "$D" profile
nice -n 8 taskset -c 6 node --v8-pool-size=1 runner.mjs "$D/profile" "$D/thread.node" "$D/P.json" P
python3 -B stage.py "$D"
(cd "$D/on" && nice -n 8 taskset -c 6 node --v8-pool-size=1 node_modules/typescript/bin/tsc --noEmit --pretty false) >"$D/types.log" 2>&1
for m in A B
do
  python3 -B prepare.py "$KIT" "$RESTORED" "$D" "$m"
done
python3 -B lineage.py "$KIT" "$D"
for r in A1 B A2
do
  case "$r" in B) m=B;; *) m=A;; esac
  nice -n 8 taskset -c 6 node --v8-pool-size=1 route.mjs "$D/$m" "$D/thread.node" "$D/$r.json" "$r"
done
python3 -B audit.py "$D"
for m in B A
do
  nice -n 8 taskset -c 6 node --v8-pool-size=1 station.mjs "$D/$m" "$D/thread.node" "$D/station-$m.json" "$m"
done
node fault.mjs "$D"
cmp fault.json "$D/fault.json"
~~~

实际原生入口从 Vite 预处理的生产模块加载，原始编译的 101 项只读核验。B 通过 [candidate.mjs](candidate.mjs) 只替换一次校验过的成员。测量版构建清单各自记录于 `m.observed`。没有修改原产物，也没有向游戏添加开关。CPU 宿主中唯一缺失的请求为可选的安装标记 `__windstars_installed_build.json`。模拟摇杆事件调用原处理函数，指针捕获由宿主模拟，不能代替设备触控、GPU 或联程验证。

`analyze.py --pack` 是本次归档专用命令，需要本次原始目录及两份回读文件。它不参与日常复核。
