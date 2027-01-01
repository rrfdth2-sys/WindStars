# 复核与复测说明

## 原始实录

在本目录运行以下命令，离线检查封存文件、解压后的联合摘要、时间顺序、真实点击对象、速度、站台许可、步行轨迹及游记提示。复核无需私有游戏包，也不访问账户或存档。需要 Python 3.11 或更高版本，保留断言。

```sh
sha256sum -c SHA256SUMS
python3 -B audit.py | cmp - summary.json
```

`stream.json` 按顺序列出 `stream-*.jsonl.xz`。每一块都在完整行边界上切分，解压后直接串联即可还原单次会话的原始 UTF-8 事件流。每条 `frame` 的 `n` 是求解步号，`ms` 是运行脚本相对启动的墙钟毫秒。角色坐标为 `p=[x,y,z]`。矿车 `car` 记录线路、轨位、有符号车速及当前选线数量。车体记录为 `tide`，包括原车标识、碰撞对象编号、有效性、方向、牵引或制动、原因、召回标记及错误。另两条线路在 `peers` 中。轨位和计数器均可倒退，实际往返里程按相邻读数差的绝对值累计，并与原车 `travel` 的差分复核。升降台没有移动。

`touch` 逐条保留触摸事件类型、可信标志、命中、捕获、标签、角色和车速。使用事件到达时的 `click` 速度判定误下车，控制脚本提前计算的落点和按钮位置只作对照。键盘只使用一次正常 W 按下和松开。向前启动和按住后退的输入类型不同。向前行驶时用触屏单点下车，排除抬起前进触点后已经停车的情况。没有模拟组合多指手势。

`m02DualActive` 对应的 `service` 是当前交互归属。原联合入口在没有可交互车辆时仍发布默认线路的部分 HUD 数据。离开站台后以 `service` 为空、`board` 为假、乘车面板收起及实际角色控制为准。此时 `station` 单独出现其他线路的站名不表示车辆换线。离车后井台的 `rider` 可保留旧快照，继续按角色控制、碰撞体和解算状态核实。参看 [a44824a 源码追踪](https://github.com/rrfdth2-sys/WindStars/blob/a44824af5922b7b737269cb9758d0ba8bda5cef6/checks/k-876-save-20261231/SOURCE.zh-CN.md)。

## 用相同私有输入另起新局

仅在持有两个原交付物的隔离 Linux QA 环境中操作。版本入口见 [identity.json](identity.json)。先在同仓库的 `checks` 下取 `k-876-drybank-p1-cold-20270101` 的 `identity.json` 和 `k-876-drybank-desktop-preview-20270101` 的 `build.json`、`overlay.json`、`preview.patch`，对应提交和字节摘要见 [references.json](references.json)。将 `DRY`、`DELTA` 指向两个只读 ZIP，`BROWSER` 指向记录中的相同 Chromium，`WORK` 设置为尚不存在的空白工作目录名，父目录须已存在且可写。

```sh
python3 -B recover.py ../k-876-drybank-p1-cold-20270101 ../k-876-drybank-desktop-preview-20270101 "$DRY" "$DELTA" "$BROWSER" "$WORK"
cmp "$WORK/identity.json" identity.json
python3 -B run.py "$WORK" "$BROWSER"
```

`recover.py` 核对完整对照树后，将运行文件从原包原样提取并加上已交付的 P1 四文件。另有 `prepare.py` 供持有完整 CloudBrook 对照目录的复核者使用，该脚本在第二个参数之后多接一个包含 `brook/coach` 的目录。两种方法生成的 `identity.json` 一致。首个实例的边界见 [中断说明](RESET.zh-CN.md)。

`run.py` 是单次独占，遇资源不足或共享锁忙即结束。使用与 Play-Desktop.cmd 相同的 `desktop.mjs`、`openWorld` 和高档入口。测试参数指定新的浏览器目录、Linux 的 Chromium 及 SwiftShader 触屏模拟。原启动器负责本地资源响应及高画质初始设置，之后脚本只通过键盘、触控和只读观测工作。没有写入角色、车位、时间、任务或原档键，也没有读档恢复。每个复测都应单独检查新产生的 `rail.jsonl` 和 `lease.json`，独立保留。实录的步号受软件渲染和输入队列调度影响。不得把此次记录移作新会话通过凭据。要重新封存时，将 seal.py、rail.mjs、identity.json 和 audit.py 放入单独的空白报告目录，从该目录运行 `python3 -B seal.py "$WORK"` 后再核验。封存器拒绝覆盖原证据。
