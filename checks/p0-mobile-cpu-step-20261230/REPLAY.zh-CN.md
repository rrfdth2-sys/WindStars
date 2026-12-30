# 复核与撤回

## 仅用本目录复算

在本目录执行。Python 3.11 或更高，标准库足够。保留断言。

```sh
sha256sum -c SHA256SUMS
python3 -B analyze.py --check
```

[导出器](export.py) 在私有环境逐字段断言三组工作量、菜单回执、角色和规划摘要一致，仅保存一份相同的计数与检查点。它不会导出用户档、完整地图、输入帧或 V8 绝对路径。离线分析使用已导出的记录重建计数摘要，核对三份运行签名、检查点与安全回执，重算所有窗口与百分位。无法仅由摘要还原原游戏状态或重新采集调用栈。

- `steps.csv` 按求解序号 1–229 记录共同计数。`A1.csv`、`B.csv`、`A2.csv` 保留逐步时序，`frames.csv` 保留每轮 39 个窗口。计时为微秒，内存单位见字段，`heap` 和 `heapDelta` 为字节。`summary.json` 分布数组依次为样本数、合计、中位数、最近秩 P95、最大值。偶数中位取中间两项均值。
- `cpu` 及无 Wall 后缀的计时为 Node 主线程 `threadCpuUsage` 用户加系统时间，墙钟来自 `performance.now`。`startSeries` 之后才计时。单步包含动作和嵌套埋点，六步窗口另含计数器快照、状态摘录及 `presentCPU`。`simCPU` 只加总该组六次动作。`frame` 和 `id` 为测试分组序号，宿主固定每六步执行一组表现更新，没有使用真实 RAF。`gc` 为已通知 GC 的时间交叠，按分组或按步二选一。
- `rail` 量 `rail.tick`，`wrapped` 量挂接守卫后的世界步，`native` 量挂接之前的世界步，`guard` 为二者之差，包含其他外围工作。`solve` 量底层 `physicsPipeline.step`，`index` 量底层 `queryPipeline.update`，`planCPU` 量 `planner.planFrame`。子计时会嵌套。`N` 后缀表调用次数，缺席记 0，短耗时也可能量化为 0。
- `queries` 使用原封闭格计数，`presentQ` 单列，均不代表全部内部窄相。`full` 逐步等于观测到的 `indexN`。`count` 为注册数，`forge` 为该子集的活跃数，`masked` 为求解期临时遮蔽数。不同集合不能直接相减得出有效数。`boxes/cells` 在计时后按实际运动的闭区间计算普通范围及键数，已断言轨迹无额外分段且格边 6 m，未计原玩家专用路径。独立 `guard.json` 才是直接拦截 Map 读取的记录。
- 229 次求解含 228 次正常模拟和单次点击内的 `Physics.warp`。常规第 37–144 和 146–229 步共 192 步，菜单第 145 步有 32 次查询、3 次完整索引更新，单列。地表首次检查点前，原 `sealed-cells.ts` 在挂接时先执行 `beforeStep()`，且宿主还有首轮 UI 与菜单操作。全路线求解内 27,818 次查询加表现 1,787 次，累计终值 29,637 次，差 32 次。求解内完整更新 22 次，累计 26 次。计量外差额在所有 12 个检查点都一致，未对这 32 次查询与 4 次更新做进一步栈归因。
- `profile.json` 是独立裸基线的 V8 样本计数。`sampler.py` 按该版本编译后函数位置归并，改版时应先核对函数表。`runs.json` 保留原生版本、菜单体摘要、状态和规划摘要、主机负载、过程总量及采样后读取的进程 RSS 峰值。`system.elapsedS` 含 Node 启动、初始化、释放及源树回查，`wallMs` 量路线，均与常规窗口之和不同。

## 持有已许可镜像时复验

下列命令只说明已完成实验的复验入口。本次未交付镜像、游戏资产、原始宿主与地图。`MOBILE` 指向具备 `coach`、`menu`、`web1`、`applied.json` 的对应移动诊断工作区。`INPUTS` 指向已校验的地图输入，`ORIGINAL_PLANS` 为 [850c597 原版 A1](../p0-mobile-fixed-20261230/REPLAY.zh-CN.md) 的私有 `private-input.json`。缺少回放输入时可单跑安全夹具，不能宣称 65 条重放通过。`OUT` 使用私有临时目录。宿主只读源树，目录必须为新路径。依赖 [相邻目录的固定加载器](../p0-mobile-fixed-20261230/run.py)，其 SHA-256 在 `run.py` 中校验。

```sh
set -eu
umask 077
HERE=$(pwd)
OUT=$(mktemp -d)
mkdir "$OUT/report"
cp export.py analyze.py stream.patch "$OUT/report/"
python3 -B patchcheck.py "$MOBILE/coach" > "$OUT/report/patchcheck.json"
node safety.mjs "$MOBILE/coach" "$ORIGINAL_PLANS" > "$OUT/report/guard.json"
node owner.mjs "$MOBILE/coach" > "$OUT/report/owner.json"
(cd "$MOBILE/coach" && node "$HERE/type.cjs") > "$OUT/report/type.txt"
nice -n 8 taskset -c 8 python3 -B run.py "$MOBILE" "$INPUTS" "$OUT/orig1" profile
python3 -B sampler.py "$OUT/orig1" > "$OUT/report/profile.json"
nice -n 8 taskset -c 8 python3 -B run.py "$MOBILE" "$INPUTS" "$OUT/A1" A
nice -n 8 taskset -c 8 python3 -B run.py "$MOBILE" "$INPUTS" "$OUT/B" B
nice -n 8 taskset -c 8 python3 -B run.py "$MOBILE" "$INPUTS" "$OUT/A2" A
python3 -B "$OUT/report/export.py" "$OUT"
python3 -B "$OUT/report/analyze.py" > "$OUT/report/summary.json"
python3 -B "$OUT/report/analyze.py" --check
```

上方把复验结果写到新目录，不覆盖已归档的证据。当前脚本固定云端逻辑核 8，另一台机器需按环境调整亲和校验，不同设备的时间不能拼接。`comparison.py` 仅在 B 用内存模块替换和 `VITE_WS_PRIVATE_P0_CELL_STREAM=1`。A1 和 A2 均从未打补丁的同一源树启动，两侧使用相同计时边界。生产代码没有此开关。检查目录内的 `stream.patch` 只作审查及正反应用验证。停止试件或使用 A 就回到原版，额外手工应用过差异的隔离副本可先做 `git apply --reverse --check`，再反向撤回，无需改存档。
