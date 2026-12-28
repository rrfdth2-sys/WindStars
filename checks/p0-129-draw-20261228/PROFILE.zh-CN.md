# P0-129 · 首版的 CPU 开销与回退

**HOLD。** 此页仅对应补丁 `071942d9`，开启后的 Web 清单前缀为 `8910c928`。提交调用减少约六成，但首轮短测显示整理队列花掉了省下的时间。本次额外插入分段标记以定位原因，样本太少，不能据此认定 P95 回归或帧率提升。

[首版报告及原脚本的永久快照](https://github.com/rrfdth2-sys/WindStars/blob/fbe211e516f3f663bbc0e3159642de1f09ee72e7/checks/p0-129-draw-20261228/PROFILE.zh-CN.md)。当前目录的候选补丁、计时和像素结果已另行更新，本页中的数值只用于解释早期取舍。

## 复核环境

同 [普查](https://github.com/rrfdth2-sys/WindStars/blob/fbe211e516f3f663bbc0e3159642de1f09ee72e7/checks/p0-129-draw-20261228/SELECTION.zh-CN.md) 的 R8-63 高档入口，1912 × 948、4× MSAA、24 位深度、DPR 1、晴天 9.10 停流、关闭自适应，保留原震动与模糊设置。新建独立离线配置，在 Chromium 158 / SwiftShader 软件渲染上运行。原入口校验及 7,784 个保护对象、两处挡架、车辆、升降机、拒绝路由、骨骼和动画检查通过。模拟逻辑保持原样，12 个样本均为 6 步、106 个活动保护对象。每帧校对画布、画质、两处挡架、原解算调用数、绘制数及三角数。未观察到 WebGL 错误或上下文丢失。

A 与 B 共用同一已预热的候选构建，A 直接调用原渲染函数，B 启用合批和分区。先按 ABBA 静止 4 帧。用真实右键拖动事件分别经过 59、118、176、235 像素的水平偏移，再以相反顺序和相反路径返回。在每次浏览器标记为受信的移动事件之后采集第一帧，同一角度配对。未改相机、存档、物理步长或帧时钟。两路程序数一直为 144，当前短测没有观测到新增程序。完整地表、地下、载人和首次冷转镜尚未覆盖。

## 诊断结果

[逐帧记录](https://github.com/rrfdth2-sys/WindStars/blob/fbe211e516f3f663bbc0e3159642de1f09ee72e7/checks/p0-129-draw-20261228/samples.csv)及 [分位数](https://github.com/rrfdth2-sys/WindStars/blob/fbe211e516f3f663bbc0e3159642de1f09ee72e7/checks/p0-129-draw-20261228/score.json)中，主通道计数包含阴影，独立的后处理每帧 1 次、2 个三角面。CPU 指标来自同一 Chromium 渲染主线程的时间戳。选择窗口从进入镜面渲染到后处理结束，回调另取包含窗口的 FireAnimationFrame 线程时间。以下阶段表采用偶数中位数取中间两项均值，括号为最大值，单位毫秒。各行分别取中位数，不能直接相加还原总计。

| 分段 | A，6 帧 | B，6 帧 |
| --- | ---: | ---: |
| 镜面矩阵更新 | 5.858（6.643） | 6.304（6.956） |
| 镜面排序后到阴影入口 | 0.017（0.054） | 7.011（8.741） |
| 镜面阴影返回后至视图结束 | 24.760（30.414） | 18.581（31.786） |
| 主画面矩阵更新 | 6.189（6.676） | 6.364（6.868） |
| 主画面排序后到阴影入口 | 0.013（0.029） | 6.237（7.880） |
| 主画面阴影返回后至视图结束 | 24.136（36.768） | 19.216（46.993） |
| 两视图与调色的总 CPU | 87.056（125.044） | 89.557（142.228） |

[分段明细](https://github.com/rrfdth2-sys/WindStars/blob/fbe211e516f3f663bbc0e3159642de1f09ee72e7/checks/p0-129-draw-20261228/profile.json)显示，两视图排序后新增的合批规划、矩阵整理、代理投影和上传等耗时合计约 13.2 毫秒，绘制阶段相应减少约 11.1 毫秒。下一步优先压缩上传次数，核对镜面与主画面间所有场景变换后再考虑复用。

[分场景的 P50/P95](https://github.com/rrfdth2-sys/WindStars/blob/fbe211e516f3f663bbc0e3159642de1f09ee72e7/checks/p0-129-draw-20261228/score.json)使用与原机一致的最近秩法。仅 2 对静止样本、4 对转镜样本，故每组 P95 都等于最大值。静止 P50 从 4,848 次绘制降至 2,028，转镜从 4,977 降至 1,872。转镜 CPU P95 从 125.044 变为 142.228 毫秒。软件 GPU 排队使部分墙钟超过 10 秒。记录保留了全部长帧，raf 已对齐到下一帧起点。不要将本机位诊断结果换算为 RX 7700S 真实帧率。小样本配对重采样仅供描述。

## 可撤销性

[默认关闭](https://github.com/rrfdth2-sys/WindStars/blob/fbe211e516f3f663bbc0e3159642de1f09ee72e7/checks/p0-129-draw-20261228/off.json)和[完全撤销补丁](https://github.com/rrfdth2-sys/WindStars/blob/fbe211e516f3f663bbc0e3159642de1f09ee72e7/checks/p0-129-draw-20261228/reverse.json)两次独立生产构建均与原版 101 项 Web、17 项运行时组件及启动器逐字节相同。撤销后原版 854 项源码的根指纹也完全相同。地图、物理、发布和双挡架限制维持原状。

```sh
python3 -B verify.py
python3 -B serial.py "$NEW/on/runner" "$CHROMIUM" "$DIAGNOSTIC" clock 1912x948 ABBA still,sweep 48 profile
python3 -B diagnose.py "$DIAGNOSTIC"
python3 -B score.py on.json "$NEW_SUMMARY" "$DIAGNOSTIC"
```

首条命令只读取公开的脱敏结果。其余命令要求 [独立构建环境](https://github.com/rrfdth2-sys/WindStars/blob/fbe211e516f3f663bbc0e3159642de1f09ee72e7/checks/p0-129-draw-20261228/BUILD.zh-CN.md) 和新私有目录。原始轨迹含场景位置，不随报告上传。[真机入口](https://github.com/rrfdth2-sys/WindStars/blob/fbe211e516f3f663bbc0e3159642de1f09ee72e7/checks/p0-129-draw-20261228/RX.zh-CN.md)另列，未在本环境进行 Windows 正向验证。
