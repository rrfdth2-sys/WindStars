# 表现计时与复核

## 直接复算

在本目录使用 Python 3.11 或以上标准库，保留断言。无需游戏包。

~~~sh
sha256sum -c SHA256SUMS
python3 -B analyze.py --check
python3 -B prior.py ../p0-mobile-cpu-step-20261230 | cmp - prior.json
~~~

[分析程序](analyze.py) 核对事件顺序、时间加总、嵌套误差、固定步数、真实查询和地图状态、历史坐标、Web 键盘事件与四个 DOM 观察窗口。[历史提取器](prior.py) 只读 59831f7 的四个已固定 Git 对象，未运行历史 B。摘要不含私有资源和玩家资料。

- 原生 [frames.csv](frames.csv) 按真实回调逐行保存，`steps` 为累计求解数，`simQ` 与 `displayQ` 为当次模拟和表现查询，`planDelta` 与 `indexes` 为规划和完整索引更新增量。`previous` 为旧七项计时和，`afterStep` 从固定步结束至统计阶段，`all` 包含整段回调，`ui` 合并技能、铁路 UI、导航、动作界面。UI 统计包含绘制小地图，不等于属性写入时间。原生未计帧间 GPU 成本，`all` 不应外推成实机帧率。
- [segments.csv](segments.csv) 为各窗口 19 个互斥计时段。[detail.csv](detail.csv) 为 T2 和 W 的铁路 UI、场景、导航 HUD 子段，包含于上述大段。`b` 和 `z` 使用发布脚本当前局部变量名，分别调用 `Pf` 返回的 undergrowth 更新与 `Ir` 返回的 meadow 更新。所有 CPU、墙钟和 GC 重叠计时单位为微秒，原生用 Linux 同线程 `CLOCK_THREAD_CPUTIME_ID` 和 `performance.now()`，整程另用 `process.threadCpuUsage` 交叉检查。GC 只记录 Node PerformanceObserver 已报告的重叠墙钟。时钟调用、框架和测量开销保留，取整后子段相加可能相差几个微秒。主机绑核但未独占，进程初始和结束负载、RSS 峰值及计时摘要见 [runs.json](runs.json)，`maxRSS` 单位 KiB。
- W 在每个分段边界读封闭格查询计数，额外统计 DOM 适配层的 setter、属性和 class 切换。该轮计时不混入 T1 或 T2。其 [writes.csv](writes.csv) 中 `units` 表示字符串的 UTF-16 单元，空列计时表示未观察。原生控件只模拟所用 API，不模拟布局、样式重算、无障碍事件或真实 Android 存储。固定步内控件写入仅作为随同计数，未做优化。
- [web.ndjson](web.ndjson) 每行一个就绪后的真实回调，时间单位微秒。`ts` 为回调 RAF 时间戳，`delta` 为相邻开始时间差，`cuts` 是函数内单调墙钟分段，`other` 是子段。第一个回调没有前一条时间戳。`rendering` 从应用的渲染计量入口到结束，包括反射、场景提交、观察和后处理，无法从这个值分离 GPU 等待。`dom` 中各属性的二元数组为记录数和前后同值数，`children` 仅为子节点记录数。MutationObserver 只在第 11–14 条记录的铁路 UI 调用期间启用。同一元素同一属性多次写入时，从最终值倒序结合 oldValue 重建相邻值。W 和 Web 数量不可直接等同。
- `summary.json` 内分布依次为样本数、合计、普通中位数、最近秩 P95、最大值。原生统计剔除前 6 个预热窗口，T2 与 W 还保留了第 1 组的独立数据。原生累计数在首个计量回调前已有 65 次查询、4 次完整更新和 1 次规划。Web 就绪前已有求解，使用累计步号匹配，绝不按日志行号硬对齐。

## 具有原私有安装包时

复验需原 `WindStars-127K-Mirror-Perf-1.apk` 和空的私有输出目录。`APK` 为绝对路径。以下是可复现方法，本阶段已经执行一次短 Web，勿把私包、编译件和中间文件放入仓库。使用 Node 24.24.0、Linux C 编译器、原环境的 @napi-rs/canvas 0.1.100。`PW` 为现有 Playwright 1.66.0 模块绝对路径，`CHROME` 为隔离 Chromium 158.0.8127.0 可执行文件。CPU 8 与 0–6 的亲和配置是本云机记录。

~~~sh
set -eu
umask 077
HERE=$(pwd)
OUT=$(mktemp -d)
python3 -B prepare.py "$APK" "$OUT/original" > "$OUT/release.json"
cmp release.json "$OUT/release.json"
cc -O2 -fPIC -shared -o "$OUT/thread.node" thread.c
mkdir "$OUT/coarse" "$OUT/T1" "$OUT/T2" "$OUT/W" "$OUT/web"
cp env.mjs taps.mjs host.mjs measure.mjs "$OUT/coarse/"
(cd "$OUT/coarse" && git apply --no-index "$HERE/coarse.diff")
nice -n 8 taskset -c 8 node --v8-pool-size=1 "$OUT/coarse/host.mjs" "$OUT" "$OUT/T1" timing
nice -n 8 taskset -c 8 node --v8-pool-size=1 host.mjs "$OUT" "$OUT/T2" detail
nice -n 8 taskset -c 8 node --v8-pool-size=1 host.mjs "$OUT" "$OUT/W" writes
ret=0
flock -n -E 73 /tmp/windstars-render-serial.lock nice -n 12 ionice -c 3 taskset -c 0-6 timeout 154s node --v8-pool-size=1 web.mjs "$OUT/original" "$OUT/web" "$CHROME" "$PW" || ret=$?
printf '%d\n' "$ret" > "$OUT/web/outcome"
test "$ret" = 0 || exit "$ret"
mkdir "$OUT/report"
cp export.py analyze.py prior.json release.json "$OUT/report/"
python3 -B "$OUT/report/export.py" "$OUT"
python3 -B "$OUT/report/analyze.py" > "$OUT/report/summary.json"
~~~

`coarse.diff` 只还原第一轮的原生计时宿主，在临时副本上验证过逐字节恢复，不接触游戏。`prepare.py` 校验安装包及 101 个资源并只解压其内置 Web 文件。原生通过 Node 模块钩子在内存插入分段时钟、替换空 GPU 提交接口并提供只读状态观察。保留入口地址和存档门控，使用全新的内存存储和内容库，实际送入原生键盘处理函数。按原帧函数接受的 100 ms 间隔排入回调，手工调度仅用于原生测量。为对齐，记录每次实际求解六步。所有输入都留在独立临时环境。

Web 由 Playwright 路由在本地提供原资源，未匹配请求立即中止。只有主脚本和铁路入口脚本插入测量标记，应用原调度、画面和事件处理保留。空白资料、844 × 390、触控能力、可信键盘输入。使用非阻塞锁，73 表示未运行。浏览器帧时和异步键盘到达不可固定。`analyze.py` 对归档这次 21 条回调、事件位置及计数做严格断言，重测如有变动应保留新原始记录单独审查。

## 解释范围和回退

较早的宿主准备尝试遇到 Android 入口校验、DOM、二维画布、GPU 只读接口和空内容库支持不完整，未到达完整输入窗口，不列入 T1 / T2 / W。补齐宿主接口后使用全新进程。未放宽产品的地址、存档或地图检查。Web 一次完成，退出码 0，1 条 warning 仅留计数，没有记录文本，无法确定原因。所有数据仅用于对照已发布原版，无可启用的产品差异。停止运行相应工具即结束观察，不需要回退应用、地图或存档。
