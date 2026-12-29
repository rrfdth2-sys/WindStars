# 实包连续行程 · 复核

## 原始记录

本目录使用 Linux、Python 3.11、Node.js 24.24.0 和 Git。仅验留档时不需要下载游戏和存档。在本目录执行以下命令。首次启动单独保留，没有行程分块。若有多次记录，后者由前者原始数据继续追加，每次都从第一条开始核对。

```sh
set -eu
sha256sum --quiet -c SHA256SUMS
for receipt in record-*.json
do
    test -f "$receipt" || continue
    phase=${receipt#record-}
    phase=${phase%.json}
    python3 -B audit.py "$phase" | cmp - "summary-$phase.json"
done
```

按三位序号分别解压并连接 `events-*.jsonl.gz`、`frames-*.jsonl.gz` 和 `orders-*.jsonl.gz`。各记录只取对应 `record` 所列前几块，校验总摘要与行数。每个事件索引还要匹配该时点已经收到的帧序列摘要。丢帧、阶段停顿或新页面不能用另一场的记录填补。游戏固定步长为 1/60 秒，单次渲染可包含多步。行为报告的停靠步是首次观察到该状态的采样点。

## 真实入口

输入均在私有工作区。旧包与目录只读。以下约定的环境变量由复核者指定绝对路径。

- `ZIP` 为 [bcba724](https://github.com/rrfdth2-sys/WindStars/commit/bcba724f03f2086ca8ba4e57c21dbc6bdd364c98) 已交付的 Mirror K 存档版，`RUNNER` 是该 ZIP 的原解压目录。脚本核对全部 128 个文件并跑 `--verify`，校验 101 项 Web 文件和运行组件。
- `STATION` 仅可使用 [e6d14ae 菜单试验](../k-mirror-desktop-20261229/summary.json) 的独立合成 A 档实际导出，807 字节、SHA-256 为 `5352230252e643abde802e809c8e4cf5f7283f45b119d62b5b40932d0ddbe6eb`。该文件含合成角色位置和进度，不含运行车辆状态。该输入不随仓库提供，摘要不符时停止。
- `CHROMIUM`、`HERE`、`SESSION` 分别是同版 Linux Chromium 二进制、此目录以及尚未创建的新私有输出目录。需同一环境可检测到 `/usr/bin/chromium`。仅在可信隔离环境中使用无头软件渲染和关闭沙箱的外部测试配置。启动器原有离线设置、服务工作线程禁用及资源拦截继续生效。未修改包内命令、沙箱配置或游戏代码。

```sh
umask 077
flock -n -E 73 /tmp/windstars-render-serial.lock nice -n 10 ionice -c3 taskset -c 0-6 python3 -B "$HERE/launch.py" "$ZIP" "$RUNNER" "$CHROMIUM" "$STATION" "$SESSION"
```

锁忙退出 73，云端内存或空间不足退出 72。预加载在 Node 外围接管浏览器显示与观察，主程序是 `Play-High.cmd` 末行的 `node play.mjs --high`，未走 test 入口。启动器对全新目录自动点击高画质的事件会记为非可信，单独保留。文件经真实菜单点击触发选择器，再用浏览器接口选择磁盘文件。确认重载后仅在第二份文档使用真实触摸事件，读取原观察接口，不改存储、状态、时钟或求解器。新目录不会复用先前浏览器环境。

`coach.jsonl` 是自动执行的首批触屏操作。连续运行时在另一终端观察 `events.jsonl` 和 `frames.jsonl`。每收到 `await` 后复查现场，再将解压后的下一行 `orders` 追加至 `$SESSION/orders.jsonl`。遇到 `pause` 先核实实际画面和位置，不能直接跳到下一站或重载。每批的终点条件和输入在驱动及订单文件中给出，`[["finish"]]` 会关闭本次独立浏览器。保留记录的指令如下。

```sh
python3 -B "$HERE/archive.py" "$SESSION" "$PHASE"
python3 -B "$HERE/audit.py" "$PHASE"
```

重新实跑须将上述脚本复制到空白的专用证据目录，并从那里开始，不要在已有分块记录上叠加另一场。启动、模拟、装卸、绘制和控制时机都可变化，不应逐帧比对不同运行的绝对时间。

## 第一次启动的边界

`first-run.json` 与 `first-events.jsonl` 单独记录第一次空档启动。组合离线指示为假，外部驱动在任何可信输入和导入前停止。用 `git apply --no-index -R observe.patch` 可在私有副本还原该驱动，SHA-256 应匹配 first-run。后续驱动只在实际摇杆操作时才建立附加的触摸连接，并分开记录在线标记、服务工作线程和页面请求。页面请求统计不能代替系统级抓包。若浏览器在线标记为真，离线指示一项继续 HOLD。两次启动的步数、帧与输入分别保留。

## 上层井口收口

最终记录完整保留外部批次尚未运行的命令。判断执行范围时只看已落盘的事件与帧状态。第二份文档的最后一项实际驱动是等待高站，未收到到站事件。以下只复算已有证据，不启动游戏。

```sh
set -eu
for stage in rise final
do
    python3 -B windows.py "$stage" | cmp - "cost-$stage.json"
done
python3 -B terminal.py | cmp - terminal.json
```

`limit.py` 是本次提前结束时使用的受限脚本，绑定本场目录、包摘要、原车标识和已经实测的步号。它在首个能证明上层已放行的现有摘要事件后，把外部采集器单一的帧记录文件设为只读，因而下一条追加以 EACCES 结束。它不属于游戏，也不是通用的重跑步骤。退出码 1 和 HOLD 保留在 `record-final.json` 中。退出后原包、驱动、完整帧、事件和指令文件仍由外层启动脚本校验。正常退出、最终存储读取和未发生的后续上车操作均不能由该截点证明。

独立重测只到这一阶段时，建议将第三批触摸操作在等候升井后分段，在首次上层对位和放行后用驱动正常结束。不要复用 `limit.py` 的绝对步号、文件位置或等待时长。此建议没有作为第二次运行。
