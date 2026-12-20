# V01-F 02 · 湿版土路、旱岸小径与旧图保护

**仅隔离实验**。承接 [F01](V01_F_JOINT.md) 的 A R4 + C 参数化 S4 + D 地图，不使用另一个水场。**既不是完整村庄，也不是可发安装包。** 所有 JSON 回执在 [checks/v01-f/e](../checks/v01-f/e/)，没有更改 B24 正式地图、角色、存档协议、正式资源注册表或签名发行项。

## 恢复点和来源

- 首批湿版基线 [f0fc793](https://github.com/rrfdth2-sys/WindStars/commit/f0fc793631427cb8b569c836686cd9755028e633)。旧 E [1eafae1](https://github.com/rrfdth2-sys/WindStars/commit/1eafae16231001a67cdc2735e29d2851e3f040a1) 只有旧阶段。复用 E 留存的 earth-v1 工作文件及实测对照，原地不写回。legacy-sources.json 记录适配前文件哈希；本批只将所需变更接回 F，保留 F 的 S4 支流合同和原地形等值约束。
- **2ef6898 是原 E 干版单个 District 的规范化 SHA-256 前缀，不是 Git 提交。** 同一工作文件重新编译的干版与此一致；湿版去掉唯一 tributary 数据后亦完全相同。湿版 [District] 数组 SHA-256 为 `f236ca4a67662e64a5057cbcf65d262c5f536817cc6501b1ecb51dbb3f6b2cb0`，同输入经独立 Forge CLI 复编完全相同。
- 固定坐标：米，X 东、+Z 南、Y 上；yaw 从 +Z 向 +X。以 248 m 为接缝，仅在保护带之外着色。earth-v1 只能显式用于外扩 L0 地表步道，继承 Forge 的样条和路宽；编译时在 1 m 地表格标色，不抬高、不改地形，编辑器及运行时均不叠加带状桥板/碰撞。非 opt-in 路面、桥梁和旧图语义不动。
- `studio/examples/creekwind-s4.json` 是未布置的湿版，`studio/examples/creekwind-layout.json` 是参数，不是另造地图。只经 `studio/forge/exterior-layout.ts::previewExterior` 和现有 compile 路线组合。设计阶段的五处 S101 量测包络仅用于可行性筛选，**不表示房屋落位**。生活区和小农田只保留空间。

## 实测

- **负例**：旧抬高路面实走至第 1,555 步时已离地 21 步，观景点恢复误差 62.779 mm，保留原始 HOLD。地形贴色版干/湿各跑 15 个拒绝用例；保护区、错材质、过窄步道、用步道冒充桥、闭环/孤支、岸坡、地块冲突、未授权树和超预算均被拦截。未改 50 mm 恢复门禁。
- **规划与资源**：主径 78.542 m，环径 93.485 m，西侧观景支路 43.369 m，东岸支路 12.718 m。最大沿程坡度 20.1%，最大横坡 17.9%，路缘距设计满岸至少 7.079 m。413 格色点、19,007 个有效高度格；5 款库内 CC0 模型，28 实例、54,373 模型三角面。草蕨、花灌木各仅落 10/12，保留 DENSITY 警告，不密植凑数。布局评价计时只涵盖预览调用，不是运行帧时，见 layout.json；Token 开销 UNKNOWN。
- **真实宿主**：移动视口 Chromium + SwiftShader，`/?studio=2`；真实按键处理、Adventure 60 Hz 和 Rapier，非显示 FPS。先走无地图交互路线 5,615 步。最终同线路插入一次地图交互：从 B24 [240,132] 出发，经过接缝、主路、观景折返、环径、东岸尽头 [344,85]、闭环、原路返回，共 5,613 步，越界/传送/离地/攀爬/游泳/进入水面/出路皆 0。实际加载 28 个实例变换位置都在干地；四条路都不存在第二套碰撞。5,194 个逐步真实地形三角面高度对比，最大渲染面与碰撞差 2.943×10⁻⁷ m，最大脚点误差 21.183 mm，地形块峰值 9。记录前一实际帧的 draw calls 和三角面数，仅作诊断，非移动端性能放行。
- **地图与实际 S4**：停在 [314.953,93.955] 时按原触屏按钮打开，世界地图与雷达各 24 个道路探针全部有旱路像素。全域及触屏拖动放大各 554 个 S4 采样点的水体、底图一致，雷达可见 339 点皆命中。玩家针误差 <0.1 像素；恢复全域前后采样完全相同；地图开关不动人物及探索记录。首次触摸后立即读回仍是放大视图，第二次只等重绘亦超时；两次 HOLD 在案。最终让 CDP 触摸会话跨过重置并确认真实指针释放、按钮触摸和重绘，保留 `waterMap.touch` 原始事件。未用脚本主动替代点击、也未改游戏来掩盖。**快速连触的稳定性未定，仍须真机复验。**
- **冷启与保护**：单独同指纹的主线 2,764 步、冷启动重载一次，L0 原区域落地，误差 0.206 mm，进度相同且普通槽保护字不变；伪旧区、缺口和越边负例被拒。不是用户存档迁移测试。247,009 个旧高程和归属点、100 旧 LOD / 256,036 旧顶点指纹不变，159 个接缝样本最大高差 0。B24 直接运行雷达与两类五层地图 11/11 画布哈希不变。整份首屏 JSON 精确比较出现 +27.275 mm Y 偏差：独立宿主分步重放已逐值复现，对照为首步前，本次为第 1 步后；第 45 步站稳误差 11.999 mm。保留原首帧记录和逐帧回执，不宣称首帧身体高度完全相同。
- **证据**：screens.json 固定六张实拍的 SHA-256，原始 PNG 仅私有归档。角色视角与两张地图来自同一回合，地图 PNG 为原画布，无后期重绘。保留无房屋的空场、远景切面及局部植被观感问题，**不以地图通过代替美术通过**。

## 复验

按 F01 文档准备依赖、模型、Chromium、B24 的 .studio-build/production-probe/districts.json。使用新的输出目录，Forge CLI 对既有产物采用排他写入，不得覆写上一次验收。

```sh
node_modules/.bin/tsc --noEmit
npm run test:forge
node tests/v01-c-compile.mjs
node tests/v01-f-verify.mjs
p=.studio-build/f/roads
export WS_NAV_TIMEOUT=180000
V01_OUTPUT="$p/dry" V01_RECIPE=studio/examples/creekwind-boundary.json node tests/v01-e-layout.mjs
V01_OUTPUT="$p" V01_RECIPE=studio/examples/creekwind-s4.json node tests/v01-e-layout.mjs
node tools/forge.mjs generate "$p/project.json" "$p/paired"
V01_RECIPE="$p/project.json" V01_PROTECTION="$p/protection.json" node tests/v01-a-protection.mjs
V01_OUTPUT="$p" V01_RECIPE=studio/examples/creekwind-s4.json node tests/v01-e-walk.mjs
FAST=1 V01_OUTPUT="$p/cold" V01_RECIPE="$p/project.json" node tests/v01-a-walk.mjs
node tests/v01-d-baseline.mjs .studio-build/production-probe/districts.json >"$p/base-canvas.json"
node tests/v01-f-spawn-check.mjs >"$p/startup.json"
node tests/v01-f-roads-verify.mjs --from-run
```

不带 `--from-run` 只交叉核验已提交回执。旧高路面复现：在独立输出目录加 `V01_DRAPE_HOLD=1`，对干版执行 v01-e-walk，预期失败。独立避让区和密度筛选沿用 E；地图像素探针为此固定样板测点，不进入生成逻辑。

## 下一断点

桥址仅勘测；须在设计满岸外逐个复核基础、桥面、梁柱连续支撑、真实双向上桥和水下通行，不把岸边试走算作过桥。B 真实建筑和 G 生活资产单独验收。杉木里长线、x=256 水体身份停留、源头收口、岸线和远景继续 HOLD。W11 动态水文、完整村庄、真机性能与 Android **NOT RUN**。不修改正式地图，不构建 APK。
