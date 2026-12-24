# WindStars 本机 Blender 与星图工坊

## 直接打开

在 Windows 本机的独立工作区内使用。Blender 版本为 5.3.1。GitHub 仅存程序、示范参数、说明和脱敏回执，不含模型、图片、地图、HTML 或 Blender 文件。

| 用途 | 本机文件 |
| --- | --- |
| 编辑原工坊项目、使用 12 个样例 | `forge/WindStars-Studio.html` |
| 轻量查看实景或选择两套村舍 | `blends/04_Jade_Valley.blend`、`blends/07_Forge_Villages.blend` |
| 编辑完整角色和 28 个原动作 | `blends/01_Liora_R20.blend` |
| 查看已加载的 R20 世界 | `blends/00_WindStars.blend`，保持整个 blends 目录相对路径 |
| 源模型、木箱两种组合、配方控制线 | `02_Forge_E09`、`03_Forge_Batches`、`05_Field_Guides` |
| M02 和 M03 的六个候选装配 | `blends/06_Forge_Candidates.blend` |
| 命令行实测新增批次及按组提取 | `07_willow-test`、`08_rail-review`、`08_crate-review` |

双击本机 HTML 即可在原工坊编辑，切换样例前先导出当前项目。完整游戏试走未启用。集成到另一份已有 Studio 时，最小输入是两份 schema 2 文件中的一份。通过原生「导入」打开 `forge/village-pair/forest-jade/scene.project.json` 或 `forge/village-pair/orchard-indigo/scene.project.json`。使用已有的正式 E09 和游戏宿主即可。灯光色温和比例使用批次附加参数，详情见 [场景配方](README-batch.md)。不要改动正式地图、活动入口或资产审批表。

## 本地批处理

在本目录打开 PowerShell 7。以下命令使用原有 Node、Python、本机 Blender、同根代码与资源。第一条检查源文件以及已完成的磁盘回执。其余按需执行。使用新名称保存新批次。

```powershell
pwsh -File ./run-workshop.ps1 -Mode Verify
pwsh -File ./run-workshop.ps1 -Mode Find -Name Prop_Crate
pwsh -File ./run-workshop.ps1 -Mode Clips -Name travel-review -Clips 'idle,walk,run,sprint,turn'
pwsh -File ./run-workshop.ps1 -Mode Batch -Recipe scene-recipes
pwsh -File ./run-workshop.ps1 -Mode NewBatch -Name grove-next -Palette indigo -Pines 8 -Flowers 15 -Seed 83014 -LampScale 0.95 -Cool
pwsh -File ./run-workshop.ps1 -Mode Assemble -Name rail-review -Sections '22_Tracks,23_Stations,24_Vehicles'
```

- NewBatch 创建本地参数、原工坊项目、模型层 GLB 及 Blender 场景，另起一个进程重开核对。工程保存在 `blends/07_批次名.blend`。参数保存在 `tools/批次名.json`，默认不提交。多套配方看 [场景配方](README-batch.md)。
- Batch 对已有批次核对输入哈希与输出回执。内存不足时会停止。已有 studio-index.json 的批次可用 Batch 继续，指定配方文件名且省略扩展名。保留不完整的中间结果以便诊断。已有名称禁止用于覆盖新设计。
- Assemble 追加独立分组，已存在的工程会转入验收流程。用 Find 查分区和下级组标识。详见 [分区装配](README-assembly.md)。
- StudioCheck 使用独立无界面测试进程验证真实编辑与下载。临时浏览器无法替代正式游戏验收。所有 Blender 命令离线、禁自动脚本、单线程。
- 只有从纯脚本副本重建时使用 Fresh。脚本目录需与现有 inputs、preview、source 及 M02/M03 并行源目录同级，不可含先前产物或 checks。Continue 仅接受该流程已生成且哈希一致的阶段回执。当前本机工程无需 Fresh。已验证单阶段执行、既有输出与防覆盖。未在另一份空目录再完整重跑。

## 验收与范围

- PASS。37 个 Blender 文件，42 个 GLB，13 个项目，其中 12 个工坊样例。26 个世界分区从磁盘重开，106,460 处放置包含可切换的远近景及关闭层。完整统计见 [工作区回执](checks/workspace.json)。另外已核对原工坊的 5 次原样导出和 1 次编辑后导出。
- HOLD。原工坊仍拦截 11 个 E10-B 素材请求。角色着色、物理和程序化行为以游戏实现为准。世界以实际预览装载的几何为界，未载入的流式状态和时间变化未补造。低内存时不渲染大世界。保留的角色与工坊截图见本机 previews。
- NOT RUN。没有把任意 Blender 手工修改反写原地图。全图替换、行车放行、完整宿主试走、Android 签发和发布均未执行。

其他说明见 [角色与 glTF](README-character.md)、[正式资产与两批物件](README-forge.md)、[世界坐标和分区](README-world.md)、[候选装配](README-candidates.md)、[场景和动作组](README-recipes.md) 及 [离线工坊](README-studio.md)。原件在 originals，展开数据和本地索引在 private，导出候选在 exports。美术改动请先另存副本。
