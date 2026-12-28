# 复核 M02-75

## 先在本检查目录离线核对

只需 Python 3.9+ 和 sha256sum。保留同一提交中的 73 检查目录。单独下载 75 时，脚本会明确报告未复核 73 的公开对照。这里的命令不启动游戏。

~~~sh
sha256sum -c SHA256SUMS
python3 -B audit75.py
python3 -B profile75.py | cmp - route.svg
~~~

本次 4,195 步。脚本复算里程、离地和恢复、触壁、矿梯承托、身体位置、可见面板、车速与制动，另在内存改坏 26 份样本，26 份全部拒绝。逐项比对 73 公开的低站 294 行 × 16 个共同字段、高站召车后 50 行 × 12 个共同字段。另有 16 项冷启对照用原始记录计算，含车壳、按钮文字等，见 [export75.py](export75.py)。不是每项原始记录都可从公开表独立重建。

- [journey.json](journey.json) 的 lowMatched 是原始低站日志匹配的步数。walkMatched 是旧步行对照覆盖到的末步号 452。第 294 至 452 步只拿 73 原有的 12 个步行观测时点作对照。本次对所有步都记录了坐标。inputs 是键盘和按钮事件，actions 是按实际执行顺序记录的摇杆目标、观察及待命指令。
- [commands.jsonl](commands.jsonl) 每行一批输入目标。第三批在触壁后暂停，跳过该批余下的目标，后续另批绕行。look 只读脚边射线，walk 用目标计算摇杆方向，人物坐标由原控制器和物理生成。30 次按下、2,948 次移动、30 次松开。提示、定位和采样都不直接调用调度或写入位置。
- [validation.json](validation.json) 中 legs 各行为起步号、末步号、本段米数、累计米数、终点 XYZ。panel 按起止步压缩，第三列为空表示没有面板读数。visits 仅报告原计数，未推算未触发的探索事件。里程从 294 站稳后开始。甲板在 2214 到站，waypoints 中 dock 在额外静止 12 步后记录，故表内 F 和 dock 两行位移应合并。空白不作零处理。消息回调在当前求解步结束前记录，步号比对应面板末态早一。
- [cells.csv](cells.csv) 按活跃数变化记录。本次长程额外按原系统累计唤醒和回收验算，不改游戏。第 1–452 步保留原固定值断言。未把合成档副本的两次正常保存当作读档。原来八项合成输入每步逐项保持，写入仅限本局专用副本。

## 在获授权的私有环境重现

从 [73 的复现说明](../m02-73-k-recall-20261228/REPLAY.zh-CN.md) 取同版 K、A、INPUTS、SEED、CHECKS、CORE 和单核空闲调度函数 idle_rail_check。使用原 73 的 walk1 及 high3 本地结果所在目录 OLD73。缺失时只需按该文准备 73 候选并生成这两个短案例。WORK75 是源码树外的空目录，所有路径为绝对路径。不要加载别的候选或使用旧 Web 长程。此前的中止只作历史记录，不用复跑。

~~~sh
set -eu
umask 077
D="$CHECKS/m02-75-k-walk-20261228"
Q="$CHECKS/m02-73-k-recall-20261228"
J="$WORK75/trial"
idle_rail_check python3 -B "$Q/stage.py" "$K" "$J"
cmp "$J/stage.json" "$Q/stage.json"
idle_rail_check python3 -B "$D/native75.py" "$Q" "$K" "$J" "$OLD73/walk1" "$A" "$INPUTS" "$SEED" "$WORK75/run3"
~~~

待 run3/commands.jsonl 已由宿主创建，在另一个终端设好相同的 D 和 WORK75，向空队列写入一次。宿主按行读取完整批次，控件或站位不满足时会拒绝对应动作。不要把目标位置写进存档。原测为逐批观察后追加，等待期间物理步数不变。

~~~sh
test -f "$WORK75/run3/commands.jsonl" && test ! -s "$WORK75/run3/commands.jsonl" && cat "$D/commands.jsonl" >> "$WORK75/run3/commands.jsonl"
~~~

主进程返回 JOURNEY_RECORDED 后再运行以下命令。导出器的 --repeat 只略去两个前次失败目录，不改本次比较。墙钟时间随人工等待和系统负载改变。若主机、输入或版本摘要不同，保留差异并停止验收。

~~~sh
O="$WORK75/reduced"
idle_rail_check python3 -B "$D/export75.py" "$WORK75" "$OLD73" run3 "$O" --repeat
idle_rail_check python3 -B "$D/check75.py" "$WORK75/run3" > "$O/validation.json"
for name in low.csv deep.csv mine.csv surface.csv lift.csv train.csv cells.csv waypoints.csv commands.jsonl validation.json
do
  cmp "$D/$name" "$O/$name"
done
~~~

几何距离另用 [66 只读量测脚本](https://github.com/rrfdth2-sys/WindStars/blob/3c324550f2d7eea0e8542de2c7dc81fb419226a5/checks/m02-66-walk-20261227/geometry66.cjs)，G66 指该文件，无须应用 66 的任何候选。生成的全量几何只保留在私有目录。封闭段取 291 个参考点，计算轨迹采样点到各参考点的最短水平距离，再减去最大水平步长和最大参考弦长各一半，得到两条折线之间的保守下界。轨线交点是 XZ 投影插值，单步原始坐标有独立记录。

~~~sh
test "$(sha256sum "$G66" | cut -d' ' -f1)" = a045496d8db23885af1c5d98f4dad6ff4a05147246945b8430546caaa46c8a0c
idle_rail_check node --v8-pool-size=1 "$G66" "$J/coach" "$WORK75/geometry.local.json"
idle_rail_check python3 -B "$D/clearance75.py" "$WORK75/geometry.local.json" "$O" | cmp - "$D/clearance.json"
~~~

## 宿主边界和回退

R8-63 只加 127 与 127K，854 个文件，57 个有效开关。73 的 [stage.py](../m02-73-k-recall-20261228/stage.py) 在新副本应用、回退、再应用单一 [recall.patch](../m02-73-k-recall-20261228/recall.patch)，本次与 [73 回执](../m02-73-k-recall-20261228/stage.json) 逐字节一致。原 K、补丁和候选摘要见 journey.json 的 meta.parent、patch、source。跑前及跑后复核候选。75 没有新游戏补丁，回到原 K 只需弃用该副本。若需原地撤销副本中的 73，参照 73 文末的逆向检查。

Node 24.24.0，Rapier 0.17.3，固定 1/60 秒，原画质 2、65 骨、28 动作。单个逻辑核，SCHED_IDLE，nice 19、I/O 空闲级，宿主每八步按进程 CPU 时间限速。实测时耗含等候输入，不能当作帧率。宿主仅在启动时走一遍正常合成档的低站位置恢复，此后拦截游戏和物理的传送。以 bootstrap.position 和首步为准。旧宿主准备阶段另有预填高站模板，实际恢复前已被低站合成起点覆盖。宿主从原 main.ts 取未改的 localUse 闭包并绑定真实世界，F 经过原键盘处理与原交互。按钮要求本车被选中、组件与按钮可见、未禁用且有回调。检查器仅在各次输入前后取样。整树、私包、旧档和未筛选日志均不随证据提交。
