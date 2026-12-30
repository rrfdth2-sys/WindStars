# 查询顺序、边界和复算

## 只用公开文件复算

在本目录执行 `python3 -B verify.py`。脚本使用标准库，先核对逐格计数、分组、步数、双挡架、查询、时间段、几何和资源摘要，再从 CSV 重新生成内存中的 [metrics.csv](metrics.csv) 与 [decision.json](decision.json)，逐字核对并检查文件清单。不启动游戏或浏览器。原始坐标、窗口键、私有宿主日志、源树、二进制和模型均未提交。

- [census.json](census.json) 的 rows 是匿名格编号表，cohorts 通过有序编号引用。可省高程为预留区、崖面与两个排除圆的首拒计数之和。可省路径在此基础上增加低于 0.58 的计数。后面因道路距离失败的样本仍需完整路径查询和一次原随机抽样。
- [world.csv](world.csv) 按宿主回调序号记录。0 是起步，1 是出生附近第一次越格，15 是开地图前最后一次世界回调，16、17 分别是洞窟到达和下一次回调。暂停地图有九次无模拟回调，确认另计。每组到达只取两个回调。模拟起止计量器、实际模拟、其余调用、林下和草地为相邻互斥区间。outside 为 simBegin、simEnd、rest、eco 和 grass 相加。outer 已含这些工作，还有步进和计量器等。线程钟和墙钟分开。Ns 按微秒读值乘 1,000 取整，仅为存储单位。
- [camera.csv](camera.csv) 按旧记录序号排列。先把同一套窗口函数的输入移回出生位置，然后仅取窗口实际改变的记录。没有更改世界角色位置或发起第二次传送。两个植被函数按原顺序相邻计时。49 和 132 号是仅林下窗口改变。相机位置、姿态和投影来自原记录，绘制范围与主视锥摘要直接对照原几何检查。没有把这些独立更新当成完整游戏帧。
- [memory.csv](memory.csv) 的 mem0 和 mem1 在每次外层计时前后读取。单位字节，maxRSS 用 Linux 的进程历史峰值换算。采样堆可能错过回调内部瞬间峰值，arrayBuffers 已包含在 external 内。没有强制回收。[timers.csv](timers.csv) 是到达测量后每进程 257 次完整空时钟序列。墙钟 P95 依次为 6.700、6.730、4.717 微秒。所有读数保留，没有扣除探针。仅时钟对照无法消除调度、编译、监测代码或垃圾回收扰动。

## 为什么能保持草地不变

只对已固定的 437291b 地形作结论。[evidence.json](evidence.json) 记录原树和关键文件校验值。以下是原版调用关系与保持条件。

1. 每格原随机数发生器由格坐标初始化。每次迭代首先消耗两个随机值确定平面位置。候选将是否延迟求值设为每格常量。只有隔离开关为 1 且该格没有动态遮罩时才走新路径。原保留区、崖面、两个圆的判断和短路顺序不变。
2. `src/land.ts` 的 `height` 在该版本沿已安装的竖井标高表、换乘场地标高表、平台整地和原地形采样读取。表在场景启动期写入，查询期只做查找和计算。地形经 `raised`、`earthwork`、`sculptBed`、峡谷采样和既有基线公式，不取草格随机数。`path` 是固定距离公式与峡谷干路表的读取。没有插值替代或更换公式。此结论不覆盖任意其他地形注入函数。
3. `src/cartography/valley-pass.ts` 的 `cliff` 可能写入惰性坡度表。两条路径都在同样的 `reserved` 结果后调用它，调用次数和参数顺序相同。被延迟的两个读取不访问这张坡度表。末尾道路随机判定仍只对原先通过高度的候选执行。接受时保留全部后续随机调用、整株遮罩根回调、花草顶点、材质、风摆和 Three.js 拷贝。
4. 开关关闭或遮罩命中时原有高程、路径、预留区、崖面、两圆与高度的次序恢复。独立守门逐个对照原随机字、坐标、仍需读取的高程和路径值、短路事件序列和三份 Float32 属性。合成的一位几何差异被拒绝。全格排除、动态遮罩重建、叠加与释放、抛错回滚以及画质 2→0→1→2 均另行检查。计时宿主只在每次建格写入一次格键及分支标记，不使用逐候选探针。
5. 格数与窗口更新函数不变。原版和候选每格完整生成 1,560 个候选。无遮挡时，被提前拒绝的位置原本也不会执行道路随机判定或生成顶点。其余位置原值与判定相同，因而每轮结束时随机状态相同。归纳到整格，保留原有遮罩刷新、完整属性、绘制范围和释放行为。现场对照覆盖了实际机位和边界样本，没有全图穷举。

