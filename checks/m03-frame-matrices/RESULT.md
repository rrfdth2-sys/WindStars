# M03 · Q1 反射与主画面共用同帧世界矩阵

**PASS**　同一全图机位的 CPU 提交和 GPU 查询耗时下降。绘制、面数和像素保持一致。  
**HOLD**　整机帧率和正式接入。此处只测一次固定游戏帧的两段渲染，未计入持续运动和物理。开关默认关闭。

## M02 接入与回退

只需 [runtime.patch](runtime.patch)，1,973 字节，SHA256 `47add88b8e51099dee70979066b0df17ee8e716dd53e0b260b4eec7843db999d`。改动仅涉及 `src/main.ts`、`src/sky.ts`。保留 [5c06ce2 静态提交](../m03-render-batch/RESULT.md) 的主画面路径及 P0-14 原全图配置。**保持 [299805f 反射合批](../m03-mirror-submit/RESULT.md) 关闭**，无需安装该补丁。

| 全图构建子进程变量 | 设置 |
| --- | --- |
| `VITE_WS_PRIVATE_P0_YARD_SAMPLES` | 保持 1 |
| `VITE_WS_PRIVATE_M03_STATIC_SUBMIT` | 保持 1 |
| `VITE_WS_PRIVATE_M03_MIRROR_SUBMIT` | 省略或 0 |
| `VITE_WS_PRIVATE_M03_FRAME_MATRICES` | 设 1 启用，省略即回退 |

沿用 `tools/m02-unified-web.mjs` 和原统一全图、封闭 Forge、地形及光照配置。P0 包装器过滤外部变量，参见 [build.cjs](build.cjs) 的子进程注入。应先在独立副本核对[原始指纹](before.json)和[正反向检查](patch.json)。若缺少前置合批，先按上一阶段说明套用[原主画面补丁](../m03-render-batch/runtime.patch)。主入口或依赖版本变动时重新审查。以下 `$patch` 指本补丁绝对路径。

```powershell
git -c core.autocrlf=false apply --check --whitespace=error-all "$patch"
git -c core.autocrlf=false apply --whitespace=error-all "$patch"
```

移除新增变量并重建即可退回。需要撤销源码时，在同一副本核对后逆用本补丁。

```powershell
git -c core.autocrlf=false apply --reverse --check "$patch"
git -c core.autocrlf=false apply --reverse "$patch"
```

## 为什么可以复用

Three.js 0.180.0 在每次渲染前递归更新场景，随后单独更新没有父节点的相机，再做可见性选择和提交。[原生站场](native.json)的 3,503 个节点重复更新一次，触发 3,503 次局部矩阵合成及 3,502 次乘法，前后世界矩阵的 SHA256 相同。16 次第二遍计时 P50 为 0.430 毫秒，P95 为 0.974 毫秒。此项只覆盖站场。

全图审计场景中共有 18,015 个节点，含测试用对照对象。原反射和主画面两次更新之间，只有天空球的世界矩阵变化。候选保留反射时的全场景更新，在天空移回主相机后单独更新天空，仅在这次同步主画面提交时跳过第二遍全树更新。即使提交抛错也通过 `finally` 恢复。开关两侧主画面 18,015 个世界矩阵逐元素相同。

每个新帧都重新更新。相机、视锥、LOD、阴影和反射保持原路径，没有缓存上一帧的可见集合。原水面范围、分辨率、材质、几何、近景、灯光、地图访问、轨道、挡架、碰撞、联锁及存档逻辑均未改。若以后新增会在两次提交之间移动物体的回调，须先停用本开关并复测矩阵一致性。

## 实帧与时间

[逐次数据](measurements.json)来自独立无头 Edge 159.0.4402.78、RX 7700S D3D11，Windows 上的原全图入口。使用合成 v2 夹具，草地 Q1 第 31 步，镜头约为 (−0.000106, 20.475389, 121.208168)，精确位置和四元数见回执。主画面 760 × 420，反射 512 × 320。

| 正视通道 | 关闭绘制 | 开启绘制 | 关闭面数 | 开启面数 |
| --- | ---: | ---: | ---: | ---: |
| 反射 | 4,280 | 4,280 | 2,188,349 | 2,188,349 |
| 主画面 | 2,192 | 2,192 | 2,558,618 | 2,558,618 |
| 阴影 | 163 | 163 | 519,081 | 519,081 |
| 合计 | 6,635 | 6,635 | 5,266,048 | 5,266,048 |

分通道计数来自本次实际帧和 5c06ce2 同机位基准。本次 40 个交错计时样本逐一核对合计。首次实际帧与同一步关闭重放、开启重放一致。

