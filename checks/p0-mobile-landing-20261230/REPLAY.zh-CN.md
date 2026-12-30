# 落地窗口复核

## 不需要私有输入

在本目录中运行以下命令。相邻目录必须保留 [850c5978 的基线样本](../p0-mobile-fixed-20261230/README.zh-CN.md)。

```sh
sha256sum -c SHA256SUMS
(cd ../p0-mobile-fixed-20261230 && sha256sum -c SHA256SUMS)
python3 -B review.py
```

脚本重新读取 852 步，逐行比对非计时工作量、与上次相同的入口轨迹计数、调用数、启用数、求解和接地状态。在各步时间区间内独立累计 GC 重叠，并复算 [各阶段汇总](stages.csv)、[分位与对应组差异](summary.json) 和 [关键事件](focus.json)。完整世界输入与逐步坐标相等性在提取时验证，对外仅保留合成路线摘要、计数和指定检查点。

| 组别 | 地表第 1–114 步 | 点击和落地第 115–213 步 | 主机与 GC 事件 |
|---|---|---|---|
| 原版 A1 | [CSV](entrance-A1.csv) | [CSV](travel-A1.csv) | [JSON](events-A1.json) |
| 候选 B1 | [CSV](entrance-B1.csv) | [CSV](travel-B1.csv) | [JSON](events-B1.json) |
| 候选 B2 | [CSV](entrance-B2.csv) | [CSV](travel-B2.csv) | [JSON](events-B2.json) |
| 原版 A2 | [CSV](entrance-A2.csv) | [CSV](travel-A2.csv) | [JSON](events-A2.json) |

- CSV 的耗时均以微秒为单位，未调用记 0。`wall` 为原模拟或点击整体墙钟，`cpu` 为 Node 主线程用户与系统 CPU。`oncpu`、`ready`、`slices` 来自 Linux 主线程 schedstat 的实际运行、排队和时间片计数。采样边界相差微秒，短区间有约 4 ms 的内核计时量化，局部 CPU 可为零或超过相应墙钟。进程级 `vol` 和 `invol` 还包括辅助线程切换。
- 模块名本身为线程 CPU，带 `Wall` 后缀为墙钟，带 `N` 后缀为调用次数。`yard` 与 `services` 为铁路入口中车场和线路分支，`sweep` 计时刚体遍历，`closeGuard` 包含名单核实、预判、必要时的 `planWall`，`protect`、`retire` 为保护和退出检查。`guardWall`、`maskWall` 为上轮物理包装层时间差值，不可与各自的子项相加。
- `center` 为地形流送中心变更次数，`shape6`、`shape7`、`shape10` 分别为当前 Rapier 的三角网格、高度场、圆柱。地形 `stream` 含准备、碰撞增删及同步。`qrequestN` 是索引请求数，`indexN` 是实际完整更新次数，与封闭格计数器 `full` 逐步核对。`changes` 和 `activated` 分属封闭格与求解区域两套机制。
- `heap`、`rss`、`external` 为每次点击及后续每步开始时的字节数，入口段未采样，零为占位。`presentWall` 是表现更新，未执行 GPU 绘制。连续区间 `endToEndMs` 从选中列表项点击前开始，含表现与仪器观察，止于第 32 个落地步的最后一次表现更新之前。列表打开和选层已完成。
- 事件 JSON 中 `table` 依次为求解序号、开始和结束的进程相对微秒。`gc` 中时间来自 Node PerformanceObserver，`epochs` 是与各计时层重叠的步号、模块、GC 起点及重叠微秒。同一事件可出现在多个嵌套层。主机计数取 `/proc/stat` 中 CPU 8 的前八列，以相邻采样差值算 steal 占比。未人为触发 GC、清缓存、注入位置或暂停游戏线程。
- `summary.json` 的分位数组为中位数、最近秩 P95、最大值。按相邻运行配对 A1 与 B1、A2 与 B2。`normal` 为第 31 步起的 180 个非点击步。`landingOnly` 为三次点击后的 96 步。`allTravel` 为包含三次点击的 99 步。

## 从已有授权工作区复验

沿用[原生夹具的依赖与目录定义](../p0-mobile-fixed-20261230/REPLAY.zh-CN.md)，保留原两目录的相邻关系。需要 Linux、逻辑 CPU 8、可读的线程调度计数、Node 24.24.0 和原有依赖。设置 `HERE` 为本目录绝对路径，`UNIT` 和 `INPUTS` 与上轮相同，`OLD_A1` 指向上轮私有原版 A1 输出目录，提取时核对其注册表及覆盖文件 SHA-256。使用新建的私有临时目录保存本次输出，避免改动已归档结果。

```sh
set -eu
umask 077
out=$(mktemp -d)
mkdir "$out/probe"
cp "$HERE"/landing.py "$HERE"/landing.mjs "$HERE"/review.py "$out/probe/"
ln -s "$HERE/../p0-mobile-fixed-20261230" "$out/p0-mobile-fixed-20261230"
cd "$out/probe"
nice -n 10 taskset -c 8 python3 -B landing.py "$UNIT" "$INPUTS" "$out/A1" A
nice -n 10 taskset -c 8 python3 -B landing.py "$UNIT" "$INPUTS" "$out/B1" B
nice -n 10 taskset -c 8 python3 -B landing.py "$UNIT" "$INPUTS" "$out/B2" B
nice -n 10 taskset -c 8 python3 -B landing.py "$UNIT" "$INPUTS" "$out/A2" A
python3 -B review.py --extract "$out" "$OLD_A1"
python3 -B review.py
```

`landing.py` 先校验上次运行器、差异生成器与计时器、两处额外计时插入点的摘要。原运行器仍校验游戏源树、Web 清单、Rapier 与输入。仅在隔离宿主内的 Vite 模块上包裹调用，使用同一套观察器。未写入原模块。使用 `review.py --extract` 只在新建的证据目录生成脱敏样本。私有原始对象、模块和菜单宿主不得上传。此次不需要运行浏览器、创建任何交付包或更改原配置。停止隔离宿主即可撤回。
