# P0 第 3 阶段 · 停稳道岔的实例化

以 01、02 的精确补丁为前置。本次只处理三组实测双臂 S43 活动钢件。处于停稳档位时，按材质实例化先前的可视矩阵。扳动并进入物理更新后，使用原钢件逐段绘制。锁定后复制原模型实际收到的姿态，重新计算包围球。未改占用判断、运动、刚体、原插销、授权、静态轨、端挡或存档。使用 VITE_WS_PRIVATE_P0_POINTS=1 才能在指定统一地图生效。默认不设和显式关闭时，完整清单与修改前相同。

## 证据

在原生 Rapier 世界通过实测线路与一个合成阻挡体检查三组机构，每组各 115 步。阻挡时拒绝扳动，移开后往返锁定成功。开关两侧的逐步物理摘要相同。见 native.json。

真实全图离线入口中，低画质草原、换乘站和地下潮台及草原 Q1 均同时启用 02 的两项优化。每场景对照 81 条射线及原碰撞状态、8 个合成旧键、封闭入口与三条铁路服务。所有对照来自同一合成档和同一画质。同步重绘只在审计构建生效。捕获完整原帧后保持时钟、镜头与物理不动，先重复当前绘制，再复原 CC0、Forge 和三组道岔绘制原图。比较 WebGL RGB 缓冲区。PNG 是另一次异步抓取，不能代表这一像素对照。

| 场景 | 原绘制 → 候选 | 三角面 | 同帧 RGB 不同像素 | 最大通道差 |
|---|---:|---:|---:|---:|
| 草原 Q0 | 5,541 → 4,317 | 2,953,613 → 2,660,553 | 0 / 235,733 | 0 |
| 换乘站 Q0 | 1,844 → 1,392 | 1,332,967 → 633,462 | 0 / 235,733 | 0 |
| 潮台 Q0 | 111 → 97 | 1,099,381 → 472,873 | 0 / 235,733 | 0 |
| 草原 Q1 | 11,382 → 8,940 | 6,292,974 → 5,677,016 | 1 / 319,200 | 6 / 255 |

候选重复渲染的四次自对照都无不同像素。Q1 有一个像素与原路径不同，未证明逐像素完全相同。异步抓取的草原 Q0 PNG 哈希不同，另三组相同。所有 324 条射线、碰撞清单和 4 组角色、相机、四元数均无差异。独立绘制检查每组核对 1,182 个实例矩阵。

第一次串行采样在 Q1 完成后被中断。保留第一份回执及其 SHA-256 和未完成条目的状态，另起单浏览器补齐其余三组。receipt.json 的 metadata 逐项记录来源，probes.json 按摘要去重。只对通过全部断言的 4 组计数。计时、Q2/Q3、移动列车全程、Android 和真实玩家档未由本阶段验证。

## 复现

与 01、02 相同，使用匹配 SHA-256 的本机独立源码和私有离线输入。使用未占用的标签。先重现 survey-a 与 survey-b 中的对照场景，或在修正过的 02 脚本用 survey-off 的四个场景建立基线。以下方式在一次串行采样中复现四组。

~~~text
node node_modules/typescript/bin/tsc --noEmit --pretty false --incremental false
node tests/p0-points.mjs
node tests/p0-build.mjs points-off off
node tests/p0-build.mjs points-default default
node tests/p0-build.mjs points-a combined audit
node tests/p0-build.mjs points-clean combined
node tests/p0-web.mjs points-replay audit points-a/meadow/1 points-a/meadow/0 points-a/yard/0 points-a/tide/0
node tests/p0-compare.mjs points-replay
~~~

回退时移除 VITE_WS_PRIVATE_P0_POINTS 并重建。完整回退还应移除 02 的两个变量。精确源码回退应从最近阶段开始，依次对哈希匹配的副本检查并反向应用 changes.patch。
