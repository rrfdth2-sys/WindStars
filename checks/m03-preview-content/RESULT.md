# M03 × M04-C 内容接入回执

**PASS**　本机 M02 车内视角版独立副本上的补丁复演、默认关闭清单、联用编译和原生几何检查。**HOLD**　综合预览晋升及既有站场、洞口问题。M02 正在集成的其他核心改动没有加入这次副本。

## 交给 M02 的最小内容包

只取 [runtime.patch](runtime.patch)，71,246 字节，SHA256 `4269f316df47cae39142f50f7bb36a235daff9e5c05d17891782ca43b132e79b`。在独立的 Windows 完整世界工作副本使用。先核对 [replay.json](replay.json) 的 `cabin.starting`，其中主入口 SHA256 为 `6bc3bc7edea5c6c889453e6a240df4861b273c9c10a7bdc2f0c8d2a294c9babb`。若 M02 已更新主入口，先审查偏差，在新副本单独检验。任何冲突都保留原文件，禁止覆盖入口、使用拒绝片段强行应用或叠加旧 M03 补丁。

从 M02 隔离副本根目录执行，`$patch` 指向已核对的本地补丁绝对路径。每步成功后再继续。

```powershell
Get-FileHash -LiteralPath $patch -Algorithm SHA256
git -c core.autocrlf=false apply --check --whitespace=error-all "$patch"
git -c core.autocrlf=false apply --whitespace=error-all "$patch"
```

补丁包含 12 个运行文件。M03 只加三个模块、原矿灯部件导出、主入口挂载与原帧回调。M04-C 只加五个配方和装配文件、原村落入口与 Vite 显式零值设置。没有打包器、车辆、轨道、物理、正式地图或存档改动。原始 Windows 世界与 M02 车内视角副本均通过正向应用及反向逐件还原。原始世界仅做补丁验证。完整构建和下述原生测试均使用后者。

沿用原 R20 私有 M02 unified、封闭 Forge、既有庭院、竖井和 V2 副本配置，保留 `WS_PRIVATE_R20_SAFE_BOARDING=1`、`WS_PRIVATE_R20_CABIN_VIEW=1`。入口为 `tools/m02-unified-web.mjs`，全套参数见 [build.cjs](build.cjs)。不要设置 Android 铁路预览或旧河畔观景试验。只在构建子进程按需追加以下开关。

| 变量 | 置 1 后 |
|---|---|
| `VITE_WS_PRIVATE_M03_CREEKWIND_FORK` | 溪崖岔口灯石 |
| `VITE_WS_PRIVATE_M03_MIRROR_NORTH` | 镜月湖北岸月弦观景架 |
| `VITE_WS_PRIVATE_M03_JADE_LINK` | 原车停妥时在既有路线栏显示方向提示 |
| `VITE_WS_PRIVATE_M04_C` | 溪风村西侧民居、偏檐木作小屋共用的立面与瓦面细节 |

回退时移除四个变量并重编译。需恢复源码时在对应副本依次执行 `git -c core.autocrlf=false apply --reverse --check "$patch"` 和 `git -c core.autocrlf=false apply --reverse "$patch"`，核对起始哈希。主入口另有修改时先检查上下文。全程保留原素材与旧档。

## 本机私有依赖

所有路径以 `WindStars-Local-20261223` 为根。游戏继续从 `inputs/field-habitat-v1/web/v01f/` 的 `b/ws_v01b_cottage_single_s101_lod0.glb`、`facades/ws_v01b_side_lean_v1_s347_lod1.glb` 读取原模型。原地形、场景、庭院、C03 与封闭路线输入保持原有路径。两栋建筑都复用现有根节点及世界矩阵，门轴由原控制器管理。

本机编辑回读文件位于 `M04-C-20261224/.m04c-local/home-v2/cw-home/r1/` 和 `M04-C-20261224/.m04c-local/store-v1/cw-store/r1/`。每处有 near、mid、trim 三个 GLB，各自的字节数、SHA256、面数与相对路径见 [native.json](native.json) 的 `assets`。六个文件已独立解析并核对原回执。只用于核验，禁止叠挂、重复乘世界矩阵或打包上传。运行补丁无需携带这些文件。原有资产准入状态保持 HOLD。

