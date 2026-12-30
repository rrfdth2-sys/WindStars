# 运动扫掠复核说明

## 公开证据

在本目录运行，保留同分支相邻的 `p0-mobile-fixed-20261230` 目录。

```sh
sha256sum -c SHA256SUMS
(cd ../p0-mobile-fixed-20261230 && sha256sum -c SHA256SUMS)
python3 -B review.py
```

复核脚本逐行对比 812 个正式求解步和 203 个分项观察步。重算 [summary.json](summary.json) 的时间与堆统计，检查源差异摘要、绑定读数、回放规模和故障结果。提取阶段另核对四组坐标、菜单事件、基础版本的覆盖与场景摘要。原始世界注册表、几何、运动包络、地图、宿主和模型不上传。

- `steps-*.csv` 每组 203 行。1–30 步稳定，31–66 步地表静止，67–114 步地表行走，115 步点击，116–147 步落地，148–203 步地下行走。`normal` 不含稳定与点击，`walk` 为两段行走。P50 为中位数，P95 使用最近秩。相邻对为 B1 对 A1、B2 对 A2。
- CSV 时间单位为微秒，`cpu` 为主线程用户和系统 CPU，`wall` 覆盖模拟入口或点击，`present` 为随后的表现更新 CPU。前缀 `sw` 包住实际刚体遍历，`swRun` 和 `swReady` 来自 Linux 主线程 schedstat。短子段的 CPU 时钟在该环境下存在约 4 ms 量化，单步可为 0 或高于同段墙钟。计时表中同时列出扫掠墙钟以及汇总 CPU。不同层的计时不可相加。
- `swHeap` 是遍历前后 `v8.getHeapStatistics().used_heap_size` 之差，单位 B。`heapClean` 是采样两端各留 100 微秒后无 PerformanceObserver GC 事件重叠。仅堆统计使用这个过滤。所有计时仍包含这些步。绑定小测使用 50 微秒边距。GC 与等待时间可重叠。
- `detail.csv` 为一次独立原版分项诊断。`fast` 是 S43 复用，`normal` 是常规检测，`flat` 指常规检测中起止相同，`allZero` 是速度模为零。`raw` 与 `made` 分别计非空原生向量转换和 JS 构造。`hit`、`span` 是区域格范围不变与重建，`skipped`、`ranges` 为整体包围盒外与进入，`vis` 和 `dist` 为格访问与冷格距离判断。`axMiss`、`ayMiss` 只计可严格提前确定的结果。内部调试字段 totalCells 在计数器重置时被清零，未用于统计。527 由独立捕获的数组长度和逐步访问数交叉核实。
- `micro.json` 记录三个临时向量试验。每个 ticks 三元组依次为墙钟微秒、堆差值字节和 GC 重叠标志。每组 48 遍。`partial.json` 的每个 times 项是对 172 个常规步全部有效范围做一次离线算术回放的微秒数。两项测试都没有运行完整游戏求解，不能用来换算帧率。
- `fault.mjs` 提取原版与候选中的 `beforeStep`，用真实 Rapier 刚体、碰撞体和射线，外围的车辆证明及恢复通知为构造的测试边界。迟到场景在可丢弃的夹具内同步更新几何与包围盒。无效输入和回退仅用于这一夹具。另由 `replay.mjs` 校验原距离循环中的嵌套访问和实时启用状态。

## 已有私有工作区时

使用[原生基线说明](../p0-mobile-fixed-20261230/REPLAY.zh-CN.md)中的 `UNIT`、`INPUTS` 和原 Node 24.24.0、Rapier 0.17.3、Vite 6.4.6、TypeScript 5.9.3。系统为 Linux，允许使用逻辑 CPU 8，具备线程调度计数。将 `HERE` 设为本目录绝对路径。本地只在新临时目录复验。无需安装依赖、操作浏览器或构建手机包。

```sh
set -eu
umask 077
out=$(mktemp -d)
mkdir "$out/check"
cp "$HERE"/*.py "$HERE"/*.mjs "$HERE"/*.cjs "$HERE"/readers.inc "$HERE"/partial.patch "$out/check/"
ln -s "$HERE/../p0-mobile-fixed-20261230" "$out/p0-mobile-fixed-20261230"
cd "$out/check"
root="$UNIT/coach"
python3 -B patchcheck.py "$root" > patchcheck.json
(cd "$root" && node "$out/check/type.cjs")
nice -n 10 taskset -c 8 python3 -B measure.py "$UNIT" "$INPUTS" "$out/detail" detail
nice -n 10 taskset -c 8 node micro.mjs "$root" > micro.json
node vector-check.mjs "$root" > vector-check.json
nice -n 10 taskset -c 8 python3 -B measure.py "$UNIT" "$INPUTS" "$out/replay" tape
nice -n 10 taskset -c 8 node replay.mjs "$root" "$out" > partial.json
node fault.mjs "$root" > fault.json
nice -n 10 taskset -c 8 python3 -B measure.py "$UNIT" "$INPUTS" "$out/A1" A
nice -n 10 taskset -c 8 python3 -B measure.py "$UNIT" "$INPUTS" "$out/B1" B
nice -n 10 taskset -c 8 python3 -B measure.py "$UNIT" "$INPUTS" "$out/B2" B
nice -n 10 taskset -c 8 python3 -B measure.py "$UNIT" "$INPUTS" "$out/A2" A
python3 -B review.py --extract "$out"
python3 -B review.py
```

`measure.py` 使用已校验的原运行器，始终从无地址复用的 A 路径开始。B 仅在宿主的 Vite 模块加载阶段叠加 `partial.py` 的单一差异，设置 `VITE_WS_PRIVATE_P0_SWEEP_PARTIAL=1`。没有修改安装目录。首次采集脚本的换行转义错误曾使宿主在解析时退出，已修正，未计入数据。向量试验用的 `option.py` 与 `readers.inc` 仅用于隔离绑定检查，游戏运行器不会加载。原始计时受主机干扰，复核历史统计用归档文件，新数据保持独立。

退出隔离进程即撤回。若曾在个人实验副本上应用 `partial.patch`，去掉开关即可禁用。需要删除差异时在副本根目录先运行 `git apply --reverse --check "$HERE/partial.patch"`，确认后运行 `git apply --reverse "$HERE/partial.patch"`。无需变更存档。
