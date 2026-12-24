# 用原工坊批量制作场景

本机 `blends/07_Forge_Villages.blend` 中的两套方案沿用栖灯谷的地图坐标。大纲里先关当前 WS_ 集合，再勾选另一套。00 为共用地形、洞口、街灯和原道路。各方案中的村舍、植物陈设、矿灯和地下岩层均可分别调用。只在隔离工程编辑。

| 参数 | forest-jade | orchard-indigo |
| --- | --- | --- |
| 原客栈屋面 | jade | indigo |
| 林木模板数量 | 15 | 10 |
| 花丛模板数量 | 14 | 18 |
| 全部注册模型放置 | 63 | 62 |
| 墙灯 | 14 盏暖色，原比例 | 14 盏冷色，0.9 倍 |
| 方案三角面，不含共享背景 | 270,627 | 250,951 |

## 工坊项目

- 这两份原生项目位于 `forge/village-pair/forest-jade/scene.project.json` 和 `forge/village-pair/orchard-indigo/scene.project.json`。与原有 Studio 的 schema 2 相容，包含归组的林木花丛 prefab。重新解析与编译结果一致。打开时使用 Studio 项目导入入口，不要覆盖正式地图。
- 每个目录的 `plants-props.glb` 使用 Blender 导出的 E09 素材。程序把实际模板变换传给游戏同版 Three 并核查实例、材质和面数。游戏的逐实例色保存在 `ws_rgb` 及 `instances.json`，Blender 对象颜色可编辑。其他 GLB 阅读器可能忽略附加色。
- 原生工坊没有矿灯色温字段。灯光的补充参数由 `tools/forge-scenes.mjs` 使用原 `mineLanternBatch` 和 `solidLanternProbe` 落地，完整参数在批次索引和本地 Blender 工程。只导入项目文件时，宿主将依照它自己的默认设置装灯。没有修改原工坊类型定义。
- 重新制作时复制 `tools/scene-recipes.json` 为 `tools/my-scenes.json`，把顶层 id 改成未使用的批次名。名称只用小写英文字母、数字与连字符，以字母开头，总长 2 至 35。单批 1 至 4 套。每套 id 不重复。屋面可选 jade 或 indigo。林木数量 1 至 23，花丛 1 至 20，正整数种子不超过 2147483640。灯光 warm 为布尔值，scale 限 0.85 至 1。这些是本次隔离配方的测试范围。实际地形、硬性预算与原工坊验证仍然优先。
- 命令行顺序为 `node tools/forge-scenes.mjs my-scenes`，Blender 后台执行 `tools/villages.py -- build 批次号`，另起进程打开 `blends/07_批次号.blend` 执行 `tools/villages.py -- audit 批次号`。已有工程禁止覆盖。更改模板请新建批次。

## 验收范围

房屋由原 `timberHouse` 生成，每栋 910 个可编辑部件逐个比对源矩阵。招牌沿用已核对文字的原帧纹理。每套地基取 18 个射线样本。全部矿灯重新确认墙面支承，无跳过、无额外碰撞。原地形、道路、结构锚点和洞穴控制数据保持一致。

试验宿主的完整地下网格有 17,122 面，R20 有 16,806 面。双向比较表明，区内 3,498 个三角面的有序顶点完全相同。区外差异单独记录，未拼入本示范区。原始岩层完整保留在 18_Caves。两套方案都在磁盘重开后逐层实际启用，并复核求值坐标、实例、纹理和三角面。原生 `RAPIER_REQUIRED`、`RIDE_REQUIRED` 和 `ART_REVIEW` 仍需完整宿主验收。没有发布或授予通行权限。

本机 `private/workshop/index.json` 将源版本、可编辑文件、原正式模型 ID、实例、原始锚点、材质、LOD、地形和碰撞意图串联起来。使用 `python -B tools/workshop_index.py find Prop_Crate` 查询。正式模型由现有 `requireApproved` 判定，候选和运行场景引用不会获得正式 ID。
