# 如何核验这份记录

## 只读复核

不需要游戏、浏览器或存档。Python 3.11 以上，在本目录执行。

```sh
sha256sum -c SHA256SUMS
python3 -B audit.py | cmp - summary.json
```

`stream.json` 按顺序记录每一卷的行数、长度及压缩前后 SHA-256。按索引逐卷解压、字节相连即原始 UTF-8 JSONL。程序还核实全流摘要和总行数。所有结论取自同一 `high.jsonl` 自然时间顺序。不将旧 CSV、旧控制指令或历史日志追加到本局。

- `ms` 是测试进程启动后的毫秒，`n` 是游戏公开诊断的固定步计数。采样仅在新的已绘制步号出现时记录，连续两个记录之间至多 6 步。由此得到的是相邻采样的位移、计数器跨度和观察到的阶段，不能反推每个未采到的物理步。
- `touch` 来自只读捕获监听器，可对照输入按下、释放、实际命中、浏览器产生的点击、指针 ID 与 `isTrusted`。`tap`、`tap-call` 和 `release` 是驱动请求时刻，实效以收到的事件为准。例如驱动在第 260 步请求松杆，页面第 272 步才收到松开。
- `frame` 的 `car` 是服务、沿轨里程、速度和附加计数。`tide` 记录原车体标识、碰撞体编号、有效标记、方向、制动或牵引状态、原因、召车状态、故障。`sw.real` 是道岔物理观察。`lift` 在召车生效前未产生，不能将空字段当作闸门安全证据。车辆及乘员状态只核验本局有读数的区间。
- `registered` 为当前世界登记碰撞数，`active` 为封闭区活跃成员数。`guard` 依次记录归属碰撞体、车辆和升降设备数量。`solver` 依次为求解步、还原步与旁路数。`closed` 的 6 位依次核接收端关闭、挡架启用、实体有效、无进路权、未授权通行、无供体挂载。另核 `buffers` 两个布尔值和 `port` 封口标识。

## 核对原有授权输入

与父提交 `4685157933a315f689b24bb0638fbcabddad122a` 的 [身份检查](../k-876-p1-wind-island-20270101/identity.py) 及 [驾驶 QA 摘要](../k-876-drybank-p1-driving-qa-20270101/SHA256SUMS) 配合。以下变量依次指授权的原 DryBank 私有 ZIP、原驾驶 QA 增量 ZIP、已放置 P1 与驾驶 QA 的完整游戏目录、同一 Chromium 可执行文件。核验不读取浏览器资料。

```sh
python3 -B ../k-876-p1-wind-island-20270101/identity.py "$DRYBANK_ZIP" "$DRIVING_ZIP" "$GAME" "$CHROMIUM" ../k-876-drybank-p1-driving-qa-20270101 | cmp - identity.json
python3 -B route.py "$DRYBANK_ZIP" "$GAME" | cmp - route.json
```

如持有公开的 [376d23f 原生路线对照](https://github.com/rrfdth2-sys/WindStars/blob/376d23f31c83a1836eea0f8ceb28fadf7486090d/checks/k-876-through-20261231/south/audit.json)，将该文件路径放在 `route.py` 第三个参数，可复核其 Git blob 及本次引用的原始字段。地图、车站与召车逻辑的源码行号取自原 DryBank 876，另核 P1 驾驶站点实际加载清单及入口内的相应文案和业务标识。P1 驾驶与原 P1 的差异依据 [既有构建报告](../k-876-drybank-p1-driving-qa-20270101/build.json)。

## 运行方式及退出

本轮已经实际使用一次专属临时目录。保留 [运行器](run.py) 与 [触控和观察程序](high.mjs) 用于说明步骤。重复启动会产生新会话，不能当作本局延续。仅在另有验收安排、完整授权输入及全新测试 HOME 可用时才使用。不得把玩家目录作为测试路径。

```sh
python3 -B run.py "$NEW_EMPTY_PATH" "$CHROMIUM" "$GAME"
```

运行器要求路径尚不存在。此前置检查包括启动器、脚本、浏览器和 101 项入口清单，内存和临时区阈值，以及一次非阻塞独占锁。云端调用实际 Play-Driving-QA 共用的 `openWorld({high:true,test})`。触摸在原高档页面就绪后开始。一次初始 L0 选点，站稳后一次召车。没有双车起始流程。实录只保留运行回执与白名单事件，未采集存档内容和 Profile。

如需另行归档新测试，在新的空证据目录中使用 [seal.py](seal.py)，不能覆盖本目录。时间上限以真实墙钟计算，超时不绕过游戏状态。停止观察时仍处于受控进路或井内的，保留最后实测帧，不当作停车或到站。原始退出码 2 表示驱动按边界报告 HOLD。原始记录中的进程关闭与浏览器断连由独立标记保存。
