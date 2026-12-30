# 如何独立复核

只需 Python 3 和当前目录即可检查已提交记录。`python3 -B verify.py` 会核对文件摘要、182 行 CSV、CPU 百分位、请求与消费计数、原始几何与像素结果。它不能从摘要重新生成私有画面。

## 测试范围

- 基准为 [Mirror K 全图传送诊断版的已验证输入](../k-mirror-perf-android-20261230/REPLAY.zh-CN.md)。仅使用既有原装 `coach`、`web1`、`menu` 三个目录和既有编译输入。没有重建整包。
- Linux，Node 24.24.0，Three.js r180，TypeScript 5.9.3，原工程 Vite。CPU 探针用 Node-API 读取 `CLOCK_THREAD_CPUTIME_ID`，只算当前线程。墙钟由 `performance.now()` 单独记录。原版内循环抽样单列为 `source`，A 和 B 仅在格函数边界打点。
- `prepare.py` 从已核对的 CPU 宿主中抽取启动与世界装配部分，复用原触屏拖动和跟随相机函数、原摇杆、角色输入与固定步。触屏事件由宿主的 UI 替身转发，角色位置和相机碰撞探测由现有代码推进。没有调用传送、直接设置角色坐标或读入存档。原模拟步长 1/60 秒。
- 测量区间从模拟前到草地调用结束。`follow` 包括宿主的角色插值、物理绘制、实际跟随相机、LOD、角色动画和区域更新。宿主不运行完整浏览器、真实帧调度、全部环境动画、音频或 WebGL。每回调后的数据比对、异步文件系统回调与散列没有计入宿主 CPU 和墙钟总和。表中的“热态”只排除前两次加载，并不保证 V8、垃圾回收或 CPU 频率已稳定。
- A 的离线初筛数据编译发生在计时和内存采样结束之后。编译器提取原格循环，保留随机数调用与全部原筛选分支，顶点写入为空操作。通过筛选时保存进入该轮前的种子和双精度高度。B 由同一台机器同一 Node 版本复用这批数据。跨 JS 引擎和跨构建的数值一致性仍待验证。
- B 仅在独立宿主中声明额外私有开关，并连接经校验的私有索引。实际异步读取使用本地 `fs.promises.readFile`、`Response`、`AbortController` 和 `crypto.subtle.digest`。每轮 `setImmediate` 让出一次调度，不给预读额外的等待时间。实际预约点发生在原窗口更新结束之后。无等价证据支持把这里的文件响应延迟换算到手机。
- `guard` 只挂载原地形，在新场景分别走无数据和直接提供已验证数据的格函数。额外遮罩只在该隔离场景生效。每对网格完成比较后立即释放。此项只验证内容，不能计入 B 的实际命中。
- `pixels.py` 在 Mesa llvmpipe 单线程离屏缓冲中用原草地 GLSL 和两组不同文件逐对绘制。4× 多重采样先显式解析到 RGBA8 再读回，逐字节比较。每一对位姿、视图矩阵、投影矩阵、提交的网格顺序和顶点数均单独校验。没有浏览器进程。
- 共享锁只作了一次非阻塞探测。`results.json` 中的 `browserSlot` 保存当时的状态。本轮零浏览器会话。

## 私有输入具备时的复验

使用一个新的私有输出目录。`HERE` 为本目录，`M` 为原诊断版工作目录，`KD` 为同一提交的 `checks/k-mirror-perf-android-20261230`，`INPUTS` 为原编译输入目录。`OUT` 必须位于原工程之外。`TRACK_A` 为 [P0-137 的原版轨迹](https://github.com/rrfdth2-sys/WindStars/blob/e1592128d9bd891ff47b8ad5bf6f0bf437b20e93/checks/p0-137-meadow-20261228/trackA.json)。所有路径均为绝对路径。

```sh
set -eu
umask 077
mkdir -p "$OUT/report"
python3 -B "$HERE/history.py" "$TRACK_A" > "$OUT/report/history.json"
python3 -B "$HERE/prepare.py" "$M" "$INPUTS" "$OUT/first" source
python3 -B "$HERE/prepare.py" "$M" "$INPUTS" "$OUT/a" a
python3 -B "$HERE/prepare.py" "$M" "$INPUTS" "$OUT/b" b
python3 -B "$HERE/prepare.py" "$M" "$INPUTS" "$OUT/guard" guard
python3 -B "$HERE/provenance.py" "$M" "$KD" "$OUT" > "$OUT/report/provenance.json"
node --v8-pool-size=1 "$HERE/gates.mjs" "$M/coach" "$OUT/b" > "$OUT/report/gates.json"
python3 -B "$HERE/pixels.py" "$OUT/a" "$OUT/b" > "$OUT/report/pixels.json"
python3 -B "$HERE/reduce.py" "$OUT" "$OUT/report"
```

本次宿主用 `nice -n 12 taskset -c 1,2` 降低调度优先级并限制 CPU 范围，离屏绘图只用一个核。`prepare.py` 在前后重新核对源树。补丁在 `OUT` 内的临时源码副本应用，原输入保持只读。`provenance.py` 再在一次性副本执行应用、拒绝重复、反向恢复及重应用。

`OUT/slot.json` 是可选的当次锁检查结果。未检查时，复算脚本把此项记为未测。`verify.py` 验证本次冻结的证据，后续重测可能出现不同时间、命中与内存值，不应覆盖这次记录。私有的 `raw.json`、`camera-private.json`、`poses-private.json`、`staged`、`pixels`、编译文件和地形输入均不得随证据提交。

## CSV 口径

| 字段 | 意义 |
|---|---|
| `i phase px stick n active` | 从零计的回调号、阶段、累计触屏横向偏移、宿主摇杆输入、固定步数和当时启用的受控碰撞体数。`stick=-1` 先往回走，`1` 往前走。阶段名 `back` 指折返。 |
| `dx dy dz path` | 相机相对首次采样的三轴偏移、角色累计水平路程，单位米，取到毫米。实际取格与位姿比对使用原精度。 |
| `gNew gOut uNew uOut` | 草地和林下本回调新建及释放的格数。 |
| `gBytes uBytes` | 新建几何的属性与索引字节数，只计 CPU 端。 |
| `gDraw uDraw gFrustum uFrustum gInsideTri uInsideTri` | 两层完整绘制范围内的三角形数、主相机视锥相交网格数、相交网格的范围内三角形数。没有做像素级遮挡判定。 |
| `sim follow eco grass host hostWall tileWall` | 后缀 A、B 各为原版和预读，单位微秒。`hostWall` 为宿主墙钟，`tileWall` 为林下和草地合计墙钟，其余取线程 CPU。 |
| `build copy attach release` | 单次回调内所有新增草格的生成、几何装配和场景挂接，以及旧格释放，单位微秒。 |
| `hits roots skip queue bytes ready flight` | 消费的格数、消费的根数、跳过的候选位置判断数、槽位数、已验证待用字节、累计就绪数和当前正在读文件的个数。 |

采用升序最近秩 P95，位置从 1 开始取 `ceil(0.95×N)`。不足 20 个样本时该数等于最大值，小样本表中明确使用最大值。两个阶段的内存峰值是每个回调结束后采样得到的各指标最大值，进程内存、堆和外部缓冲互有重叠，不相加。