## 本次实测

- [构建回执](build.json)　TypeScript 完整检查通过。首次隔离副本漏了编辑器依赖，补入与原世界同哈希的 asset-panel.ts 和 e09-preview.ts 后通过，未缩减编译范围。
- 关闭四项时，生产入口 93 个文件、27,966,209 字节与原 `M02-Train-UX/evidence/web-stable-eye` 逐件相同。清单 SHA256 为 `3c5b58b30bf726d20bfedaed5a453d5ad435c2f1128ae37a6a3fdf28fc87534f`。
- 四项联用后 98 个文件、28,003,591 字节，增量 37,382 字节。清单 SHA256 为 `9a650578ea3421d9103ac1d4c51bee7d75dca501c558cd71dabbe5b32990281b`。70 份非 JS、非入口 HTML 文件逐件相同。三个 M03 模块由主入口引用，建筑模块由 settlement-trial 引用。额外的第五个 JS 来自 rustic-fronts 配置与装配逻辑拆分。
- [原生回执](native.json)　在同一补丁副本中，单进程挂载已有村落、场景、局部路基与真实地形。在关闭装饰的原村落上调用原装配函数，核对装配前后及撤销时的 Rapier 快照。两处 M03 由原回调在地形流入后各自实测。每次比较都固定在同一地形分区。新增碰撞体、刚体、实时点光均为 0。
- 两栋建筑的新增饰面共用 1 份无贴图材质。按 2、18、36、31、28、3 米切换，实际层级均为 0、1、2、2、1、0。两处 M03 在低画质 2、16、30 米和地下、返回近景时依次为近、中、隐藏、隐藏、近。

| 对象 | 根节点 XYZ，米 | 近 / 中 / 远可见三角形 | 近 / 中 / 远可见绘制批次 |
|---|---|---|---|
| 西侧民居 | 306, 18.916, 93 | 7454 / 2596 / 1248 | 11 / 10 / 8 |
| 偏檐木作小屋 | 349, 17.966, 90 | 7996 / 4234 / 2688 | 10 / 10 / 8 |
| 溪崖岔口 | 293.55, 21.041953, 111.42 | 678 / 330 / 0 | 3 / 3 / 0 |
| 北岸月弦 | 28.5, 3.322535, -76.45 | 568 / 240 / 0 | 2 / 2 / 0 |

四处静态全层级包围盒共 6 对均不相交。最近一对为西侧民居与溪崖灯石，XZ 间隔 13.511289 米。两栋建筑相隔 35.649891 米。灯石对原路径的最小边距 1.235911 米。物件间隔不能推导全线步行或列车净空。绘制批次按可见网格统计，未测 GPU。

## 验证边界与复现

提示使用原布局地名与模拟停车状态，验证站台抑制、移动抑制、北向提示。既有 M03 站牌、站台余量、洞口短时未接地、接缝和冷启动差异继续 HOLD。原阁楼轨道预警继续 HOLD。旧的双向步行和同车记录仅作独立历史证据。本批没有重跑行车、全路线或存档回归。实际 Edge 昼夜、触控、浏览器实帧、真机性能、Android 与签发全部 NOT RUN。没有发布 APK。

在保留本机同级目录和原依赖的 M03 根目录，按顺序执行以下命令。使用新的短标签，私有产物只写入本检查目录的 `private` 子目录。

```powershell
node checks/m03-preview-content/stage.cjs repeat1
node checks/m03-preview-content/build.cjs repeat1
node checks/m03-preview-content/native.mjs repeat1
```

[基线哈希](before.json) 与 [来源和逐批回读](receipt.json) 记录原始世界、M02 车内视角、M03、M04-C 的界限。GitHub 专属分支只提交补丁、脚本和脱敏回执。

| 阶段 | 回读提交 |
|---|---|
| 最小运行补丁和双宿主回放 | `efc0ab5c5ca4f6d3ba14c0c074c89e24a46a27a1` |
| 编译和默认关闭清单 | `a02e033cefb375074a375376257fb42a6cff1480` |
| 原生几何和本机模型回读 | `33fc7d5cb6d873e07b7b6061167144add7bb2e63` |