| 画面 | 主画面 RGB 差异 | 反射 RGB 差异 | 两侧相同的绘制 / 面数 |
| --- | ---: | ---: | ---: |
| 正视 | 0 / 319,200 | 0 / 163,840 | 6,635 / 5,266,048 |
| 原地转 180° | 0 / 319,200 | 0 / 163,840 | 317 / 1,757,250 |
| 转回 | 0 / 319,200 | 0 / 163,840 | 6,635 / 5,266,048 |

转向后先渲染候选，主画面相对原方向有 319,192 个像素变化。所有成对比较的最大 RGB 通道差均为 0。比较使用原始帧缓冲和反射纹理，只发布数值。

| 耗时（毫秒） | 关闭 P50 | 开启 P50 | 关闭 P95 | 开启 P95 |
| --- | ---: | ---: | ---: | ---: |
| CPU 渲染提交 | 58.60 | 52.30 | 78.80 | 67.40 |
| WebGL GPU 计时查询 | 38.98 | 33.19 | 53.48 | 42.64 |
| CPU 开始至单像素同步读回完成 | 59.50 | 53.00 | 79.70 | 68.60 |

同一帧预热 4 次后，在一个审计构建中重放原入口。10 组各 4 次，按 ABBA 与 BAAB 交替，A 关闭，B 开启。各 20 次，分位数取向上取整的秩次。17/20 对及 9/10 组的 CPU 提交更快。CPU 时间仅含原反射与主画面提交，读回在计时区外。GPU 使用 `EXT_disjoint_timer_query_webgl2`，40 个有效结果。查询区间可能含等待 CPU 提交的空隙，不能把差值直接归作着色器省时，CPU 与 GPU 时间也不能相加。

本机位 CPU 提交 P50 降低 6.30 毫秒（10.8%），P95 降低 11.40 毫秒（14.5%），仍超过 60 FPS 的 16.67 毫秒预算。重放未推进游戏，不与旧版 10 秒面板跨窗口比较，不能换算持续 FPS。

## 交付边界

- **PASS**　类型检查、[15 项保护用例](guards.json)、810 份固定输入仅两份改动、原始副本及 299805f 反射关闭副本正反套用。M02 的 Unified-Core-7ee4e10 和 Unified-Map-7ee4e10 只在复制出的真实入口锚点上验证前置和本次补丁，未写入 M02。
- **PASS**　[关闭构建](stock.json) 93 份文件共 27,973,760 字节，与 5c06ce2 逐字节相同。[开启构建](live.json) 93 份共 27,974,041 字节，增加 281 字节。70 份非代码文件摘要一致。[首版](prior.json)关闭后多 12 字节，已弃用。
- **PASS**　原帧含 66,225 个碰撞体、1,414 个刚体、81 条射线、2 个有效挡架、1,182 段道岔姿态、3 个服务归属和 8 个合成旧档键。句柄、静态位置、阻挡及射线摘要匹配原机位。页面错误和请求失败均为 0，有 1 条初始化参数弃用警告。
- **NOT RUN**　独立无审计构建的持续 FPS、其他机位和水面范围、Q0/Q2/Q3 浏览器实帧、真实操作与驾驶、M02 综合版、后续 P0 物理联用、真实存档、Android、签发。

## 本地重现

在保留上轮私有全图主机、输入、依赖、提交回执和 M02 锚点的独立 M03 副本执行。此轮 `private` 需由脚本新建。GitHub 不包含私有素材和构建产物。浏览器步骤只在 P0、M02 空闲时运行，发现新占用即停止。任一步失败即停止核查。

```powershell
$d = "checks/m03-frame-matrices"
$patch = (Resolve-Path "$d/runtime.patch").Path
node "$d/stage.cjs"
node "$d/native.cjs"
git -C "$d/private/host" -c core.autocrlf=false apply --check --whitespace=error-all "$patch"
git -C "$d/private/host" -c core.autocrlf=false apply --whitespace=error-all "$patch"
node "$d/patch.cjs"
node "$d/guards.cjs"
node "$d/build.cjs" tsc stock=off live=on paired=audit
node "$d/web.cjs" matrix audit paired/meadow/1
node "$d/report.cjs" matrix
```

专属分支 `feature/local-m03-exploration-art-20261224` 已回读[原生归因](https://github.com/rrfdth2-sys/WindStars/commit/3ded12486a2b4de0a2e13394869c563628be1623)、[源码和构建](https://github.com/rrfdth2-sys/WindStars/commit/ee730d097c45b20138834224a1a864b35d911d02)、[同帧报告](https://github.com/rrfdth2-sys/WindStars/commit/d2a3d17c7bddfe8bac65fe0245ccd5fd2ce24630)。建议在综合版单独试开，保持旧反射合批关闭，测持续运动和整机帧时间后再决定是否晋升。
