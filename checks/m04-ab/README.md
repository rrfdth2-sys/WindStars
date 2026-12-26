# M04-A+B+D · R8 六区独立预览

风梳双岩、霞荫花湾来自 `1a99603`。折光大矿厅、巡矿环线来自 `c4469dc`。归燕隘和岩台晒染坡来自 `6609965`。原入口仅在 Vite 构建时转换。保留碰撞、道路、水系、存档、封闭区与 0–5.8 m 挡架。

## 移交

在本分支的干净 Git 检出中打包。将单个 tar 交给持有 R8 来源的本地集成人，解包后在包根目录运行第二条命令。目标需为独立 R8 副本，可识别同版 A 专项配置。有文件冲突即停止。弃用副本即可回退。

```sh
node checks/m04-ab/attach.mjs --pack ../M04-ABD.tar
node checks/m04-ab/attach.mjs --install /isolated/R8
cd /isolated/R8
node tools/m04-ab-build.mjs /private/recovery /new/off
node tools/m04-ab-build.mjs /private/recovery /new/abd abd
```

末参数省略为 `off`。可选 `a`、`b`、`ab`、`abd`。`ab` 只启用 A+B，可用作 D 的回退模式。`abd` 才会加入 D。启动器清空继承的 WS 开关，用原 R8 ON 配置和封闭保护进入现有 Web 构建。无 URL、存档或正式构建开关。

[清单](manifest.json) 列出两版提交、源码、配方、布局、原资产、构建输入哈希及实际包围盒。A 使用已审定双区计划及原回执，B 用原 G04 编译器现场复算并校验两矿区计划。复用 R8 已安装依赖，实测 Node 24.24、Vite 6.4.6、Three 0.180.0、Rapier 0.17.3。原生回放另需 @napi-rs/canvas 和已校验铁路数据。包内不含私有模型、完整世界或 Web 产物。

## 六区整合证据

`abd` 沿用 A+B 的 R8 站场选项。构建器在子进程设置 `WS_M04_D=1` 和 `WS_M04_D_RIDGE=1`，不运行 D 独立构建器。在 pilgrimage 初始化后调用一次包含两处游线的 mountRidge，world.tick 后调用 step，lod 后调用 draw。归燕隘只用专项 sessionStorage 键及内存，晒染坡只读原车状态。本候选不写旧档，也不授予额外通行权。

