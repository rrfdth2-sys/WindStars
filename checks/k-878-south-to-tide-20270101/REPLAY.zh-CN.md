# 复核方法

## 仅凭公开脱敏凭据

使用 Python 3.11 或更高版本及标准库，并保留断言。最终目录中每条 JSONL 记录流都有自己的索引、分片原始行数及首末步号。不要按文件名字典序代替索引。

```bash
set -euo pipefail
sha256sum --strict --check SHA256SUMS
python3 -B audit.py | cmp - summary.json
```

- [seal.py](seal.py) 按 3,000 个物理步划分，只在一片内做压缩与校验。若单片大于 69,600 字节，再在行边界对半拆分。已归档数据只读比对。无损原文与分片索引见 [streams.json](streams.json)。临时档、浏览器文件、原始游戏和设备信息不参与归档。
- [audit.py](audit.py) 顺序读取每一个求解步及每一个帧末观测，按步号配对，内存只保留事件和必要的关键帧。唯一的非帧循环步为第 37 步，来自游戏原来的地图按钮。检查每步的求解、胶囊、角色归属、挡架、车闸、井台、销、门与许可。帧末另查引导、实际按钮、站点、车位、车体标识及其他车辆。校验器成功运行只表示报告可复算。必须查看 `chain` 结论，检查点和中断记录均不能通过整局。
- 控制事件在 [trip.mjs](trip.mjs) 从空存储开始。原设置选高档、动态关闭，通过地图的「银松林站」具名按钮合法落地。原游戏的地图空白处要求可信浏览器事件，测试宿主没有伪造这一条件。既有东坡步道的目标点用于计算摇杆方向和松杆，不写人物或车辆位置。没有在银岭站台折返，也没有沿用上一局的车位。
- 使用生产模块的物理步和输入处理器。CPU 测试宿主 B2 提供 DOM、资源、三维矩阵和帧循环。内存中的渲染适配器只更新场景及相机矩阵与场景回调，不执行绘制列表、着色或栅格化。按宿主帧驱动原程序的固定步求解，不设置业务时钟。输入均为 `isTrusted=false`，本局不证明触屏命中、画面、硬件速度或帧率。
- 运行时把观测逐行写出，增量累计物理流和帧流的 SHA-256。约每 360 个物理步记录一次进程内存和宿主单调时间，定期请求测试进程回收 JS 堆。RSS、JS 堆、外部内存统计的范围不同，不能相加。这些统计只属于本次宿主，不足以认定上次退出码 137 的原因。

## 有授权的复建输入时

原版 SHA 与候选 SHA、两文件差异、编译锁、70 项静态资源字节、运行件及启动器见 [identity.json](identity.json)。使用 [上一阶段的复建脚本](../k-878-silver-to-tide-20270101/back-build.py) 和对应的 878 输入。该脚本在新目录对 [return.patch](../k-878-silver-to-tide-20270101/return.patch) 正向应用、拒绝重复、反向还原，再编译并核对原始输入。若已存在同摘要的候选，只读核对即可。不要改已交付包或真实档。

```bash
set -euo pipefail
PREV=../k-878-silver-to-tide-20270101
python3 -B "$PREV/back-build.py" "$BASE_878_BUILD" "$OFFLINE_KIT" "$NEW_CANDIDATE"
python3 -B identity.py "$BASE_878_BUILD/source/coach" "$UNTOUCHED_PLAYER" "$NEW_CANDIDATE" "$PREV" | cmp - identity.json
python3 -B run.py "$NEW_CANDIDATE/local-preview" "$B2" "$MODULES" "$NEW_WORK" < route.txt
python3 -B audit.py --raw "$NEW_WORK"
```

其中 `UNTOUCHED_PLAYER` 指原 123 项玩家包的干净测试解压目录，`B2` 为原固定宿主，`MODULES` 为锁定依赖。使用 Node 24.24.0 和新的隔离临时路径，候选和运行工作目录均需此前不存在。生产入口、宿主和候选 121 个文件校验通过后才会启动。新执行的墙钟与内存数据会不同，每次应独立记录。不要把新记录附加在旧流后。
