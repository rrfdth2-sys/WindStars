# S6-B / A：原有东部干层

西线首轮试玩/录像为 `65d814ea82b859d28720ca26e2e8c77d75ec8131`；顶、左右壁美术
反馈对应 `42d07fa7e8f09686bab3be01f39990a2c0b123c2`，独立 Web 端复测已封存，
不再做西线重复录像、审图包或试用包。A 从后者的原世界开始，在独立工作分支推进。

## 实际覆盖

| 既有路段 | 走步保持 | 上部真实改造 | 实际选中格 |
|---|---|---|---:|
| 沉星阶道 `dry-descent` | L-1 → L-2 原坡与海拔边界 | 云母层理矿廊：倾斜层线，肩部向顶内收，按原地上落差过渡 | 474 |
| 潮汐祭场 `tide-hall` | 原宽厅柱阵、吊环、水标与通行地坪 | 天然围岩中的石砌宽拱、浅肋和细缝 | 248 |
| 密殿东廊 `vault-link` | 原标记及通往 -134 西接缝的旧路线 | 窄石拱和肩部石阶，重用原灯支。有意保留两个连接端的旧材质/结构 | 102 |

使用既有米格与起落调用，一次写入同一 Three / Rapier 岩壳。没有新增路网；
不以传送、迁移或物件缩放规避原站位。有实几何变化，不是换贴图。顶和双侧都有
真实肩线及岩层，两种轮廓和用同一套 shader 的矿脉/块石细面；原下沿铺装、
干湿边界、原矿灯、楼梯和出入口保持。新建/删除外部模型 0。独立启用，未开进
普通游戏。暂不动露天口、旧矿梯、浅溪、深水帘或宿主西接缝。地表湖的粗略
无床场会误判 132 岩廊格；实际复用宿主 `waters` 的原地形床数据，严格水采样
证实本次 824 格启用范围为干壳。若实采中发现水，算法保留原格和一格外缘，不
替水体改值。

## 验收

- 原始场景基线 1,138 格，包含所有目标 ID 的未生成余量，冻结 35,521 个
  有名原位/非正中心检查：31,209 合法确认（最高三维差 0 m）、4,312 负例仍拒绝。
  旧模拟固有落地投影最大约 82 mm，不当作候选的改动。
- 6,660 条实测侧接触：356 个数值量化差，≤0.477 µm；仅一个朝坡下的长侧射线
  触到改变的上岩，原/新触点均在当地点 2.70 m 净空之上（0.4012 m 的上部
  物理轮廓响应）。下部没有真实偏移、未改变负例。用同一固定原射线和阈值；
  仅按其三维真实命中高差明确区分上形变与下部碰撞。16,890 水系采样
  （48 湿）、标记、交通/停站及原 ID 哈希一致。选项关闭，原渲染顶点/着色、索引哈希一致。
- 实际走到三处再回沉星，3,961 次 60 Hz 物理步，经 L-1、L-2、L-1，0 游泳/飞行，
  8 处恢复检查；实际页重载差 ≤0.1 mm 并且原槽保护码不动。另从封存旧版和当前样板
  分别以 7 个真实旧格式位置开页与重载，XYZ 差 0 m，层级、进度、方向、原槽一致；
  用例包括斜坡两层、潮汐、密殿及 -134 西接缝两侧。工坊双层壳、
  参数、撤销/重做、异常输入拒绝和真实隔离试玩通过。
- 3 组 1280×720 游戏原始机位，角色坐标、镜头、FOV 相同。没有重复制作
  西线实录；A 的 `slope`、`tide`、`vault` 图片为新验收录像之外的实际帧。
- 地下宿主每张主岩壳 +1,584 三角面（17,122 → 18,706），`Three.position/index`
  与对应实际 Rapier 三角网格逐字节一致。宿主该岩壳依旧 1 个 collider。
  同源 640×360、同画质、同室离屏 SwiftShader：draw calls 199 → 199，
  该帧 455,951 → 459,119 面（含多遍）；各 11 次的中位数 30 步模拟
  19.7 → 17.8 ms，绘制墙时 10.5 → 8.8 ms，有系统负载噪声，**不推断提速或手机 FPS**。
- 一份数据：3 个切段参数、4 个保护圆；不手工调玩家脚点。生成共享报告 1.092 s 墙时，CPU
  1.462 s（含栖灯谷）；两向浏览器验收墙时 33.898 s。工坊复用验证另 21.656 s，
  桌面 SwiftShader 抽样另 32.465 s。造型与参数调试非独占计时，本轮从旧状态冻结到
  候选双向跑通耗约 7 分钟（含搭通用工具、夹具、编译和并行 QA，不作为纯工时）。

## 可重放

```sh
mkdir -p .studio-build/production/A
node tools/forge.mjs cave studio/examples/jade-valley.json studio/examples/s6b-A-recipe.json .studio-build/production/A/project.json
node tools/forge.mjs generate .studio-build/production/A/project.json .studio-build/production/A/compiled
node tests/s6b-region-gate.mjs /path/to/WEST-42d07fa /path/to/West-original-districts.json studio/examples/s6b-A-survey.json --baseline .studio-build/production/A/gate
node tests/s6b-region-gate.mjs /path/to/WEST-42d07fa /path/to/West-original-districts.json studio/examples/s6b-A-survey.json .studio-build/production/A/compiled/districts.json .studio-build/production/A/gate
FAST=1 node tools/forge.mjs trial .studio-build/production/A/project.json studio/examples/s6b-A-tour.json .studio-build/production/A/compiled
node tests/s6b-regional-ui.mjs .studio-build/production/A/project.json
node tests/s6b-regional-budget.mjs .studio-build/production/A/compiled/districts.json studio/examples/s6b-A-survey.json
```

旧基线可用上一轮任何原发的西线 `districts.json`（脚本只取未启用的原栖灯谷，
SHA-256 验证）；Chromium 使用宿主安装或设 `CHROMIUM`。基线数据
`87ac22b7e40c20c917246d71d06fc4279d721cd80e1b59ebc59a43087e3cfe9c`，
A 区规范区块 SHA-256
`d469095a7e824fe8625119445efdf0a904f57505077706d16cc1970537f8cbfa`。
只保留可重算的原位门禁与汇总，不带任何真实玩家数据进仓库。后续按 B 天然区 →
C 水蚀区 → D 西侧原网，逐批保护原拓扑、交通、水域，不允许一口气生效。
