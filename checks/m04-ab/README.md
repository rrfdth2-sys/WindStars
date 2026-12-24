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
