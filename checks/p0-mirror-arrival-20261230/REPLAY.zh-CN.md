# 复算、字段与私有复验

## 直接复算

在本目录运行 `python3 -B verify.py`。只读核对公开文件摘要、隔离判定、逐行计时、前后步数与首次站立判据。公开表只含脱敏数值。原始 JSON、用户位置、存档、私包、签名材料、完整源码均不在此目录。

持有授权原始报告时，在本目录运行下列命令。第二个参数可省略，默认为同分支相邻目录中的原版读取器。脚本先核对原读取器摘要，最多读 2 MiB，只在本机输出数值与受限标签。

```sh
python3 -B arrival.py "$REPORT" ../p0-mirror-webview-20261230/pairs.py
```

旧 v2 报告仍可直接交给 [pairs.py](../p0-mirror-webview-20261230/pairs.py)。它按原规则检查帧和统计，固定文字 `arrivalBeforeConfirm=not recorded` 并不读取扩展字段。判断到达记录应使用上面的命令。解析器不会将未闭合的报告、伪造的站立区间或未采到的首帧当成有效结论。

## 钟点与事件

- 外层沿用 `windstars.full-world-perf.v2`、原 build、原 10 秒窗口、帧结构和统计。新模式额外有 `mode=arrival` 和 `arrival.schema=windstars.arrival.v1`。普通模式不含这两项。页内时间单位为毫秒，相对于页面时间原点，不使用系统日期。
- `armedAt` 来自用户主动准备。只在此时读一次已有 `__p0Frames55`，取末尾至多四行作为 `priorWorld`。旧历史可能止于开图之前，缺失就留空。其时间和序号沿用旧追踪器，不推测它和确认之间的精确距离。地图暂停期间另存最多六对 `paused[].rafAt/observedAt`，只观察原有的重置回调，不让地图恢复模拟。
- `origin/view` 保存准备时的区域、图层、坐标、档位、自适应、像素比、实际 scale 和画布大小。`anchorRaf` 是确认前主循环已有的时间基准，通常等于最后一个地图回调时间戳。若尚未发生地图回调，基准仍可来自上一世界回调。不要把它当成点击时间。
- `confirm.start/end/ms` 覆盖原目的地确认函数的同步调用，包含原拒绝或原选点、传送、关图与提示，不含用户在地图上的等待。处理前后读取原封闭单元累积计数，差分见 `ownerDelta/queryDelta`。处理期间复用原有计时包装，独立保留 `steps/rapier/solver/solverCalls/queryStep/queryStepCalls/queryOther/queryOtherCalls`。求解与步内查询嵌在 World.step 内，不可重复相加。拒绝后保留原提示的限长副本，异常仍向外抛出。
- 成功处理后从 `confirm.end` 起算 10 秒，沿用原 2,400 行上限。原始 `frames[i].raf` 是进入这一回调时已过去的调度间隔。`rafAt` 为调度时间戳，`enteredAt` 为计量器入口的单调钟，`frameAt/renderAt` 为原工作和渲染提交计时起点，`frameAt+frame` 为计量工作终点。`firstRAF` 单独保留首个实际采到的回调。缺少正的前序间隔时，工作保存在 `unpaired`，其 `raf` 和首回调索引为 null，不填 0 或虚构时间，不纳入 v2 分位数。累计四次此类缺口或此时超时即中断。
- 每行保留原步数、求解器、查询、提交、绘制、三角形、碰撞、镜头等字段，另记坐标与站立布尔值。区域、图层、画质、自适应、scale、像素比或分辨率变化记在 `changes`，从对应行生效，达到 64 次明确中断。首次达到站立判据时保留 `settled.from/through/fromAt/observedAt`，不提前停采。
- 站立判据由此次诊断选定。目标层内角色在地面，未处于空中、飞行、游泳、滑翔、攀爬或轨道占用状态，水平速率不超过 0.1 米每秒。连续观测的首尾工作终点至少间隔 250 毫秒，其中至少三个回调实际有步进。零步但站立的回调不增加步进计数。条件失效就重新计数。它只描述角色，无法证明所有资源加载完毕、帧率平稳或某帧已上屏。
- `status` 沿用 complete、cancelled 和 interrupted。具体原因见 `arrival.reason`，已完成但没有观测到站立区间时标为 `settling-not-observed`。确认的 `outcome` 与全趟结果独立。比如同步调用已接受，但坐标层不符会标为 `wrong-layer`，不会再次移动角色。
- [arrival.csv](arrival.csv) 为最终完整一趟，行号从零开始。时间列为取整微秒，stamp、entered、start 和 renderAt 相对确认开始。第 0 行 previousFrameUs 留空。outerFixed 为外层实际模拟函数调用数，step0 与 step1 为原封闭单元计数器前后读数。outerWallUs 与 outerThreadUs 包围同一次宿主回调，dtUs 为原本钳位后的模拟输入。此宿主的 draw 和 tri 为 0。查询计数、查询流水线刷新与求解次数口径不同。
- 原生测试沿用高画质固定档、同版地图和原固定步。使用单调钟驱动，世界回调的测试发起间隔至少约 48 毫秒，地图暂停回调约 17 毫秒，不补造设备显示时钟。宿主时序、DOM 替身和空绘制决定了数据仅供检查事件覆盖。原生入口复验没有测手机帧率。

