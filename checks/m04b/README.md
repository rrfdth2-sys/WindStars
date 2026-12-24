# M04-B ｜ 旱矿岩层

本分支基于 develop@f5043d1。运行依赖是带授权资源的 2026-12-23 恢复目录中 R8 ON 工程。这里仅保留新增代码、接入差异和测量回执。默认关闭。保留原图、旧档、主干、B25、G、交通与水体。0–5.8 m 为 ARCHIVED_NO_GO，挡架保留。封闭 Forge 无通行授权。

## R1 实地复验

R8 ON 复建的 95 个文件共 27,962,788 B，全清单 SHA-256 为 `72eaf861ab7037f0e7b4f7d47fc77b2d1f3f3343cebc7b6fa0c3bdb29be5e98d`。Node 24.24、Three 0.180.0、Rapier 0.17.3、Vite 6.4.6。原生检查还用到 @napi-rs/canvas 和工程中的 esbuild。

原生程序调用实际 mountM02Landscape、WorldCore、scenery、openM02WorldRail 和 Physics.move。只用 CPU 画布、合成内存存储、角色与按钮的最小接口。无 UI 驾驶或 WebGL 成绩。装载后未启用原有远区优化时，共 66,098 个碰撞体、1,414 个刚体。触发原 R8 封闭区优化后再复走，不修改启停规则。未加载浏览器渲染器、原存档或安卓应用。详见 [原生回执](reference.json) 和 [G04 宿主检查](binding.json)。

