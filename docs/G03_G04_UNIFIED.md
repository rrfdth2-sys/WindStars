# G03-R2 + G04 · 原件接入星图工坊

## 在编辑器里用

运行现有开发服务，打开 `studio.html?v2=1`。在「场景生成」选一种**已勘配方**，
载入参数，点「生成独立样板」；原区不会被替换。可把 G04 参数 JSON 或 G03 批次 JSON
直接粘进同一控件。继续改是同一工坊工程，可撤销/保存，点「试走」打开隔离游戏标签页。
普通游戏入口、正式地图、用户本地档、内容包权限和 APK 不变。

- 8 类原件映射：森林小径（弯路和层级林下）、山地峡谷（两侧笔刷岩肩及干路）、天然洞穴
  （折光矿厅原石壳）、人工矿道（旧东西轨廊原位上层岩相）、古代遗迹（石环与路）、
  河岸湖畔（现存镜月湖真岸；不改水体）、村庄庭院（真实走面与既有建筑组件）、
  高空浮岛（既有实体平台接口和单独 L+2 试走点）。
- 场景配方是真实原输入的适配：保留原 8 个 JSON 的角色/参数出处；示范坐标另列
  `studio/examples/g04-host-recipes.json` 并说明迁移。无实测旧矿洞坐标拒绝启动，而不是在
  原件的假 y 上创建东西。天空试走不是把该示例岛偷偷加到原云舟路线。
- 植被和岩块仍只用宿主已审核的 E09 资产；比对了 E10-B M17 Git 树 `61496e58…`
  的实际清单 `a5477009…`，只引用与原配方有关的少量已发布元数据。源资产许可不等于
  当前场景挂点批准；旧洞通道暂缓供给物、支架实体及不符层蘑菇，明确报原因，不进入运行数据。
  留空 assetMix 时走原注册表的角色标签、种子和资源预算筛选；不设固定已批准模型总数。
- G03 的旧岩堆、植被带、遗迹前哨通过同一散布与路口接口，添加原矿道须指向现有合法原区；
  原 G03 三任务样例合入独立群组，真正由本机 E09 目录、旧地形、碰撞与光照生成。没有第二套
  模拟地形、物理或图形引擎。
- `seed` 非零变化可复现；切换分布模式确实改变结果，不能只是 JSON 标签。旧样板碰撞、
  已人工改过的区、未目标区域始终保持。批次和局部重生成共用前次对应区的完整值校验，
  Forge 编译缓存只失效被确认的新区，不为不存在的操作重建整图。
- 本阶段使用原母体岩壳、地形刷、路线、资产查验、水场查询与碰撞管线，只有受约束的
  参数编译/报告。并未把原包的 148 个原型生成物、临时平地或私有代码快照照搬入游戏。

## AI / CLI

所有生成均输出专用 `.studio-build/scene-reviews/<review-id>/`。没有 `--out`、`--candidate-out`
可指向正式文件，也没有 `--no-strict`。相同 ID 内容逐字节相同时回报 `UNCHANGED` 不重写，
不同内容拒绝覆盖。路径别名、目录链接、未入册模型、合并旧区、调试地形/缺测伪装均闭门。
真实试走仍走原有 Forge `trial` / `build` 路；静态成功只等于 `NEEDS_GAME`，不能发布。

```sh
node tools/forge.mjs scene-list
# G03 原件的三个批次任务，叠加在一个隔离新场景，不重写栖灯谷
node tools/forge.mjs scene-plan studio/examples/jade-valley.json studio/examples/g03-original-batch.json g03-demo
# 将 g04-host-recipes.json 中任意一个对象另存为 mine.json，再分别编译/检查
node tools/forge.mjs scene-plan - mine.json mine-review
node tools/forge.mjs scene-review .studio-build/scene-reviews/mine-review/project.candidate.json mine-check
# 局部再生成：最后一个参数是前一版输入数据，用以复算旧区确未手工编辑；不在旧输出目录覆盖
node tools/forge.mjs scene-plan .studio-build/scene-reviews/mine-review/project.candidate.json mine-v2.json mine-review-v2 mine.json
node tests/studio-review.mjs
node tests/studio-scenes-static.mjs
node tests/studio-scenes-editor.mjs
STUDIO=1 node tests/studio-scenes-editor.mjs
node tests/studio-scenes-game.mjs .studio-build/g04
```

相邻示范原地下范围可能在 XZ 边缘重叠；此时保留为各自独立区，不能简单把 8 份原文件
一次盖在同一世界。对无重叠场景可直接传数组，编辑器与 CLI 共享同一校验和编译。

## 验收如何读

- 8 类都用相同生产 Vite/Three/Rapier 运行代码真实加载、步行、渲染成图，比较选中区安
  全站立、模型注册、相同旧存档槽不动及当前标签页重开。本页并非证明所有地图角落和
  所有配方参数下均无问题。拍摄相机为试走位置，但截图不是代替走路日志的主证据。
- 三个地表首版曾在真实路条起边被 `phys.canStand` 拒绝。实测旧地面和道路接触后，
  将对应场景的试走点放到同路 0.65 m 外原旱肩；真实重试通过。没有改或关闭判定。
- 报告同时记录真实宿主接触、平均每个输入/输出字节以及可观察的桌面软件渲染计数。
  Node/Chromium 笔记中不同机器耗时不可直接当成 Android 性能。没有真实 Token 计费日志，
  **不报 Token 或百分比节省**；参数/工作流文件字节是单独的可复验指标。
  `authoringChecksWallMs` 包含真实编译、重编、种子变化和分布差异的整组检查，不是一次编译。
  `webglDraws/webglTriangles` 是该帧全场景数据，不是该模板独占资源。
- 保留既有世界、正式存档和 APK 原样；不发布、不合并、不进行新 DLC 或六元素开发。
  截图 SHA-256、独立样板数据 SHA-256、路长帧/重载差及资源测量见 `checks/studio-unified`。

## 实测速览

八类配方输入 350–517 B，单区生成工程 458–1402 B，游戏声明数据 8005–16258 B。不等于 Token、Web 包大小或 GPU 占用。

| 样板 | 连续物理步 | 真地形足迹 | 隔离重开差 | 静态整组 / 实玩重开墙时 |
| --- | ---: | ---: | ---: | ---: |
| g04-forest | 404 | 29 | 1.335 mm | undefined ms / 60.1 s |
| g04-canyon | 407 | 16 | 1.253 mm | undefined ms / 65.2 s |
| g04-cave | 187 | 0 | 0.084 mm | undefined ms / 38.5 s |
| g04-mine | 187 | 0 | 0.000 mm | undefined ms / 32.2 s |
| g04-ruins | 383 | 17 | 0.222 mm | undefined ms / 64.2 s |
| g04-river | 362 | 16 | 0.835 mm | undefined ms / 56.1 s |
| g04-village | 431 | 13 | 1.713 mm | undefined ms / 65.6 s |
| g04-sky | 181 | 0 | 0.511 mm | undefined ms / 73.9 s |

G03 原件样例：26 个模型的地表探针全部已校验、98 步本样板移动，标签页重开 1.811 mm，旧槽未改。
