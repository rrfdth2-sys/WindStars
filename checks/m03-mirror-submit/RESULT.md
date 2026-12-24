# M03 · Q1 水面反射合批

**性能 HOLD，默认关闭。** 建议 M02 继续沿用原配置。开启后本次提交中位数由 49.4 升至 57.0 毫秒，帧率由 2.86 降至 2.43 FPS。

**绘制和画面 PASS**　草地原机位的单帧绘制从 6,635 降至 4,332，减少 2,303 次（34.7%）。三角面数、主画面和阴影绘制量不变。整帧和反射纹理逐像素比较 RGB，均无差异。仅限本机此机位。

## 核心接入

- 基准是 P0-14 [7ee4e106](https://github.com/rrfdth2-sys/WindStars/commit/7ee4e106d897eaca7d7da8b48dea2b1641c50a6f) 全图，加上 [5c06ce2](https://github.com/rrfdth2-sys/WindStars/commit/5c06ce22cfc652ad7afcfe46483022dbfa714515) 的主视图合批。保留原封闭 Forge、原分辨率及全图构建配置。缺少主视图合批时先按[上一阶段说明](../m03-render-batch/RESULT.md)应用[上一补丁](../m03-render-batch/runtime.patch)。
- 本次只取 [runtime.patch](runtime.patch)，3,615 字节，SHA256 `a9f10fa4e0b10e63cb55b7f58cc64d6d9928df732b6c76e112cc12aca2b19952`。修改 `src/sky.ts` 和 `src/world/m03-static-submit.local.ts`。核对[输入](before.json)与[输出](patch.json)指纹。另 808 个固定文件未改。
- 在原 `tools/m02-unified-web.mjs` 的构建进程保留 `VITE_WS_PRIVATE_P0_YARD_SAMPLES=1`、`VITE_WS_PRIVATE_M03_STATIC_SUBMIT=1`，新增 **`VITE_WS_PRIVATE_M03_MIRROR_SUBMIT=1`**。省略新变量即关闭，此时保留上一阶段主视图能力。P0 测试包装器会过滤外部变量，[build.cjs](build.cjs) 演示如何传入。
- 先在独立全图副本执行下方命令。`$patch` 指向此目录的绝对补丁路径。回退时先移除新变量并重建。需要撤源码时先检查再逆用，从最新补丁开始。入口或原文件指纹不符时暂停核对。

```powershell
git -c core.autocrlf=false apply --check --whitespace=error-all "$patch"
git -c core.autocrlf=false apply --whitespace=error-all "$patch"
# 只在回退时执行
git -c core.autocrlf=false apply --reverse --check "$patch"
git -c core.autocrlf=false apply --reverse "$patch"
```

## 证据

[上轮分类](before.json)显示 Q1 反射有 4,280 次绘制，其中 2,614 次属于同一站场的 Lambert 箱体。仅在原水面反射相机与原目标绑定、阴影自动更新已关闭时复用同一实例池。逐物件按镜面视锥、深度、材质对象与几何体筛选，保留原排序。深度不足 96 米的物件、阴影物件及不符合条件的对象走原提交。没有将主视图的可见性结果套给镜面。相机和实例状态在 finally 中恢复。未调整视距、水面尺寸、材质、UV、光照、地图或物理。

[实帧](screen.json)使用独立无头 Edge 159、RX 7700S D3D11、原全图合成 v2 夹具。草地 Q1 第 31 步，相机坐标、四元数和视口与上轮完全一致。先读真实启用帧，在同一步重放原镜面与启用镜面。首次和重放都读取主帧及独立的非空反射纹理。

| 同帧统计 | 关闭 | 启用 | 两侧三角面 |
| --- | ---: | ---: | ---: |
| 反射 | 4,280 | 1,977 | 2,188,349 |
| 主画面 | 2,192 | 2,192 | 2,558,618 |
| 阴影 | 163 | 163 | 519,081 |
| 总计 | 6,635 | 4,332 | 5,266,048 |

反射中 2,313 件箱体合为 10 批，另保留 301 次原提交。反射调用减少 53.8%。整帧 760 × 420 共 319,200 像素，反射 512 × 320 共 163,840 像素。两种比较中两幅图的 RGB 差异数与最大通道差均为 0。审计构建专用于测像素，计时使用独立无审计构建。

碰撞体 66,225 个，刚体 1,414 个。静态位置、句柄、阻挡与 81 条射线摘要和上轮一致。两个挡架有效，1,182 段道岔姿态、3 个服务归属、8 个合成旧档键通过。无页面错误或请求失败。[原生 Three.js 夹具](guards.json)在开关两种状态各派发 7 次，覆盖异常恢复、错误目标、阴影刷新、镜面变位与主相机恢复。

[关闭构建](off.json)与 5c06ce2 的 93 份文件逐字节一致，27,973,760 字节。[开启构建](on.json)同为 93 份，增加 339 字节。70 份非代码文件摘要相同。[早期方案](prior.json)关闭后仍增加 28 字节，已弃用。Windows 本地验证期间有一次检测到其他测试启动而自动中止，未纳入对照。

## 性能 HOLD · 保持默认关闭

[实际逐帧回执](timing.json)来自独立 Edge 中的原游戏性能面板按钮，关闭和开启顺序各 10 秒。均为 760 × 420，DPR 和渲染倍率均为 1，摄像机无输入。提交计时范围从 `sky.reflect` 前至主画面提交结束，使用浏览器端墙钟，未使用 GPU 计时查询。

| Q1 原游戏面板 | 关闭 | 开启 |
| --- | ---: | ---: |
| 采到帧数 | 28 | 24 |
| 绘制 P50 | 6,586 | 4,285 |
| 三角面 P50 | 5,190,116 | 5,190,466 |
| 提交 P50 / P95（毫秒） | 49.4 / 53.9 | 57.0 / 73.6 |
| 模拟 P50 / P95（毫秒） | 283.5 / 332.5 | 336.0 / 384.3 |
| Rapier P50（毫秒） | 234.0 | 279.8 |
| 帧间隔 P50 / P95（毫秒） | 342.6 / 397.7 | 402.2 / 465.8 |
| FPS | 2.86 | 2.43 |

这两个独立时间窗中，游戏在推进，采样时刻和帧数不同，面数中位数也略有差异。几何和像素等价性只按上面的同一步实帧评价。两组每帧都有 6 次固定步、求解与步查询，各计 168 和 144 次。两组已记录的固定步、求解与步查询计数逐帧相等，未改原步进策略。

逐帧累加各项再除以累计帧内耗时，关闭和开启的模拟分别占 84.49% 与 84.60%，其中 Rapier 占整帧的 69.65% 与 69.47%。提交分别占 14.44% 与 14.34%。全部 52 帧的提交时间都超过 60 FPS 的整帧预算 16.67 毫秒。

**绘制次数降低，但本次提交耗时和帧率都变差。** 两组模拟耗时也明显不同，单次串行对照无法把退化归因到某个环节。当前主要耗时仍在模拟。建议综合版保留上一阶段，暂不打开本开关。此次没有改 P0 物理或任何轨道、联锁、存档逻辑。不以构建启动耗时推断冷热启动表现。

## 复现边界

**PASS**　[正反向检查](patch.json)在 5c06ce2 原输入以及 M02 的 Unified-Core-7ee4e10、Unified-Map-7ee4e10 入口副本上执行。仅复制核验所需文件，未改动 M02 目录。专属分支 `feature/local-m03-exploration-art-20261224` 已回读[运行改动](https://github.com/rrfdth2-sys/WindStars/commit/a2fd85d2b4867ca8359457edad2daab37a594d04)、[像素回执](https://github.com/rrfdth2-sys/WindStars/commit/5922bc61fef26759a9852f5efe4632d9edb81798)及[计时回执](https://github.com/rrfdth2-sys/WindStars/commit/df2ce41d6dd7bcb1984a8be4fe0b4f45a9a44ed3)。

**NOT RUN**　M02 两套实际整合运行、P0 后续物理版本联用、其他机位、Q0 重测、Q2/Q3、持续驾驶、触控、GPU 计时器、真实存档、Android 和签发。Q0 原入口不调用有效反射，未重复跑旧关卡。正式晋升与全局流畅度仍为 **HOLD**。

以下在 Windows M03 的独立副本执行，保留上轮私有主机、ordered 回执、依赖、本地全图输入和 M02 两套原始锚点。本轮 `private` 由脚本新建。脱敏仓库不包含原始私有资源，单独检出无法生成世界。复测时先确认 P0 和 M02 的独立浏览器空闲。失败时停止本次序列，保留证据。

```powershell
$d = "checks/m03-mirror-submit"
$patch = (Resolve-Path "$d/runtime.patch").Path
node "$d/stage.cjs"
git -C "$d/private/host" -c core.autocrlf=false apply --check --whitespace=error-all "$patch"
git -C "$d/private/host" -c core.autocrlf=false apply --whitespace=error-all "$patch"
node "$d/patch.cjs"
node "$d/guards.cjs"
node "$d/build.cjs" tsc stock=off reflection=audit enabled=on
node "$d/web.cjs" glass audit reflection/meadow/1
node "$d/report.cjs" screen glass
node "$d/web.cjs" meter timing stock/meadow/1 enabled/meadow/1
node "$d/report.cjs" timing meter
```

[实帧核验脚本](report.cjs)与[隔离浏览器脚本](web.cjs)保留原始输入摘要及数值，不上传模型、图片、用户档案或构建产物。
