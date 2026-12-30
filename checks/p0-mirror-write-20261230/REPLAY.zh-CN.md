# 复核与边界

## 只用本目录

运行 `python3 -B verify.py` 可在没有私包和网络的环境下核验文件摘要、九次原输入记录、三组同条件 A/B/A 的分位数、内存采样、单位测试各格耗时、GC 日志摘录、反例与判定。检查脚本核对已保存的几何和画面摘要。重新生成这些数据需要经核验的私有原工程。

[最终判定](decision.json) 汇合两部分证据。`outcome.json` 中的 `routeOnly` 只表达实际输入回放的尾部检查。独立七格测量出现明显退化，因此整项保持 `HOLD_OFF`。不拼接预读试验或先前网格缓存。

## 私有重现输入

- `MOBILE` 指原全图传送诊断版的工作目录，已有 `coach`、`menu`、`web1`。版本见 [b1a71eb](https://github.com/rrfdth2-sys/WindStars/commit/b1a71eb3829d8d108a887ed167ce4623c5388de8)。
- `INPUTS` 指原编译地形和物种输入。`PRIOR` 指 [90ccaa86 记录目录](../p0-mirror-tiles-20261230)。`BASE` 是该次全新原版 A 的私有工作目录。只取原输入、帧和相机记录、原对照像素数据及 70 格键名，不读取任何预读数据包。
- `HERE` 指当前目录。`OUT` 是另建的空私有工作区，所有路径均为绝对路径。CPU 计时采用 Linux `CLOCK_THREAD_CPUTIME_ID`，依赖前一目录已核对的 `thread.c`、本地 gcc、Node 24.24.0、原有项目依赖和可用的 Linux 1、2 号逻辑核。离屏复绘用 Mesa llvmpipe。无浏览器或联网步骤。

```sh
set -eu
umask 077
mkdir -p "$OUT/report"
python3 -B "$HERE/prepare.py" "$MOBILE" "$INPUTS" "$PRIOR" "$BASE" "$OUT/guard" guard
cp "$OUT/guard/guard.json" "$OUT/report/guard.json"
python3 -B "$HERE/serial.py" "$MOBILE" "$INPUTS" "$PRIOR" "$BASE" "$OUT"
node --v8-pool-size=1 "$HERE/types.mjs" "$MOBILE/coach" "$OUT/r1B" > "$OUT/report/types.json"
python3 -B "$HERE/provenance.py" "$MOBILE" "$PRIOR" "$OUT" > "$OUT/report/provenance.json"
nice -n 18 taskset -c 1 python3 -B "$HERE/render.py" "$MOBILE/coach" "$PRIOR" "$BASE" "$OUT" "$OUT/visual"
cp "$OUT/visual/pixels.json" "$OUT/report/pixels.json"
python3 -B "$HERE/collect.py" "$OUT" "$BASE" "$OUT/report"
```

原版启动脚本仅以 `--verify` 核对 101 项。准备程序通过 SHA-256 核对原 861 文件、57 开关、编译地形、宿主、原输入及相机。B 在新目录单独应用 `candidate.patch`，核对重复应用失败、逆向恢复与重新应用结果。A/C 不放置候选源码。计时由 Vite 仅对内存中的两个植被模块插入函数边界标记。`guard` 才对随机数和查询逐次插桩。编译器检查在虚拟覆盖层中运行，不在原工程写入文件。

`serial.py` 始终串行，已有已通过的结果只校验。正式回放前，第一次启动检查在比较毫米级相机偏移时遇到 JS 的负零与 JSON 零差异，检查当场中止。已对这一项使用相同 JSON 表示再从头开始三组完整回放。单独的全精度相机数组散列、状态和图形散列没有放宽。九次均完整计入。额外复验让满容量和全空两组确实共用同一写入区，并验证一个颜色位异常会被发现，不增加用于性能统计的轮次。

## 计时和内存

- `route-1.csv` 至 `route-3.csv` 各有 546 行。`r1A` 与 `r1C` 是第一组两侧原版，`r1B` 是中间候选，其余同理。`i` 从零计。`px` 是触屏累计横向偏移，`stick` 为摇杆输入。先回摆，再步行、缓慢转镜和折返。前 18 个回调每次模拟 6 步，其余每次 3 步。每步 1/60 秒。以 UI 替身向原事件函数送同序输入，保留真实碰撞、跟随相机、角色与物理推进，未写入角色位置。
- `gNew`、`gDrop`、`uNew` 是草地新增、草地释放和林下新增格数。`direct`、`masked`、`alloc` 是直接写入格数、遮罩相交格数和新工作区数。`gBytes` 为新建属性的 CPU 端字节数。
- `sim`、`follow`、`eco`、`grass`、`host`、`build`、`copy`、`attach`、`release` 为线程 CPU 微秒。分别记录模拟、跟随和角色等宿主更新、林下、草地、宿主总段、生成循环、几何封装、挂接、释放。`hostWall`、`tileWall` 分别为整个宿主段与两层植被的墙钟微秒。每帧的摘要、验证和计数汇总在计时后执行。计时窗口不含完整渲染或音频。
- `tiles.csv` 中 `warmA`、`warmB` 只预热，未计入正式分位数。其余九次各测 70 个格，同一顺序每七格一批，共 630 格。`groupCPU` 和 `wall` 是批耗时，`tile0` 至 `tile6` 是单格线程 CPU 耗时，均为微秒。组内保留七个网格至计时完成，随后做几何摘要并释放。批时间还包含组内循环和计时器调用。单格试验不运行整套物理。
- `rss`、`heap`、`external`、`arrays` 为字节。宿主每回调结束采一次，单格试验每七格生成后采一次。进程高水位与采样峰值单列。V8 的外部内存、ArrayBuffer 与 RSS 不独立。
- `gc.csv` 由同一个 70 格试验进程的 `--trace-gc-nvp` 日志按标志提取。开始前显式 GC。结束后再显式 GC，使最后一个区间的 `allocated` 进入累加，末次强制暂停从自然 GC 暂停和次数中排除。统计还包含宿主记录和几何验证。没有把 GC 总暂停等同于任意一格的实际暂停。
- `render.py` 复用候选的相机、原版行人位置与时间条件，从已核对的地形重新生成所有活动格。12 个机位共提交 34 份不同几何数据，交给前一目录的独立软件渲染器。固定日照 1 和阵风 0，4× 多重采样显式解析。只包含真实草地着色器和绘制范围，不含场景遮挡、天空、后处理或硬件 GPU。

公开记录只包含差分、方法、耗时、计数及校验值。不要上传私有目录、坐标键、完整宿主、地形、图形缓冲、存档或安装包。新测量可能产生不同耗时或最慢格，输出应保留在新的私有目录，避免覆盖本次冻结记录。
