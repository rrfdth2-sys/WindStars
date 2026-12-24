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

## 风梳双岩 · 首个可挂载样板

原岩面上，暖白矿脉顺斜角断续露头，上坡面带黄绿地衣。两个原始渲染层级的旧树 171 调到金叶色。树下沿坡延展浅色五瓣花，越过夹口收成几簇蓝紫花和蕨。所有植物都有独立的偏向、尺度和高度，步行中心线留白。沿用既有风、脚步、阵风、阴影和云层光照。复用原笔触纹理，岩面效果仅命中两处已量测的变换根点。

- [可拆卸视觉层](../../src/cartography/m04-a-surface.ts) 只引用已加载几何、已批准材质和场景。改色不动顶点位置。所有原树、岩、坡面和水系继续由游戏持有。原样板通过后才开放配方参数。
- [Forge 样板](../../studio/forge/m04-a-habitat.ts) 先用 requireApproved、auditSelection、原 scatter.clearance 和旧路折线筛选，再测原胶囊及实际岩面。初次用碰撞半径筛选时有三处根点进入旧岩突面、一处脚点净空不足。加入每个候选点中心和四周的实网格射线检查后重新生成。拒绝记录见 [原生回执](receipts/windcomb/native.json)。
- E09 仅用原有 CC0-1.0 的 Fern_1、Bush_Common_Flowers、Flower_3_Group 作无碰撞植被。原生 bloom.ts 五瓣花沿用游戏内用途。无新增模型，无新贴图，不挪用 E10-B 地下资产。共 99 个植株根点，逐株保留实际 [变换和脚点](receipts/windcomb/windcomb-transforms.json)。同一根点的两种材质分片共用变换和编号槽。
- 测过全部 22,680 个顶点。风摆包络到路线中心线最近 0.894 米，99 个根点均可站立且干燥，地表与物理最大误差 0.00000095 米。原树石、地形原色和实例矩阵在拆卸后回读一致。60 Hz 固定步脚本的每步位置、接地与动作摘要等于原始 1,961 步行走基线。

| CPU 场景资源 | 原 R8 | 挂载首区，所有新增批次处在近级 | 变化 |
| --- | ---: | ---: | ---: |
| 材质 | 793 | 794 | +1 |
| 几何资源 | 8,167 | 8,167 | 0 |
| 静态统计三角面，含旧不可见 LOD | 11,177,918 | 11,194,772 | +16,854 |
| 按材质分片计实例 | 88,985 | 89,091 | +106 |
| 点光源 | 10 | 10 | 0 |
| 刚体 / 碰撞体，起步流式区 | 1,414 / 66,219 | 1,414 / 66,219 | 0 |

低质量档下，局部批次中心距离 13、21、28 米逐级收束。各级对象数 6 / 6 / 5 / 0，三角面 16,854 / 10,071 / 4,504 / 0。每个批次按当前数量分别计算 Box3 和 Sphere 并为风摆留量，保持视锥剔除。实际全帧 DrawCall 与帧隔尚未取样，不能用对象数替代。

在前述私有副本中再按相对路径复制本分支新增的 `src/cartography/m04-a-surface.ts`、`studio/forge/m04-a-habitat.ts` 和更新后的 M04-A 测试及工具。以下命令的 BEFORE 指向与当前 R8 匹配的三个 before JSON 所在目录。

```sh
node node_modules/typescript/bin/tsc --noEmit
node tests/m04-a-proof.mjs "$RECOVERY" "$RAILS" "$BEFORE" "$OUT/windcomb"
```

## Web 和着色器 · 风梳双岩

使用上述首区回执的同一次运行目录。只在全新副本运行 attach，它会核对原 Vite、入口与构建器散列，在专用 Web 配置登记预处理插件。没有编译期开关时插件列表为空。开启时检查 R8 输入、专项范围、脚本与方案散列和完整行走证明。没有 URL 或存档开关。

```sh
node tools/m04-a/attach.mjs --private-r8-copy
node tools/m04-a/build.mjs "$RECOVERY" "$OUT/r8-after-hook"
node tools/m04-a/build.mjs "$RECOVERY" "$OUT/first-on" on "$OUT/windcomb/habitat.plan.json"
node tools/m04-a/compare-build.mjs "$OUT/windcomb" "$OUT/r8-after-hook" "$OUT/first-on" "$OUT/web.json"
node tests/m04-a-shaders.mjs "$RECOVERY" "$RAILS" "$OUT/windcomb/habitat.plan.json" "$OUT/shader.json"
```

[构建核对](receipts/windcomb/web.json) 中，默认关闭整份清单与未安装插件之前完全一致。首区开启仍为 95 个文件，增量 30,177 字节。原模型、纹理和数据文件全部相同。[材质程序核验](receipts/windcomb/shader.json) 加载实景中的旧岩、叶丛与原生花材质，以 Three r180 的实际 shader 展开路径和两种代表性阴影设置，在单线程 Mesa llvmpipe 无表面 EGL 上编译并链接 10 组 OpenGL ES 3 程序。未采集浏览器或 Android 帧。

## 现有 Forge 入口 · 配方 v1

在全新私有副本复制本分支的 `tools/m04-a`、`tests/m04-a-*`、`studio/examples/m04-a`、`studio/forge/m04-a-habitat.ts` 和 `src/cartography/m04-a-*.ts`。上文 attach 只运行一次。它同时在原 tools/forge.mjs 的 scenery-batch 旁登记 surface-habitat。原编译器和场景入口保持分离。配方仅能选择复核通过的站点、种子和两项参数。花量取值 0.55 至 1.25，花带宽度 0.65 至 1.25，种子为 0 至 2,147,483,647 的整数。拒绝选模型、改碰撞、改点位和越层字段。原生验收不通过时不会签发可构建方案。

```sh
node tests/m04-a-recipes.mjs
for v in windcomb windcomb-thin windcomb-broad
do
  npm run forge -- surface-habitat "$RECOVERY" "$RAILS" "$BEFORE" "studio/examples/m04-a/$v.json" "$OUT/forge-$v"
done
node tests/m04-a-variants.mjs "$OUT/forge-windcomb" "$OUT/forge-windcomb-thin" "$OUT/forge-windcomb-broad" "$OUT/variation.json"
```

固定种子 296364，每份配方在实景中生成两次并要求方案完全相同。每种结果各自复核 1,677 地表点和 1,961 步往返。[自动比对](receipts/forge/variants.json) 同时检查地形、行走摘要、固定植株与实际坐标差异。

| 配方与证据 | 花量 | 宽度 | 总株数 / 五瓣花 | 近级面数 | 风摆到路线中心线最小间距 |
| --- | ---: | ---: | ---: | ---: | ---: |
| [原样板](receipts/forge/windcomb.json) | 1.00 | 1.00 | 99 / 83 | 16,854 | 0.894 米 |
| [稀疏](receipts/forge/windcomb-thin.json) | 0.62 | 1.00 | 74 / 58 | 14,704 | 0.913 米 |
| [宽花带](receipts/forge/windcomb-broad.json) | 1.00 | 1.22 | 102 / 86 | 17,112 | 0.881 米 |

16 株结构植被的种类、色调、层级和变换逐项相同。宽花带的 86 株五瓣花都落在不同于基准的坐标上。首区原配方与首个样板的方案散列相同。另记录 [稀疏变换](receipts/forge/windcomb-thin-transforms.json) 和 [宽花带变换](receipts/forge/windcomb-broad-transforms.json)。没有写入旧地图、资源注册表、正式包或旧存档。
