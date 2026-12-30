# 核查与重现

## 只读核查

在本目录使用 Python 3.11 或更新版本执行 `python3 -B verify.py`。不需要游戏、账号、图形驱动或网络。它检查哈希表、窗口顺序、七格合计、计时标记、样本数量、内存对照、两条混入控制步骤的记录和分位数，重新计算后与 results.json 比较。旧原始日志与游戏均为私有输入，公开脚本可以核对导出的时间界限，无法脱离这些私有输入重建游戏。

## 私有短窗口

仅限有原始隔离环境的复验。保留原目录结构和旧记录。启动器校验源树、87 个文件钉点、57 个开关、101 个交付条目、70 个私有格键及既有差分。旧宿主包含绝对路径，其原始文件摘要固定，不支持用另一份同名源码代替。Linux、Node 24.24.0、V8 13.6.233.17、Three.js r180、Python、GCC、taskset、原环境的 Vite 及依赖需可用。脚本使用 1、2 两个逻辑 CPU，低优先级一次一个进程，无网络调用。

在复验终端设好以下路径。新目录不得与原始证据目录相同。

- `MOBILE` 为 Mirror K 的隔离 mobile 目录，`OLD` 为上轮 p0-mirror-write-20261230 检查目录，`PREV` 为 p0-mirror-tiles-20261230 检查目录。
- `RAW` 为上轮私有的原始记录目录。该目录包含核实过的 unit、原场景记录和既有镜头序列。
- `RUN` 和 `OUT` 为两个新的空白私有目录。前者用于本机记录，后者用于导出数字表。仅写新路径。

```sh
python3 -B history.py "$OLD" "$RAW" "$OUT"
python3 -B launch.py "$MOBILE" "$OLD" "$PREV" "$RAW" "$RUN"
python3 -B reduce.py "$RUN" "$OUT"
python3 -B jit.py "$MOBILE/coach" "$RUN" "$RUN/locate" "$OUT"
```

只执行旧的 `field` 地形入口，截断 70 格旧循环，绝不调用全场景回放。P、D 共四个新进程。每个进程在窗口之间做显式回收，单个窗口内的三个批次只允许自然 GC。每批创建一个新的 work 参数，A 沿用原格函数，B 继续使用 e7999c88 的工作区。第 7 批和第 114 行键序的对应由 history.py 在私有目录里逐键比较。第 6 和第 8 批为旧独立试验的前后批次，并不表示两个相邻真实回调。首批有启动和编译影响，普通计时与分段计时各自单列。短测数据不添加到旧样本。

jit.py 只让 Vite 转换源文件，之后把同样的异步函数声明交给 V8 静态编译，未调用该函数或运行世界。查找分配条件所读的 data 属性，核对指令、偏移和源位置。偏移仅适用于本次固定的运行时与转换结果，字节码和原地址不导出。

本次采样后发现 D1、D2 最后一格的分段计数器被控制步骤继续使用。原脚本后缀 SHA-256 为 `42bbca19e864b238f80d7d6e9a297fa1399e04163a64367d298ad992e1771101`。公开 window.mjs 在 measured 标记之后增加一行分离计数器，verify.py 删除该行后核对实测脚本摘要。另做过空计数器检查，未重新跑四个进程。reduce.py 识别两种后缀。原记录 168 条分段中仅两条标记 includesControls=1，其计数恰为 15 格、23,400 次抽样、45 次属性构造，保留原值。它们不参与第 54 格和第 7 批分段汇总。四个进程全部单格总计时在控制步骤开始前均已封存。verify.py 用于本轮冻结结果，新运行时序或 V8 事件不要求与本轮相同。

## 字段及限制

- tiles.csv 的 process、window 和 event 一起定位一格。window 和 event 从 1 计。j、group、回调行号从 0 计。first 等于 1 表示进程中该算法首次出现。cpu 是 CLOCK_THREAD_CPUTIME_ID 的微秒差，wall 为单格单调墙钟微秒差。user、system、minor、major、vol、invol 来自 RUSAGE_THREAD，包括边界处少量诊断工作。wait 与 slices 为 Linux 线程 schedstat 就绪等待微秒、执行时间片数变化，这个外层区间包含标记开销。startCPU 与 endCPU 是逻辑核号。
- refL、refR 为每格前后固定 60,000 步无符号整数循环的 CPU 微秒，逐次核对结果，refLWall、refRWall 为其墙钟微秒。它们位于单格计时外。groups.csv 的 cpu、wall 为七格求和，spanCPU、spanWall 还含每格之间的诊断。cpu1Ticks、cpu2Ticks 表示两核各自在批次前后的总时间刻度变化，Idle 为空闲，Steal 为虚拟 CPU 等待底层主机的计数，刻度为每秒 100 次。load1 为一分钟系统平均负载。不同核的刻度不可当作单线程延迟。
- segments.csv 的 height、rule、expand、write、attr、scratch 是线程 CPU 微秒。rule 包含 path、reserved、悬崖、距离、海拔和道路条件，保持短路和随机顺序。expand 覆盖通过筛选后的整株构造，包含 write。attr 仅围住 Float32BufferAttribute 构造，scratch 仅围住临时数组申请。Max 后缀表示一次调用的最大值。空时钟对见 manifest.json，没有用估算开销扣减原始值。
- markers.csv 只保留 V8 回收、编译启动及完成、栈上替换入口、反优化和失效事件。event=0 指窗口内格计时之外。after=1 的强制 GC 只用于闭合分配区间。pauseMs 为毫秒。编译可能与主线程并行，事件标记只给出输出顺序，不证明编译占用了这一格的主线程。未导出地址、完整函数列表和私有键。
- windows.csv 和 groups.csv 的内存以字节记录，windows 里 start、end、post 分别为开始、结束和强制回收后。每个窗口的采样峰值取起点、三个批末和终点的最大值。controls.json 数组按 RSS、heapUsed、external、arrayBuffers、heapTotal 排列。held 是七个输出和显式强引用均保留时的读数，dropped 只释放显式工作区引用，removed 再摘除并释放七个网格。弱引用直接指向工作区的 ArrayBuffer。显式回收和弱引用试验单独执行。
- history.json 的 V8 时间戳由上轮日志导出。以前一次显式 GC 结束为起点，以末次显式 GC 的结束时间减其暂停时长为窗口上界。每批墙钟互不重叠，因此第 7 批的最早开始不早于前七批墙钟总和，最晚结束不晚于上界减去后两批墙钟总和。为时间戳取整留 3 毫秒余量，同时用所有 mutator 区间与自然 GC 暂停之和交叉检查。原日志没有逐格 JIT、就绪等待或分配栈。
- manifest.json 保留本地原始文件摘要和序号对应字节数。不会上传私有宿主、完整源码、地形、缓存、坐标、原始运行时跟踪、网格、用户档或安装包。
