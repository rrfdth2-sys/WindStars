# 风语草原 · M04-A

本分支从 develop 的协作文档基线分出。工程验证使用 2026-12-23 恢复包的完整 R8 ON 独立副本。游戏内默认关闭本专项。正式地图、角色、签发、旧档、铁路及其他专项保持原状。不得覆盖已有工作树。

## 施工前记录

| 原地形 L0，单位米 | [风梳双岩](receipts/windcomb-before.json) | [霞荫花湾](receipts/petalshade-before.json) |
| --- | --- | --- |
| X / Z | −38 至 −19 / 114 至 135 | −63 至 −42 / 111 至 132 |
| Y 地表 | 14.966 至 21.082 | 7.436 至 16.306 |
| 网格落脚通过 / 采样 | 1,391 / 1,677 | 1,646 / 1,849 |
| 原胶囊净空通过 | 1,391 | 1,644 |
| 湿点 | 0 | 0 |
| 到地表铁路轴线的保守平距 | 107.246 | 130.430 |
| 到银岭最近泊位的平距 | 296.030 | 291.612 |
| 原生地物 | 岩 253、724，阔叶树 171 | 岩 4、514，花树 141 |

对实际一米地表三角形和 Rapier 流式地形按 0.5 米格采样，最大差 0.00000095 米。原有树石会使部分点不能站立。原生 canStand 使用较小检查胶囊，另用角色原胶囊复核。保留两类正负样本。风语草原起步点为 [0,18.27968,115]，附近有风铃花径、界石与原始 trail。两个框内没有铺装新路。回执中的路线是原地形测量点，连续通行另验。

只读 M02 测绘数据核对 R8 ON 95 文件、27,962,788 字节及 104 条分段轴线。全区矩形到每条轴线量化采样点的最近距离扣除半条最长弦与 2 毫米余量。不是车辆扫掠包络或通行授权。原 0–5.8 米 ARCHIVED NO-GO、井口挡架、Forge 10 区两端挡架保留。避免镜月北岸、溪风、银岭站场。

## 输入与复算

1. 用全新独立工作目录复制恢复根目录的 `review/source-c03-region-r8-yard-occupancy`，使用已锁定 Node 24、Three r180、Vite 6.4.6、Rapier 0.17.3 和验证用 `@napi-rs/canvas`。从本分支复制 `tools/m04-a`、`tests/m04-a-*.mjs` 到副本相同位置。当前目录在副本根。
2. `RECOVERY` 指向只读恢复根，含 field-habitat-v1、flora.json、return.json、shaft.json、c03-donor、c03-composite-r8-on 及其回执。`RAILS` 指向 [M02 测绘数据](https://github.com/rrfdth2-sys/WindStars/tree/feature/cloud-m02-rail-cartography-20261224/checks/m02/cloud-rail-cartography-20261224/data)。输入散列固定在 [pins.mjs](../../tools/m04-a/pins.mjs)。无私有输入时停止，不能构造替代地图。
3. 使用新建目录，文件存在会拒绝覆盖。

```sh
mkdir -p "$OUT/before"
node tests/m04-a-survey.mjs "$RECOVERY" "$RAILS" "$OUT/before"
node tools/m04-a/build.mjs "$RECOVERY" "$OUT/r8-off"
```

原生运行加载真实 WorldCore、Adventure、角色、E09 资源、E10-B 和村落，调用 mountM02Landscape、openM02WorldRail 以及原 Forge 冷区入口。Node 中仅以内存替代存储，以 Canvas 适配界面，以空纹理替代未转码的笔触 KTX2，不进行 GPU 绘制。资源统计含两级 LOD 与不可见对象。完整 Web 原始构建已从原工具入口复建并核对清单 `72eaf861ab7037f0e7b4f7d47fc77b2d1f3f3343cebc7b6fa0c3bdb29be5e98d`。此阶段浏览器实帧、Android、签发均为 NOT RUN。

## 连续行走基线

最早的路线只测端点，第一段直线擦到旧 meadow-stone 的碰撞范围，原生角色在第 37 步进入攀爬。改用东侧的 [0.25, 18.78654, 118.5] 作为测试拐点后，复算两处网格、相机与路线。只有该拐点和法线记录变化。旧石标、碰撞与通道未改。

`node tests/m04-a-walk.mjs "$RECOVERY" "$RAILS" "$OUT/walk-before.json"` 在独立进程从风语草原出发，以 60 Hz 固定步实走，经过双岩之间和花湾树下后原路接回起步点。三步落地后其余 1,958 步保持接地，墙面接触、攀爬、入水、飞行均为零。返回后 Forge 52,211 个冷区对象与挡架状态保留。参见 [36 段坐标、逐步轨迹摘要与端点](receipts/walk-before.json)。固定步是模拟频率，不能作设备性能数字。
