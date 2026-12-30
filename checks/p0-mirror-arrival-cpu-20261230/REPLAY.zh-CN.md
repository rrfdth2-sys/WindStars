# 复算和测量边界

## 公开复算

在本目录运行 `python3 -B verify.py`。只使用 Python 标准库，核对公开摘要、逐帧计数、状态标签、相邻段加总、时钟校准和最终判定。不启动游戏或浏览器。

- [segments.csv](segments.csv) 每行是一对相邻读数之间的差。wide 每个回调有 37 个互斥区间，check 有 10 个，均按原主循环顺序列出。mainLines 是交付版 `src/main.ts` 的对应行号。host 表示原 CPU 宿主已有的时钟读数，不是额外游戏调用。第二轮将模拟结束到 school.draw 返回的连续调用合并。
- [frames.csv](frames.csv) 每个进程 18 行。第 0 至 11 行为正常起步和落稳，第 12 至 15 行保留普通按钮录制的原始流程，开图后原记录按旧行为中断。9 个暂停回调不推进模拟，确认独立发生一次步进。第 16、17 行是落地首行和下一行。step0 和 step1 为回调前后的原封闭单元计数器，fixed 是原模拟函数调用数，solves 是实际步数差。actorTag 是角色位置摘要，simClockTag 是模拟时间摘要。没有公开坐标。
- [clock.csv](clock.csv) 每个进程在最后一次采样之后执行 257 次不含引擎调用的等长时戳序列。按最近秩取 P50、P95 和最大值。校准含外层包围读数，保留全部样本，不能据此直接修正任一函数。两轮读数次序相反，线程时钟和墙钟也并非同时读取，微小区间出现线程时间略大于墙钟的情况应保留。
- [evidence.json](evidence.json) 保留交付版本、源码摘要、回调逐字节还原校验、确认前后步数、相机差值、推导的窗口变化和计时摘要。Ns 是将微秒读数乘 1,000 后取整的存储单位，不承诺纳秒精度。Us 为微秒。确认段的 wall、thread 为微秒。

### 分母与旧表的关系

将原 `meter.begin` 调用结束至 `meter.renderBegin` 调用之前的相邻时间段相加，扣除 simulation 这一段，得到 outsideSimNs。它包含两个模拟计时器自身的调用。草地及林下植被均为其子集，不能重复累加。扣除两函数就是 otherNs。线程时间采用相同边界单独计算。

旧表在计量器内部取样。原版没有「记录此趟」，开图会重置原有计量器，确认后第一个回调没有可直接读取的原诊断行。本次只在外层计时。原诊断历史在两个到达回调中按预期只增加 1 行。保留的完整步数来自独立外层读数。

若严格只取 simEnd 返回后到 renderBegin 之前，首回调两轮分别为 1,141.971 和 1,018.115 毫秒。若将 begin 和 renderBegin 调用本身一并计入非模拟区间，上限口径为 1,142.007 和 1,018.131 毫秒。两种选择均不改变主要函数的排序。这里只说明相邻计量边界的影响，不能视为原 1,109.910 毫秒的误差范围。

### 原版宿主范围

使用[原版 A 宿主](../p0-mirror-meter-20261230/prepare.py)及其原地图按钮、机位跟随、世界对象、天气、植被与原固定步流程。完整实例化 WorldCore 和 Rapier。DOM、画布、音频、HUD、部分天气表现和实际绘制按上一阶段的 CPU 适配方式处理。原宿主省略了主循环 1292–1295、1297–1305 行的部分界面处理和 1333–1464 行的星标、环境、声音及界面等工作，1465 行提交计时器与 1479 行结束计时器之间没有实际绘制。这些部分也不在上次 CPU 表的分母里。没有 Android 设备或 GPU 计时。本次保留该宿主的原固定步长及 100 毫秒输入上限。世界回调用单调钟触发，沿用约 48 毫秒的最短发起间隔。地图暂停回调沿用约 17 毫秒。没有捏造时间戳或强制每帧六步。

[prepare.py](prepare.py) 先核对原驱动、绑定、原计量器和源文件散列，再按已锁定的语句边界插入 [时间戳](clocks.ts.in)。剥离这些读数后必须逐字节还原宿主 render 函数。地图入口保留原选层、地标查询、传送拒绝和落点函数，测试只点一次确认。短脚本[short.ts.in](short.ts.in) 在外层计量停止后读取相机和角色等标量，额外读数耗时见 snapshotNs，不放入函数区间。原所有者查询、屏障及时钟读数也保留。没有修改 `src/nature.ts`、`src/eco.ts`、地图或游戏文件。

植被差集由每次回调结束时的相机 X、Z 对 10 或 16 米向下取整，分别展开半径 3、2 的正方形，再对上一帧求差。首次启动以空集为前态。这是依据原函数顺序与状态所做的窗口推导。两函数之间没有相机更新，两个窗口后面在该宿主中只剩计量器调用。没有额外拦截单格生成、遮罩或缓冲区。动态刷新、额外崖草逻辑和同一函数内部各阶段未被独立计时。

## 授权私有环境的复验方法

只用于以后获准的独立复验。已有的两次测量已完成。下列步骤不需要也不会启动上一阶段的长回放。需要同版 Node 24、TypeScript、工程依赖、Linux 线程钟、gcc、Git 和 Python 3。HERE 指本目录，CHECKS 指其父目录，MOBILE 指包含原 coach、menu、web1 的私有交付工作区，INPUTS 指原地形及物种输入，WORK 指全新私有临时目录。均使用绝对路径。

```sh
set -eu
umask 077
mkdir "$WORK"
HOST="$CHECKS/p0-mirror-meter-20261230"
PRIOR="$CHECKS/p0-mirror-arrival-20261230"
BOUNDS="$CHECKS/p0-mirror-arrival-entry-20261230"
python3 -B "$HOST/prepare.py" "$MOBILE" "$INPUTS" "$CHECKS/k-mirror-perf-android-20261230" "$HOST" "$CHECKS/p0-mirror-webview-20261230" "$WORK/fixture" A
python3 -B "$HERE/prepare.py" "$WORK/fixture" "$MOBILE/coach" "$WORK/wide" detail
python3 -B "$HERE/prepare.py" "$WORK/fixture" "$MOBILE/coach" "$WORK/check" check
MOBILE="$MOBILE" WORK="$WORK" LAYOUT=wide bash "$HERE/run.sh"
MOBILE="$MOBILE" WORK="$WORK" LAYOUT=check bash "$HERE/run.sh"
python3 -B "$HERE/reduce.py" "$WORK" "$MOBILE/coach" "$PRIOR" "$BOUNDS" "$WORK/reduced"
```

[run.sh](run.sh) 要求每个目录只运行一次。原始数据留在本地。[reduce.py](reduce.py) 对照本次实际样本的步数、查询、原树哈希及两帧特征。真实调度下如条件不同，应保留差异，不能为凑出相同计数重复运行或替换原证据。
