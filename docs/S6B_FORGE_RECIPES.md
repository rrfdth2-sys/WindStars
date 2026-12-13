# 星图工坊 V2 · 复用地下生产配方

## 数据接口与编辑器

从工坊 V2 左侧的「地形 / 地下原位」进入，各按钮加载独立工程。各区滚动选择
岩面轮廓和起伏、点生成，原路网不动。采用「打开完整地下试走」可查看 5 个合立工程，
保存工程 JSON，可点「游戏试走」开隔离标签页。普通游戏 URL 不启用此试验数据。
选中的合立根是试走 recipe，不应拿来编辑生产世界；继续制作请修改对应子档、
验证单区后再换入合立工程。当前合立界面列出子工程，不提供任意跨层拓扑修改。

| 输入 | 预设与入口 | 对不可动部分的约束 |
|---|---|---|
| `s6b-echo-recipe.json` | `caveStudy.beds` 指定稳定 tunnel ID、矿脉/洞厅/废矿/遗迹、relief/cluster/drip/shade。 | 原柱、轨、通道和脚位为测量基准，已有 E09 带碰撞陈设使用上方可核实的石龛。 |
| `s6b-A-recipe.json` | `regional.cuts` 的 adit / vault，旧区 ID、整数 XZ 窗、起伏 0.03–1，支持子种子。 | 拒绝露天/竖井/出口/低净空。保留现有坡道、地板、低壁、过渡和原站。 |
| `s6b-B-recipe.json` | 同 `regional` 模板的 karst，洞顶挂岩和开阔过渡。 | 对真实 S4 场在米格中心/边缘和不同高度取样，干模板遇湿保留一格邻域。 |
| `s6b-C-recipe.json` | `erosion`，只选既有已登记 L‑2 gallery 水体 ID。 | 不镶鱼道和暗河口；实际水面/河床/潮位/游动体积独立且保持不变。 |
| `s6b-D-recipe.json` | `west`、`westRim`、`westBands` 使用原西纵剖面，复用干槽/铜坡/水蚀/穹顶。 | 原 floor/table/重叠口、帘石保留，受限四段；西线不同于米格，不能复制东线算法。 |
| `s6b-gallery-seep-recipe.json` | B 派生配合 `galleryFall:"cliff-seep-v1"`，复用现有瀑布的视觉方案。 | 物理水体不从图像推断，不添加或修改 water-plan。 |

`regional.keep` 是真实米制 `[x,z,r]` 圆，保护站口、旧灯、活动设备等，并让轮廓
连续淡回原壁。这个字段不是禁止行走的人工围栏，也不改变存档。合立编译把子档
种子与保护圆提升为对应 cut 的运行参数，各分区仍在原地，West 应用自身种子，
没有第二套渲染/物理/编辑器。重复生成要求编译抵达完全相同 SHA；真实回归检查
三区接缝和五层既有路线。

## AI / CLI

```sh
mkdir -p .studio-build/underground
node tools/forge.mjs cave studio/examples/jade-valley.json studio/examples/s6b-underground-review-recipe.json .studio-build/underground/project.json
node tools/forge.mjs generate .studio-build/underground/project.json .studio-build/underground
node tests/s6b-final-authoring.mjs .studio-build/underground/project.json
STUDIO=1 node tests/s6b-final-authoring.mjs .studio-build/underground/project.json
FAST=1 node tests/s6b-final-network.mjs .studio-build/underground/districts.json
FAST=1 WS_WEST_LONG=1 node tests/s6b-west-long-game.mjs .studio-build/underground/districts.json
FAST=1 WS_WET_STUDY=.studio-build/underground/districts.json node tests/s4-dive.mjs
FAST=1 node tools/forge.mjs trial .studio-build/underground/project.json studio/examples/s6b-underground-review-tour.json .studio-build/underground
FAST=1 node tools/forge.mjs trial .studio-build/underground/project.json studio/examples/jade-tour.json .studio-build/underground
node tools/forge.mjs build .studio-build/underground/project.json .studio-build/underground
```

Node 24+；浏览器测试需 Playwright 和可用 Chromium，`CHROMIUM` 可指定本机可执行路径。
绝不重用旧 engine 或不同地区数据的 receipt。选用终端输出的 DELIVERY 目录：
`python3 tools/forge-web-zip.py DELIVERY 输出.zip`，每个游戏文件随包附校验。
用于已有授权的**独立静态测试**环境时，仅以 DELIVERY 的 `web/` 为根；不要发布
源码/收据缓存，保持 Vite 相对资源路径和 Service Worker 同源路径。用该地址加
`#showcase=windstars-underground-review` 明确进入地下试走。正常地址不读取此试走。
该层级修改需要独立核心 Web 构建，不能写入旧的声明式地图包、APK、签名或正式安装。

## 回归门禁

每块旧正式地点先采合法与负例，至少比较旧 XYZ、区域和层、重复恢复、地下水/交通
及低部 Rapier 真实射线，再修改上肩、两侧与顶。使用已许可资源，一切陈设只在核准
范围，在防渲染合批移除 UV 的情况下验证真实显隐和纹理。严禁用重置角色、变换稳定
ID 或静默移动旧坐标解决冲突。完整入口仍需检查真实跨层交通、实际干/湿双向、
屏幕视觉与红线碰撞，以及独立档隔离。