## 授权环境中的短测来源

此前的 [98efdce 原宿主](../p0-mirror-arrival-cpu-20261230/REPLAY.zh-CN.md) 提供原版 fixture、check/short.ts、已存的 wide 和 check 原始两帧。这里只读这些记录，无需重新生成。旧的 [90ccaa8 相机和离屏检查](https://github.com/rrfdth2-sys/WindStars/tree/90ccaa86d1f27ed7077ed4dc2593fc093ed9dd92/checks/p0-mirror-tiles-20261230) 提供只读 `inspect` 段、离屏脚本与基准摘要。旧的 [e7999c8 类型检查](https://github.com/rrfdth2-sys/WindStars/blob/e7999c886a87a3f28a755b05dec79f1fb83e5a70/checks/p0-mirror-write-20261230/types.mjs) 只替换待验文件校验值。四个相关依赖已与对应提交逐字核对。没有应用任何旧差分，旧索引只读格键。

以下是已执行的顺序，供以后独立获准复验。需要同版 Node、TypeScript、Linux 线程钟、工程依赖和单线程 llvmpipe。MOBILE 为原版私有工作区，CPU 为上轮原生测量私有目录，OLD 为旧轨迹原版私有目录，TILES、TYPES 分别是前述两个旧检查目录，HERE 为本目录，WORK 为新建的私有临时目录，均用绝对路径。以下命令不会签发或打包。

```sh
set -eu
umask 077
ROOT="$MOBILE/coach"
python3 -B "$HERE/scope.py" "$MOBILE" "$CPU/fixture" "$CPU" "$OLD" "$WORK/census"
cd "$ROOT"
run_grass_check() {
  out=$1
  shift
  limit=125s
  if [ "$out" = "$WORK/census" ]; then limit=100s; fi
  nice -n 12 ionice -c3 taskset -c 1,2 env HOME="$out" GOMAXPROCS=1 UV_THREADPOOL_SIZE=1 RAYON_NUM_THREADS=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 NODE_ENV=production timeout --kill-after=8s "$limit" node --v8-pool-size=1 "$@"
}
run_grass_check "$WORK/census" "$WORK/census/count.mjs" "$WORK/census"
python3 -B "$HERE/patch.py" "$ROOT" "$WORK" "$CPU/fixture" "$TYPES"
run_grass_check "$WORK/guard" "$WORK/guard/types.mjs" "$ROOT" "$WORK/guard" >"$WORK/guard/types.json"
run_grass_check "$WORK/guard" "$WORK/guard/guard.mjs" "$WORK/guard"
nice -n 12 ionice -c3 taskset -c 1,2 python3 -B "$HERE/render.py" "$ROOT" "$WORK" "$OLD" "$TILES"
python3 -B "$HERE/assemble.py" "$ROOT" "$WORK" "$CPU" "$TILES"
bash "$HERE/run.sh" "$ROOT" "$WORK"
python3 -B "$HERE/reduce.py" "$ROOT" "$WORK" "$WORK/reduced"
```

[run.sh](run.sh) 每个计时目录只能运行一次。每次正常地图确认使用原实际时钟，调度和步数未锁定，不应重试以选出相同的数字。公开核验器针对本次样本，包括 5 / 6 / 5 步差异和样本顺序。新的独立实验须保留自己的原始数据和差异。离屏比较限于草地单层，复用原机位、动作时间、玩家位置、日照与风设置。完整叠层、遮挡、移动端和硬件性能不在本次核验中。
