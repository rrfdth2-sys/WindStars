# G05 原矿区首批：灯龛和检修角

底座是 B17 环境修正 `d36caa63` 与已验连续工坊 `399c7fc5`。灯龛保留已有西线旧灯，在干西廊深度 114 m 复用老灯托挂载接口；将原配方柱子替换为原岩壁，不新增灯源、碰撞、文字、指路 HUD。检修角保留巡矿环线的齿轮和高横架，加入一件铜条备用料；拒绝原配方可能占道的箱、厚木堆。铜条初试沿走向没有一个完整支承点，横转 90° 后找到旧梁顶合法陈设位置。只有 `Copper_Bar` 新入本地图的小包，同图集、标称尺寸 1、乾燥 L-1、无碰撞；已对照 M23 `565142f1` 与 M24 `3405067c` 的相同审批记录。其余十余款不加载。

原 ZIP SHA-256：`e716d480bca8a03103a76917d6dd036fd1f52a9f6cf17798fad041722a9aecdd`。
`docs/g05-source` 中源文件保存 22 场景、6 类审美规则、愿望清单和三个示例，只供设计复核，不当作运行地图，不执行原 ZIP 的检查代码。矿工休息区、铜矿脉、遗迹/天空等未测试，不在本批。矿工休息点尤其不能把只准陈列的资产当可坐家具、不能放到泥地旧脚点中。

### 构建候选和独立验收

准备仓库要求的冻结模型及本机 Chromium 后：

```sh
mkdir -p .studio-build/g05-scout
BASE=studio/examples/g05-b17-base-project.json
node tests/g05-candidate.mjs "$BASE" .studio-build/g05-scout/baseline.json BASE
node tests/g05-candidate.mjs "$BASE" .studio-build/g05-scout/candidate.json G05
node tools/forge.mjs generate .studio-build/g05-scout/baseline.json .studio-build/g05-baseline
node tools/forge.mjs generate .studio-build/g05-scout/candidate.json .studio-build/g05-candidate
node tests/g05-live.mjs .studio-build/g05-baseline/districts.json .studio-build/g05-candidate/districts.json .studio-build/g05-live
node tools/forge.mjs trial .studio-build/g05-scout/candidate.json studio/examples/s6b-continuous-tour.json .studio-build/g05-candidate
```

### 本检查点状态

TypeScript / Forge 静态门禁通过：B17 原始地区数据 `5bba64c1…`，叠合连续工坊 `b5389f78…`，本批候选 `94fe1983…`；移去 G05 两项声明，地区数据逐项等于叠合前。此检查点尚不是实际游戏验收，也未进入主分支或任何 APK。正式发行必须在完整实际场景和存档门禁完成后另行走发行流程。