- 原有矿洞岩壳 960 格，32,046 三角面，1,954 个合法脚点和 158 个阻挡点作为基准。原图行走带 2.23 m。
- 折光大矿厅北壁，世界坐标原点 (−111.85, −9.70, −100.00)，沿 +X 取样。巡矿环线东壁原点 (−89.00, −9.70, −100.94)，沿 +Z 取样。两处均为 L−1。G04 只计算宿主剖面，不把新切口写回地区。
- 检查 E09 的岩石、蕨类和原版 [E10-B 限定用途](https://github.com/rrfdth2-sys/WindStars/blob/f2d695ef7d68a0428661fa8247d57e0a26652a4d/docs/E10B_G07_P2_SOURCE_CHECKPOINT.md)。恢复包的 5 条 E10-B 授权与总表 68 条分别计数。held 项不会由本配方追加，不把挂饰、柱子认作承重梁、桥或升降设施。

## 复验

先设置绝对路径 `RECOVERY` 和尚不存在的独立目录 `FRESH`。仅从本分支根目录启动。

```sh
node checks/m04b/install.mjs "$RECOVERY" "$FRESH"
cd "$FRESH"
node node_modules/typescript/bin/tsc --noEmit
node tests/m04b-forge.mjs "$RECOVERY"
node tools/forge.mjs mine-relief "$RECOVERY/field-habitat-v1/districts.json" studio/examples/m04b-lamina.json ../plan.json
node tests/m04b-native.mjs "$RECOVERY" ../off-native.json off
node tools/m04b-web.mjs "$RECOVERY" ../off-web off
```

所有输出用新路径。移除候选只需退回原 R8 构建。此阶段新外观、浏览器、Android 和签发均为 NOT RUN。

## R2 · 折光大矿厅北壁

前序 `501e608`。真实 Web 入口只在显式指定候选时导入模块。原 `src/main.ts` 以 SHA-256 锁定，在原图完成分批着色后挂入独立可移除的纯视觉节点。默认构建无该模块，原位移、存档、灯池、水文与碰撞仍由旧世界管理。只允许通过检查的配方进入 Web 构建。

- 北壁 `mica-brow` 沿旧岩壳分层取样，控制厚度和断层走向。在旧 E09 石台下保留石趾，错开上层可站区。晶体以青瓷绿、浅玉色为主，矿灯取原挂架，暖色写入顶点。步行带内只有按原三角形裁切的矿物纹理，3 mm 偏置后仍在旧网格边界外侧。
- 原生实测回执含实际三角形世界 AABB、旋转矩阵、实例计数、瓦片边界、原碰撞对照、G04 角色和 E09 旧岩石接合。逐片求三角形相交链，检查所有晶体、独立灯件及碎石能否连回原壁。远景单独测试。墙锚以接缝前后 4 mm 的原三角网格射线交叉确认。E09 旧箱体单独查验，射线不改碰撞开关。
- 主通行轨迹按每段角色胶囊轴的包围盒外扩半径，另计全宽 2.2 m、高 1.72 m 的保守走廊。高处用 4 cm 间距实测可站脚点，逐点核对旧顶棚、岩壁、实体表面与胶囊到三角形的最近距离。高处采样余量独立列报。M02 的地表和地下共 104 条 XYZ 折线按段包围盒减去车辆球形外廓和 2 cm 采样余量。旧矿轨与装卸轨另查。保留封闭 Forge 区，候选无运营或通行权。
- 参考 [地下 V2](https://github.com/rrfdth2-sys/WindStars/commit/95a46cc) 的分阶明度、顶点暖色和折面处理，参考 [地表 R4](https://github.com/rrfdth2-sys/WindStars/commit/4cfd6b508d817cddd16d029c3b2b446082b1d26c) 的深色边缘与克制灯色。原图仍完整保留。
- [北壁构建核验](atrium-stage.json) 和 [原生详表](atrium-native.json)。近景每瓦片 3 个可绘制网格，远景 1 个，剔除后 0 个。此项只计候选几何批次。原生视锥检查包含近景、入口、批次外和 9 个短摇镜采样位。WebGL 全帧、浏览器截图和 Android 仍为 NOT RUN。

### 从独立副本复验北壁

`ATLAS` 指向 M02 实测仓库 `checks/m02/cloud-rail-cartography-20261224/data`。原生检查会锁定两个轨迹文件的散列。输出使用此前不存在的新路径。

```sh
node tests/m04b-native.mjs "$RECOVERY" ../atrium-native.json atrium "$ATLAS"
node tools/m04b-web.mjs "$RECOVERY" ../atrium-web atrium
node tests/m04b-verify.mjs ../off-native.json ../atrium-native.json ../atrium-web ../atrium-stage.json
```

## R3 · 巡矿环线东壁与双瓦片

前序 `71c7472`。同一套 G04 模板生成第二处较小的铁染断层。两处各有独立近景、远景、空层及重算过的实例边界，合用一套三阶明度材质、晶体和碎石原型。矿灯是原生挂灯配方加黄铜压片，暖色存在顶点中。零新增光源、阴影投射物、触发器、碰撞、奖励和存档字段。

| L−1 真实宿主 | 矿厅北壁 | 环线东壁 |
|---|---:|---:|
| G04 形态 | natural_cave × 1.04 | mine_corridor × 0.56 |
| 近景 / 远景三角面 | 3,072 / 540 | 1,196 / 160 |
| 近景晶石 / 碎石实例 | 14 / 12 | 5 / 6 |
| 原墙锚点 / 灯具 | 76 / 2 | 26 / 1 |
| 近远景切换 / 剔除距离 | 17 / 38 m | 11 / 25 m |
| 角色胶囊沿实走路径的净空下限 | 5.193 m | 1.689 m |
| 计入整条路宽后的净空下限 | 4.291 m | 1.144 m |
| 封闭轨线扣除车辆保守外廓的最小间距 | 33.906 m | 24.186 m |

北壁复核增加旧高架侧梁保护。R2 只把地面旧导轨和矿轨单列测量。R3 将现有停放矿车、立柱和边梁一并纳入，收短外挑岩板和灯架，保持至少 1.024 m。上层站位的 4 cm 网格复查覆盖矿厅 1,439 个可站样本，胶囊未碰新增几何。东壁较低，在旧通行带以上未检出有足够头顶空间的可站点。155 个独立部件的支撑链均接回旧岩面，三块旧 E09 岩石在两个级别均有几何交接。既有灯池和物理启停另外核对。

[双瓦片原生详表](paired-native.json) 记录真实世界矩阵、世界范围、实例比例、灯池和原生通行测试。[构建回执](paired-stage.json) 中 `residentFacesIncludingAllLODs` 同时计入所有级别。候选属性数组含实例变换与颜色共 334,078 B，另有 3 B 渐变纹理数据。它们不包含 GPU 驱动内存。原生检查统计候选每瓦片近 / 远 / 剔除网格数为 3 / 1 / 0。全 render pass 的 DrawCall、帧隔和实际截图待独占浏览器时段，Android、签发均为 NOT RUN。

### 复验与原始可编辑模型

```sh
M04B_EDIT_SOURCE=../paired-source.json node tests/m04b-native.mjs "$RECOVERY" ../paired-native.json paired "$ATLAS"
node tools/m04b-web.mjs "$RECOVERY" ../paired-web paired
node tests/m04b-verify.mjs ../off-native.json ../paired-native.json ../paired-web ../paired-stage.json
blender -b --factory-startup -t 1 --python-exit-code 2 --python tools/m04b-blender.py -- build ../paired-source.json ../WindStars-M04B-Dry-Mine.blend
blender -b --factory-startup -t 1 --python-exit-code 2 --python tools/m04b-blender.py -- verify ../paired-source.json ../WindStars-M04B-Dry-Mine.blend ../blender.json
```

Blender 4.3.2 已独立进程存盘、重开并核验 [编辑工程](blender.json)。场景中仅有新增对象及两个瓦片原点，未附带私有底图或原岩壳。近景按部件分组，远景默认隐藏，`Lamina` 与 `mineralLift` 为逐角属性。晶体、碎石为关联副本，编辑原型会同步该类全部实例。Blender 的 X、Y、Z 对应游戏 X、−Z、Y，单位为米。着色节点用于编辑预览，游戏以 Three 材质为准。私有中间文件与 .blend 均不入库。

## R4 · 独立预览交接

前序 `df6292d`。默认关闭，只在授权的 R8 完整私有 Web 副本启动。项目规则、地图、铁路、Android、主干和玩家存档均不改动。以下开关是构建期参数，无存档开关。

| 构建 | 入口 |
|---|---|
| 原图 | 不设置 `WS_M04_B`，或运行 `node tools/m04b-web.mjs "$RECOVERY" ../base off` |
| 矿厅样板 | `WS_M04_B=atrium` |
| 两处独立预览 | `WS_M04_B=paired`，或运行 `node tools/m04b-web.mjs "$RECOVERY" ../mine paired` |
| 单独摄影验收 | `node tools/m04b-web.mjs "$RECOVERY" ../measure evidence`，不进普通候选 |

最小运行改动为 `src/cartography/m04b-lamina.local.ts`，使用现有 `network/geology`、G04 编译结果与挂灯。配方在 `studio/examples/m04b-lamina.json` 和 `studio/forge/m04b-relief.ts`，构建接入在 `tools/m04b-{forge,plugin}.mjs` 和 [两处钩子](hooks.patch)。安装脚本只写全新的目录。Vite 钩子核对旧入口哈希，遇到综合分支入口漂移时应由集成负责人核对真实挂载位置，不可跳过校验。移除变量并重建即可退回原状。

- **PASS** [双瓦片最终构建](r4-stage.json)、[原生复走](replay-r4.json)、[隔离与挡架](isolation.json) 和 [Mesa ES 3.2 编译链接](programs-r4.json)。显示名保留在编辑信息中，着色器标识为 `M04B_MicaCopperCeladon`。普通与实例化两套程序由 Three 展开并通过离屏软件编译，未测屏幕绘制。模型数据与 R3 交付的编辑工程输入逐字节一致。合成存储验证原四键不变、创建候选副本一次、再加载零写入。
- **HOLD** 云端唯一浏览器槽待根任务协调。摄影入口和相机已编译。已有样本包括两个近景、两个入口、矿厅中央、批次外及 9 个瓦片切换位置。
- **NOT RUN** 浏览器 WebGL 全帧与原图同帧对照、帧隔、截图、Android、签发。未将 Blender 编辑预览当作游戏截图。封闭 Forge 保持封闭。

### 复验入口

```sh
M04B_GLES_RECEIPT=../programs.json M04B_EDIT_SOURCE=../source.json node tests/m04b-native.mjs "$RECOVERY" ../native.json paired "$ATLAS"
node tests/m04b-verify.mjs ../off-native.json ../native.json ../mine ../summary.json
node tests/m04b-crosscheck.mjs ../base ../mine ../measure ../summary.json ../native.json ../programs.json ../blender.json ../source.json "$ATLAS" ../isolation.json
```

`../blender.json` 为上节重开回执。原生着色器检查使用 Python 3、Mesa EGL 与 GLESv2，单线程 1×1 离屏编译。只有获得独占浏览器槽之后，才可设置 `WS_M04_B_BROWSER_SLOT=allocated` 和 `CHROMIUM_BIN`，运行 `node tests/m04b-capture.mjs ../measure ../fresh-shots ../native.json`。仅用一次性合成存储，固定低画质 960×540，截图和连续帧独立测量。
