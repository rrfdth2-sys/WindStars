# 原工坊的八套 G04 配方与动作组

`node tools/forge-g04.mjs` 读取原 `studio/examples/g04-host-recipes.json`，由原 `studio/forge/scenes.ts` 的 `applySceneBatch` 生成八个区域。整批记录与独立生成的结果逐个相等。每份 `forge/g04/<编号>.project.json` 可以单独导入 Studio。相同配方重复运行不会重建。更换种子需提供原生所有权记录。对人工改名过的区域，测试确认原工坊阻止覆盖。

| 编号 | 编辑层 | 已注册模型放置数 | 对应模型三角面 | 待审请求数 |
| --- | --- | ---: | ---: | ---: |
| g04-forest | L0 | 29 | 42,718 | 0 |
| g04-canyon | L0 | 16 | 35,908 | 0 |
| g04-cave | L-1 | 0 | 0 | 5 |
| g04-mine | L-1 | 0 | 0 | 6 |
| g04-ruins | L0 | 17 | 19,371 | 0 |
| g04-river | L0 | 16 | 40,852 | 0 |
| g04-village | L0 | 13 | 8,090 | 0 |
| g04-sky | L+2 | 9 | 32,596 | 0 |

同目录的六个 GLB 只收录由原 `requireApproved` 认可、经过 Blender 导出与原版 Three 回读的模型层。各个项目的地貌控制点、程序化构造、图层及待审记录请看项目文件与 `*.instances.json`。地下两份工程可以在 Studio 编辑。E10-B 的 11 个请求涉及 10 个尚未放行的模型，保留原 ID，不生成替代模型。需要实际洞穴或矿灯时，可在 18_Caves 和 07_Forge_Villages 中分别查看已核对的岩层和原矿灯组件。

## 角色动作组

本机 `exports/clip-sets` 存有两个可独立打开的带骨骼角色包。这两个命令也可在原 R20 校正导出完成后复验。

```powershell
node tools/clip-set.mjs travel-review idle,walk,run,sprint,turn
node tools/clip-set.mjs blade-review slash1,slash2,slash3,slash4,heavy,recover
```

使用新组名和完整角色的任意原动作名列表可以建立其他审阅包。包内保留 65 根骨骼、原始时间与采样值。命令通过 Three 逐轨比较。组名冲突且结果不一致时停止。游戏中的程序化握剑修正、站位、技能触发仍由原角色控制器处理。完整角色的 28 个动作保留在 01_Liora_R20。
