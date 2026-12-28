# P0-132 · 固定井架、换乘场与回程道岔

**HOLD，默认关闭，保留 R8-63 原交付。** 本轮解决了已入批固定件的重复矩阵上传。步行帧有一处一级色差，6 对转镜渲染线程只有 3 对更快。没有验证硬件帧率。

- [固定件来源](SOURCE.zh-CN.md)与[独立差分](candidate.patch)只覆盖三个视觉构造点。1,311 件普通盒体组成 79 段。活动钢轨、门、升降台、锁销、止挡、原生实例与物理保持原路。没有跳过反射或缓存全树。
- [同帧 WebGL 与像素](VISUAL.zh-CN.md)在 956 × 474 高档、4× MSAA、原阴影和倒影尺寸下，四机位合计调用 **20,104 → 17,248**，少 14.21%。三角面两侧均为 23,715,510。回程道岔盒体两路 **1,986 → 770**，少 61.23%。
- [实绘记录](pixels.json)的 22 个连续间隔内，已组装实例矩阵重写和重复上传均为 0 字节，转向新区域出现一次 43,008 字节的首次上传。投影阴影完全一致。倒影共 5 个像素、步行帧主画面与调色各 1 个像素变化，最大差 1/255。严格零差未通过。
- [无读回线程短测](TIMING.zh-CN.md)的转镜渲染 CPU P95 为 168.911 → 127.048 ms，回调 CPU P95 为 380.525 → 369.152 ms。各侧仅 6 帧，P95 是最大值。37 个连续区间耗时 195.7755 秒，222 步实际推进 3.7 秒。云端 SwiftShader 数据不能代表 RX 7700S 或 Android。
- [恢复收据](BUILD.zh-CN.md)覆盖默认关闭和完全撤回两条路径。原 101 项 Web、17 项运行组件、启动器逐字节一致。无原始包、原始像素、游戏存档及用户配置入库。未合并到主线或集成分支。

## 复查

在本目录运行 `python3 -B verify.py`，可离线复核构建收据、样本统计、两路排序分段、推进时间、各视图的三角面、调用、像素、矩阵及字节账。复算依据为已保存的脱敏记录，无法从摘要重建原图。重跑需先按[构建说明](BUILD.zh-CN.md)提供受控原料，保留相邻 129 证据目录及相同的已校验 Chromium。以下私有输出目录须使用新名称，串行执行。

```sh
python3 -B instrument.py "$NEW/probe"
python3 -B "$NEW/probe/serial.py" "$NEW/on/runner" "$CHROMIUM" "$NEW/timing" clock 956x474 ABBABA still,sweep 48 profile
python3 -B "$NEW/probe/serial.py" "$NEW/on/runner" "$CHROMIUM" "$NEW/pixels" pixels 956x474 ABA spawn,yaw,east,walk
python3 -B summarize.py timing "$NEW/timing" "$NEW/timing.json"
python3 -B summarize.py pixels "$NEW/pixels" "$NEW/pixels.json"
```

[instrument.py](instrument.py)校验并复用 129 的生产启动和计时工具。保留工具中原来的追踪标记名称。渲染候选没有启用 129 动态合批。计时阶段只采集 Trace 和原帧计，像素阶段另开进程，使用 [对象与提交核对](audit.js) 和[缓冲计数](buffers.js)。当前未覆盖完整线路、天气夜景、地下、硬件长测或载人全程，未调整正式地图、G、B25、PR1–6、双挡架、0–5.8 米范围或 Android 签发。

下一步先定位步行时的一个像素差距，并在 RX 7700S 上成对核验静止、转镜、步行和完整实际推进。不得根据提交量下降或本轮 P95 单独推算实机性能。
