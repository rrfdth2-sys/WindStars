# 短程复核与回退

## 在本目录复核脱敏结果

只需 Python 3 和 sha256sum。脚本读取本目录文件，另造 17 份篡改过的内存副本并确认拒绝。它不启动游戏。

```sh
sha256sum -c SHA256SUMS
python3 -B audit.py
```

[原生回执](native.json)中 low1、high1 使用原 K，low3、high3、walk1、entry1 使用最终候选。每次独立正常出生。low1 与 low3、high1 与 high3 的同名逐步原始观察文件摘要相同，因此每对仅提供一份筛选后的 CSV。walk1 的 log 只含前 294 步，之后的步行样本在 walk 数组，未把未采集的步行帧写成连续读数。entry1 从 24 步起单列。n 是完成的物理步数，s 是沿轨米数，v 是带方向米/秒，dist 为到站台中心的三维距离，seat 为到座位距离。active 表示本服务占有面板，calling 表示当前调度，grant 表示井设备最近发布的空车授权。离开面板后对应读数留空。

[隔离对照](logic.json)中的 returned、parked 和 disabled 内车辆数组依次是里程、前步里程、速度、方向、指令、原因、车步号。sequence 各项是换向步、方向、指令、按钮、阶段、急停可用、累计扫查数。dispatch 的三个时点按原高站冷启动步号对齐。夹具只向隔离函数提供反馈。实车宿主不导入该测试，不向任何正在运行的世界或存档设置车辆状态。

## 授权本地环境的再现步骤

起点为 [M02-72](../m02-72-k-wake-20261228/REPLAY.zh-CN.md) 提交 `25cc03c9316056c0005171ba4bce9f3b04d3c93f`。按该文准备 CHECKS、A、K、SHORT、INPUTS、SEED、W 和空闲 CORE。K 只含 R8-63 加 127 和 127K。M 为 [M02-63 完成版的检查目录](https://github.com/rrfdth2-sys/WindStars/tree/54946666744e73fb7a04f08e4ecc4f8946621537/checks/m02-63-tide-20261227)，只读 7 个已固定摘要的脚本、预期和历史观察。WORK 为源码树外的私有空目录。所有路径取绝对路径。所需的私有模型、游戏树、场景和测试输入不随此提交提供。

```sh
set -eu
umask 077
D="$CHECKS/m02-73-k-recall-20261228"
T="$CHECKS/m02-72-k-wake-20261228"
C="$CHECKS/p0-127-motion-20261228"
J="$WORK/patch2"
idle_rail_check() {
  chrt --idle 0 nice -n 19 ionice -c 3 taskset -c "$CORE" "$@"
}
idle_rail_check python3 -B "$D/stage.py" "$K" "$J"
(cd "$J/coach" && idle_rail_check node --v8-pool-size=1 node_modules/typescript/bin/tsc --noEmit --pretty false) > "$WORK/types2.log" 2>&1
short_rail_case() {
  idle_rail_check python3 -B "$D/native73.py" "$T" "$C" "$W" "$A" "$K" "$SHORT" "$INPUTS" "$SEED" "$@"
}
short_rail_case "$WORK/low1" low
short_rail_case "$WORK/high1" high
short_rail_case "$WORK/low3" low "$J"
short_rail_case "$WORK/high3" high "$J"
short_rail_case "$WORK/walk1" walk "$J"
short_rail_case "$WORK/entry1" entry "$J"
idle_rail_check node --v8-pool-size=1 "$D/logic.mjs" "$K/coach" "$J/coach" "$WORK" > "$WORK/logic-run.json"
idle_rail_check python3 -B "$D/regression.py" "$M" "$K" "$J" > "$WORK/regression-run.json"
```

Node 24.24.0，Rapier 0.17.3，高档 2。沿用原 65 骨、28 动作和 1/60 秒物理步。启动时可见旧初始化参数的弃用提示。宿主单核空闲调度，模拟阶段每 8 步限速，不可由时耗推断帧率。原 M02-63 的升降断言原样执行。撤权脚本只适配来源摘要和急停监听器的定位前缀，保留 27 个断言结果及原始空车行驶函数。M02-72 的回执可另外执行该目录下的 wake_check.py 离线复核，无须复跑旧长程。

## 本地生产构建核对

复用 [127 的构建脚本](../p0-127-motion-20261228/build.py)及其摘要固定的输入。PUB 为 70 项原静态素材，OBS 是原 83/85 观察构建入口，CSS 为原步行样式，ENTRY 为 R8-63 入口及运行时。脚本只在 WORK 生成本地候选，两个启动清单均须验证通过。构建会提示有大于 500 kB 的分块。未开启浏览器，不代表画面或帧率验收。

```sh
idle_rail_check python3 -B "$C/build.py" "$A" "$J" "$INPUTS" "$PUB" "$OBS" "$CSS" "$ENTRY" "$WORK/web2" on
idle_rail_check python3 -B "$D/export.py" "$WORK" "$J" "$T" "$WORK/export" "$WORK/walk1" "$WORK/entry1"
for name in low.csv high.csv entry.csv logic.json regression.json stage.json
do
  cmp "$D/$name" "$WORK/export/$name"
done
```

运行时间因主机而异。原始世界、完整源码、存档、打包文件和未筛选日志均保留在私有环境。构建目录不用作发布包。

## 回退

[stage.py](stage.py)强制检查原 K 整树 854 个文件、57 个有效开关及补丁摘要，只在空的新目录操作。它已实际执行应用、重复应用拒绝、反向应用、重复反向拒绝和再应用。回退重得完整 K 摘要，复应用重得候选摘要，见 [stage.json](stage.json)。只改两份逻辑文件和一个工具中的来源校验表。原有 K 始终不写入，放弃候选即可使用原版。如需在试验副本中单独撤销，先核实副本与候选一致，再从 coach 根目录运行以下命令。撤销后的候选目录元数据不用于发布或复建。

```sh
cd "$J/coach"
git apply --no-index --reverse --check "$D/recall.patch"
git apply --no-index --reverse "$D/recall.patch"
```
