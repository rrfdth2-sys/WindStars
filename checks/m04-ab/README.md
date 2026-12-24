# M04-A+B · R8 双层景观补丁

风梳双岩、霞荫花湾来自 `1a99603`。折光大矿厅、巡矿环线来自 `c4469dc`。D 等独立验收。只接视觉，原入口不落盘改写。保留碰撞、道路、水系、存档、封闭区与 0–5.8 m 挡架。

## 移交

在本分支的干净 Git 检出中打包。将单个 tar 交给持有 R8 来源的本地集成人，解包后在包根目录运行第二条命令。目标需为独立 R8 副本，可识别同版 A 专项配置。有文件冲突即停止。弃用副本即可回退。

```sh
node checks/m04-ab/attach.mjs --pack ../M04-AB.tar
node checks/m04-ab/attach.mjs --install /isolated/R8
cd /isolated/R8
node tools/m04-ab-build.mjs /private/recovery /new/off
node tools/m04-ab-build.mjs /private/recovery /new/ab ab
```

末参数省略为 `off`。可选 `a`、`b`、`ab`。仅 `ab` 同时启用两个通过原插件校验的挂载。启动器清空继承的 WS 开关，用原 R8 ON 配置和封闭保护进入现有 Web 构建。无 URL、存档或正式构建开关。

[清单](manifest.json) 列出两版提交、源码、配方、布局、原资产、构建输入哈希及实际包围盒。A 使用已审定双区计划及原回执，B 用原 G04 编译器现场复算并校验两矿区计划。复用 R8 已安装依赖，实测 Node 24.24、Vite 6.4.6、Three 0.180.0、Rapier 0.17.3。原生回放另需 @napi-rs/canvas 和已校验铁路数据。包内不含私有模型、完整世界或 Web 产物。

## 构建证据

[两次入口结果](web.json) 记录默认字节一致、非脚本资产一致和四个挂载标志。解包根目录可用 `node checks/m04-ab/compare.mjs /new/off /new/ab /new/check.json` 核对。清单中的 expected 为四瓦片满配且含所有 LOD 的场景增量。instancedDraws 指场景中的实例批次数。实际各 pass 绘制、帧隔、同机位截图、Android 和签发均为 NOT RUN。

## 同一场景原生回放

安装副本内运行 `node tests/m04-ab-native.mjs /private/recovery /private/rail-data /new/ab /new/native.json`。铁路数据目录需包含原 M02 的 survey.json、surface.json、below.json。只运行一个 R8 宿主，读同一份审批后的 A 计划与实际构建校验的 B 布置。沿用原生内存存档适配，不读取玩家存档。

[原生回执](native.json) 核对了全部四块的世界坐标与几何。清单先含实例剔除范围、矿壁和已有树石着色，原生回执再纳入地面着色顶点。以后一项为准，跨层最近 213.84495 m。场景常驻增量为材质 2、几何 6、实例批次 16、实例 269、全 LOD 三角面 41,898、点光 0。挂载、视觉切换和卸载前后分别检查物理，新增碰撞和刚体均为 0。卸载后场景清单完全恢复。

| 原脚点 | 世界 XYZ（米） | 原地形支撑误差 | 本区视锥内批次 / 三角面 | 另一层批次 |
| --- | --- | --- | --- | --- |
| 风梳双岩 L0 | −22.45, 19.63419, 127.35 | 0.0000038 m | 6 / 16,854 | 0 |
| 折光大矿厅 L−1 | −108.5, −9.7, −94.5 | 0.0000001 m | 3 / 3,072 | 0 |

两点均干燥且原 Rapier 胶囊可站。此处按 CPU 视锥计数，未渲染画面，也没有验证两个脚点之间的连续跨层路线。B 的编辑源与原生独立验收保留在 [c4469dc](https://github.com/rrfdth2-sys/WindStars/tree/c4469dc6124b38c9b4e56e85e301decc37293fa9/checks/m04b)。A 的单线回执保留于 [1a99603](https://github.com/rrfdth2-sys/WindStars/tree/1a99603a95230c0a5245de5c2535644093d779dc/checks/m04-a)。打包工具使用支持 `git archive --mtime` 的 Git。
