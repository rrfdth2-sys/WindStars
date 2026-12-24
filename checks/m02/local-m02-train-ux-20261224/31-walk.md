# 31 · 既有风梳草地环线往返

使用 [第 29 阶段有序地图](29-ordered-abd.json) 的原始生产入口。在 M02 根目录运行 `node checks/m02/local-m02-train-ux-20261224/31-walk.mjs ordered-abd`。实测走的是 [M04-A 已有路线](https://github.com/rrfdth2-sys/WindStars/blob/68fba3883efae8b87afbae7d980cad8742a45209/checks/m04-a/receipts/walk-before.json) 的风梳环线段，源文件 blob `a6517cec50f0e899593623df31f55f21c12bc9e9`。没有走第二草地支线。

**PASS** 独立 Edge、1280 × 720、固定原画质 1。合成 V2 从原草地起点进入。以游戏摇杆的可信触控事件完成 22 段，89 条触控指令，用时约 120.3 秒。采样累计 93.035 m，距起点最远 35.848 m，松开摇杆停稳后返回误差 0.609 m。122 次采样未发现离地。沿途无承载切换、授权通行或矿车位移，8 个合成原键保持。四张本地转折点截图的 SHA-256 留在[原始回执](31-windcomb.json)。

观察最大采样弦长 2.171 m。此回执能证明该段在单次实机 Web 运行中可往返，采样不覆盖每个物理步，不能替代连续碰撞证明。未在移动设备或全支线上复验。
