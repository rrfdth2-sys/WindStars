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
mkdir -p .studio-build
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

## 原位保护候选 · 折光矿脉单区

`studio/examples/s6b-echo-recipe.json` 在旧 S6 同一范围、同一试走入口、同一编号上选择
`preserveLegacy: true`。不改任何地图拓扑或存档读取。较低岩层向外削，不入侵整个旧
行走截面；2.23 m 处加入衔接层，较高岩壁、岩层和钟乳石保留立体变化。突出石脚和矿晶
抬到该截面上方。原来 9 块有物理岩石、1 个有物理木箱仍可碰撞，以护壁岩台支撑，
矿蕨仍是原来已审核的无碰撞植栽；矿轨嵌入原有齐平地板的材质层，保留真实照明下的
双轨与枕木。另有真实三维高位承梁、矿灯和装载车（不是新交通线路，也不在低位隐形
碰撞）。原研究样板不变，候选亦不默认启用。无 E10 未准入资源。

```sh
node tools/forge.mjs cave studio/examples/jade-valley.json studio/examples/s6b-echo-recipe.json .studio-build/compat-work.json
node tools/forge.mjs generate .studio-build/compat-work.json .studio-build/compat-dist
WS_INDEPENDENT_FIXTURE=/path/to/independent.json node tests/s6b-survey.mjs ../windstars-s6 .studio-build/frozen-compiled/districts.json .studio-build/compat-dist/districts.json .studio-build/compat-report.json
node tests/s6-contact.mjs .studio-build/compat-dist/districts.json
node tests/s6b-timing.mjs .studio-build/compat-work.json
```

首个候选 districts 紧凑 SHA256 `628bfb133ba767af555b78b587c1c5da5d04a66e0b33bc35f165c76ed779067d`。
独立复核真实游戏中 932 格心和 8,410 条独立偏移夹具均通过 1 mm 的门禁，坐标、区域、
层级及二次恢复均不变。实体与矿壳使用同一生成器；实际 GPU / WASM 共 32,046 三角面
逐面吻合，960 块地面各两面，中心线及两侧 ±68 cm 实测。详见本仓 `checks/s6b`。
这一批不扩区、不变更内容更新权限、不交付 Android。其他加严验证、全路线回归和原位
门禁阶段的最终复核随后独立记录。

### 计量

在共享 Linux x64 主机 Node 24.24.0，就绪依赖后，同进程预热一次、每次重新建编译器，
21 次中位：折光试样工作台区编译 wall 3.959 ms / CPU 5.948 ms；从同一数据生成完整
矿岩碰撞/渲染壳 wall 77.215 ms / CPU 52.962 ms。独立 CLI 启动+生成+写结果实耗
0.723 s（user 0.865 s / sys 0.155 s，含栖灯谷）。机器多任务共用，核时可能高于墙时，
不是手机帧率。旧冻结基线浏览器 QA 45.126 s（user 8.408 s / sys 1.847 s），不混入
编译速度。人工式工程数据调整只有两个既有模板高度（均抬 2.62 m），10 个模型随模板
准确重定位，零玩家坐标补丁、零专用地图运行时。2026-12-13 14:48–14:52 UTC 首次约
4–5 分钟用于断点准备、冷测夹具设计及候选代码/两处工位调整；同时有后台 QA，非
独占人工工时。启动资源修复和纯浏览器回归不计作工位制作。
