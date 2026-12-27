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