## 复验依赖

以下命令只适用于拥有同次交付授权私有材料的隔离云端目录。使用 Node 24、工程原依赖、Python 3、Git、gcc、Java 与原 Android 验包工具。所有变量为绝对路径。HERE 指本目录，CHECKS 指它的父目录。MOBILE 是含 coach、menu、web1、android 与 verify-download 的原工作区，INPUTS 为同版地形与物种输入，TOOLS 为验包工具目录。OUT 是不存在的私有临时目录。只用 [既有宿主的 A 路径](../p0-mirror-meter-20261230/prepare.py)，不应用任何历史候选。

```sh
set -eu
umask 077
ANDROID="$CHECKS/k-mirror-perf-android-20261230"
OLD="$CHECKS/p0-mirror-webview-20261230"
HOST="$CHECKS/p0-mirror-meter-20261230"
mkdir "$OUT" "$OUT/start" "$OUT/end" "$OUT/web"
python3 -B "$OLD/audit.py" "$MOBILE" "$ANDROID" "$TOOLS" "$OUT/start"
python3 -B "$HERE/overlay.py" "$MOBILE/coach" "$OUT/v3" >"$OUT/v3-overlay.json"
node "$HERE/types.mjs" "$MOBILE/coach" "$OUT/v3" >"$OUT/v3-types.json"
node "$HERE/logic.mjs" "$MOBILE" "$OLD" "$OUT/v3" "$OUT/fixture4"
d="$OUT/host2"
python3 -B "$HERE/native.py" "$MOBILE" "$INPUTS" "$ANDROID" "$HOST" "$OLD" "$OUT/v3" "$d"
(
  cd "$MOBILE/coach"
  nice -n 12 ionice -c3 taskset -c 1,2 env HOME="$d" GOMAXPROCS=1 UV_THREADPOOL_SIZE=1 RAYON_NUM_THREADS=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 NODE_ENV=production node --v8-pool-size=1 "$d/arrival.mjs" "$d"
)
python3 -B "$OLD/audit.py" "$MOBILE" "$ANDROID" "$TOOLS" "$OUT/end"
cmp "$OUT/start/delivery.json" "$OUT/end/delivery.json"
python3 -B "$HERE/arrival.py" "$d/complete.json" "$OLD/pairs.py"
```

[web.mjs](web.mjs) 的 `--check` 只在内存验证已签入口脚本的九处适配与可逆性，使用固定摘要的云端 Chromium 文件做输入检查。它不启动浏览器。此次唯一非阻塞锁请求在启动进程前返回 73，保留原始退出码，未运行 Web。没有手机或用户档参与。

```sh
node "$HERE/web.mjs" "$MOBILE" "$BIN" "$OUT/web" "$OUT/v3" --check >"$OUT/web/preflight.log"
```

[reduce.py](reduce.py) 使用原始私有档案中的 `web/exit`、`web/test.log` 与 `web/preflight.log` 核对本轮锁忙结果。它只对实际具备这些证据的本次条件归档，不要为其他复验伪造退出码。用 `python3 -B "$HERE/reduce.py" "$OUT" "$MOBILE" "$OLD" "$OUT/numeric"` 写入新目录。真实时钟与报告散列会随运行变化，不能要求另一轮毫秒数相同。复验目录始终留在本地。回退直接弃用两文件副本即可，原树从未打补丁。
