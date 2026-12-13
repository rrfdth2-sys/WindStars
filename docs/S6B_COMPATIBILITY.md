# S6-B 地下全域：先过原位门禁

独立工作分支 `feature/s6b-underground-world`。上次试样的 GitHub 锚点是
`feature/s6-cave-generation@d9bebc27aee5046c33a8afc9301e5e038add3c57`，树
`873e8ccfe4d855d51a5c0caf89134ff32ce21788`。V0.4.0 Build 11 玩家真机结论不等于
S6-B 真机验收。本阶段只比较合成旧点；禁止修改正式存档、复位旧存档、覆盖保留分支、
新出 Android 包或提前扩区。

## 冻结复验

在同一工作目录旁准备指定 S6 提交的洁净副本（含原批准的场景 GLB）。
使用 Node 24 和现有 Playwright/Chromium。构造数据，不接触玩家记录。

```sh
node tools/forge.mjs cave studio/examples/jade-valley.json studio/examples/s6-echo-recipe.json .studio-build/frozen-original.json
node tools/forge.mjs generate .studio-build/frozen-original.json .studio-build/frozen-compiled
node tests/s6b-survey.mjs ../windstars-s6 .studio-build/frozen-compiled/districts.json --baseline .studio-build/blocked-strict.json
```

- 原报告的格心范围和判据完全保留，精确重现独立封存的 233 个 XZ 原位拒绝。
- 旧地图的 932 个合法格心，外加 10880 个边缘偏移、10426 个角点偏移、3900 个壁邻、
  730 个旧 ID 接缝、112 个西接缝口，774 个原路线样本，共 **27,754 条**。同一坐标可
  在多种探针类别重复，计数是探针数，不是唯一的现实玩家位置。
- 升级门禁严格检查三维位姿：原坐标要能容纳真实胶囊，旧保存的 JSON region/layer/xyz
  必须由游戏原位恢复，恢复后仍能站立、保持区域/层/朝向；相比旧运行时的实际恢复值
  最大误差仅 **0.025 mm**。旧宿主已经存在的垂直落脚差（边缘最大 0.08200031 m）不是
  新迁移，必须逐点复现。旧 S6 试样在更严格门禁下另有 1 格心确实抬高；全部类别合计
  7849 次失败。不会把 28 个原来不合法的格心计入新增失败。
- 背景几何未选择时保存 Three.js 旧矿壳逐缓冲区 SHA256；三维恢复逐同一基线对比，36
  个旧标记、全部旧稳定原点、6 个交通条目、路网和原水域数据比对。只排除选中时额外
  附着的隔离试验布景 stable IDs 和试样自己未使用的命名空间原点，不屏蔽旧数据。
- 第二份独立浏览器测试的合成夹具原始文件 SHA256
  `1245e09c8ccb8d744b341c4cfa3d58733a9fbf3d6f20dff4592b67b05f95438e`，
  含 932 格心与 8410 个非格心点。它不是运行时输入。
- 冻结基线 `checks/s6b/baseline.json`；本次冻结的实录 `checks/s6b/blocked-strict.txt`，
  原有 233 点表仍在 `checks/s6/pilot/blocked.json`。
