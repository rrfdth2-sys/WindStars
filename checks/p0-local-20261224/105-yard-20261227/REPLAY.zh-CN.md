# P0-105 · 隔离复核

只使用原授权云端输入。原文件、工作树及用户进度保持只读。所有测试均新建隔离资料。不得提交展开的游戏、原始记录、图片或用户存档。

目录 `A` 为 [104 的探针目录](https://github.com/rrfdth2-sys/WindStars/tree/bccdebad36ed314b561183d7af50cb5aa4c36788/checks/p0-local-20261224/104-grass-20261227)，按 [source.json](source.json) 核实。变量 S、B、Z、L、C 依次对应 104 复测中的 SOURCE、BUILT、ARCHIVE、新建空白 LOCAL、核实的 BROWSER。在本目录的独立副本执行以下命令。

```sh
python -B compose.py "$A"
python -B "$A/prepare.py" "$S" "$B" "$Z" "$L"
python -B measure.py "$A" "$L"
python -B serial.py "$L" "$C" farA A2
python -B stats.py "$L/A2"
```

A2 的四段输入来自 104，启动后等待自然来到第 108 个固定步，顺序为静止 8 帧、按 W 12 帧、转镜 8 帧和停止 8 帧。原固定步与解算器均不改。只在原计时副本内嵌入分段时钟、实际调用计数和状态读取。采样结束才测量额外的宽盒覆盖情况，宽盒结果不进入耗时统计。初次诊断 A1 在初始化挂载时读到尚未创建的计时器，未得到有效步。A2 改用独立的延迟读取函数。A2 期间另有两次本地原生试验，墙钟只用于定位。比较须复核输入和轨迹，单趟软件渲染不代表实体帧率。

## 第二阶段 · 一项可撤销的查障试验

在相同隔离副本中指定原授权的 F、O、N 和 E。它们依次为 96 构建使用的 inputs 目录、原 8385 的 observe.mjs、原生 B1 已验证的独立测试目录（含 yard.mjs、host.ts 和 input.json）、已知的合成 seed.json。脚本对输入文件逐项验摘要并将临时文件留在 L。脚本不取用户档，也不要求上传这些输入。原生环境使用真实的 Rapier、三项交通服务、853 项主源及原控制回调，DOM 和键鼠事件由原生夹具提供，图像另在 Web 核验。

```sh
python -B rebuild.py "$A" "$S" "$B" "$F" "$O" "$L" on
python -B after105.py "$A" "$L"
python -B native.py "$A" "$L" "$S" "$N" "$F" "$E" A far native-A1
python -B native.py "$A" "$L" "$S" "$N" "$F" "$E" B far native-B2
python -B native_compare.py "$L" native-A1 native-B2
python -B native.py "$A" "$L" "$S" "$N" "$F" "$E" A near near-A1
python -B native.py "$A" "$L" "$S" "$N" "$F" "$E" B near near-B1
python -B native_compare.py "$L" near-A1 near-B1
python -B serial.py "$L" "$C" farA A3
python -B serial.py "$L" "$C" farB B3
python -B compose_station.py
python -B station-serial.py "$L" "$C" farB station
```

原生首趟基准与高画质入口剖析有时间重叠，归入试跑。候选首次原生计时器因函数多了一个可选参数未能匹配，停止于零步。修订后钩子兼容两个签名，增加准入及复用次数的观测。原生试跑文件哈希与最终钩子复测哈希会不同。首个构建因漏更新 sealed-cells 哈希被原校验拒绝，保留原检查，精确匹配四个文件的差分后才构建成功。rebuild.py 在独立目录用已锁定的候选差分重放原构建流程。操作前后均核对原 853 项，反向应用应恢复原 36 开关及 101 项 Web。

原版矿车请求当步只处理等待中的请求，原生的下一步才执行调度器。这一步不能算作候选省下的查询。原生试验通过独立世界实放有体积的障碍和撤离障碍，不改调度返回值，既有故障退回全量保护的行为保留。新障碍未撤走时始终使用原逐格检查，旧请求、转辙、两车车身、运行授权、制动、乘降、占用及玩家检测均照常进行。

## 第三阶段 · 核验，不调整候选

在上述同一独立目录继续执行。Web 对照需 Pillow，其他比对只需 Python 标准库。每次生成结果时请使用空的新目录。原生反向复测先 B 再 A，逐步比对时先给 A 再给 B。

```sh
python -B web_compare.py "$L" A3 B3
python -B rebuild.py "$A" "$S" "$B" "$F" "$O" "$L" rollback
python -B rebuild.py "$A" "$S" "$B" "$F" "$O" "$L" off
python -B native.py "$A" "$L" "$S" "$N" "$F" "$E" B far stress-B3
python -B native.py "$A" "$L" "$S" "$N" "$F" "$E" A far stress-A3
python -B native_compare.py "$L" stress-A3 stress-B3
python -B flight.py "$A" "$L" "$S" "$N" "$F" "$E" B far flight-B2
python -B flight.py "$A" "$L" "$S" "$N" "$F" "$E" A far flight-A
python -B flight.py "$L" flight-A flight-B2
python -B verify.py
```

飞行最初在第 26 步被步行夹具的禁止飞行断言中止。仅在本次双段飞行的测试观察器内允许飞行，依旧禁止游泳，逐步检查游戏原始位置、碰撞、两挡架和求解次数。flight.json 的 crossing 每行依次为步号、玩家或胶囊的较小水平距离减准入门限、门限、原生查障调用数。未传送角色或给速度赋值。

第二阶段列出的 station-serial.py 只在无其他浏览器时启动，三次尝试均未获空闲时段。最后两次为遵守云端预算缩短等待，保留相同的内存、空盘和并发检查，均未打开近站页面。若有独立窗口可用，原命令成功后再运行 `python -B web_compare.py "$L" station`。不要将原生通过当成 Web 近站通过。摘要中的启动耗时、原始记录哈希和墙钟会随环境变化，逐步相等由脚本在每一对试验内重新判定。

