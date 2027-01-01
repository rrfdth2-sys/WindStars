# 独立复核及回退

## 只读复算

在本证据目录以 Python 3.11 及以上版本运行，保留断言。内存原始量和增量均用字节。摘要文件仅汇总本次特定数据，不能当成新运行的固定数值目标。

```bash
set -euo pipefail
sha256sum --strict --check SHA256SUMS
python3 -B audit.py | cmp - summary.json
```

[压缩记录目录](manifest.json) 按运行标记区分证据。只有物理流和帧流的所有原行摘要相同时才共用分片。三个完整操作流各自保留。[audit.py](audit.py) 核对步序、所有已记录的守卫、画布计数、同一运行摘要和两段内存增量。[probe.mjs](probe.mjs) 没有额外遍历碰撞实体。详见各运行的 `*.jsonl`。

进程 `rss`、堆、external 与 arrayBuffers 均来自 Node。匿名驻留和 privateDirty 来自 Linux 进程自己的 smaps_rollup。映射分组来自该进程的 smaps，各组仅报告总量，不留下地址。anonOther 统计匿名的非执行映射，libcHeap 仅指 Linux 标记为 heap 的映射。RSS、V8 物理堆、文件映射的匿名页和 WASM 逻辑容量并非互斥。页面统计与 Node 采样时间有少许差异。`maxRss` 已由 KiB 转为字节。

## 对独立宿主副本启用修正

适用于 [e7eea4d 的原测试驱动](../k-878-south-to-tide-20270101/trip.mjs)。原驱动 SHA-256 必须为 `9ddf0a04d507144a56c2e47e14c964d523a3748910e4ad9ed3210eacdfa2cd3e`。使用空目录，不向玩家目录投放文件。可先用以下命令独立验证 [b2.patch](b2.patch) 正向、重复拒绝、语法和反向还原。

```bash
HERE="$PWD"
BASE="$HERE/../k-878-south-to-tide-20270101"
python3 -B rollback.py "$BASE" "$EMPTY/check" | cmp - rollback.json
```

下一次需要原有 B2 驱动时，使用全新测试副本。补丁内含与本次 drain 组相同的 [radar-drain.mjs](radar-drain.mjs) 和接入调用。它只适用于这里校验过的 CPU 宿主版本。补丁接入副本本身已做语法及回退校验，实际数值来自带采样的 drain 驱动。已归档的旧运行保持原身份。

```bash
mkdir "$EMPTY/driver"
cp "$BASE"/{trip.mjs,run.py,route.txt} "$EMPTY/driver/"
( cd "$EMPTY/driver" && git apply --check "$HERE/b2.patch" && git apply "$HERE/b2.patch" )
# 如需撤回，仅对刚创建的副本操作
( cd "$EMPTY/driver" && git apply --reverse --check "$HERE/b2.patch" && git apply --reverse "$HERE/b2.patch" )
cmp "$BASE/trip.mjs" "$EMPTY/driver/trip.mjs"
```

## 在持有匹配私有输入时复验短窗

以 Node 24.24.0、Linux x64 和已锁定依赖复验。APP 为生产入口所在 local-preview，B2 含已锁定 env.mjs 和 lists.mjs，MODULES 为依赖目录，EMPTY 是已有的全新临时根目录。省略真实玩家路径，所有打点写入独立空目录。运行前身份为[原候选清单](../k-878-south-to-tide-20270101/identity.json)，本轮复验输出与该文件逐字节相同。878 项源码、121 个启动文件、101 项 Web 清单、70 项原美术以及控制和存档文件均保持原身份。

```bash
set -euo pipefail
HERE="$PWD"
BASE="$HERE/../k-878-south-to-tide-20270101"
export NODE_PATH="$MODULES" OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 RAYON_NUM_THREADS=1
export MALLOC_ARENA_MAX=2 MALLOC_TRIM_THRESHOLD_=131072
for mode in baseline quiet drain baseline2; do
  python3 -B diagnose.py "$BASE" "$APP" "$B2" "$MODULES" "$EMPTY/test-$mode" "$mode"
done
mkdir "$EMPTY/evidence"
cp probe.mjs radar-drain.mjs short-route.txt "$EMPTY/evidence/"
python3 -B collect.py "$EMPTY" "$EMPTY/evidence"
for name in retained drained pixels; do
  node --expose-gc canvas.cjs "$name" > "$EMPTY/evidence/canvas-$name.json"
done
```

[diagnose.py](diagnose.py) 锁定父驱动，生成单独的 [短输入](short-route.txt) 和同一原生宿主的观察变体。无需执行原长路。诊断只使用原菜单、真实生产回调和原固定步推进。矩阵宿主未向 GPU 提交，B2 的小地图由原生 2D 画布执行。保留默认原帧回调、仿真和原始输入，关闭的只有 quiet 组中的原始日志。四组都检查正常页面退出。新的进程 RSS 不必与已归档数值相同，须分别报告。