- [Web 回执](abd-web.json) 覆盖实际新开关。特意在父进程残留 A、B、D 和组合开关的情况下省略启动器末参数，缺省仍与原 R8 的 95 文件逐字节一致。双游线动态模块使 `abd` 为 96 文件、28,069,063 B，比 A+B 增加 27,102 B，70 项原资源未变。D 独立回执的宿主未开启同样的站场选项，不能直接相加。
- [原生回执](abd-native.json) 记录同一场景六个根节点各一个，归燕隘入口、晒染坡染布、地下矿厅三个 CPU 视锥依次只包含本区 12、5、3 个批次。核对两处 D 世界 AABB，新纳入 9 对包围盒最小间隔 122.1967 m。合计增 4 材质、17 几何、28 实例批次、324 实例、全 LOD 68,783 三角面、0 点光。视觉开关前后保留物理对象、挡架和原车数据，卸载恢复场景清单。
- **HOLD** 沿用 D 的两个未解决观察。默认出生点补充筛查经桥南遭敌，最低生命 82。原站台与缓坡接缝减速停顿时短暂失去接地。未降低断言，也未修改站台或敌人。独立游线证据与走法见 [D 原文](https://github.com/rrfdth2-sys/WindStars/blob/6609965fc445cf772a54085342a9f178604eea75/docs/m04-d/ridge-dye.md)。
- **NOT RUN** 综合版不重复 D 乘车和长路径。真实浏览器、同机位截图、摇镜、全渲染统计、Android 和签发均未运行。

在包目录使用 `node checks/m04-ab/compare.mjs /new/off /new/abd /new/check.json abd`。在安装后的独立副本内使用 `node tests/m04-abd-native.mjs /private/recovery /private/rail-data /new/abd /new/six.json`。若已有上轮 A+B，请改用新的独立 R8 副本。不要覆盖旧候选。原 A+B 可独立取自 [5c21417](https://github.com/rrfdth2-sys/WindStars/tree/5c21417143d7c9c87ece63247b10d8db657c23f0/checks/m04-ab)。

## A+B 既有构建证据

[两次入口结果](web.json) 记录默认字节一致、非脚本资产一致和四个挂载标志。解包根目录可用 `node checks/m04-ab/compare.mjs /new/off /new/ab /new/check.json` 核对。清单中的 expected 为四瓦片满配且含所有 LOD 的场景增量。instancedDraws 指场景中的实例批次数。实际各 pass 绘制、帧隔、同机位截图、Android 和签发均为 NOT RUN。

## A+B 既有原生回放

安装副本内运行 `node tests/m04-ab-native.mjs /private/recovery /private/rail-data /new/ab /new/native.json`。铁路数据目录需包含原 M02 的 survey.json、surface.json、below.json。只运行一个 R8 宿主，读同一份审批后的 A 计划与实际构建校验的 B 布置。沿用原生内存存档适配，不读取玩家存档。

[原生回执](native.json) 核对了全部四块的世界坐标与几何。清单先含实例剔除范围、矿壁和已有树石着色，原生回执再纳入地面着色顶点。以后一项为准，跨层最近 213.84495 m。场景常驻增量为材质 2、几何 6、实例批次 16、实例 269、全 LOD 三角面 41,898、点光 0。挂载、视觉切换和卸载前后分别检查物理，新增碰撞和刚体均为 0。卸载后场景清单完全恢复。

| 原脚点 | 世界 XYZ（米） | 原地形支撑误差 | 本区视锥内批次 / 三角面 | 另一层批次 |
| --- | --- | --- | --- | --- |
| 风梳双岩 L0 | −22.45, 19.63419, 127.35 | 0.0000038 m | 6 / 16,854 | 0 |
| 折光大矿厅 L−1 | −108.5, −9.7, −94.5 | 0.0000001 m | 3 / 3,072 | 0 |

两点均干燥且原 Rapier 胶囊可站。此处按 CPU 视锥计数，未渲染画面，也没有验证两个脚点之间的连续跨层路线。B 的编辑源与原生独立验收保留在 [c4469dc](https://github.com/rrfdth2-sys/WindStars/tree/c4469dc6124b38c9b4e56e85e301decc37293fa9/checks/m04b)。A 的单线回执保留于 [1a99603](https://github.com/rrfdth2-sys/WindStars/tree/1a99603a95230c0a5245de5c2535644093d779dc/checks/m04-a)。打包工具使用支持 `git archive --mtime` 的 Git。

## 12 月 26 日 · 真起点与存档

[实走坐标与复读回执](tide-native.json) 来自六区同载的 R8 原生宿主。出生处走西洞，先后停在两处矿壁前，沿原干道下到潮汐廊站。全程 439.55 m、5,777 步，生命最低 100，无入水和重置。下坡奔行有未接地帧，两个观察点和车站实际接地。到站时原 Forge 的 52,211 项已全部唤醒。用这次新角色的候选副本重新冷启动，18 步后位置重合，原车可登乘，活跃数为 2。两个状态不混算性能。

在独立副本中使用下列命令复现。最后一项为可选的既有 V2 导出。省略时只检查合成存档。实际核验通过原游戏解码器、只读导出、内存副本持久化、恢复和再次导出，六个受保护键的值不变。只有首个键来自实际导出，其余为兼容或保护用样本。实测没有把玩家角色迁往站点。截图、浏览器和 Android 未运行。

```sh
node tests/m04-tour/approach.mjs /private/recovery /private/rail-data /new/tide.json /private/prior-v2.json
```

`/new/tide.json.slot.local.json` 仅供本次新角色接续试乘。原导出不写入该文件。所有本地存档都留在工作区外的私有输出目录，不纳入补丁。
