# P0 第 2 阶段 · 地表实例与 48 米视觉分块

已核验本机基础快照，按第 1 阶段、第 2 阶段顺序回放。保留原 CC0 的距离和 LOD、颜色、材质、风摆、RiderSight 的原对象可见性。渲染前按相机合并同几何、同材质、同阴影和颜色布局的可见数据。日光阴影使用原投影物。Forge 复用已有 c03-forge-visual-tiles 的原文件，SHA-256 为 446fb042ba4997ddf094b13759fd56f10e0233fe913c90bde3ff49bee1f4f72b。仅按 48 米可见格搬运矩阵，单个材质不因格数线性增加调用。无碰撞体停用、存档协议变更、LOD 阈值调整或路线授权。

| 实际离线入口，固定合成档 | 原绘制 → 候选 | 原三角面 → 候选 | 独立 PNG 哈希 |
|---|---:|---:|---|
| 风语草原 Q0 | 5,541 → 5,490 | 2,953,613 → 2,660,553 | 相同 |
| 换乘站 Q0 | 1,844 → 1,815 | 1,332,967 → 633,462 | 相同 |
| 潮台地下 Q0 | 111 → 97 | 1,099,381 → 472,873 | 相同 |
| 风语草原 Q1，含反射和阴影 | 11,382 → 11,286 | 6,292,974 → 5,677,016 | 不同，待同步复核 |

低画质草原 CC0 布景从 67 次、450,294 面减至 16 次、295,138 面。4 组原摄像机和角色位置相同。所有 324 条射线和记录的碰撞体、原挡车、升井及旧档检查前后相同。逐通道比对实际提交的矩阵和颜色，没有漏掉参考视锥内的实例，未发现新增的非法矩阵。换乘站保留一个风摆扩张边界上的额外实例。Q1 两次 PNG 采集没有同步动画时刻，图像差异保留为 HOLD，不据此声称视觉等同。所有计数均为单帧，帧率、Android、真机热稳定性未测试。高画质和全档覆盖未测试。

## 重现

原本机快照、锁定依赖和外置只读输入要求见阶段 01。下列命令使用从未占用的标签。旧脚本第一次尝试的 HOLD 已单独保留。对照版使用第 1 阶段的 survey-off。原生检查采用 627 个实测植被坐标与合成几何。真实隐私资产只在本机离线入口使用。

~~~text
node node_modules/typescript/bin/tsc --noEmit --pretty false --incremental false
node tests/p0-surface.mjs
node tests/p0-build.mjs surface-default default
node tests/p0-build.mjs surface-off off
node tests/p0-build.mjs surface-a on audit
node tests/p0-web.mjs survey-b audit survey-off/yard/0 survey-off/tide/0 survey-off/meadow/1
node tests/p0-web.mjs surface-a audit surface-a/meadow/0 surface-a/yard/0 surface-a/tide/0 surface-a/meadow/1
node tests/p0-compare.mjs surface-a
~~~

仓库保留增量 changes.patch、哈希 manifest.json、原始脱敏计数 receipt.json、按摘要去重的原始射线 probes.json 和 native.json。Windows 默认构建、显式关和修改前的 93 个文件清单哈希完全一致。两项开关分别为 VITE_WS_PRIVATE_P0_SURFACE 和 VITE_WS_PRIVATE_FORGE_VISUAL_TILES，均默认禁用。回退时取消两项环境变量并重建，或逆序反向应用本地增量补丁。
