# 双向分区复核与回退

## 归档检查

使用 `python3 -B verify.py` 可离线重算各段固定步墙钟、线程 CPU、求解 P50 / P95、开关写入和推进率，并校验时序、身份数量和文件摘要。P50 采用中位数，P95 采用最近秩。原始轨迹坐标和完整日志仅在私有目录中，逐步相等字段的整体散列见 [summary.json](summary.json)。不提供完整游戏包、地图数据、用户档或密钥。

- [counts.csv](counts.csv) 的 phase 从 0 开始，对应 summary 的 legIndex。查询和完整更新为累计值。coveredB 为相交的分组包络数。maskA 和 maskB 是各次求解合计屏蔽数，候选的 sleepB 已包含在 maskB。groupWritesB 与 treeWritesB 是试点组的累计启用位写入。
- [times.csv](times.csv) 为对应主程序步的经过时间、当前线程 CPU、内层求解时间，单位微秒。temp 为原求解器本步临时开关写入，不含组启用和原生更新时的临时纳入。
- [legs.csv](legs.csv) 每段 A、B 各一行。分位列用微秒，loopMs 和 loopCpuUs 分别是循环内的总墙钟毫秒、线程 CPU 微秒，含每 6 步一次的呈现侧逻辑与测量，不含装载、定位和阶段间诊断。最后两行 all 的查询和组切换采用全程计数，包含阶段间访问和最后恢复，不能直接按各段求和。最后 A、B 的 sleepEnd 均为 0，因异常恢复已执行。
- [markers.csv](markers.csv) 记录 29 处额外实测，包括恢复读取、受控位置切换、迟到障碍、远端查询、缓存引用和未知刚体。A 的分区开关始终关闭。每个标记读取原生启用位进行核对，独立于候选公开对象读取触发的续期。统计时这些观察不进入主步计时。mask 列是上次求解的结果，阶段间直接访问只改变当前启用状态。
- [binding.json](binding.json) 使用相同三角网格生成器、受控覆盖包络和实际 Rapier 绑定。它独立调用物理管线，固定每 60 步显式更新一次完整查询树。完整世界使用游戏自己的全部更新策略。两组数字不可直接换算。
- 初次原生试跑在第 192 步后，测试脚本错误地用存档相对坐标校验恢复后的世界坐标。该次中止，结果排除。随后改用原始世界位置作参照，保留原有 0.42 米上限。部分轨迹的散列和退出状态单列于 summary。没有调整物理或游戏容差以通过测试。

## 私有环境复现

需要原有 Four 私有安装、原生工具 [L](https://github.com/rrfdth2-sys/WindStars/tree/ce6086ec6d53c1ebe3cc816f04604ca18d37642a/checks/p0-128-four-20261229) 和原主机生成器 [F](https://github.com/rrfdth2-sys/WindStars/tree/249fab6f610b40566beb57f3845f8d5bdc1acf6f/checks/p0-128-four-idle-20261229)。P 为旧环境的私有根，包含 Four、webA、nA-walk6 和 spawn-idle/r3。运行前复核原始 857 文件及现有网页清单，并按字节核对旧原版主机。只复用 F 的 A 路径。首次装载在 Vite 的私有模块图中替换四个已核对的模块，不改原盘游戏。

D 为本目录独立副本，Z 为新建空私有结果目录。使用既有 Node 24.24.0、TypeScript 5.9.3、Rapier 0.17.3。命令在选定处理器 7 上串行运行，其他机器按实际亲和性选择。重跑会生成不同的计时和散列，不应覆盖此归档。

```sh
set -eu
umask 077
cd "$D"
python3 -B patch.py "$P/Four/coach"
python3 -B reversal.py "$P/Four/coach" "$Z"
(cd "$P/Four/coach" && node "$D/type.cjs")
(cd "$P/Four/coach" && nice -n 14 ionice -c 3 taskset -c 7 node "$D/binding.mjs" "$P" "$Z/bind1.json")
nice -n 14 ionice -c 3 taskset -c 7 python3 -B host.py "$L" "$F" "$P" "$Z" probe probe2
nice -n 14 ionice -c 3 taskset -c 7 python3 -B host.py "$L" "$F" "$P" "$Z" control control
python3 -B extract.py "$Z" "$P"
```

将 `verify` 追加到两条 `host.py` 命令，复核已有主机生成字节而不启动模拟。归档提取器 [extract.py](extract.py) 读取此次试验结果及被排除的首次错误运行，复跑无需重现错误。应用与撤销检查只在临时目录复制四个源码文件，先进行正向和反向检查，再核对字节。

## 隔离

[candidate.patch](candidate.patch) 面向原 Four，在独立源码副本根目录使用 `git apply --check --whitespace=error /path/to/candidate.patch`。完整撤销使用 `git apply -R /path/to/candidate.patch`。原包未应用补丁，生产配置保持关闭。只有本次私有原生诊断设置了候选开关。未改构建允许清单，未构建或发布网页包、Windows 包或 APK。
